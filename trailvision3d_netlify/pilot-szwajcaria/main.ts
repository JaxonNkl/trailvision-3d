import {COPY,VIEWS,QUALITY,REGIO_CREDIT,OFFICIAL_MAP,TERRAIN_URL,IMAGE_LAYER,TRAIL_LAYER,SWISS_BOUNDS,tileUrl,terrainProbeValid,languageFrom} from './config.mjs';
import type {Viewer,ImageryLayer} from 'cesium';
type Lang=keyof typeof COPY;
const el=(id:string)=>document.getElementById(id)!;
let language=languageFrom(location.search) as Lang;
const text=(key:keyof typeof COPY.pl)=>COPY[language][key];
let viewer:Viewer|undefined,trailLayer:ImageryLayer|undefined,started=false,starting=false,terrainState:'preparing'|'ready'|'unavailable'|'failed'='preparing',trailState:'off'|'ready'|'error'='off',imageFailed=false;
let disposePlanner:(()=>void)|undefined;
const languageSelect=el('language') as HTMLSelectElement,open=el('open-pilot') as HTMLButtonElement,quality=el('quality') as HTMLSelectElement,trails=el('swiss-trails') as HTMLInputElement;
el('regio-credit').textContent=REGIO_CREDIT;
function labels(){
 document.documentElement.lang=language;languageSelect.value=language;
 for(const node of document.querySelectorAll<HTMLElement>('[data-copy]')){const key=node.dataset.copy as keyof typeof COPY.pl;if(COPY[language][key])node.textContent=text(key);}
 el('official-map').setAttribute('href',OFFICIAL_MAP.replace('lang=en','lang='+ (language==='pl'?'en':language)));
 el('pilot-state').textContent=text(terrainState==='preparing'?'preparing':terrainState==='ready'?'ready':terrainState==='unavailable'?'unavailable':'failed')+(imageFailed?' · '+text('imageError'):'');
 el('trail-state').textContent=text(trailState==='error'?'layerError':trailState==='ready'?'trailReady':'trailOff');
 const back=document.querySelector<HTMLAnchorElement>('.back')!;back.href='/mapa/?lang='+language;
}
languageSelect.onchange=()=>{language=languageSelect.value as Lang;const url=new URL(location.href);url.searchParams.set('lang',language);history.replaceState(null,'',url);labels();window.dispatchEvent(new CustomEvent('pilot-language',{detail:language}));};labels();
function fail(){terrainState='failed';document.body.dataset.terrain='failed';el('pilot-state').hidden=false;el('retry').hidden=false;labels();}
function timeout<T>(work:Promise<T>,milliseconds:number){return new Promise<T>((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Timeout')),milliseconds);work.then(value=>{clearTimeout(timer);resolve(value);},error=>{clearTimeout(timer);reject(error);});});}
async function start(){
 if(starting||started)return;starting=true;open.disabled=true;open.hidden=true;el('pilot-state').hidden=false;labels();const begun=performance.now();document.body.dataset.startedAt=String(begun);
 try{
  const C=await import('./cesium');
  let terrain;try{
   terrain=await timeout(C.CesiumTerrainProvider.fromUrl(TERRAIN_URL,{credit:'© swisstopo · swissALTI3D / swissTLM3D / swissALTIRegio',requestVertexNormals:true}),15000);
   const points=await timeout(C.sampleTerrainMostDetailed(terrain,[C.Cartographic.fromDegrees(8.035,46.624),C.Cartographic.fromDegrees(7.947,46.578)]),15000);
   if(!terrainProbeValid(points))throw Error('Invalid terrain probe');terrainState='ready';
  }catch{terrain=new C.EllipsoidTerrainProvider();terrainState='unavailable';}
  if(!document.getElementById('swiss-map'))return;
  viewer=new C.Viewer('swiss-map',{baseLayer:false,terrainProvider:terrain,animation:false,timeline:false,baseLayerPicker:false,geocoder:false,homeButton:false,sceneModePicker:false,navigationHelpButton:false,fullscreenButton:false,selectionIndicator:false,infoBox:false,requestRenderMode:true,maximumRenderTimeChange:Infinity,useBrowserRecommendedResolution:true,contextOptions:{webgl:{alpha:false,antialias:true}},creditContainer:undefined});
  viewer.scene.backgroundColor=C.Color.fromCssColorString('#152327');viewer.scene.globe.baseColor=C.Color.fromCssColorString('#354842');viewer.scene.globe.enableLighting=false;viewer.scene.globe.depthTestAgainstTerrain=true;viewer.scene.screenSpaceCameraController.minimumZoomDistance=250;viewer.scene.screenSpaceCameraController.maximumZoomDistance=80000;
  const imagery=new C.UrlTemplateImageryProvider({url:tileUrl(IMAGE_LAYER),tilingScheme:new C.WebMercatorTilingScheme(),rectangle:C.Rectangle.fromDegrees(...SWISS_BOUNDS as [number,number,number,number]),maximumLevel:20,credit:'© swisstopo · SWISSIMAGE'});
  imagery.errorEvent.addEventListener(()=>{imageFailed=true;labels();});viewer.imageryLayers.addImageryProvider(imagery);
  function setView(id:keyof typeof VIEWS,animate=true){
   if(!viewer)return;const view=VIEWS[id],sphere=new C.BoundingSphere(C.Cartesian3.fromDegrees(...view.focus as [number,number,number]),1);
   viewer.camera.cancelFlight();viewer.camera.lookAtTransform(C.Matrix4.IDENTITY);viewer.camera.flyToBoundingSphere(sphere,{duration:animate?0.75:0,offset:new C.HeadingPitchRange(C.Math.toRadians(view.heading),C.Math.toRadians(view.pitch),view.range)});
   for(const button of document.querySelectorAll<HTMLButtonElement>('[data-view]'))button.setAttribute('aria-pressed',String(button.dataset.view===id));viewer.scene.requestRender();
  }
  for(const button of document.querySelectorAll<HTMLButtonElement>('[data-view]'))button.onclick=()=>setView(button.dataset.view as keyof typeof VIEWS);
  function setQuality(){if(!viewer)return;const setting=QUALITY[quality.value as keyof typeof QUALITY];viewer.resolutionScale=Math.min(setting.resolution,innerWidth<700?1:1.25);viewer.scene.globe.maximumScreenSpaceError=setting.error;viewer.scene.globe.tileCacheSize=setting.cache;viewer.scene.requestRender();}
  quality.onchange=setQuality;setQuality();setView('jungfrau',false);
  trails.onchange=()=>{
   if(!viewer)return;
   if(trailLayer){viewer.imageryLayers.remove(trailLayer,true);trailLayer=undefined;}
   if(trails.checked){
    trailState='ready';const provider=new C.UrlTemplateImageryProvider({url:tileUrl(TRAIL_LAYER),tilingScheme:new C.WebMercatorTilingScheme(),rectangle:C.Rectangle.fromDegrees(...SWISS_BOUNDS as [number,number,number,number]),maximumLevel:18,credit:'© swisstopo · ASTRA / FEDRO, Schweizer Wanderwege, SchweizMobil, Kantone',enablePickFeatures:false});
    provider.errorEvent.addEventListener(()=>{if(trails.checked){trailState='error';labels();}});trailLayer=viewer.imageryLayers.addImageryProvider(provider);trailLayer.alpha=.9;
   }else trailState='off';
   el('trail-legend').hidden=!trails.checked;el('trail-state').hidden=false;labels();viewer.scene.requestRender();
  };
  viewer.scene.renderError.addEventListener(()=>{terrainState='failed';document.body.dataset.terrain='failed';el('retry').hidden=false;labels();});
  let sawTiles=false;
  viewer.scene.globe.tileLoadProgressEvent.addEventListener((pending:number)=>{if(pending)sawTiles=true;else if(sawTiles&&!document.body.dataset.settledMs)document.body.dataset.settledMs=String(Math.round(performance.now()-begun));});
  disposePlanner=(await import('./planner')).setupPlanner(viewer,C,language);
  (el('pilot-views') as HTMLFieldSetElement).disabled=false;quality.disabled=false;trails.disabled=false;started=true;document.body.dataset.terrain=terrainState;document.body.dataset.readyMs=String(Math.round(performance.now()-begun));labels();
 }catch{viewer?.destroy();viewer=undefined;fail();}finally{starting=false;}
}
open.onclick=()=>void start();el('retry').onclick=()=>location.reload();
window.addEventListener('pagehide',()=>{disposePlanner?.();if(viewer&&!viewer.isDestroyed())viewer.destroy();},{once:true});
