// Use the system's UI face consistently; no remote font download or late font swap.
const family='system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
export const MAP_LABEL_FONT=`600 14px ${family}`;
export const MAP_LABEL_SMALL_FONT=`500 13px ${family}`;
export const MAP_LABEL_EMPHASIS_FONT=`600 15px ${family}`;
export const MAP_PIXEL_BUDGET=3000000;
// Desktop GPUs can afford full Retina on large windows, where the map's place names need it.
export const DESKTOP_PIXEL_BUDGET=9000000;
// Preserve Retina text while bounding extra fill-rate on DPR 3–4 phones and large displays.
// Cesium's native DPR is enabled; resolutionScale is relative to that native DPR.
export function mapResolution(width,height,dpr=1,budget=MAP_PIXEL_BUDGET){
 const native=Number.isFinite(dpr)&&dpr>0?dpr:1;
 const area=Math.max(1,Number.isFinite(width)&&width>0?width:1)*Math.max(1,Number.isFinite(height)&&height>0?height:1);
 const ratio=Math.min(native,2,Math.max(1,Math.sqrt(budget/area)));
 return {ratio,scale:ratio/native};
}

// Measure with the same font used by Cesium. Cache only a bounded set of names.
export function createLabelMeasure(context){
 const cache=new Map();
 return (text,font=MAP_LABEL_FONT)=>{
  const key=font+'\n'+text;
  if(cache.has(key))return cache.get(key);
  let width=String(text).length*8;
  if(context){context.font=font;width=context.measureText(String(text)).width;}
  if(cache.size>=512)cache.clear();
  cache.set(key,width);return width;
 };
}
