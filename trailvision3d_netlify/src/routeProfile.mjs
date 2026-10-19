import {metres} from './geoDistance.mjs';
import {walkingEstimate} from './walkingTime.mjs';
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
// Distance-windowed moving average. Raw GPS/barometer heights carry vertical
// noise; summing every positive step inflates ascent several times over.
export function smoothHeights(points,distances,window=50){
 if(!Number.isFinite(window)||window<=0)throw Error('Nieprawidłowe okno wygładzania wysokości.');
 const n=points.length,out=new Array(n),prefix=new Float64Array(n+1);
 const length=distances.at(-1)||0;
 for(let i=0;i<n;i++)prefix[i+1]=prefix[i]+points[i][2];
 let lo=0,hi=0;
 for(let i=0;i<n;i++){
  // Taper the window at both ends. A full 50 m window would flatten a
  // short climb into one average and lose its real elevation change.
  const radius=Math.min(window/2,distances[i],length-distances[i]);
  while(distances[i]-distances[lo]>radius)lo++;
  if(hi<i)hi=i;
  while(hi+1<n&&distances[hi+1]-distances[i]<=radius)hi++;
  out[i]=(prefix[hi+1]-prefix[lo])/(hi-lo+1);
 }
 return out;
}
// Ascent/descent with hysteresis: a change only counts once it exceeds the threshold.
export function climb(heights,from,to,threshold=2){
 if(!Number.isFinite(threshold)||threshold<0)throw Error('Nieprawidłowy próg zmiany wysokości.');
 let up=0,down=0,ref=heights[from];
 for(let i=from+1;i<=to;i++){const d=heights[i]-ref;if(d>=threshold){up+=d;ref=heights[i];}else if(d<=-threshold){down-=d;ref=heights[i];}}
 return {up,down};
}
/** @param {any} route @param {{smooth?:boolean,window?:number,threshold?:number}} [options] */
export function analyseRoute(route,options={}){
 const points=route.points,distances=routeDistances(points),elevated=Boolean(route.hasElevation)&&points.length>0&&points.every(p=>Number.isFinite(p[2]));
 const smooth=Boolean(options.smooth)&&elevated?smoothHeights(points,distances,options.window??50):null;
 function summary(from,to){
  let up=0,down=0,min=Infinity,max=-Infinity;
  if(elevated){
   for(let i=from;i<=to;i++){const height=points[i][2];min=Math.min(min,height);max=Math.max(max,height);if(!smooth&&i>from){const diff=height-points[i-1][2];if(diff>0)up+=diff;else down-=diff;}}
   if(smooth)({up,down}=climb(smooth,from,to,options.threshold??2));
  }
  const distance=(distances[to]||0)-(distances[from]||0);
  const stats={distance,up:elevated?up:null,down:elevated?down:null,min:elevated?min:null,max:elevated?max:null};
  return {...stats,minutes:walkingEstimate(stats)?.minutes};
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
