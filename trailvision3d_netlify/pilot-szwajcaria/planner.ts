import type {Viewer,Entity} from 'cesium';
import {createWorkerRpc} from '../src/workerRpc.mjs';
import {walkingEstimate} from '../src/walkingTime.mjs';
import {formatDuration} from '../src/routeProfile.mjs';
import {PLACES,ROUTE_COPY} from './route-copy.mjs';
import {swissGpx} from './routing.mjs';
type Lang=keyof typeof ROUTE_COPY;
type Waypoint={point:number[]|null;place:string};
export function setupPlanner(viewer:Viewer,C:typeof import('./cesium'),initialLanguage:Lang){
 let language=initialLanguage,points:Waypoint[]=[{point:null,place:''},{point:null,place:''}],picker:number|null=null,revision=0,route:any,status='ready',disposed=false;
 let rpc:ReturnType<typeof createWorkerRpc>|undefined,loading:Promise<any>|undefined;
 const entities:Entity[]=[];
 const root=document.getElementById('route-planner')!;
 const t=(key:keyof typeof ROUTE_COPY.pl)=>ROUTE_COPY[language][key];
 const make=<K extends keyof HTMLElementTagNameMap>(tag:K,parent:HTMLElement,className='')=>{const node=document.createElement(tag);node.className=className;parent.append(node);return node;};
 const details=make('details',root);details.open=true;
 const title=make('summary',details),scope=make('p',details),list=make('div',details,'waypoint-list');
 const add=make('button',details),modeLabel=make('label',details,'select-label'),modeTitle=make('span',modeLabel),mode=make('select',modeLabel);mode.id='route-mode';
 for(const value of ['hiking','mountain']){const option=make('option',mode);option.value=value;}mode.value='mountain';
 const statusNode=make('p',details);statusNode.id='route-status';statusNode.setAttribute('role','status');
 const result=make('section',details);result.id='route-result';result.hidden=true;
 const metrics=make('dl',result,'route-metrics'),paceLabel=make('label',result,'select-label'),paceTitle=make('span',paceLabel),pace=make('select',paceLabel);pace.id='route-pace';
 for(const value of ['slow','normal','brisk']){const option=make('option',pace);option.value=value;}pace.value='normal';
 const breakLabel=make('label',result,'select-label'),breakTitle=make('span',breakLabel),breaks=make('input',breakLabel);breaks.type='number';breaks.min='0';breaks.max='600';breaks.step='5';breaks.value='0';breaks.id='route-breaks';
 const time=make('p',result),category=make('p',result),snapped=make('small',result),actions=make('div',result,'route-actions'),fit=make('button',actions),download=make('button',actions);
 fit.id='route-fit';download.id='route-export';
 const note=make('small',result),unknown=make('p',details,'route-unknown'),credit=make('small',details),source=make('a',details),clear=make('button',details);clear.id='route-clear';
 source.href='https://doi.glamos.ch/data/inventory/inventory_sgi2023_r2026.html';source.target='_blank';source.rel='noopener noreferrer';source.textContent='GLAMOS SGI2023';const license=make('a',details);license.href='https://creativecommons.org/licenses/by/4.0/';license.target='_blank';license.rel='noopener noreferrer';license.textContent='Creative Commons Attribution 4.0';
 function buttonText(node:HTMLButtonElement,key:keyof typeof ROUTE_COPY.pl){node.textContent=t(key);node.type='button';}
 function clearGeometry(){for(const entity of entities)viewer.entities.remove(entity);entities.length=0;viewer.scene.requestRender();}
 function draw(){
  clearGeometry();if(!route)return;
  entities.push(viewer.entities.add({polyline:{positions:route.points.map((p:number[])=>C.Cartesian3.fromDegrees(p[0],p[1])),width:5,material:C.Color.fromCssColorString('#91e0ca'),clampToGround:true}}));
  for(const [i,snap] of route.snapped.entries())entities.push(viewer.entities.add({position:C.Cartesian3.fromDegrees(snap.point[0],snap.point[1]),point:{pixelSize:11,color:i===0?C.Color.fromCssColorString('#91e0ca'):C.Color.fromCssColorString('#e9c39a'),outlineColor:C.Color.fromCssColorString('#172326'),outlineWidth:2,heightReference:C.HeightReference.CLAMP_TO_GROUND,disableDepthTestDistance:Infinity}}));
  viewer.scene.requestRender();
 }
 function rows(){
  list.replaceChildren();
  points.forEach((point,i)=>{
   const row=make('div',list,'waypoint-row'),label=make('label',row,'select-label'),name=make('span',label),select=make('select',label);select.dataset.waypoint=String(i);name.textContent=t(i===0?'start':i===points.length-1?'end':'stop')+(i>0&&i<points.length-1?' '+i:'');
   const blank=make('option',select);blank.value='';blank.textContent=t('choose');
   for(const place of PLACES){const option=make('option',select);option.value=place.id;option.textContent=place.name;}
   if(point.place==='map'){const option=make('option',select);option.value='map';option.textContent=t('picked')+' · '+point.point!.map(n=>n.toFixed(4)).join(', ');}
   select.value=point.place;
   select.onchange=()=>{const place=PLACES.find(p=>p.id===select.value);points[i]={place:place?.id||'',point:place?place.point.slice():null};picker=null;void update();};
   const tools=make('div',row,'waypoint-actions');const pick=make('button',tools);buttonText(pick,'map');pick.className='pick-point';pick.dataset.pick=String(i);pick.setAttribute('aria-pressed',String(picker===i));pick.onclick=()=>{picker=picker===i?null:i;status=picker===null?'ready':'picking';labels();};
   for(const [key,direction,symbol] of [['up',-1,'↑'],['down',1,'↓']] as const){const move=make('button',tools);move.type='button';move.textContent=symbol;move.setAttribute('aria-label',t(key));move.disabled=i+direction<0||i+direction>=points.length;move.onclick=()=>{[points[i],points[i+direction]]=[points[i+direction],points[i]];picker=null;void update();};}
   if(points.length>2){const remove=make('button',tools);remove.type='button';remove.textContent='×';remove.setAttribute('aria-label',t('remove'));remove.onclick=()=>{points.splice(i,1);picker=null;void update();};}
  });add.disabled=points.length>=8;
 }
 function showResult(){
  result.hidden=!route;if(!route)return;
  metrics.replaceChildren();
  for(const [key,value] of [['distance',(route.distance/1000).toLocaleString(language,{maximumFractionDigits:1})+' km'],['ascent',Math.round(route.up)+' m'],['descent',Math.round(route.down)+' m']] as const){make('dt',metrics).textContent=t(key);make('dd',metrics).textContent=value;}
  const estimate=walkingEstimate(route,pace.value)!;let pause=Number(breaks.value);if(!Number.isFinite(pause))pause=0;pause=Math.max(0,Math.min(600,pause));
  time.textContent=t('walk')+': '+formatDuration(estimate.minutes)+' · '+t('total')+': '+formatDuration(estimate.minutes+pause);
  category.textContent=t('category')+': '+t('yellow')+' '+(route.categoryMetres[0]/1000).toFixed(1)+' km · '+t('red')+' '+(route.categoryMetres[1]/1000).toFixed(1)+' km';
  snapped.textContent=t('snapped')+': '+route.snapped.map((p:any)=>Math.round(p.distance)).join(' · ');
  note.textContent=t('note');
 }
 function labels(){
  title.textContent=t('title');scope.textContent=t('scope');buttonText(add,'add');modeTitle.textContent=t('mode');
  for(const option of mode.options)option.textContent=t(option.value as 'hiking'|'mountain');
  paceTitle.textContent=t('pace');for(const option of pace.options)option.textContent=t(option.value as 'slow'|'normal'|'brisk');
  breakTitle.textContent=t('breaks');buttonText(clear,'clear');buttonText(fit,'fit');buttonText(download,'export');unknown.textContent=t('unknown');credit.textContent=t('glaciers');
  statusNode.textContent=t((Object.hasOwn(ROUTE_COPY.pl,status)?status:'PLAN_FAILED') as keyof typeof ROUTE_COPY.pl);statusNode.dataset.state=status;rows();showResult();
 }
 async function client(){
  if(!rpc||!rpc.isAvailable()){rpc?.dispose();rpc=createWorkerRpc(new Worker(new URL('./swissRoutingWorker.ts',import.meta.url),{type:'module'}));loading=rpc.call('load');}
  await loading;return rpc!;
 }
 async function update(){
  const request=++revision;route=undefined;clearGeometry();status='ready';labels();
  if(points.some(p=>!p.point))return;
  status='loading';labels();
  const input=points.map(p=>p.point!.slice()),selectedMode=mode.value;
  try{const worker=await client();const next=await worker.call('plan',input,selectedMode);if(request!==revision||disposed)return;route=next;status='done';draw();}
  catch(error){if(request!==revision||disposed)return;status=error instanceof Error&&Object.hasOwn(ROUTE_COPY.pl,error.message)?error.message:'PLAN_FAILED';}
  labels();
 }
 add.onclick=()=>{points.splice(points.length-1,0,{point:null,place:''});picker=null;void update();};
 mode.onchange=()=>{picker=null;void update();};pace.onchange=showResult;breaks.oninput=showResult;
 clear.onclick=()=>{points=[{point:null,place:''},{point:null,place:''}];picker=null;void update();};
 fit.onclick=()=>{
  if(!route)return;const fitted=route,positions=route.points.map((p:number[])=>C.Cartesian3.fromDegrees(p[0],p[1],p[2])),sphere=C.BoundingSphere.fromPoints(positions);
  viewer.camera.flyToBoundingSphere(sphere,{duration:.75,offset:new C.HeadingPitchRange(0,C.Math.toRadians(-45),Math.max(2000,sphere.radius*Math.max(3,3*viewer.scene.canvas.clientHeight/viewer.scene.canvas.clientWidth))),complete:()=>{
   if(route!==fitted||disposed)return;
   // Center the route in the map area left visible by the overlay panel.
   const panel=document.querySelector('.pilot-panel')!.getBoundingClientRect(),canvas=viewer.scene.canvas,frustum=viewer.camera.frustum as unknown as {fovy:number};
   const metresPerPixel=2*Math.tan(frustum.fovy/2)*C.Cartesian3.distance(viewer.camera.positionWC,sphere.center)/canvas.clientHeight;
   if(innerWidth>700)viewer.camera.moveLeft((panel.right+22)/2*metresPerPixel);
   else {const header=document.querySelector('header')!.getBoundingClientRect();viewer.camera.moveDown((canvas.clientHeight/2-(header.bottom+panel.top)/2)*metresPerPixel);}
   viewer.scene.requestRender();
  }});
 };
 download.onclick=()=>{if(!route)return;const blob=new Blob([swissGpx(route)],{type:'application/gpx+xml'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='trailvision-jungfrau.gpx';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
 const handler=new C.ScreenSpaceEventHandler(viewer.scene.canvas);
 handler.setInputAction((event:{position:import('cesium').Cartesian2})=>{
  if(picker===null)return;const ray=viewer.camera.getPickRay(event.position);if(!ray)return;const position=viewer.scene.globe.pick(ray,viewer.scene);if(!position)return;
  const cartographic=C.Cartographic.fromCartesian(position);points[picker]={place:'map',point:[C.Math.toDegrees(cartographic.longitude),C.Math.toDegrees(cartographic.latitude)]};picker=null;void update();
 },C.ScreenSpaceEventType.LEFT_CLICK);
 const changeLanguage=(event:Event)=>{language=(event as CustomEvent).detail;labels();};window.addEventListener('pilot-language',changeLanguage);labels();
 return ()=>{disposed=true;revision++;handler.destroy();rpc?.dispose();clearGeometry();window.removeEventListener('pilot-language',changeLanguage);};
}
