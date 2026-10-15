import * as Cesium from 'cesium';

Cesium.Ion.defaultAccessToken = import.meta.env.VITE_CESIUM_TOKEN || '';

import 'cesium/Build/Cesium/Widgets/widgets.css';
import route from './route.json';
import './style.css';

type Pt=[number,number,number];
let pts:Pt[]=route as Pt[];
const app=document.querySelector<HTMLDivElement>('#app')!;
app.innerHTML=`<div id="map"></div><button id="panel-toggle" type="button" aria-expanded="true">Ukryj panel</button><div class="top"><div class="logo">▲ TRAILVISION <span>3D</span></div><div class="sub">KARKONOSZE · GPX EXPERIENCE</div></div><section class="panel"><div class="eyebrow">TRASA DEMONSTRACYJNA</div><h1>Karkonosze Ridge</h1><p>Realny ślad GPX · model terenu 3D</p><div class="stats"><div><strong id="km">0.00</strong><small>km / <span id="total">—</span></small></div><div><strong id="alt">—</strong><small>m n.p.m.</small></div><div><strong id="pct">0%</strong><small>postęp</small></div></div><div class="route-controls"><label for="gpxfile">Własna trasa GPX</label><input id="gpxfile" type="file" accept=".gpx,application/gpx+xml,application/xml,text/xml"/><label class="poi-toggle"><input id="showslope" type="checkbox"/> Kolory nachylenia trasy</label><span class="poi-note">Zielony: łagodnie · żółty: umiarkowanie · czerwony: stromo. Dane wysokości GPX mogą być niedokładne.</span></div><div class="profile-heading"><span>PROFIL WYSOKOŚCI · kliknij, aby przejść do miejsca</span><span id="profilepoint">—</span></div><canvas id="profile" height="110" title="Kliknij punkt profilu, aby przesunąć turystę"></canvas><input type="range" id="seek" min="0" max="1000" value="0" aria-label="Postęp trasy"/><div class="actions"><button id="play">▶ Odtwórz</button><button id="reset">↺ Reset</button><button id="drone" class="active">Dron</button><button id="hiker">Turysta</button><button id="overview">Cała trasa</button><button id="freecam">🖱 Wolna kamera</button><button id="follow">◎ Śledź turystę</button></div><div class="layer-controls"><label for="layer">Podkład mapy</label><select id="layer"><option value="hybrid">🛰 Hybryda OSM + Satelita</option><option value="satellite">🛰 Satelita</option><option value="map">🗺 Mapa OSM</option></select></div><div class="terrain-controls"><label>Warstwy terenowe · niezależne</label><label class="poi-toggle"><input id="terrain-slope" type="checkbox"/> 🌡 Nachylenie zboczy</label><label class="poi-toggle"><input id="terrain-contours" type="checkbox"/> ≋ Poziomice (20 m)</label><label class="poi-toggle"><input id="terrain-aspect" type="checkbox"/> 🧭 Ekspozycja zboczy</label><label class="poi-toggle"><input id="osm-surface" type="checkbox"/> 🪨 Typ nawierzchni</label><label class="poi-toggle"><input id="osm-trails" type="checkbox" checked/> 🥾 Oznaczenia szlaków</label><label class="poi-toggle"><input id="osm-viewpoints" type="checkbox"/> 👁 Punkty widokowe</label><span class="poi-note" id="terrain-status">Nachylenie i ekspozycja wymagają normalnych terenu. Kolory szlaków według OSM.</span></div><div class="poi-controls"><label>Oznaczenia 3D</label><label class="poi-toggle"><input id="showpeaks" type="checkbox" checked/> ⛰ Szczyty</label><label class="poi-toggle"><input id="showhuts" type="checkbox" checked/> ⌂ Schroniska i budowle</label><label class="poi-toggle"><input id="showlifts" type="checkbox" checked/> 🚡 Wyciągi i koleje</label><label class="poi-toggle"><input id="osm-rocks" type="checkbox" checked/> 🪨 Skały i formacje</label><label class="poi-toggle"><input id="osm-towns" type="checkbox" checked/> 🏘 Miejscowości</label><label class="poi-toggle"><input id="osm-nature" type="checkbox" checked/> 🌲 Przyroda i obiekty szlakowe</label><label class="poi-toggle"><input id="smartlabels" type="checkbox" checked/> ✨ Inteligentne etykiety</label><div class="poi-note" id="osm-poi-status" role="status">Lokalny katalog OSM: wczytywanie…</div><button id="osm-retry" type="button" style="width:100%;margin-top:6px">↻ Ponów odczyt lokalnego katalogu</button><span class="poi-note">Budynki 3D są uproszczonymi wizualizacjami, nie fotorealistycznymi skanami. Modele blisko kamery, etykiety dalej.</span></div><div class="cinematic-controls"><label for="cinematic">Kamera 2.0</label><select id="cinematic"><option value="cinematic">🎬 Filmowa (płynna)</option><option value="direct">⚡ Bezpośrednia</option></select><label for="smooth">Płynność</label><input id="smooth" type="range" min="1" max="10" value="7" aria-label="Płynność kamery"/><span id="smoothvalue">7/10</span></div><div class="speed-controls"><label for="speed">Prędkość animacji</label><select id="speed" aria-label="Prędkość animacji"><option value="1">×1 — spokojnie</option><option value="2">×2</option><option value="4">×4</option><option value="10">×10</option></select><span id="remaining">Cała trasa: 30 min</span></div><div class="hint" id="message">Wczytywanie terenu…</div></section><div class="credit">Cesium · satelita: Cesium ion / Esri · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors · ODbL</a> · wymagany internet dla podkładów</div>`;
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
type Poi={name:string;type:'peak'|'hut'|'landmark';lat:number;lon:number;height:number};
const places:Poi[]=[
 {name:'Śnieżka',type:'peak',lat:50.735998,lon:15.739546,height:1603},
 {name:'Szrenica',type:'peak',lat:50.791479,lon:15.514064,height:1362},
 {name:'Śnieżne Kotły',type:'peak',lat:50.779080,lon:15.557242,height:1490},
 {name:'Wielki Szyszak',type:'peak',lat:50.777050,lon:15.568858,height:1509},
 {name:'Obserwatorium na Śnieżce',type:'landmark',lat:50.735998,lon:15.739546,height:1603},
 {name:'Stacja nad Śnieżnymi Kotłami',type:'landmark',lat:50.779080,lon:15.557242,height:1490},
 {name:'Dom Śląski',type:'hut',lat:50.7395833,lon:15.7289722,height:1400},
 {name:'Samotnia',type:'hut',lat:50.749056,lon:15.702583,height:1195},
 {name:'Strzecha Akademicka',type:'hut',lat:50.7508,lon:15.70836,height:1258},
 {name:'Schronisko na Szrenicy',type:'hut',lat:50.792111,lon:15.514306,height:1362},
 {name:'Hala Szrenicka',type:'hut',lat:50.7939806,lon:15.5010056,height:1195},
 {name:'Pod Łabskim Szczytem',type:'hut',lat:50.788343,lon:15.536461,height:1168},
 {name:"Luční bouda",type:'hut',lat:50.7345,lon:15.6966,height:1420},
 {name:"Labská bouda",type:'hut',lat:50.7702,lon:15.5462,height:1320},
 {name:"Jelenka",type:'hut',lat:50.7419,lon:15.7778,height:0},
 {name:"Vosecká bouda",type:'hut',lat:50.783,lon:15.511,height:0},
 {name:"Výrovka",type:'hut',lat:50.7154,lon:15.6803,height:0},
 {name:"Dvoračky",type:'hut',lat:50.7474,lon:15.5122,height:0},
 {name:"Bouda Bílé Labe",type:'hut',lat:50.741,lon:15.6475,height:0},
 {name:"Chalupa Na Rozcestí",type:'hut',lat:50.7057,lon:15.6749,height:0},
 {name:"Brádlerovy boudy",type:'hut',lat:50.7677,lon:15.5851,height:0},
 {name:"Medvědí bouda",type:'hut',lat:50.7606,lon:15.5873,height:0},
 {name:"Richtrovy Boudy",type:'hut',lat:50.7097,lon:15.6994,height:0},
 {name:"Bouda Růžohorky",type:'hut',lat:50.7104,lon:15.7501,height:0},
 {name:"Nová Klínovka",type:'hut',lat:50.7085,lon:15.6584,height:0},
 {name:"Lesní bouda",type:'hut',lat:50.6771,lon:15.7092,height:0},
 {name:"Lyžařská bouda",type:'hut',lat:50.6839,lon:15.7009,height:0},
 {name:"Bouda Na Lučinách",type:'hut',lat:50.6714,lon:15.7284,height:1100},
 {name:"Patejdlova bouda",type:'hut',lat:50.7543,lon:15.5915,height:0},
 {name:"Sedmidolí",type:'hut',lat:50.7612,lon:15.6011,height:0},
 {name:"Chata na Pláni",type:'hut',lat:50.703,lon:15.625,height:0},
 {name:"Novomísečná bouda",type:'hut',lat:50.7363,lon:15.5709,height:0},
];
// 3.2: Inteligentne etykiety + uproszczone bryły schronisk 3D.
// Modele są poglądowe; nie przedstawiają dokładnej architektury obiektów.
const hutModelPaths:Record<string,string>={"Dom Śląski": "/models/hut-01.glb", "Strzecha Akademicka": "/models/hut-02.glb", "Schronisko na Szrenicy": "/models/hut-03.glb", "Hala Szrenicka": "/models/hut-04.glb", "Pod Łabskim Szczytem": "/models/hut-05.glb", "Luční bouda": "/models/hut-06.glb", "Labská bouda": "/models/hut-07.glb", "Jelenka": "/models/hut-08.glb", "Vosecká bouda": "/models/hut-09.glb", "Výrovka": "/models/hut-10.glb", "Dvoračky": "/models/hut-11.glb", "Bouda Bílé Labe": "/models/hut-12.glb", "Chalupa Na Rozcestí": "/models/hut-13.glb", "Brádlerovy boudy": "/models/hut-14.glb", "Medvědí bouda": "/models/hut-15.glb", "Richtrovy Boudy": "/models/hut-16.glb", "Bouda Růžohorky": "/models/hut-17.glb", "Nová Klínovka": "/models/hut-18.glb", "Lesní bouda": "/models/hut-19.glb", "Lyžařská bouda": "/models/hut-20.glb", "Bouda Na Lučinách": "/models/hut-21.glb", "Patejdlova bouda": "/models/hut-22.glb", "Sedmidolí": "/models/hut-23.glb", "Chata na Pláni": "/models/hut-24.glb", "Novomísečná bouda": "/models/hut-25.glb"};
type PoiDisplay={place:Poi;entity:Cesium.Entity;model?:Cesium.Entity};
const poiEntities:PoiDisplay[]=[];
const osmPoiEntities:Cesium.Entity[]=[];
let osmPoiLoaded=false;
let osmPoiLoading=false;
// Dodatkowe obiekty z OSM: schroniska, hotele górskie i koleje linowe.
// Nie przypisujemy niezweryfikowanych współrzędnych ręcznie.
async function loadOsmPoiLabels(){
 if(osmPoiLoaded||osmPoiLoading)return;
 osmPoiLoading=true;

 try{
  const data={elements:await loadLocalOsm('huts')};
  const seen=new Set<string>();
  for(const f of data.elements||[]){
   const t=f.tags||{};
   const name=String(t['name:pl']||t.name||t['name:cs']||'').trim();
   if(!name)continue;
   const lon=f.lon??f.center?.lon,lat=f.lat??f.center?.lat;
   if(!Number.isFinite(lon)||!Number.isFinite(lat))continue;
   const lift=Boolean(t.aerialway);
   const key=`${name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')}:${Math.round(lat*1000)}:${Math.round(lon*1000)}`;
   if(seen.has(key))continue;
   seen.add(key);
   // Nie dubluj ręcznie umieszczonych etykiet schronisk.
   if(!lift&&places.some(p=>p.type!=='peak'&&
     (p.name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')===name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,''))
     &&Math.abs(p.lat-lat)<.004&&Math.abs(p.lon-lon)<.004))continue;
   const e=viewer.entities.add({
    name:(lift?'Wyciąg / kolej: ':'Schronisko / obiekt: ')+name,
    position:Cesium.Cartesian3.fromDegrees(lon,lat),
    point:{pixelSize:6,color:Cesium.Color.fromCssColorString(lift?'#79c8ff':'#69e4bd'),outlineColor:Cesium.Color.BLACK,outlineWidth:1,heightReference:Cesium.HeightReference.CLAMP_TO_GROUND},
    label:{text:(lift?'🚡 ':'⌂ ')+name,font:'bold 13px system-ui',fillColor:Cesium.Color.WHITE,showBackground:true,backgroundColor:Cesium.Color.fromBytes(12,25,36,210),backgroundPadding:new Cesium.Cartesian2(7,5),pixelOffset:new Cesium.Cartesian2(0,-22),verticalOrigin:Cesium.VerticalOrigin.BOTTOM,heightReference:Cesium.HeightReference.CLAMP_TO_GROUND,disableDepthTestDistance:3000}
   });
   (e as any)._trailvisionLift=lift;
   osmPoiEntities.push(e);
  }
  osmPoiLoaded=true;
  refreshPlaces();
 }catch(err){console.warn('Etykiety OSM: brak połączenia',err);}
 finally{osmPoiLoading=false;}
}

// Dodatkowe POI są oznaczeniami, a nie modelami skał czy zabudowy.
// Współrzędne i nazwy pochodzą z OSM, bez zgadywania położenia.
type ExtendedPoiCategory='rocks'|'towns'|'nature';
const extendedPoiEntities:{entity:Cesium.Entity;category:ExtendedPoiCategory}[]=[];
let extendedPoiLoading=false;
const extendedPoiReady=new Set<ExtendedPoiCategory>();
const localOsmRequests=new Map<string,Promise<any[]>>();
function loadLocalOsm(category:string):Promise<any[]>{
 let pending=localOsmRequests.get(category);
 if(!pending){
  pending=fetch(`/data/${category}.json`).then(async response=>{
   if(!response.ok)throw Error(`Brak lokalnych danych ${category}: ${response.status}`);
   const data=await response.json();
   if(!Array.isArray(data.elements))throw Error('Nieprawidłowy katalog OSM');
   return data.elements;
  }).catch(error=>{localOsmRequests.delete(category);throw error;});
  localOsmRequests.set(category,pending);
 }
 return pending;
}
function overlaysEnabled(){return (el('layer') as HTMLSelectElement).value!=='satellite';}
function addExtendedPoi(category:ExtendedPoiCategory,features:any[]){
 const seen=new Set<string>();
 const namedLocations:{name:string;lat:number;lon:number}[]=[];
 for(const feature of features){
  const t=feature.tags||{};
  const name=String(t['name:pl']||t.name||t['name:cs']||'').trim();
  const lat=feature.lat??feature.center?.lat,lon=feature.lon??feature.center?.lon;
  if(!name||!Number.isFinite(lat)||!Number.isFinite(lon))continue;
  const key=`${feature.type}:${feature.id}`;
  if(seen.has(key)||namedLocations.some(p=>p.name===name.toLocaleLowerCase()&&Math.abs(p.lat-lat)<.0018&&Math.abs(p.lon-lon)<.0028))continue;seen.add(key);
  namedLocations.push({name:name.toLocaleLowerCase(),lat,lon});
  const symbol=category==='rocks'?'◆':category==='towns'?'⌂':'✦';
  const color=category==='rocks'?'#e8d6a5':category==='towns'?'#f9f9ff':'#a8f0bf';
  const entity=viewer.entities.add({
   name,
   position:Cesium.Cartesian3.fromDegrees(lon,lat),
   point:{pixelSize:5,color:Cesium.Color.fromCssColorString(color),outlineColor:Cesium.Color.BLACK,outlineWidth:1,heightReference:Cesium.HeightReference.CLAMP_TO_GROUND},
   label:{text:symbol+' '+name,font:'bold 12px system-ui',fillColor:Cesium.Color.fromCssColorString(color),showBackground:true,backgroundColor:Cesium.Color.fromBytes(12,25,36,200),backgroundPadding:new Cesium.Cartesian2(6,4),pixelOffset:new Cesium.Cartesian2(0,-19),verticalOrigin:Cesium.VerticalOrigin.BOTTOM,heightReference:Cesium.HeightReference.CLAMP_TO_GROUND,disableDepthTestDistance:3000}
  });
  extendedPoiEntities.push({entity,category});
 }
}
async function loadExtendedPoi(){
 if(extendedPoiLoading)return;
 extendedPoiLoading=true;
 const status=el('osm-poi-status');
 const failed:ExtendedPoiCategory[]=[];
 const labels:Record<ExtendedPoiCategory,string>={rocks:'skały',towns:'miejscowości',nature:'przyroda i atrakcje'};
 try{
  for(const category of ['rocks','towns','nature'] as ExtendedPoiCategory[]){
   if(extendedPoiReady.has(category))continue;
   status.textContent=`OSM: pobieranie — ${labels[category]}…`;
   let features:any[];
   try{features=await loadLocalOsm(category);}
   catch(err){console.warn('Nie odczytano',category,err);failed.push(category);continue;}
   addExtendedPoi(category,features);
   extendedPoiReady.add(category);
   refreshPlaces();
  }
  const counts=(['rocks','towns','nature'] as ExtendedPoiCategory[]).map(c=>`${labels[c]}: ${extendedPoiEntities.filter(x=>x.category===c).length}`).join(' · ');
  status.textContent=failed.length?`OSM: ${counts}. Nie pobrano: ${failed.map(x=>labels[x]).join(', ')}. Kliknij „Ponów”.`:`Lokalny OSM · ${counts}`;
 }finally{extendedPoiLoading=false;}
}
el('osm-retry').addEventListener('click',()=>{void loadExtendedPoi();});

function addPlaces(){
 for(const place of places){
  const peak=place.type==='peak';
  const entity=viewer.entities.add({
   name:place.name,
   position:Cesium.Cartesian3.fromDegrees(place.lon,place.lat),
   point:{pixelSize:peak?10:6,color:peak?Cesium.Color.fromCssColorString('#ffc36b'):Cesium.Color.fromCssColorString('#69e4bd'),outlineColor:Cesium.Color.fromCssColorString('#12222c'),outlineWidth:2,heightReference:Cesium.HeightReference.CLAMP_TO_GROUND,disableDepthTestDistance:3000},
   label:{text:`${peak?'▲':'⌂'} ${place.name} · ${place.height?place.height+' m':'Karkonosze'}`,font:'bold 14px system-ui',fillColor:Cesium.Color.WHITE,showBackground:true,backgroundColor:Cesium.Color.fromBytes(12,25,36,205),backgroundPadding:new Cesium.Cartesian2(9,6),style:Cesium.LabelStyle.FILL,pixelOffset:new Cesium.Cartesian2(0,-28),verticalOrigin:Cesium.VerticalOrigin.BOTTOM,heightReference:Cesium.HeightReference.CLAMP_TO_GROUND,disableDepthTestDistance:3000}
  });
  let model:Cesium.Entity|undefined;
  if(!peak){
   const landmarkModel=place.name==='Obserwatorium na Śnieżce'?'/models/sniezka-obserwatorium.glb':place.name==='Stacja nad Śnieżnymi Kotłami'?'/models/sniezne-kotly-stacja.glb':null;
   model=viewer.entities.add({
    name:place.name,
    position:Cesium.Cartesian3.fromDegrees(place.lon,place.lat),
    // Nowa rekonstrukcja obserwatorium: standardowy glTF Y-up, skala w metrach.
    // Korekta azymutu w stopniach, gdy porównamy obrys z satelitą.
    orientation:Cesium.Transforms.headingPitchRollQuaternion(Cesium.Cartesian3.fromDegrees(place.lon,place.lat),new Cesium.HeadingPitchRoll(0,0,0)),
    model:{uri:landmarkModel??(place.name==='Samotnia'?'/models/samotnia.glb':hutModelPaths[place.name]??'/models/mountain-hut.glb'),scale:1,minimumPixelSize:0,maximumScale:5,heightReference:Cesium.HeightReference.CLAMP_TO_GROUND,shadows:Cesium.ShadowMode.ENABLED}
   });
  }
  poiEntities.push({place,entity,model});
 }
 const handler=new Cesium.ScreenSpaceEventHandler(viewer.scene.canvas);
 handler.setInputAction((event:{position:Cesium.Cartesian2})=>{
  const picked=viewer.scene.pick(event.position);
  const found=poiEntities.find(x=>x.entity===picked?.id||x.model===picked?.id);
  if(found){const p=found.place;el('message').textContent=`${p.type==='peak'?'⛰ Szczyt':'⌂ Schronisko'}: ${p.name} · ${p.height?p.height+" m n.p.m.":"Karkonosze"} (model 3D poglądowy)`;}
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
  const maxDistance=p.type==='peak'?16000:p.type==='landmark'?14000:11000;
  return {item:x,distance,eligible:distance<maxDistance};
 }).filter(x=>x.eligible).sort((a,b)=>a.distance-b.distance);
 const chosen=new Set((smart?scored.slice(0,4):scored).map(x=>x.item));
 const additional=osmPoiEntities.map(e=>{
  const position=e.position?.getValue(viewer.clock.currentTime);
  return {e,distance:position?Cesium.Cartesian3.distance(camera,position):Infinity};
 }).filter(x=>x.distance<10000).sort((a,b)=>a.distance-b.distance);
 const chosenAdditional=new Set((smart?additional.slice(0,Math.max(0,8-chosen.size)):additional).map(x=>x.e));
 for(const e of osmPoiEntities){
  const enabled=(el((e as any)._trailvisionLift?'showlifts':'showhuts') as HTMLInputElement).checked;
  const visible=enabled&&(!smart||chosenAdditional.has(e));
  e.show=enabled;
  if(e.label)e.label.show=visible;
  if(e.point)e.point.show=visible;
 }
 // Inteligentne etykiety: najbliższe obiekty każdej włączonej kategorii.
 const poiLimit:Record<ExtendedPoiCategory,number>={rocks:6,towns:4,nature:5};
 const poiMaxDistance:Record<ExtendedPoiCategory,number>={rocks:11000,towns:30000,nature:8000};
 const poiControls:Record<ExtendedPoiCategory,string>={rocks:'osm-rocks',towns:'osm-towns',nature:'osm-nature'};
 for(const category of ['rocks','towns','nature'] as ExtendedPoiCategory[]){
  const enabled=(el(poiControls[category]) as HTMLInputElement).checked;
  const ranked=extendedPoiEntities.filter(x=>x.category===category).map(x=>{
   const position=x.entity.position?.getValue(viewer.clock.currentTime);
   return {entity:x.entity,distance:position?Cesium.Cartesian3.distance(camera,position):Infinity};
  }).filter(x=>x.distance<poiMaxDistance[category]).sort((a,b)=>a.distance-b.distance);
  const chosenExtended=new Set((smart?ranked.slice(0,poiLimit[category]):ranked).map(x=>x.entity));
  for(const x of extendedPoiEntities.filter(x=>x.category===category)){
   const visible=enabled&&chosenExtended.has(x.entity);
   x.entity.show=visible;
  }
 }
 if(!overlaysEnabled()){
  for(const entity of osmPoiEntities)entity.show=false;
  for(const item of extendedPoiEntities)item.entity.show=false;
 }

 for(const item of poiEntities){
  const enabled=item.place.type==='peak'?peaksOn:hutsOn;
  item.entity.show=enabled;
  if(item.entity.label)item.entity.label.show=enabled && (!smart||chosen.has(item));
  if(item.entity.point)item.entity.point.show=enabled && (item.place.type==='peak'||!item.model);
  if(item.model){
   const distance=Cesium.Cartesian3.distance(camera,Cesium.Cartesian3.fromDegrees(item.place.lon,item.place.lat,item.place.height||0));
   item.model.show=enabled && distance<1600;
  }
 }
}
for(const id of ['showpeaks','showhuts','showlifts','osm-rocks','osm-towns','osm-nature','smartlabels'])el(id).addEventListener('change',refreshPlaces);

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
// Warstwy terenu Cesium oraz otwarte dane OSM. Bez przypisywania nieznanych nawierzchni.
let terrainMode:'slope'|'aspect'|null=null;
let contoursEnabled=false;
const osmGroups:{[key:string]:Cesium.Entity[]}={surface:[],trails:[],viewpoints:[]};
let osmFetched=false;
const trailColors:Record<string,string>={red:'#e53935',blue:'#1976d2',green:'#27994a',yellow:'#f4d03f',black:'#222222'};
function trailColor(tags:Record<string,string>):string|null{
 const candidates=[tags['osmc:symbol'],tags['colour'],tags['color'],tags['route_marker'],tags['trailblazed']].filter(Boolean);
 for(const raw of candidates){const parts=String(raw).toLowerCase().split(/[:;,_\s-]+/);for(const part of parts){if(trailColors[part])return trailColors[part];}}
 return null;
}

function gradientTexture(stops:[number,string][]):HTMLCanvasElement{
 const canvas=document.createElement('canvas');canvas.width=256;canvas.height=1;
 const context=canvas.getContext('2d')!;const gradient=context.createLinearGradient(0,0,256,0);
 for(const [at,color] of stops)gradient.addColorStop(at,color);
 context.fillStyle=gradient;context.fillRect(0,0,256,1);return canvas;
}
function updateTerrainMaterial(){
 if(!viewer)return;
 // Cesium supports one globe material. Compose contours over slope/aspect using
 // a custom material only when both are enabled; otherwise use built-in shaders.
 const globe=viewer.scene.globe;
 if(terrainMode){
  const material=Cesium.Material.fromType(terrainMode==='slope'?'SlopeRamp':'AspectRamp');
  material.uniforms.image=gradientTexture(terrainMode==='slope'
   ?[[0,'#3baf72'],[.18,'#f7d65b'],[.42,'#e55c43'],[1,'#9b253c']]
   :[[0,'#eb6c3d'],[.25,'#eec34a'],[.5,'#67bd9e'],[.75,'#5b8ac8'],[1,'#eb6c3d']]);
  globe.material=material;
 }else if(contoursEnabled){
  const material=Cesium.Material.fromType('ElevationContour');
  material.uniforms.width=1.5;material.uniforms.spacing=20;
  material.uniforms.color=Cesium.Color.fromCssColorString('#292a31');
  globe.material=material;
 }else globe.material=undefined;
 // Cesium globe supports only one material at a time. Contours are rendered
 // with a second primitive only in future releases; never silently overwrite.
 const note=el('terrain-status');
 if(terrainMode&&contoursEnabled)note.textContent='Uwaga: Cesium renderuje nachylenie/ekspozycję zamiast poziomic. Wyłącz kolorowanie, aby zobaczyć poziomice. Warstwy OSM działają niezależnie.';
 else note.textContent='Warstwy OSM zależą od kompletności mapowania; kolory zboczy to wizualizacja DEM.';
}
for(const id of ['terrain-slope','terrain-aspect','terrain-contours']){
 el(id).addEventListener('change',()=>{
  const checked=(el(id) as HTMLInputElement).checked;
  if(id==='terrain-slope'&&checked){(el('terrain-aspect') as HTMLInputElement).checked=false;terrainMode='slope';}
  else if(id==='terrain-aspect'&&checked){(el('terrain-slope') as HTMLInputElement).checked=false;terrainMode='aspect';}
  else if(id==='terrain-contours')contoursEnabled=checked;
  else terrainMode=(el('terrain-slope') as HTMLInputElement).checked?'slope':(el('terrain-aspect') as HTMLInputElement).checked?'aspect':null;
  updateTerrainMaterial();
 });
}
function showOsmGroup(group:string,show:boolean){for(const entity of osmGroups[group])entity.show=show&&overlaysEnabled();}
const osmTags=['surface','trails','viewpoints'] as const;
for(const group of osmTags){el('osm-'+group).addEventListener('change',async()=>{
 if(!viewer)return;
 if(group==='surface')await fetchOsmSurface();
 else if(!osmFetched){await fetchOsmFeatures();}
 showOsmGroup(group,(el('osm-'+group) as HTMLInputElement).checked);
});}
let surfaceRequest:Promise<void>|undefined;
async function fetchOsmSurface(){
 if(surfaceRequest)return surfaceRequest;
 surfaceRequest=(async()=>{
  const features=await loadLocalOsm('surface');
  viewer.entities.suspendEvents();
  try{for(const feature of features){
   const coords=(feature.geometry||[]).filter((p:any)=>p&&Number.isFinite(p.lon)&&Number.isFinite(p.lat));
   if(coords.length<2)continue;
   const type=String(feature.tags?.surface||'');
   const color=/asphalt|concrete|paved|paving_stones/.test(type)?'#7896bb':/gravel|fine_gravel|compacted|pebblestone/.test(type)?'#e9c779':/dirt|earth|ground|mud|grass|sand/.test(type)?'#a16c43':'#b9b9b9';
   osmGroups.surface.push(viewer.entities.add({name:`Nawierzchnia OSM: ${type}`,polyline:{positions:coords.map((p:any)=>Cesium.Cartesian3.fromDegrees(p.lon,p.lat)),width:4,material:Cesium.Color.fromCssColorString(color),clampToGround:true},show:false}));
  }}finally{viewer.entities.resumeEvents();}
  showOsmGroup('surface',(el('osm-surface') as HTMLInputElement).checked);
 })().catch(error=>{surfaceRequest=undefined;el('terrain-status').textContent='Nie odczytano lokalnej nawierzchni. Ponów przełącznikiem.';console.warn(error);});
 return surfaceRequest;
}
async function fetchOsmFeatures(){
 if(osmFetched)return;osmFetched=true;
 const status=el('terrain-status');status.textContent='Odczyt lokalnych szlaków i punktów widokowych…';
 try{
  const data={elements:await loadLocalOsm('trails')};
  for(const original of (data.elements||[])){
   const features=original.type==='relation'? (original.members||[]).filter((m:any)=>m.type==='way'&&Array.isArray(m.geometry)).map((m:any)=>({...m,type:'relation',tags:{...original.tags,...m.tags}})):[original];
   for(const feature of features){
   const tags=feature.tags||{};
   if(feature.type==='node'&&tags.tourism==='viewpoint'&&Number.isFinite(feature.lon)&&Number.isFinite(feature.lat)){
    osmGroups.viewpoints.push(viewer.entities.add({distanceDisplayCondition:new Cesium.DistanceDisplayCondition(0,12000),name:tags.name||'Punkt widokowy (OSM)',position:Cesium.Cartesian3.fromDegrees(feature.lon,feature.lat),billboard:undefined,point:{pixelSize:9,color:Cesium.Color.GOLD,outlineColor:Cesium.Color.BLACK,outlineWidth:2,heightReference:Cesium.HeightReference.CLAMP_TO_GROUND},label:{text:'👁 '+(tags.name||'Punkt widokowy'),font:'13px sans-serif',pixelOffset:new Cesium.Cartesian2(0,-22),heightReference:Cesium.HeightReference.CLAMP_TO_GROUND,disableDepthTestDistance:Number.POSITIVE_INFINITY},show:false}));
   }
   if((feature.type==='way'||feature.type==='relation')&&Array.isArray(feature.geometry)&&feature.geometry.length>1){
    const coords=feature.geometry.filter((p:any)=>Number.isFinite(p.lon)&&Number.isFinite(p.lat));if(coords.length<2)continue;
    const positions=coords.map((p:any)=>Cesium.Cartesian3.fromDegrees(p.lon,p.lat));

    const color=trailColor(tags);if(color)osmGroups.trails.push(viewer.entities.add({name:`Szlak ${tags['osmc:symbol']||tags['colour']||tags['color']||tags.trailblazed||'OSM'}`,polyline:{positions,width:5,material:new Cesium.PolylineOutlineMaterialProperty({color:Cesium.Color.fromCssColorString(color),outlineColor:Cesium.Color.WHITE,outlineWidth:2}),clampToGround:true},show:false}));
   }
   }
  }
  for(const group of osmTags)showOsmGroup(group,(el('osm-'+group) as HTMLInputElement).checked);
  status.textContent=`Lokalny OSM: ${osmGroups.trails.length} ciągów szlaków · ${osmGroups.viewpoints.length} punktów widokowych. Nawierzchnie wczytywane po włączeniu. Kolory: czerwony, niebieski, zielony, żółty, czarny.`;
 }catch(error){osmFetched=false;status.textContent='Nie odczytano pliku /data/trails.json. Ponów przełącznikiem szlaków.';}
}
async function start(){try{
 let terrain:Cesium.TerrainProvider=new Cesium.EllipsoidTerrainProvider();
 let terrainAvailable=false;
 if(Cesium.Ion.defaultAccessToken){try{terrain=await Cesium.createWorldTerrainAsync({requestVertexNormals:true});terrainAvailable=true;}catch(error){console.warn('Teren Cesium niedostępny',error);}}
 viewer=new Cesium.Viewer('map',{terrainProvider:terrain,baseLayerPicker:false,animation:false,timeline:false,fullscreenButton:false,geocoder:false,homeButton:false,sceneModePicker:false,navigationHelpButton:false,infoBox:false,selectionIndicator:false,baseLayer:false});
 // Satelita jest ładowany z Cesium ion, a OSM pozostaje opcjonalną warstwą.
 satelliteLayer=Cesium.Ion.defaultAccessToken?Cesium.ImageryLayer.fromWorldImagery({style:Cesium.IonWorldImageryStyle.AERIAL}):new Cesium.ImageryLayer(new Cesium.UrlTemplateImageryProvider({url:'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',maximumLevel:19,credit:'Tiles © Esri — Source: Esri, Maxar, Earthstar Geographics, and the GIS User Community'}));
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
 void loadOsmPoiLabels();
 void loadExtendedPoi();
 void fetchOsmFeatures();
 walker=viewer.entities.add({name:'Turysta',position:Cesium.Cartesian3.fromDegrees(pts[0][0],pts[0][1]),point:{pixelSize:19,color:Cesium.Color.CYAN,outlineColor:Cesium.Color.WHITE,outlineWidth:4,heightReference:Cesium.HeightReference.CLAMP_TO_GROUND,disableDepthTestDistance:Number.POSITIVE_INFINITY}});
 // Initially display the full route. Playback switches to the following camera.
 mode='overview';for(const n of ['drone','hiker','overview'])el(n).classList.toggle('active',n==='overview');
 showOverview(2);
 el('message').textContent=terrainAvailable?'Hybryda 3D gotowa. Lokalne dane OSM obejmują Karkonosze.':'Tryb bez rzeźby terenu: dodaj VITE_CESIUM_TOKEN i przebuduj projekt, aby włączyć teren 3D. Satelita i lokalny OSM działają.';
 update();
 }catch(err){el('message').textContent='Nie udało się pobrać terenu 3D. Sprawdź połączenie internetowe i konfigurację Cesium ion. '+String(err)}}
function refreshCameraButtons(){el('freecam').classList.toggle('active',freeCamera);el('follow').classList.toggle('active',!freeCamera&&mode!=='overview');}
el('panel-toggle').onclick=()=>{const hidden=document.querySelector('.panel')!.classList.toggle('collapsed');el('panel-toggle').textContent=hidden?'Pokaż panel':'Ukryj panel';el('panel-toggle').setAttribute('aria-expanded',String(!hidden));};
(el('layer') as HTMLSelectElement).onchange=()=>{
 const value=(el('layer') as HTMLSelectElement).value;
 if(satelliteLayer)satelliteLayer.show=value!=='map';
 if(osmLayer)osmLayer.show=value==='map';
 if(viewer){refreshPlaces();for(const group of osmTags)showOsmGroup(group,(el('osm-'+group) as HTMLInputElement).checked);}
};
el('freecam').onclick=()=>{if(!viewer)return;releaseCamera();el('message').textContent='Kamera ręczna: lewy przycisk myszy — obrót, środkowy / Ctrl + przeciąganie — nachylenie, kółko — zoom.'};
el('follow').onclick=()=>{if(!viewer)return;freeCamera=false;clearCameraSmoothing();if(mode==='overview')mode='drone';for(const n of ['drone','hiker','overview'])el(n).classList.toggle('active',n===mode);refreshCameraButtons();focusOnWalker();el('message').textContent='Kamera automatycznie śledzi turystę. Porusz myszą na mapie, by przejąć sterowanie.'};
el('play').onclick=()=>{if(mode==='overview'&&!freeCamera){mode='drone';for(const n of ['drone','hiker','overview'])el(n).classList.toggle('active',n==='drone')}refreshCameraButtons();if(fraction>=1){fraction=0;clearCameraSmoothing();}playing=!playing;el('play').textContent=playing?'Ⅱ Pauza':'▶ Odtwórz'};
el('reset').onclick=()=>{playing=false;fraction=0;clearCameraSmoothing();el('play').textContent='▶ Odtwórz';update()};
(el('profile') as HTMLCanvasElement).addEventListener('pointerdown',(e)=>{const canvas=el('profile') as HTMLCanvasElement;const r=canvas.getBoundingClientRect();fraction=Math.max(0,Math.min(1,(e.clientX-r.left-8)/Math.max(1,r.width-16)));playing=false;el('play').textContent='▶ Odtwórz';clearCameraSmoothing();if(mode==='overview'){mode='drone';for(const n of ['drone','hiker','overview'])el(n).classList.toggle('active',n==='drone')}freeCamera=false;refreshCameraButtons();update();el('message').textContent='Przeniesiono do wybranego miejsca na profilu wysokości.'});
(el('seek') as HTMLInputElement).oninput=(e)=>{fraction=Number((e.target as HTMLInputElement).value)/1000;clearCameraSmoothing();playing=false;el('play').textContent='▶ Odtwórz';update()};
for(const m of ['drone','hiker','overview'] as const){el(m).onclick=()=>{mode=m;for(const n of ['drone','hiker','overview'])el(n).classList.toggle('active',n===m);freeCamera=false;clearCameraSmoothing();refreshCameraButtons();if(m==='overview')showOverview(1.3);else update()}};
function frame(now:number){const dt=Math.min(.1,(now-last)/1000||0);last=now;if(playing){fraction=Math.min(1,fraction+dt*playbackSpeed/BASE_DURATION_SECONDS);if(fraction>=1){playing=false;el('play').textContent='▶ Odtwórz'}update();if(!freeCamera && mode!=='overview')focusOnWalker(dt)}requestAnimationFrame(frame)}
window.addEventListener('resize',profile);profile();updateRemaining();requestAnimationFrame(frame);start();
