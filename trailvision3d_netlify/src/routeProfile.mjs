import {metres} from './routing.mjs';
export function routeDistances(points){const distances=[0];for(let i=1;i<points.length;i++)distances.push(distances[i-1]+metres(points[i-1],points[i]));return points.length?distances:[];}
export function elevationIndices(route,limit=1200){
 const distances=routeDistances(route.points),count=distances.length;if(!count)return [];
 const keep=new Set([0,count-1]);for(const leg of route.legs||[]){keep.add(leg.fromIndex);keep.add(leg.toIndex);}
 const slots=Math.max(0,limit-keep.size),step=Math.max(50,distances.at(-1)/Math.max(1,slots));
 let last=0;for(let i=1;i<count-1&&keep.size<limit;i++)if(distances[i]-last>=step){keep.add(i);last=distances[i];}
 return [...keep].sort((a,b)=>a-b);
}
export function applyElevations(route,indices,heights){
 if(indices.length!==heights.length||indices[0]!==0||indices.at(-1)!==route.points.length-1||!heights.every(Number.isFinite))throw Error('Niepełne wysokości terenu.');
 const distances=routeDistances(route.points),points=route.points.map(p=>p.slice(0,2));
 for(let i=1;i<indices.length;i++){
  const a=indices[i-1],b=indices[i],length=distances[b]-distances[a];
  for(let j=a;j<=b;j++){const f=length?(distances[j]-distances[a])/length:0;points[j]=[...points[j],heights[i-1]+(heights[i]-heights[i-1])*f];}
 }
 return points;
}
export function analyseRoute(route){
 const points=route.points,distances=routeDistances(points),elevated=Boolean(route.hasElevation)&&points.length>0&&points.every(p=>Number.isFinite(p[2]));
 function summary(from,to){
  let up=0,down=0,min=Infinity,max=-Infinity;
  if(elevated)for(let i=from;i<=to;i++){const height=points[i][2];min=Math.min(min,height);max=Math.max(max,height);if(i>from){const diff=height-points[i-1][2];if(diff>0)up+=diff;else down-=diff;}}
  const distance=(distances[to]||0)-(distances[from]||0);
  return {distance,up:elevated?up:null,down:elevated?down:null,min:elevated?min:null,max:elevated?max:null,minutes:(distance/4000+(elevated?up/600:0))*60};
 }
 return {...summary(0,points.length-1),distances,elevated,legs:(route.legs||[]).map(leg=>({...leg,...summary(leg.fromIndex,leg.toIndex)}))};
}
export function indexAtDistance(distances,target){
 if(!distances.length)return -1;let lo=0,hi=distances.length-1;
 while(lo<hi){const mid=(lo+hi)>>1;if(distances[mid]<target)lo=mid+1;else hi=mid;}
 return lo>0&&target-distances[lo-1]<distances[lo]-target?lo-1:lo;
}
export function profilePlotIndices(points,limit=600){
 if(points.length<=limit)return points.map((_,i)=>i);
 const indices=new Set([0,points.length-1]),step=Math.ceil(points.length/Math.floor((limit-2)/2));
 for(let start=0;start<points.length;start+=step){let low=start,high=start;for(let i=start;i<Math.min(points.length,start+step);i++){if(points[i][2]<points[low][2])low=i;if(points[i][2]>points[high][2])high=i;}indices.add(low);indices.add(high);}
 return [...indices].sort((a,b)=>a-b);
}
export function formatDuration(minutes){
 if(!Number.isFinite(minutes)||minutes<0)return '—';
 const rounded=Math.round(minutes),hours=Math.floor(rounded/60),rest=rounded%60;
 return hours?`${hours} h${rest?' '+rest+' min':''}`:`${rounded} min`;
}
