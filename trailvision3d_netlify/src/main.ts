import * as Cesium from 'cesium';

Cesium.Ion.defaultAccessToken = import.meta.env.VITE_CESIUM_TOKEN || '';

import 'cesium/Build/Cesium/Widgets/widgets.css';
import route from './route.json';
import './style.css';

type Pt=[number,number,number];
let pts:Pt[]=route as Pt[];
const app=document.querySelector<HTMLDivElement>('#app')!;
app.innerHTML=`<div id="map"></div><div class="top"><div class="logo">▲ TRAILVISION <span>3D</span></div><div class="sub">KARKONOSZE · GPX EXPERIENCE</div></div><section class="panel"><div class="eyebrow">TRASA DEMONSTRACYJNA</div><h1>Karkonosze Ridge</h1><p>Realny ślad GPX · model terenu 3D</p><div class="stats"><div><strong id="km">0.00</strong><small>km / <span id="total">—</span></small></div><div><strong id="alt">—</strong><small>m n.p.m.</small></div><div><strong id="pct">0%</strong><small>postęp</small></div></div><div class="route-controls"><label for="gpxfile">Własna trasa GPX</label><input id="gpxfile" type="file" accept=".gpx,application/gpx+xml,application/xml,text/xml"/><label class="poi-toggle"><input id="showslope" type="checkbox"/> Kolory nachylenia trasy</label><span class="poi-note">Zielony: łagodnie · żółty: umiarkowanie · czerwony: stromo. Dane wysokości GPX mogą być niedokładne.</span></div><div class="profile-heading"><span>PROFIL WYSOKOŚCI · kliknij, aby przejść do miejsca</span><span id="profilepoint">—</span></div><canvas id="profile" height="110" title="Kliknij punkt profilu, aby przesunąć turystę"></canvas><input type="range" id="seek" min="0" max="1000" value="0" aria-label="Postęp trasy"/><div class="actions"><button id="play">▶ Odtwórz</button><button id="reset">↺ Reset</button><button id="drone" class="active">Dron</button><button id="hiker">Turysta</button><button id="overview">Cała trasa</button><button id="freecam">🖱 Wolna kamera</button><button id="follow">◎ Śledź turystę</button></div><div class="layer-controls"><label for="layer">Podkład mapy</label><select id="layer"><option value="satellite">🛰 Satelita</option><option value="map">🗺 Mapa OSM</option></select></div><div class="poi-controls"><label>Oznaczenia 3D</label><label class="poi-toggle"><input id="showpeaks" type="checkbox" checked/> ⛰ Szczyty</label><label class="poi-toggle"><input id="showhuts" type="checkbox" checked/> ⌂ Schroniska</label><label class="poi-toggle"><input id="smartlabels" type="checkbox" checked/> ✨ Inteligentne etykiety</label><span class="poi-note">Samotnia: indywidualna rekonstrukcja 3D na podstawie zdjęć (przybliżona). Inne schroniska: modele poglądowe.</span></div><div class="cinematic-controls"><label for="cinematic">Kamera 2.0</label><select id="cinematic"><option value="cinematic">🎬 Filmowa (płynna)</option><option value="direct">⚡ Bezpośrednia</option></select><label for="smooth">Płynność</label><input id="smooth" type="range" min="1" max="10" value="7" aria-label="Płynność kamery"/><span id="smoothvalue">7/10</span></div><div class="speed-controls"><label for="speed">Prędkość animacji</label><select id="speed" aria-label="Prędkość animacji"><option value="1">×1 — spokojnie</option><option value="2">×2</option><option value="4">×4</option><option value="10">×10</option></select><span id="remaining">Cała trasa: 30 min</span></div><div class="hint" id="message">Wczytywanie terenu…</div></section><div class="credit">Teren: Cesium World Terrain · satelita: Cesium ion · mapa: OpenStreetMap · wymagany internet</div>`;
const el=(id:string)=>document.getElementById(id)!;
const R=6371000,rad=Math.PI/180;
let distances:number[]=[];let total=0;
function recomputeDistances(){distances=[0];for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i];const dlat=(b[1]-a[1])*rad,dlon=(b[0]-a[0])*rad;const h=Math.sin(dlat/2)**2+Math.cos(a[1]*rad)*Math.cos(b[1]*rad)*Math.sin(dlon/2)**2;distances.push(distances[i-1]+2*R*Math.asin(Math.sqrt(h)))}total=distances.at(-1)||1;el('total').textContent=(total/1000).toFixed(2)}
recomputeDistances();
let viewer:Cesium.Viewer;let fraction=0,playing=false,mode:'drone'|'hiker'|'overview'='drone',last=0;let freeCamera=false;let satelliteLayer:Cesium.ImageryLayer;let osmLayer:Cesium.ImageryLayer;
let cinematic=true, smoothness=7;
let cameraTarget:Cesium.Cartesian3|undefined, cameraHeading:number|undefined, cameraPitch:number|undefined, cameraRange:number|undefined;
function clearCameraSmoothing(){cameraTarget=undefined;cameraHeading=undefined;cameraPitch=undefined;cameraRange=undefined;}
function releaseCamera(){freeCamera=true;clearCameraSmoothing();viewer.camera.lookAtTransform(Cesium.Matrix4.IDENTITY);refreshCameraButtons();}
(el('cinematic') as HTMLSelectElement).onchange=e=>{cinematic=(e.target as HTMLSelectElement).value==='cinematic';clearCameraSmoothing();};
(el('smooth') as HTMLInputElement).oninput=e=>{smoothness=Number((e.target as HTMLInputElement).value);el('smoothvalue').textContent=`${smoothness}/10`;};
// 1x = 30 minut na pełną trasę. Wyższe mnożniki skracają czas proporcjonalnie.
const BASE_DURATION_SECONDS=30*60;let playbackSpeed=1;
function updateRemaining(){const seconds=(1-fraction)*BASE_DURATION_SECONDS/playbackSpeed;const mins=Math.ceil(seconds/60);el('remaining').textContent=`Pozostało: ${mins} min · całość: ${Math.round(BASE_DURATION_SECONDS/playbackSpeed/60*10)/10} min`;}
(el('speed') as HTMLSelectElement).onchange=e=>{playbackSpeed=Number((e.target as HTMLSelectElement).value);updateRemaining();};
function sample(f:number):Pt{const d=Math.max(0,Math.min(1,f))*total;let lo=0,hi=distances.length-1;while(lo<hi){const mid=(lo+hi)>>1;if(distances[mid]<d)lo=mid+1;else hi=mid}const i=Math.max(1,lo),a=pts[i-1],b=pts[i],t=Math.max(0,Math.min(1,(d-distances[i-1])/(distances[i]-distances[i-1]||1)));return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]}
function profile(){const canvas=el('profile') as HTMLCanvasElement;const width=canvas.clientWidth||300;const dpr=Math.min(devicePixelRatio||1,2);canvas.width=width*dpr;canvas.height=110*dpr;const c=canvas.getContext('2d')!;c.scale(dpr,dpr);const heights=pts.map(p=>p[2]),min=Math.min(...heights)-40,max=Math.max(...heights)+40;const x=(i:number)=>8+distances[i]/total*(width-16),y=(h:number)=>96-(h-min)/(max-min)*82;c.beginPath();pts.forEach((p,i)=>i?c.lineTo(x(i),y(p[2])):c.moveTo(x(i),y(p[2])));c.strokeStyle='#47e6b1';c.lineWidth=2;c.stroke();const p=sample(fraction);const xx=8+fraction*(width-16);c.beginPath();c.arc(xx,y(p[2]),5,0,Math.PI*2);c.fillStyle='#ffb84d';c.fill();c.fillStyle='#b5ccd0';c.font='10px system-ui';c.fillText(Math.round(max-40)+' m',8,11);c.fillText(Math.round(min+40)+' m',8,107);c.strokeStyle='#ffb84d66';c.lineWidth=1;c.beginPath();c.moveTo(xx,10);c.lineTo(xx,100);c.stroke()}
function focusOnWalker(dt=1/60){
 if(!viewer || mode==='overview' || freeCamera)return;
 const p=sample(fraction);
 // Kierunek patrzenia obliczamy z dalszego odcinka trasy, co wygładza ostre
 // zakręty i eliminuje gwałtowne ruchy przy gęstych punktach GPX.
 const aheadMeters=mode==='hiker'?35:160;
 const fAhead=Math.min(1,fraction+aheadMeters/total);
 const behind=sample(Math.max(0,fraction-(mode==='hiker'?8:25)/total));
 const next=sample(fAhead);
 const lat=p[1]*rad;
 const east=(next[0]-behind[0])*Math.cos(lat),north=next[1]-behind[1];
 const desiredHeading=Math.atan2(east,north);
 const cartographic=Cesium.Cartographic.fromDegrees(p[0],p[1]);
 const terrainHeight=viewer.scene.globe.getHeight(cartographic);
 const ground=terrainHeight!==undefined?terrainHeight:p[2];
 const desiredTarget=Cesium.Cartesian3.fromDegrees(p[0],p[1],ground+(mode==='hiker'?2.3:35));
 const desiredPitch=Cesium.Math.toRadians(mode==='hiker'?-8:-32);
 const desiredRange=mode==='hiker'?32:430;
 // Regulacja 1..10: wyższa wartość oznacza spokojniejsze przejścia.
 // Filtr zależy od dt, więc działa podobnie na ekranach 30/60/120 Hz.
 const response=cinematic?(3.5-(smoothness-1)*0.32):100;
 const alpha=1-Math.exp(-response*Math.min(Math.max(dt,0),0.1));
 if(!cameraTarget || cameraHeading===undefined || cameraPitch===undefined || cameraRange===undefined){
   cameraTarget=Cesium.Cartesian3.clone(desiredTarget);
   cameraHeading=desiredHeading;cameraPitch=desiredPitch;cameraRange=desiredRange;
 }else{
   cameraTarget=Cesium.Cartesian3.lerp(cameraTarget,desiredTarget,alpha,cameraTarget);
   // Interpolacja kąta po najkrótszym łuku, również przy przejściu 359° -> 0°.
   const diff=Math.atan2(Math.sin(desiredHeading-cameraHeading),Math.cos(desiredHeading-cameraHeading));
   cameraHeading+=diff*alpha;
   cameraPitch+=(desiredPitch-cameraPitch)*alpha;
   cameraRange+=(desiredRange-cameraRange)*alpha;
 }
 viewer.camera.lookAt(cameraTarget,new Cesium.HeadingPitchRange(cameraHeading,cameraPitch,cameraRange));
}
function update(){
 const p=sample(fraction);
 el('km').textContent=(fraction*total/1000).toFixed(2);
 el('alt').textContent=Math.round(p[2]).toString();
 el('pct').textContent=Math.round(fraction*100)+'%';el('profilepoint').textContent=`${(fraction*total/1000).toFixed(1)} km · ${Math.round(p[2])} m`;
 (el('seek') as HTMLInputElement).value=String(Math.round(fraction*1000));
 profile();updateRemaining();
 if(!viewer)return;
 walker.position=Cesium.Cartesian3.fromDegrees(p[0],p[1]);
 if(!playing)focusOnWalker();
}
// Mountain Explorer 3.1: geographically anchored labels, with terrain clamping.
type Poi={name:string;type:'peak'|'hut';lat:number;lon:number;height:number};
const places:Poi[]=[
 {name:'Śnieżka',type:'peak',lat:50.735998,lon:15.739546,height:1603},
 {name:'Szrenica',type:'peak',lat:50.791479,lon:15.514064,height:1362},
 {name:'Śnieżne Kotły',type:'peak',lat:50.779080,lon:15.557242,height:1490},
 {name:'Wielki Szyszak',type:'peak',lat:50.777050,lon:15.568858,height:1509},
 {name:'Dom Śląski',type:'hut',lat:50.7395833,lon:15.7289722,height:1400},
 {name:'Samotnia',type:'hut',lat:50.749056,lon:15.702583,height:1195},
 {name:'Strzecha Akademicka',type:'hut',lat:50.7508,lon:15.70836,height:1258},
 {name:'Schronisko na Szrenicy',type:'hut',lat:50.792111,lon:15.514306,height:1362},
 {name:'Hala Szrenicka',type:'hut',lat:50.7939806,lon:15.5010056,height:1195},
 {name:'Pod Łabskim Szczytem',type:'hut',lat:50.788343,lon:15.536461,height:1168}
];
// 3.2: Inteligentne etykiety + uproszczone bryły schronisk 3D.
// Modele są poglądowe; nie przedstawiają dokładnej architektury obiektów.
type PoiDisplay={place:Poi;entity:Cesium.Entity;model?:Cesium.Entity};
const poiEntities:PoiDisplay[]=[];
function addPlaces(){
 for(const place of places){
  const peak=place.type==='peak';
  const entity=viewer.entities.add({
   name:place.name,
   position:Cesium.Cartesian3.fromDegrees(place.lon,place.lat),
   point:{pixelSize:peak?10:6,color:peak?Cesium.Color.fromCssColorString('#ffc36b'):Cesium.Color.fromCssColorString('#69e4bd'),outlineColor:Cesium.Color.fromCssColorString('#12222c'),outlineWidth:2,heightReference:Cesium.HeightReference.CLAMP_TO_GROUND,disableDepthTestDistance:3000},
   label:{text:`${peak?'▲':'⌂'} ${place.name} · ${place.height} m`,font:'bold 14px system-ui',fillColor:Cesium.Color.WHITE,showBackground:true,backgroundColor:Cesium.Color.fromBytes(12,25,36,205),backgroundPadding:new Cesium.Cartesian2(9,6),style:Cesium.LabelStyle.FILL,pixelOffset:new Cesium.Cartesian2(0,-28),verticalOrigin:Cesium.VerticalOrigin.BOTTOM,heightReference:Cesium.HeightReference.CLAMP_TO_GROUND,disableDepthTestDistance:3000}
  });
  let model:Cesium.Entity|undefined;
  if(!peak){
   model=viewer.entities.add({
    name:place.name,
    position:Cesium.Cartesian3.fromDegrees(place.lon,place.lat),
    // Samotnia: oddzielna, pionowa bryła Z-up w glTF, skala w metrach.
    // Korekta azymutu w stopniach, gdy porównamy obrys z satelitą.
    ...(place.name==='Samotnia'?{orientation:Cesium.Transforms.headingPitchRollQuaternion(Cesium.Cartesian3.fromDegrees(place.lon,place.lat),new Cesium.HeadingPitchRoll(Cesium.Math.toRadians(0),0,0))}:{}),
    model:{uri:place.name==='Samotnia'?'/models/samotnia.glb':'/models/mountain-hut.glb',scale:place.name==='Samotnia'?1:1.3,minimumPixelSize:0,maximumScale:5,heightReference:Cesium.HeightReference.CLAMP_TO_GROUND,shadows:Cesium.ShadowMode.ENABLED}
   });
  }
  poiEntities.push({place,entity,model});
 }
 const handler=new Cesium.ScreenSpaceEventHandler(viewer.scene.canvas);
 handler.setInputAction((event:{position:Cesium.Cartesian2})=>{
  const picked=viewer.scene.pick(event.position);
  const found=poiEntities.find(x=>x.entity===picked?.id||x.model===picked?.id);
  if(found){const p=found.place;el('message').textContent=`${p.type==='peak'?'⛰ Szczyt':'⌂ Schronisko'}: ${p.name} · ${p.height} m n.p.m. (wysokość orientacyjna; Samotnia jest rekonstrukcją przybliżoną)`;}
 },Cesium.ScreenSpaceEventType.LEFT_CLICK);
 // Ograniczamy aktualizacje dla wydajności na telefonach.
 let lastLabels=0;
 viewer.scene.preRender.addEventListener(()=>{
  const now=performance.now();if(now-lastLabels<500)return;lastLabels=now;
  refreshPlaces();
 });
 refreshPlaces();
}
function refreshPlaces(){
 if(!viewer)return;
 const peaksOn=(el('showpeaks') as HTMLInputElement).checked;
 const hutsOn=(el('showhuts') as HTMLInputElement).checked;
 const smart=(el('smartlabels') as HTMLInputElement).checked;
 const camera=viewer.camera.positionWC;
 const active=poiEntities.filter(x=>x.place.type==='peak'?peaksOn:hutsOn);
 const scored=active.map(x=>{
  const p=x.place;
  const world=Cesium.Cartesian3.fromDegrees(p.lon,p.lat,p.height);
  const distance=Cesium.Cartesian3.distance(camera,world);
  // Szczyty widoczne nieco dalej; schroniska priorytetowo bliżej kamery.
  const maxDistance=p.type==='peak'?16000:11000;
  return {item:x,distance,eligible:distance<maxDistance};
 }).filter(x=>x.eligible).sort((a,b)=>a.distance-b.distance);
 const chosen=new Set((smart?scored.slice(0,4):scored).map(x=>x.item));
 for(const item of poiEntities){
  const enabled=item.place.type==='peak'?peaksOn:hutsOn;
  item.entity.show=enabled;
  if(item.entity.label)item.entity.label.show=enabled && (!smart||chosen.has(item));
  if(item.entity.point)item.entity.point.show=enabled && (item.place.type==='peak'||!item.model);
  if(item.model)item.model.show=enabled;
 }
}
for(const id of ['showpeaks','showhuts','smartlabels'])el(id).addEventListener('change',refreshPlaces);

let walker:Cesium.Entity;
let routeSegments:Cesium.Entity[]=[];let startMarker:Cesium.Entity,finishMarker:Cesium.Entity;
function drawRoute(){if(!viewer)return;routeSegments.forEach(e=>viewer.entities.remove(e));routeSegments=[];
 const slope=(el('showslope') as HTMLInputElement).checked;
 if(!slope){routeSegments.push(viewer.entities.add({name:'Trasa GPX',polyline:{positions:pts.map(p=>Cesium.Cartesian3.fromDegrees(p[0],p[1])),width:7,material:Cesium.Color.fromCssColorString('#ff9f1c'),clampToGround:true}}));return;}
 // Uśredniamy nachylenie na ok. 150-metrowych odcinkach, aby nie wzmacniać szumu GPS.
 let begin=0;while(begin<pts.length-1){let end=begin+1;while(end<pts.length-1&&distances[end]-distances[begin]<150)end++;
 const grade=Math.abs(pts[end][2]-pts[begin][2])/Math.max(1,distances[end]-distances[begin]);
 const color=grade>=.16?'#f25b50':grade>=.07?'#ffcf57':'#55d69e';
 routeSegments.push(viewer.entities.add({name:`Nachylenie ${(grade*100).toFixed(1)}%`,polyline:{positions:pts.slice(begin,end+1).map(p=>Cesium.Cartesian3.fromDegrees(p[0],p[1])),width:7,material:Cesium.Color.fromCssColorString(color),clampToGround:true}}));begin=end;}
}
el('showslope').addEventListener('change',drawRoute);
(el('gpxfile') as HTMLInputElement).addEventListener('change',async e=>{const file=(e.target as HTMLInputElement).files?.[0];if(!file)return;
 try{if(file.size>12_000_000)throw Error('Plik GPX jest za duży (maksymalnie 12 MB).');
 const xml=new DOMParser().parseFromString(await file.text(),'application/xml');if(xml.querySelector('parsererror'))throw Error('Niepoprawny format XML.');
 const nodes=[...xml.getElementsByTagName('trkpt')];const source=nodes.length?nodes:[...xml.getElementsByTagName('rtept')];
 const next:Pt[]=source.map(n=>{const lon=Number(n.getAttribute('lon')),lat=Number(n.getAttribute('lat'));const ele=n.getElementsByTagName('ele')[0];return [lon,lat,ele?Number(ele.textContent):NaN] as Pt}).filter(p=>Number.isFinite(p[0])&&Number.isFinite(p[1])&&Math.abs(p[1])<=90&&Math.abs(p[0])<=180);
 if(next.length<2)throw Error('Nie znaleziono poprawnych punktów trasy.');
 if(next.length>12000)throw Error('Zbyt wiele punktów GPX (maksymalnie 12 000).');
 // Brak wysokości: próbujemy użyć przybliżenia; dane wysokościowe są niezbędne dla profilu.
 let lastHeight=next.find(p=>Number.isFinite(p[2]))?.[2]??0;for(const p of next){if(!Number.isFinite(p[2]))p[2]=lastHeight;else lastHeight=p[2];}
 pts=next;recomputeDistances();fraction=0;playing=false;el('play').textContent='▶ Odtwórz';clearCameraSmoothing();
 if(viewer){drawRoute();startMarker.position=Cesium.Cartesian3.fromDegrees(pts[0][0],pts[0][1]);const finish=pts[pts.length-1];finishMarker.position=Cesium.Cartesian3.fromDegrees(finish[0],finish[1]);showOverview(1.2)}
 update();el('message').textContent=`Wczytano ${file.name}: ${next.length} punktów, ${(total/1000).toFixed(1)} km.`;
 }catch(err){el('message').textContent='Błąd importu GPX: '+String(err)}
});
function showOverview(duration=1.5){
 if(!viewer)return;
 clearCameraSmoothing();
 viewer.camera.lookAtTransform(Cesium.Matrix4.IDENTITY);
 const sphere=Cesium.BoundingSphere.fromPoints(pts.filter((_,i)=>i%8===0).map(p=>Cesium.Cartesian3.fromDegrees(p[0],p[1],p[2])));
 viewer.camera.flyToBoundingSphere(sphere,{duration,offset:new Cesium.HeadingPitchRange(Cesium.Math.toRadians(0),Cesium.Math.toRadians(-70),43000)});
}
async function start(){try{
 const terrain=await Cesium.createWorldTerrainAsync();
 viewer=new Cesium.Viewer('map',{terrainProvider:terrain,baseLayerPicker:false,animation:false,timeline:false,fullscreenButton:false,geocoder:false,homeButton:false,sceneModePicker:false,navigationHelpButton:false,infoBox:false,selectionIndicator:false,baseLayer:false});
 // Satelita jest ładowany z Cesium ion, a OSM pozostaje opcjonalną warstwą.
 satelliteLayer=Cesium.ImageryLayer.fromWorldImagery({style:Cesium.IonWorldImageryStyle.AERIAL});
 osmLayer=new Cesium.ImageryLayer(new Cesium.OpenStreetMapImageryProvider({url:'https://tile.openstreetmap.org/'}));
 viewer.imageryLayers.add(satelliteLayer);viewer.imageryLayers.add(osmLayer);osmLayer.show=false;
 const ctrl=viewer.scene.screenSpaceCameraController;ctrl.enableRotate=true;ctrl.enableTilt=true;ctrl.enableZoom=true;ctrl.enableLook=true;ctrl.enableInputs=true;
 // Ruch myszą przełącza na kamerę ręczną, aby animacja nie resetowała kąta.
 const canvas=viewer.scene.canvas;canvas.addEventListener('pointerdown',()=>{if(!freeCamera)releaseCamera();}, {passive:true});
 canvas.addEventListener('wheel',()=>{if(!freeCamera)releaseCamera();}, {passive:true});
 viewer.scene.globe.depthTestAgainstTerrain=false;
 // A ground-clamped line follows the actual Cesium DEM; GPX elevation values
 // are not used to place the polyline, since GPS and terrain heights can differ.
 drawRoute();
 startMarker=viewer.entities.add({name:'Start',position:Cesium.Cartesian3.fromDegrees(pts[0][0],pts[0][1]),point:{pixelSize:14,color:Cesium.Color.LIME,outlineColor:Cesium.Color.WHITE,outlineWidth:3,heightReference:Cesium.HeightReference.CLAMP_TO_GROUND,disableDepthTestDistance:Number.POSITIVE_INFINITY}});
 const finish=pts[pts.length-1];
 finishMarker=viewer.entities.add({name:'Meta',position:Cesium.Cartesian3.fromDegrees(finish[0],finish[1]),point:{pixelSize:14,color:Cesium.Color.ORANGERED,outlineColor:Cesium.Color.WHITE,outlineWidth:3,heightReference:Cesium.HeightReference.CLAMP_TO_GROUND,disableDepthTestDistance:Number.POSITIVE_INFINITY}});
 addPlaces();
 walker=viewer.entities.add({name:'Turysta',position:Cesium.Cartesian3.fromDegrees(pts[0][0],pts[0][1]),point:{pixelSize:19,color:Cesium.Color.CYAN,outlineColor:Cesium.Color.WHITE,outlineWidth:4,heightReference:Cesium.HeightReference.CLAMP_TO_GROUND,disableDepthTestDistance:Number.POSITIVE_INFINITY}});
 // Initially display the full route. Playback switches to the following camera.
 mode='overview';for(const n of ['drone','hiker','overview'])el(n).classList.toggle('active',n==='overview');
 showOverview(2);
 el('message').textContent='Satelita 3D gotowy. Przeciągnij myszą, aby przejąć kamerę. Kliknij Śledź turystę, aby wrócić do animacji.';
 update();
 }catch(err){el('message').textContent='Nie udało się pobrać terenu 3D. Sprawdź połączenie internetowe i konfigurację Cesium ion. '+String(err)}}
function refreshCameraButtons(){el('freecam').classList.toggle('active',freeCamera);el('follow').classList.toggle('active',!freeCamera&&mode!=='overview');}
(el('layer') as HTMLSelectElement).onchange=e=>{const sat=(e.target as HTMLSelectElement).value==='satellite';if(satelliteLayer)satelliteLayer.show=sat;if(osmLayer)osmLayer.show=!sat;};
el('freecam').onclick=()=>{if(!viewer)return;releaseCamera();el('message').textContent='Kamera ręczna: lewy przycisk myszy — obrót, środkowy / Ctrl + przeciąganie — nachylenie, kółko — zoom.'};
el('follow').onclick=()=>{if(!viewer)return;freeCamera=false;clearCameraSmoothing();if(mode==='overview')mode='drone';for(const n of ['drone','hiker','overview'])el(n).classList.toggle('active',n===mode);refreshCameraButtons();focusOnWalker();el('message').textContent='Kamera automatycznie śledzi turystę. Porusz myszą na mapie, by przejąć sterowanie.'};
el('play').onclick=()=>{if(mode==='overview'&&!freeCamera){mode='drone';for(const n of ['drone','hiker','overview'])el(n).classList.toggle('active',n==='drone')}refreshCameraButtons();if(fraction>=1){fraction=0;clearCameraSmoothing();}playing=!playing;el('play').textContent=playing?'Ⅱ Pauza':'▶ Odtwórz'};
el('reset').onclick=()=>{playing=false;fraction=0;clearCameraSmoothing();el('play').textContent='▶ Odtwórz';update()};
(el('profile') as HTMLCanvasElement).addEventListener('pointerdown',(e)=>{const canvas=el('profile') as HTMLCanvasElement;const r=canvas.getBoundingClientRect();fraction=Math.max(0,Math.min(1,(e.clientX-r.left-8)/Math.max(1,r.width-16)));playing=false;el('play').textContent='▶ Odtwórz';clearCameraSmoothing();if(mode==='overview'){mode='drone';for(const n of ['drone','hiker','overview'])el(n).classList.toggle('active',n==='drone')}freeCamera=false;refreshCameraButtons();update();el('message').textContent='Przeniesiono do wybranego miejsca na profilu wysokości.'});
(el('seek') as HTMLInputElement).oninput=(e)=>{fraction=Number((e.target as HTMLInputElement).value)/1000;clearCameraSmoothing();playing=false;el('play').textContent='▶ Odtwórz';update()};
for(const m of ['drone','hiker','overview'] as const){el(m).onclick=()=>{mode=m;for(const n of ['drone','hiker','overview'])el(n).classList.toggle('active',n===m);freeCamera=false;clearCameraSmoothing();refreshCameraButtons();if(m==='overview')showOverview(1.3);else update()}};
function frame(now:number){const dt=Math.min(.1,(now-last)/1000||0);last=now;if(playing){fraction=Math.min(1,fraction+dt*playbackSpeed/BASE_DURATION_SECONDS);if(fraction>=1){playing=false;el('play').textContent='▶ Odtwórz'}update();if(!freeCamera && mode!=='overview')focusOnWalker(dt)}requestAnimationFrame(frame)}
window.addEventListener('resize',profile);profile();updateRemaining();requestAnimationFrame(frame);start();
