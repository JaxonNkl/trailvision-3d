// The WCS raster contains cell-centre samples, ordered north to south.
// Clamp to outer centres; never interpret missing cells as sea level.
export function validatePilotRegion(region, heights) {
  const {bbox,gridSize,maxImageLevel}=region;
  if(!Array.isArray(bbox)||bbox.length!==4||!bbox.every(Number.isFinite)||bbox[0]>=bbox[2]||bbox[1]>=bbox[3])throw Error('Nieprawidłowy zasięg pilota');
  if(![257,1025].includes(gridSize)||![2,3].includes(maxImageLevel)||heights.length!==gridSize**2)throw Error('Niepełna paczka terenu pilota');
  if(!heights.every(h=>Number.isFinite(h)&&h>5000&&h<30000))throw Error('Brak prawidłowych wysokości w paczce');
  return region;
}
export function decodePilotHeights(buffer,size=257) {
  if(![257,1025].includes(size)||buffer.byteLength!==size*size*2)throw Error('Niepełny plik wysokości');
  const view=new DataView(buffer),out=new Int16Array(size**2);
  for(let i=0;i<out.length;i++)out[i]=view.getInt16(i*2,true);
  return out;
}
export function pilotGeometricError(width,size,level,maxLevel){
  // Exact zero becomes Infinity in Cesium imagery selection; its integer cast
  // then returns level zero. A tiny finite error stops terrain refinement while
  // preserving selection of the highest available imagery at the final LOD.
  return level>=maxLevel?1e-6:width/(size-1)/2**level;
}
export function samplePilotHeight(heights,size,bbox,longitude,latitude) {
  if(!Number.isFinite(longitude)||!Number.isFinite(latitude))throw Error('Nieprawidłowa pozycja');
  const [west,south,east,north]=bbox;
  const x=Math.max(0,Math.min(size-1,(longitude-west)/(east-west)*size-.5));
  const y=Math.max(0,Math.min(size-1,(north-latitude)/(north-south)*size-.5));
  const x0=Math.floor(x),y0=Math.floor(y),x1=Math.min(size-1,x0+1),y1=Math.min(size-1,y0+1),fx=x-x0,fy=y-y0;
  const northValue=heights[y0*size+x0]*(1-fx)+heights[y0*size+x1]*fx;
  const southValue=heights[y1*size+x0]*(1-fx)+heights[y1*size+x1]*fx;
  return (northValue*(1-fy)+southValue*fy)/10;
}
export function summarizePilotFrames(intervals) {
  const sorted=intervals.filter(n=>Number.isFinite(n)&&n>0).sort((a,b)=>a-b);
  if(sorted.length<20)throw Error('Za mało klatek do pomiaru');
  const total=sorted.reduce((sum,n)=>sum+n,0);
  return {frames:sorted.length,fps:Math.round(sorted.length/total*10000)/10,p95Ms:Math.round(sorted[Math.ceil(sorted.length*.95)-1]*10)/10,over50Ms:sorted.filter(n=>n>50).length};
}
