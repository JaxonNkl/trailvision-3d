// Pure helpers for the "Na trasie" panel and the kilometre marks on the map.
// Distances follow the drawn route; nothing here changes the route itself.
import {metres} from './geoDistance.mjs';

export function cumulativeDistances(points){
 const out=new Array(points.length);let sum=0;
 for(let i=0;i<points.length;i++){if(i)sum+=metres(points[i-1],points[i]);out[i]=sum;}
 return out;
}

// 1 km marks on day hikes, sparser ones on long routes so the map stays readable.
export function kilometreStep(totalMetres){
 if(!(totalMetres>0))return 0;
 return totalMetres<=20000?1000:totalMetres<=60000?5000:10000;
}

export function kilometreMarks(points,{step,cumulative=cumulativeDistances(points)}={}){
 const total=cumulative.at(-1)||0;step??=kilometreStep(total);
 const marks=[];if(!step||points.length<2)return marks;
 let segment=1;
 for(let at=step;at<total-step*.25;at+=step){
  while(segment<points.length-1&&cumulative[segment]<at)segment++;
  const a=points[segment-1],b=points[segment],span=cumulative[segment]-cumulative[segment-1]||1;
  const f=Math.min(1,Math.max(0,(at-cumulative[segment-1])/span));
  marks.push({km:at/1000,point:[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f]});
 }
 return marks;
}

// Where along the route a place is, if it lies within `maxOffset` metres of it.
// Uses a local flat projection per segment: accurate to metres at hiking scale.
export function placesAlongRoute(points,places,{maxOffset=150,cumulative=cumulativeDistances(points)}={}){
 if(points.length<2)return [];
 const r=Math.PI/180,R=6371000;
 const found=[];
 for(const place of places){
  const p=[place.lon,place.lat];let best;
  for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i],cos=Math.cos(a[1]*r);
   const bx=(b[0]-a[0])*r*cos*R,by=(b[1]-a[1])*r*R,px=(p[0]-a[0])*r*cos*R,py=(p[1]-a[1])*r*R;
   const len2=bx*bx+by*by,t=len2?Math.min(1,Math.max(0,(px*bx+py*by)/len2)):0;
   const off=Math.hypot(px-bx*t,py-by*t);
   if(!best||off<best.off)best={off,at:cumulative[i-1]+t*Math.sqrt(len2)};
  }
  if(best&&best.off<=maxOffset)found.push({...place,km:best.at/1000,offset:best.off});
 }
 // One entry per name: the same hut is often in two catalogues a few metres apart.
 const byName=new Map();
 for(const item of found.sort((a,b)=>a.offset-b.offset))if(!byName.has(item.name))byName.set(item.name,item);
 return [...byName.values()].sort((a,b)=>a.km-b.km);
}

// Stops the walker chose: start, via points and destination, with their kilometre.
export function waypointKilometres(legs,cumulative,names){
 if(!legs?.length)return [];
 const stops=[{name:names[0],km:0,kind:'start'}];
 legs.forEach((leg,i)=>stops.push({name:names[i+1],km:(cumulative[leg.toIndex]||0)/1000,kind:i===legs.length-1?'end':'via'}));
 return stops;
}

// One formatter for every distance shown in the planner, so panels never mix 4.26 and 4,3.
export const formatKm=(km,locale='pl-PL',digits=1)=>{const scale=10**digits;return (Math.round(km*scale)/scale).toLocaleString(locale,{minimumFractionDigits:digits,maximumFractionDigits:digits})+' km';};

// The route point at a distance from the start, with height when the route has it.
export function pointAtDistance(points,at,cumulative=cumulativeDistances(points)){
 if(!points.length)return undefined;
 if(at<=0)return points[0];
 let i=1;while(i<points.length-1&&cumulative[i]<at)i++;
 const a=points[i-1],b=points[i],span=cumulative[i]-cumulative[i-1]||1,f=Math.min(1,Math.max(0,(at-cumulative[i-1])/span));
 return a.map((value,k)=>Number.isFinite(value)&&Number.isFinite(b[k])?value+(b[k]-value)*f:value);
}
