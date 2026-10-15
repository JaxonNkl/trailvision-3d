import * as Cesium from 'cesium';

Cesium.Ion.defaultAccessToken = import.meta.env.VITE_CESIUM_TOKEN || '';

import 'cesium/Build/Cesium/Widgets/widgets.css';
import route from './route.json';
import './style.css';

type Pt=[number,number,number];
const pts=route as Pt[];
const app=document.querySelector<HTMLDivElement>('#app')!;
app.innerHTML=`<div id="map"></div><div class="top"><div class="logo">▲ TRAILVISION <span>3D</span></div><div class="sub">KARKONOSZE · GPX EXPERIENCE</div></div><section class="panel"><div class="eyebrow">TRASA DEMONSTRACYJNA</div><h1>Karkonosze Ridge</h1><p>Realny ślad GPX · model terenu 3D</p><div class="stats"><div><strong id="km">0.00</strong><small>km / <span id="total">—</span></small></div><div><strong id="alt">—</strong><small>m n.p.m.</small></div><div><strong id="pct">0%</strong><small>postęp</small></div></div><canvas id="profile" height="85"></canvas><input type="range" id="seek" min="0" max="1000" value="0" aria-label="Postęp trasy"/><div class="actions"><button id="play">▶ Odtwórz</button><button id="reset">↺ Reset</button><button id="drone" class="active">Dron</button><button id="hiker">Turysta</button><button id="overview">Cała trasa</button></div><div class="hint" id="message">Wczytywanie terenu…</div></section><div class="credit">Teren: Cesium World Terrain · podkład: OpenStreetMap · wymagane połączenie internetowe</div>`;
const el=(id:string)=>document.getElementById(id)!;
const R=6371000,rad=Math.PI/180;
const distances=[0];for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i];const dlat=(b[1]-a[1])*rad,dlon=(b[0]-a[0])*rad;const h=Math.sin(dlat/2)**2+Math.cos(a[1]*rad)*Math.cos(b[1]*rad)*Math.sin(dlon/2)**2;distances.push(distances[i-1]+2*R*Math.asin(Math.sqrt(h)))}
const total=distances.at(-1)!;el('total').textContent=(total/1000).toFixed(2);
let viewer:Cesium.Viewer;let fraction=0,playing=false,mode:'drone'|'hiker'|'overview'='drone',last=0;
function sample(f:number):Pt{const d=Math.max(0,Math.min(1,f))*total;let lo=0,hi=distances.length-1;while(lo<hi){const mid=(lo+hi)>>1;if(distances[mid]<d)lo=mid+1;else hi=mid}const i=Math.max(1,lo),a=pts[i-1],b=pts[i],t=Math.max(0,Math.min(1,(d-distances[i-1])/(distances[i]-distances[i-1]||1)));return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]}
function profile(){const canvas=el('profile') as HTMLCanvasElement;const width=canvas.clientWidth||300;const dpr=Math.min(devicePixelRatio||1,2);canvas.width=width*dpr;canvas.height=85*dpr;const c=canvas.getContext('2d')!;c.scale(dpr,dpr);const heights=pts.map(p=>p[2]),min=Math.min(...heights)-40,max=Math.max(...heights)+40;const x=(i:number)=>8+distances[i]/total*(width-16),y=(h:number)=>78-(h-min)/(max-min)*68;c.beginPath();pts.forEach((p,i)=>i?c.lineTo(x(i),y(p[2])):c.moveTo(x(i),y(p[2])));c.strokeStyle='#47e6b1';c.lineWidth=2;c.stroke();const p=sample(fraction);const xx=8+fraction*(width-16);c.beginPath();c.arc(xx,y(p[2]),5,0,Math.PI*2);c.fillStyle='#ffb84d';c.fill()}
function update(){const p=sample(fraction);el('km').textContent=(fraction*total/1000).toFixed(2);el('alt').textContent=Math.round(p[2]).toString();el('pct').textContent=Math.round(fraction*100)+'%';(el('seek') as HTMLInputElement).value=String(Math.round(fraction*1000));profile();if(!viewer)return;const next=sample(Math.min(.9999,fraction+.0015));const heading=Cesium.Math.toRadians((Math.atan2((next[0]-p[0])*Math.cos(p[1]*rad),next[1]-p[1])*180/Math.PI+360)%360);const destination=Cesium.Cartesian3.fromDegrees(p[0],p[1],p[2]+(mode==='hiker'?3:mode==='drone'?180:14000));if(mode!=='overview')viewer.camera.setView({destination,orientation:{heading,pitch:Cesium.Math.toRadians(mode==='hiker'?-8:-38),roll:0}})}
async function start(){try{
 const terrain=await Cesium.createWorldTerrainAsync();
 viewer=new Cesium.Viewer('map',{terrainProvider:terrain,baseLayerPicker:false,animation:false,timeline:false,fullscreenButton:false,geocoder:false,homeButton:false,sceneModePicker:false,navigationHelpButton:false,infoBox:false,selectionIndicator:false,baseLayer:new Cesium.ImageryLayer(new Cesium.OpenStreetMapImageryProvider({url:'https://tile.openstreetmap.org/'}))});
 viewer.scene.globe.depthTestAgainstTerrain=true;
 viewer.entities.add({name:'Trasa GPX',polyline:{positions:pts.map(p=>Cesium.Cartesian3.fromDegrees(p[0],p[1],p[2]+6)),width:5,material:Cesium.Color.fromCssColorString('#ffc247'),clampToGround:false}});
 viewer.entities.add({name:'Start',position:Cesium.Cartesian3.fromDegrees(...pts[0]),point:{pixelSize:12,color:Cesium.Color.LIME,outlineColor:Cesium.Color.WHITE,outlineWidth:2}});
 viewer.entities.add({name:'Meta',position:Cesium.Cartesian3.fromDegrees(...pts.at(-1)!),point:{pixelSize:12,color:Cesium.Color.ORANGERED,outlineColor:Cesium.Color.WHITE,outlineWidth:2}});
 viewer.camera.flyTo({destination:Cesium.Cartesian3.fromDegrees(15.65,50.775,23000),duration:2});el('message').textContent='Przeciągnij mapę, aby ją obrócić. Wybierz kamerę i uruchom trasę.';update();
 }catch(err){el('message').textContent='Nie udało się pobrać terenu 3D. Sprawdź połączenie internetowe i konfigurację Cesium ion. '+String(err)}}
el('play').onclick=()=>{playing=!playing;el('play').textContent=playing?'Ⅱ Pauza':'▶ Odtwórz'};
el('reset').onclick=()=>{playing=false;fraction=0;el('play').textContent='▶ Odtwórz';update()};
(el('seek') as HTMLInputElement).oninput=(e)=>{fraction=Number((e.target as HTMLInputElement).value)/1000;playing=false;el('play').textContent='▶ Odtwórz';update()};
for(const m of ['drone','hiker','overview'] as const){el(m).onclick=()=>{mode=m;for(const n of ['drone','hiker','overview'])el(n).classList.toggle('active',n===m);if(m==='overview')viewer?.camera.flyTo({destination:Cesium.Cartesian3.fromDegrees(15.65,50.775,23000),duration:1.3});else update()}};
function frame(now:number){const dt=Math.min(.1,(now-last)/1000||0);last=now;if(playing){fraction=Math.min(1,fraction+dt/85);if(fraction>=1){playing=false;el('play').textContent='▶ Odtwórz'}update()}requestAnimationFrame(frame)}
window.addEventListener('resize',profile);profile();requestAnimationFrame(frame);start();
