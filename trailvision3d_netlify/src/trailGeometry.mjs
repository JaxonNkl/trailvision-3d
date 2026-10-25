export const TRAIL_COLORS={red:'#e53935',blue:'#1976d2',green:'#27994a',yellow:'#f4d03f',black:'#222222'};
export function trailColor(tags={}){
 for(const key of ['osmc:symbol','colour','color','route_marker','trailblazed']){
  for(const part of String(tags[key]||'').toLowerCase().split(/[:;,_\s-]+/))if(TRAIL_COLORS[part])return TRAIL_COLORS[part];
 }
 return null;
}
// Iterative Douglas–Peucker in local metre coordinates. Keeps original vertices
// (including both ends and closed loops); used ONLY for the display catalogue.
export function simplifyTrail(points,tolerance){
 if(points.length<=2)return points.slice();
 const scaleX=111320*Math.cos(points.reduce((sum,p)=>sum+p[1],0)/points.length*Math.PI/180),scaleY=111320;
 const keep=new Uint8Array(points.length);keep[0]=keep[points.length-1]=1;
 const stack=[[0,points.length-1]],threshold=tolerance*tolerance;
 while(stack.length){
  const [first,last]=stack.pop(),a=points[first],b=points[last];
  const dx=(b[0]-a[0])*scaleX,dy=(b[1]-a[1])*scaleY,den=dx*dx+dy*dy;
  let max=threshold,split=-1;
  for(let i=first+1;i<last;i++){
   const px=(points[i][0]-a[0])*scaleX,py=(points[i][1]-a[1])*scaleY;
   const t=den?Math.max(0,Math.min(1,(px*dx+py*dy)/den)):0;
   const distance=(px-t*dx)**2+(py-t*dy)**2;
   if(distance>max){max=distance;split=i;}
  }
  if(split!==-1){keep[split]=1;stack.push([first,split],[split,last]);}
 }
 const simplified=points.filter((_,i)=>keep[i]);
 // A tiny closed trail must not collapse to two identical end points: Cesium
 // discards such geometry, so its instance attributes would be unavailable.
 if(points[0][0]===points.at(-1)[0]&&points[0][1]===points.at(-1)[1]&&simplified.length<4)return points.slice();
 return simplified;
}
export function trailBounds(points){
 const box=[Infinity,Infinity,-Infinity,-Infinity];
 for(const [x,y] of points){box[0]=Math.min(box[0],x);box[1]=Math.min(box[1],y);box[2]=Math.max(box[2],x);box[3]=Math.max(box[3],y);}
 return box;
}
export function intersects(a,b){return a[0]<=b[2]&&a[2]>=b[0]&&a[1]<=b[3]&&a[3]>=b[1];}
export function contains(a,b){return a[0]<=b[0]&&a[1]<=b[1]&&a[2]>=b[2]&&a[3]>=b[3];}
export const TRAIL_VERTEX_BUDGET=12000;
export function trailLevel(height,current){
 // Hysteresis prevents rebuilding while the camera hovers around a threshold.
 if(current==='detail'&&height<6500)return 'detail';
 if(current==='overview'&&height>15000)return 'overview';
 if(current==='region'&&height>=4500&&height<=22000)return 'region';
 return height>18000?'overview':height>5500?'region':'detail';
}
export function selectTrails(data,bbox,colors){
 const lines=data.lines.filter(line=>(!colors||colors.has(line.color))&&intersects(line.bbox,bbox));
 return {lines,vertices:lines.reduce((sum,line)=>sum+line.points.length,0)};
}
export function bufferedTrailBounds(box,region){
 // Quantized, padded bounds: small camera movements reuse the same geometry.
 const step=.04,pad=.04;
 return [Math.max(region[0],Math.floor((box[0]-pad)/step)*step),Math.max(region[1],Math.floor((box[1]-pad)/step)*step),Math.min(region[2],Math.ceil((box[2]+pad)/step)*step),Math.min(region[3],Math.ceil((box[3]+pad)/step)*step)];
}

// LOD is relative to terrain below the camera, not sea level. If the terrain
// tile is not loaded yet, retain the previous safe absolute-height fallback.
export function cameraGroundClearance(altitude,ground){
 if(!Number.isFinite(altitude))return Infinity;
 return Math.max(0,altitude-(Number.isFinite(ground)?ground:0));
}
