export function createFrameSample(){
 let first,last,frames=0;const intervals=[];
 return {
  frame(time){if(!Number.isFinite(time)||last!==undefined&&time<=last)return;if(first===undefined)first=time;else if(intervals.length<5000)intervals.push(time-last);last=time;frames++;},
  finish(){
   const sorted=[...intervals].sort((a,b)=>a-b),elapsed=last-first;
   return {frames,fps:frames>1&&elapsed>0?(frames-1)*1000/elapsed:0,p95ms:sorted.length?sorted[Math.ceil(sorted.length*.95)-1]:null,slowFrames:intervals.filter(ms=>ms>50).length,elapsedMs:Number.isFinite(elapsed)?elapsed:0};
  },
 };
}
// Current renderer parameters that must stay unchanged during a comparable run.
export function frameContextKey(context){
 return JSON.stringify({layer:context.layer,terrain:context.terrain,layers:context.layers,width:context.width,height:context.height,pixelRatio:context.pixelRatio});
}
