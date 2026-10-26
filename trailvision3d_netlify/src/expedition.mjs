import {metres} from './geoDistance.mjs';
import {routeDistances,smoothHeights} from './routeProfile.mjs';
import {WALKING_PACES} from './walkingTime.mjs';
export const GPS_MAX_AGE=30000,GPS_MAX_ACCURACY=50;
/** @param {any} route @param {{name?:string,pace?:string,waypoints?:Array<{name:string}>}} [options] */
export function prepareExpedition(route,{name='',pace='normal',waypoints=[]}={}){
 const points=route?.points;
 if(!Array.isArray(points)||points.length<2||points.length>50000||points.some(p=>!Array.isArray(p)||!Number.isFinite(p[0])||!Number.isFinite(p[1])||Math.abs(p[0])>180||Math.abs(p[1])>85))throw Error('Nieprawidłowa geometria wyprawy.');
 const copy=points.map(p=>p.slice()),distances=routeDistances(copy),total=distances.at(-1);
 if(total===undefined||!Number.isFinite(total)||total<10)throw Error('Trasa wyprawy jest zbyt krótka.');
 const elevated=Boolean(route.hasElevation)&&copy.every(p=>Number.isFinite(p[2])),heights=elevated?smoothHeights(copy,distances):null;
 const costs=[0],factor=WALKING_PACES[pace]?.factor??1;let ref=heights?.[0];
 for(let i=1;i<copy.length;i++){
  let up=0,down=0;if(heights){const delta=heights[i]-ref;if(Math.abs(delta)>=2){up=Math.max(0,delta);down=Math.max(0,-delta);ref=heights[i];}}
  costs.push(costs[i-1]+((distances[i]-distances[i-1])/4000+up/600+down/1000)*60*factor);
 }
 const stops=(route.legs||[]).flatMap((leg,i)=>Number.isInteger(leg.toIndex)&&leg.toIndex>0&&leg.toIndex<copy.length?[{distance:distances[leg.toIndex],name:waypoints[i+1]?.name||''}]:[]).sort((a,b)=>a.distance-b.distance);
 if(!stops.length||stops.at(-1).distance!==total)stops.push({distance:total,name:waypoints.at(-1)?.name||''});
 return {name,points:copy,distances,costs,total,elevated,stops};
}
// Project onto the original route segments; no geometry simplification.
export function nearestExpeditionPoint(track,point,previous){
 const sx=111320*Math.cos(point[1]*Math.PI/180),sy=111320;let best,local;
 const consider=(candidate,current)=>!current||candidate.distance<current.distance-.05||(Math.abs(candidate.distance-current.distance)<=.05&&(Math.abs(candidate.along-(previous?.along??0))<Math.abs(current.along-(previous?.along??0))||(previous&&Math.abs(Math.abs(candidate.along-previous.along)-Math.abs(current.along-previous.along))<.05&&candidate.along>current.along)))?candidate:current;
 for(let i=1;i<track.points.length;i++){
  const a=track.points[i-1],b=track.points[i],ax=(a[0]-point[0])*sx,ay=(a[1]-point[1])*sy,dx=(b[0]-a[0])*sx,dy=(b[1]-a[1])*sy,length=dx*dx+dy*dy;
  const fraction=length?Math.max(0,Math.min(1,-(ax*dx+ay*dy)/length)):0;
  const candidate={distance:Math.hypot(ax+dx*fraction,ay+dy*fraction),along:track.distances[i-1]+(track.distances[i]-track.distances[i-1])*fraction,cost:track.costs[i-1]+(track.costs[i]-track.costs[i-1])*fraction};
  best=consider(candidate,best);
  if(previous&&Math.abs(candidate.along-previous.along)<=previous.window)local=consider(candidate,local);
 }
 // At crossings and on return legs retain the continuous branch if it still
 // fits the fix. Never jump kilometres just because another leg is 1 m closer.
 return previous&&local&&local.distance<=Math.max(30,previous.accuracy)?local:best;
}
export function createExpeditionProgress(track){
 let accepted,progress,offCount=0,offSince=0,onCount=0,off=false,arrivalCount=0,arrivalSince=0,maxProgress=0;
 function update(position,now=Date.now()){
  const c=position?.coords,timestamp=position?.timestamp;
  if(!c||![c.longitude,c.latitude,c.accuracy,timestamp].every(Number.isFinite)||Math.abs(c.longitude)>180||Math.abs(c.latitude)>85||c.accuracy<=0||timestamp>now+5000){offCount=arrivalCount=onCount=0;return {quality:'invalid',progress,off};}
  if(now-timestamp>GPS_MAX_AGE){offCount=arrivalCount=onCount=0;return {quality:'stale',progress,off};}
  if(accepted&&timestamp<=accepted.timestamp)return {quality:'duplicate',progress,off};
  if(c.accuracy>GPS_MAX_ACCURACY){offCount=arrivalCount=onCount=0;return {quality:'poor',accuracy:c.accuracy,progress,off};}
  if(accepted&&timestamp-accepted.timestamp>GPS_MAX_AGE)offCount=arrivalCount=onCount=0;
  const point=[c.longitude,c.latitude],elapsed=accepted?(timestamp-accepted.timestamp)/1000:0;
  const candidate=nearestExpeditionPoint(track,point,progress?{along:progress.along,window:Math.max(100,elapsed*3+c.accuracy*2),accuracy:c.accuracy}:undefined);
  const outside=candidate.distance-c.accuracy>35,inside=candidate.distance<=Math.max(20,c.accuracy);
  if(outside){if(!offCount)offSince=timestamp;offCount++;onCount=0;if(offCount>=3&&timestamp-offSince>=10000)off=true;}else{offCount=0;if(inside&&++onCount>=2)off=false;}
  // Keep route progress stable while definitely outside its accuracy corridor.
  if(!outside){progress=candidate;maxProgress=Math.max(maxProgress,candidate.along);}
  const remaining=progress?Math.max(0,track.total-progress.along):null;
  const atEnd=remaining!==null&&remaining<30&&maxProgress>Math.min(200,track.total*.5)&&metres(point,track.points.at(-1))<=Math.max(25,c.accuracy)&&!outside;
  if(atEnd){if(!arrivalCount)arrivalSince=timestamp;arrivalCount++;}else arrivalCount=0;
  accepted={timestamp,point};
  const next=progress?track.stops.find(stop=>stop.distance>progress.along+25)||track.stops.at(-1):track.stops[0];
  return {quality:'good',point,accuracy:c.accuracy,timestamp,progress,off,offPending:outside&&!off,remaining,minutes:progress?Math.max(0,track.costs.at(-1)-progress.cost):null,next:next?{name:next.name,distance:progress?Math.max(0,next.distance-progress.along):null}:null,arrived:arrivalCount>=3&&timestamp-arrivalSince>=10000};
 }
 return {update,resetEvidence(){offCount=arrivalCount=onCount=0;accepted=undefined;}};
}
/** @param {{track:any,geo:any,now?:()=>number,changed?:(state:any)=>void}} options */
export function createExpeditionSession({track,geo,now=()=>Date.now(),changed=()=>{}}){
 const progress=createExpeditionProgress(track);let watch,generation=0,running=false,state={phase:'ready',fix:null},lastGood=0;
 const emit=next=>{state={...state,...next};changed(state);};
 function clear(){generation++;running=false;if(watch!==undefined){geo?.clearWatch(watch);watch=undefined;}}
 function start(){
  if(running)return;
  if(!geo?.watchPosition){emit({phase:'unsupported',fix:null});return;}
  running=true;const ticket=++generation;progress.resetEvidence();lastGood=0;emit({phase:'waiting',fix:null});
  try{
   const id=geo.watchPosition(position=>{
    if(ticket!==generation||!running)return;
    const fix=progress.update(position,now());if(fix.quality==='duplicate')return;
    if(fix.quality==='good')lastGood=fix.timestamp;
    emit({phase:fix.quality==='good'?(fix.arrived?'arrived':'tracking'):fix.quality,fix});
   },error=>{if(ticket!==generation)return;clear();emit({phase:error?.code===1?'denied':error?.code===3?'timeout':'unavailable',fix:null});},{enableHighAccuracy:true,maximumAge:0,timeout:15000});
   if(ticket===generation&&running)watch=id;else geo.clearWatch(id);
  }catch{clear();emit({phase:'unavailable',fix:null});}
 }
 return {start,pause(reason='paused'){clear();progress.resetEvidence();emit({phase:reason,fix:null});},stop(){clear();emit({phase:'ended',fix:null});},poll(){if(running&&lastGood&&now()-lastGood>GPS_MAX_AGE)emit({phase:'stale',fix:null});},snapshot:()=>state};
}
