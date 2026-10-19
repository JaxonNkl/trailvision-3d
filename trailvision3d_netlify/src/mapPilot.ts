import * as Cesium from 'cesium';
import 'cesium/Build/Cesium/Widgets/widgets.css';
import './mapPilot.css';
import {decodePilotHeights,validatePilotRegion,samplePilotHeight,summarizePilotFrames,pilotGeometricError} from './mapPilotData.mjs';

type PilotRegion={id:string;name:string;assetRoot?:string;baseline?:PilotRegion;imagerySize?:number;bbox:number[];focus:number[];heading:number;range:number;gridSize:number;maxImageLevel:number;tileSize:number;areaKm2:number;interpolatedGapCells:number;gridCells:number;totalBytes:number;files:{path:string;bytes:number;sha256:string}[]};
type Manifest={version:number;preparedAt:string;regions:PilotRegion[]};
const el=<T extends HTMLElement>(id:string)=>document.getElementById(id) as T;
const status=el('pilot-status'),results=el('pilot-results'),regionSelect=el<HTMLSelectElement>('pilot-region'),quality=el<HTMLSelectElement>('pilot-quality'),terrain=el<HTMLSelectElement>('pilot-terrain');
const controls=Array.from(document.querySelectorAll<HTMLButtonElement|HTMLSelectElement>('button,select'));
let viewer:Cesium.Viewer,manifest:Manifest,current:PilotRegion,heights:Int16Array,regionalTerrain:Cesium.CustomHeightmapTerrainProvider;
let revision=0,ready=false,running=false,frameId=0,downloadUrl:string|undefined;
let sessionReports:Record<string,unknown>[]=[],lastReady=0,tileErrors=0;
const pageStarted=performance.now();
const memory=()=>{const m=(performance as Performance&{memory?:{usedJSHeapSize:number}}).memory;return m?{jsHeapMiB:Math.round(m.usedJSHeapSize/1048576),note:'Tylko sterta JS; bez pełnej pamięci GPU i procesu.'}:null;};
Cesium.Ion.defaultAccessToken='';

function createViewer(provider:Cesium.TerrainProvider){
  if(viewer&&!viewer.isDestroyed())viewer.destroy();
  const next=new Cesium.Viewer('pilot-map',{baseLayer:false,terrainProvider:provider,animation:false,timeline:false,baseLayerPicker:false,geocoder:false,homeButton:false,sceneModePicker:false,navigationHelpButton:false,fullscreenButton:false,infoBox:false,selectionIndicator:false,skyBox:false,skyAtmosphere:false,requestRenderMode:true,maximumRenderTimeChange:Infinity});
  next.useBrowserRecommendedResolution=true;next.scene.globe.preloadSiblings=false;next.scene.globe.preloadAncestors=false;next.scene.globe.tileCacheSize=80;next.scene.globe.baseColor=Cesium.Color.fromCssColorString('#243338');next.scene.globe.enableLighting=false;next.scene.backgroundColor=Cesium.Color.fromCssColorString('#17252b');
  next.scene.fog.enabled=false;next.scene.globe.showGroundAtmosphere=false;if(next.scene.sun)next.scene.sun.show=false;if(next.scene.moon)next.scene.moon.show=false;
  next.scene.screenSpaceCameraController.minimumZoomDistance=200;next.scene.screenSpaceCameraController.maximumZoomDistance=15000;
  return next;
}
function enableControls(enabled:boolean){for(const control of controls)control.disabled=!enabled;}
function camera(top=false){
  const mobile=matchMedia('(max-width:700px)').matches;
  if(!viewer||viewer.isDestroyed()||!current)return;
  const height=terrain.value==='flat'?0:samplePilotHeight(heights,current.gridSize,current.bbox,...current.focus);
  viewer.camera.lookAt(Cesium.Cartesian3.fromDegrees(current.focus[0],current.focus[1],height),new Cesium.HeadingPitchRange(Cesium.Math.toRadians(current.heading),Cesium.Math.toRadians(top?-89:mobile?-38:-25),current.range*(mobile?1.2:1)));
  viewer.camera.lookAtTransform(Cesium.Matrix4.IDENTITY);viewer.scene.requestRender();
}
function terrainProvider(region:PilotRegion,data:Int16Array){
  const rectangle=Cesium.Rectangle.fromDegrees(...region.bbox as [number,number,number,number]);
  const scheme=new Cesium.GeographicTilingScheme({rectangle,numberOfLevelZeroTilesX:1,numberOfLevelZeroTilesY:1});
  const size=quality.value==='light'?33:region.gridSize===1025?129:65;
  const maxLevel=quality.value==='light'?1:Math.log2((region.gridSize-1)/(size-1));
  const sample=(x:number,y:number,level:number)=>{
    const tile=scheme.tileXYToRectangle(x,y,level),buffer=new Float32Array(size**2);
    for(let row=0;row<size;row++)for(let col=0;col<size;col++)buffer[row*size+col]=samplePilotHeight(data,region.gridSize,region.bbox,Cesium.Math.toDegrees(Cesium.Math.lerp(tile.west,tile.east,col/(size-1))),Cesium.Math.toDegrees(Cesium.Math.lerp(tile.north,tile.south,row/(size-1))));
    return buffer;
  };
  const provider=new Cesium.CustomHeightmapTerrainProvider({tilingScheme:scheme,width:size,height:size,callback:sample,credit:'Teren: GUGiK / PZGiK · przetworzony NMT; geoida © GUGiK, CC BY 4.0 (PROJ-data)'});
  // Bounded LOD: do not refine beyond the actual downloaded sample density.
  provider.requestTileGeometry=(x,y,level)=>Promise.resolve(new Cesium.HeightmapTerrainData({buffer:sample(x,y,level),width:size,height:size,childTileMask:level<maxLevel?15:0}));
  provider.getTileDataAvailable=(_x,_y,level)=>level<=maxLevel;
  const width=(region.bbox[2]-region.bbox[0])*111320*Math.cos(Cesium.Math.toRadians(region.focus[1]));
  // This finite raster defines the displayed surface. At its final LOD there
  // is no further geometric detail to load; prevent endless child upsampling.
  provider.getLevelMaximumGeometricError=(level)=>pilotGeometricError(width,size,level,maxLevel);
  return provider;
}
async function loadRegion(preserveCamera=false){
  const run=++revision;ready=false;enableControls(false);status.textContent='Przygotowywanie wycinka zdjęć i terenu…';
  const previousCamera=preserveCamera&&viewer&&!viewer.isDestroyed()?{position:viewer.camera.position.clone(),direction:viewer.camera.direction.clone(),up:viewer.camera.up.clone()}:undefined;
  try{
    const region=manifest.regions.find(r=>r.id===regionSelect.value);if(!region)throw Error('Nieznany obszar');
    const hdOption=quality.querySelector<HTMLOptionElement>('option[value="detail"]')!;hdOption.disabled=!region.baseline;
    if(!region.baseline&&quality.value==='detail')quality.value='baseline';
    const chosen=quality.value!=='detail'&&region.baseline?region.baseline:region;
    const entry=chosen.files.find(f=>f.path.endsWith('/height-dm.bin'));if(!entry)throw Error('Brak metadanych wysokości');
    const response=await fetch('/'+entry.path);if(!response.ok)throw Error('Nie pobrano terenu');
    const buffer=await response.arrayBuffer();
    const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',buffer)),b=>b.toString(16).padStart(2,'0')).join('');
    if(digest!==entry.sha256)throw Error('Plik terenu ma inną wersję niż metadane');
    const decoded=decodePilotHeights(buffer,chosen.gridSize);validatePilotRegion(chosen,decoded);
    if(run!==revision)return;
    current=chosen;heights=decoded;tileErrors=0;
    regionalTerrain=terrainProvider(current,heights);
    // The pilot uses a bounded geographic tiling scheme. Recreate its small
    // scene on source/LOD changes; do not retain Cesium's previous tile queues.
    viewer=createViewer(terrain.value==='3d'?regionalTerrain:new Cesium.EllipsoidTerrainProvider());
    const rectangle=Cesium.Rectangle.fromDegrees(...current.bbox as [number,number,number,number]);
    viewer.scene.globe.cartographicLimitRectangle=rectangle;
    const provider=new Cesium.UrlTemplateImageryProvider({url:`/${current.assetRoot??'pilot-data/'+current.id}/ortho/{z}/{y}/{x}.webp`,rectangle,tilingScheme:new Cesium.GeographicTilingScheme({rectangle,numberOfLevelZeroTilesX:1,numberOfLevelZeroTilesY:1}),tileWidth:current.tileSize,tileHeight:current.tileSize,maximumLevel:quality.value==='light'?1:current.maxImageLevel,credit:'Zdjęcia: GUGiK / PZGiK · wycinek przetworzony na potrzeby pilota'});
    provider.errorEvent.addEventListener((error:Cesium.TileProviderError)=>{error.retry=false;tileErrors++;status.textContent='Nie pobrano części zdjęć. Odśwież podgląd; wynik pomiaru będzie oznaczony błędem.';});
    viewer.imageryLayers.addImageryProvider(provider);
    viewer.scene.globe.maximumScreenSpaceError=quality.value==='light'?3:2;
    viewer.resolutionScale=quality.value==='light'?.8:1;
    el('pilot-source').textContent=`Ortofotomapa i NMT: GUGiK / PZGiK · ${current.areaKm2} km². Tekstura ${current.imagerySize} × ${current.imagerySize}; teren ${current.gridSize} × ${current.gridSize} próbek. Przygotowano ${new Date(manifest.preparedAt).toLocaleDateString('pl-PL')}. Interpolowano ${current.interpolatedGapCells} braków z ${current.gridCells} komórek. Wysokości przeliczono siatką geoidy GUGiK. To wizualizacja, bez dokładności geodezyjnej.`;
    if(previousCamera){viewer.camera.setView({destination:previousCamera.position,orientation:{direction:previousCamera.direction,up:previousCamera.up}});}else camera();
    let quietSince=performance.now();const start=performance.now();
    let pendingTiles=0;viewer.scene.globe.tileLoadProgressEvent.addEventListener((count:number)=>{pendingTiles=count;});
    // Readiness is checked outside postRender: a render-on-demand scene can
    // otherwise stop one frame before its final queue state becomes observable.
    const checkReady=()=>{
      if(run!==revision||viewer.isDestroyed())return;
      status.dataset.pendingTiles=String(pendingTiles);status.dataset.tilesLoaded=String(viewer.scene.globe.tilesLoaded);status.dataset.elapsed=String(Math.round(performance.now()-start));
      if(performance.now()-start>20000){status.textContent='Wycinek nie osiągnął gotowości. Sprawdź połączenie i spróbuj ponownie.';enableControls(true);el<HTMLButtonElement>('pilot-benchmark').disabled=true;return;}
      if(!viewer.scene.globe.tilesLoaded)quietSince=performance.now();
      if(performance.now()-quietSince<350){viewer.scene.requestRender();frameId=requestAnimationFrame(checkReady);return;}
      ready=true;lastReady=performance.now()-start;
      status.textContent=`${current.name} · ${current.gridSize===1025?'HD':quality.value==='light'?'oszczędny':'dane pilota 1'} · ${terrain.value==='3d'?'teren 3D':'płaski podkład'} · gotowe${tileErrors?' z błędami zdjęć':''}.`;
      results.textContent=`Gotowość wycinka: ${(lastReady/1000).toFixed(2)} s od zmiany ustawień. Ta sesja strony: ${(performance.now()/1000).toFixed(2)} s od nawigacji; moduł uruchomiono po ${(pageStarted/1000).toFixed(2)} s. Cache i sieć wpływają na wynik.`;
      enableControls(true);
    };
    frameId=requestAnimationFrame(checkReady);
    viewer.scene.requestRender();
  }catch(error){if(run!==revision)return;status.textContent=String(error);enableControls(true);el<HTMLButtonElement>('pilot-benchmark').disabled=true;}
}
function benchmark(){
  if(!ready||running)return;
  running=true;enableControls(false);
  const previousCamera={position:viewer.camera.position.clone(),direction:viewer.camera.direction.clone(),up:viewer.camera.up.clone()};
  const controller=viewer.scene.screenSpaceCameraController;controller.enableInputs=false;
  const beforeErrors=tileErrors,start=performance.now(),intervals:number[]=[],longTasks:number[]=[];
  let lastFrame:number|undefined,observer:PerformanceObserver|undefined,invalid=document.visibilityState!=='visible';
  const hidden=()=>{invalid=true;};document.addEventListener('visibilitychange',hidden);window.addEventListener('resize',hidden);
  try{observer=new PerformanceObserver(list=>longTasks.push(...list.getEntries().map(e=>e.duration)));observer.observe({type:'longtask',buffered:false});}catch{observer=undefined;}
  const remove=viewer.scene.postRender.addEventListener(()=>{const now=performance.now();if(lastFrame!==undefined)intervals.push(now-lastFrame);lastFrame=now;});
  const focusHeight=terrain.value==='flat'?0:samplePilotHeight(heights,current.gridSize,current.bbox,...current.focus),focus=Cesium.Cartesian3.fromDegrees(...current.focus as [number,number],focusHeight);
  const finish=()=>{
    remove();observer?.disconnect();document.removeEventListener('visibilitychange',hidden);window.removeEventListener('resize',hidden);running=false;controller.enableInputs=true;
    viewer.camera.lookAtTransform(Cesium.Matrix4.IDENTITY);viewer.camera.setView({destination:previousCamera.position,orientation:{direction:previousCamera.direction,up:previousCamera.up}});viewer.scene.requestRender();enableControls(true);
    try{
      const summary=summarizePilotFrames(intervals);
      const report={at:new Date().toISOString(),region:current.id,gridSize:current.gridSize,imagerySize:current.imagerySize,assetRoot:current.assetRoot,quality:quality.value,terrain:terrain.value,viewport:[innerWidth,innerHeight],canvas:[viewer.canvas.clientWidth,viewer.canvas.clientHeight],drawingBuffer:[viewer.canvas.width,viewer.canvas.height],dpr:devicePixelRatio,resolutionScale:viewer.resolutionScale,durationMs:Math.round(performance.now()-start),...summary,longTasksSupported:!!observer,longTasks:longTasks.length,longestTaskMs:longTasks.length?Math.round(Math.max(...longTasks)):null,readyMs:Math.round(lastReady),tileErrorsBefore:beforeErrors,tileErrorsAfter:tileErrors,valid:!invalid&&tileErrors===0,memory:memory(),browser:navigator.userAgent,resources:performance.getEntriesByType('resource').filter(r=>new URL(r.name).pathname.startsWith('/pilot-data/')||new URL(r.name).pathname.startsWith('/pilot-data-v2/')).map(r=>{const e=r as PerformanceResourceTiming;return {path:new URL(r.name).pathname,transferBytes:e.transferSize,bodyBytes:e.encodedBodySize,durationMs:Math.round(e.duration)};}),note:'Local browser session, not a controlled comparison with production. Resource entries include this session and cache; 0 transfer may mean cache. JS heap excludes GPU/process memory.'};
      sessionReports.push(report);results.textContent=report.valid?`${summary.fps} kl./s · 95% odstępów ≤ ${summary.p95Ms} ms · przerwy ponad 50 ms: ${summary.over50Ms}. ${observer?'Długie zadania: '+longTasks.length+'.':'Pomiar długich zadań niedostępny.'}`:'Pomiar nieważny: zmieniono widoczność karty, rozmiar okna lub wystąpił błąd zdjęć. Powtórz próbę.';
      el('pilot-download').hidden=false;
    }catch{results.textContent='Za mało wyrenderowanych klatek. Powtórz próbę przy widocznej karcie.';}
    status.textContent=`${current.name} · test zakończony.`;
  };
  const tick=()=>{
    const elapsed=performance.now()-start;
    if(elapsed>=10000){finish();return;}
    status.textContent=`Pomiar podczas obrotu mapy · ${Math.ceil((10000-elapsed)/1000)} s`;
    viewer.camera.lookAt(focus,new Cesium.HeadingPitchRange(Cesium.Math.toRadians(current.heading+elapsed/10000*35),Cesium.Math.toRadians(-36),current.range));viewer.scene.requestRender();frameId=requestAnimationFrame(tick);
  };frameId=requestAnimationFrame(tick);
}
el('pilot-view').onclick=()=>camera();el('pilot-top').onclick=()=>camera(true);
el('pilot-benchmark').onclick=benchmark;
regionSelect.onchange=()=>void loadRegion();quality.onchange=()=>void loadRegion(true);terrain.onchange=()=>void loadRegion();
el('pilot-download').onclick=()=>{if(downloadUrl)URL.revokeObjectURL(downloadUrl);downloadUrl=URL.createObjectURL(new Blob([JSON.stringify({preparedAt:manifest.preparedAt,reports:sessionReports},null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=downloadUrl;a.download='trailvision-pilot-pomiary.json';a.click();};
window.addEventListener('pagehide',()=>{revision++;cancelAnimationFrame(frameId);if(viewer&&!viewer.isDestroyed())viewer.destroy();if(downloadUrl)URL.revokeObjectURL(downloadUrl);});
(async()=>{
  try{
    const response=await fetch('/pilot-data-v2/manifest.json');if(!response.ok)throw Error('Nie pobrano metadanych pilota');manifest=await response.json();if(manifest.version!==2||manifest.regions.length!==2)throw Error('Niezgodna wersja pilota');
    if(matchMedia('(max-width:700px)').matches)quality.value='light';
    await loadRegion();
  }catch(error){status.textContent='Nie uruchomiono podglądu: '+String(error);}
})();
