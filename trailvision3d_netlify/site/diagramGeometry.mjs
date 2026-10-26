// Display-only Douglas–Peucker in SVG viewBox units. Never used by routing.
export function compactDiagram(points,tolerance=.6){
 if(points.length<3)return points;
 const keep=new Set([0,points.length-1]),stack=[[0,points.length-1]];
 while(stack.length){
  const [first,last]=stack.pop(),a=points[first],b=points[last],dx=b[0]-a[0],dy=b[1]-a[1],length=dx*dx+dy*dy;
  let farthest=-1,maximum=tolerance*tolerance;
  for(let i=first+1;i<last;i++){
   const p=points[i],t=length?Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/length)):0;
   const distance=(p[0]-a[0]-t*dx)**2+(p[1]-a[1]-t*dy)**2;
   if(distance>maximum){maximum=distance;farthest=i;}
  }
  if(farthest>=0){keep.add(farthest);stack.push([first,farthest],[farthest,last]);}
 }
 return points.filter((_,i)=>keep.has(i));
}
