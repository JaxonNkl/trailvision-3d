// Card-level effort from the same estimates the cards print (walking time and smoothed ascent).
// It describes physical effort only, never technical difficulty or trail condition.
export const EFFORT_LABELS=['lekki','umiarkowany','duży'];
export function tripEffort(route){
 const minutes=route?.walkingMinutes,up=route?.up;
 if(!Number.isFinite(minutes)||!Number.isFinite(up))return null;
 if(minutes<=150&&up<=450)return 1;
 if(minutes>300||up>950)return 3;
 return 2;
}
// Time buckets used by the discovery filters and the hero shortcuts.
export const DURATION_BUCKETS=[['krotko',0,120],['pol-dnia',120,240],['caly-dzien',240,Infinity]];
export function durationBucket(minutes){return Number.isFinite(minutes)?DURATION_BUCKETS.find(([,min,max])=>minutes>min-1e-9&&minutes<=max)?.[0]??null:null;}
// Out-and-back routes retrace the same line home; drawing the shared return again adds bytes, not information.
// Drops the tail that mirrors the start (keeping the final point), leaves the turnaround as it is.
export function trimRetrace(points){
 const n=points.length;let k=0;
 while(k<n>>1&&points[k]===points[n-1-k])k++;
 return k<3?points:points.slice(0,n-k+1);
}
