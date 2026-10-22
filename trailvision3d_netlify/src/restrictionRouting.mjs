import {freshRestrictions,restrictionActive,validDay,warsawDay,validateRestrictionPayload} from './trailRestrictions.mjs';
// Only a unique, near-collinear match within 6 m is eligible for avoidance.
// The separate 80 m proximity check remains a warning, never a routing mask.
export function restrictionEdgeMask(graph,options,now=Date.now()){
 const blocked=new Set();if(!options)return blocked;
 // Historical OSM dog=no tags use exact graph-node/edge identity, not buffers.
 // Missing tags never mean dog access is allowed.
 const dog=options.dogData;
 if(dog){
  validateRestrictionPayload(dog,dog.regionId);
  if(dog.format!=='osm-dog-v1'||dog.routingVersion!==graph.version)throw Error('Dane zasad dla psów nie pasują do sieci.');
  const nodeAt=p=>{const [x,y]=graph.cell(p).split(',').map(Number);for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)for(const node of graph.grid.get(`${x+dx},${y+dy}`)||[]){const q=graph.point(node);if(Math.abs(q[0]-p[0])<.00000011&&Math.abs(q[1]-p[1])<.00000011)return node;}return -1;};
  for(const row of dog.records)for(const path of row.paths)for(let i=1;i<path.length;i++){
   const a=nodeAt(path[i-1]),b=nodeAt(path[i]);if(a<0||b<0)continue;
   for(const [from,to] of [[a,b],[b,a]])for(let edge=graph.offsets[from];edge<graph.offsets[from+1];edge++)if(graph.targets[edge]===to)blocked.add(edge);
  }
 }
 const {data,day}=options;
 if(!validDay(day)||!freshRestrictions(data,now))return blocked;
 validateRestrictionPayload(data,data.regionId);
 // A current feed cannot certify future or historical access.
 if(day!==warsawDay(now))return blocked;
 const paths=data.records.filter(r=>r.kind==='closed'&&restrictionActive(r,day)===true).flatMap(r=>r.paths);
 let samples=0;
 for(const path of paths)for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i],cos=Math.cos((a[1]+b[1])*Math.PI/360),scaleX=111320*cos,scaleY=111320;
  const vx=(b[0]-a[0])*scaleX,vy=(b[1]-a[1])*scaleY,len=Math.hypot(vx,vy);if(len<1)continue;
  const steps=Math.max(1,Math.ceil(len/8));
  for(let s=0;s<steps;s++){
   if(++samples>50000)throw Error('Za duża warstwa ograniczeń do wyznaczenia objazdu.');
   const t=(s+.5)/steps,p=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],cx=Math.floor(p[0]/.005),cy=Math.floor(p[1]/.005),candidates=[];
   for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)for(const node of graph.grid.get(`${cx+dx},${cy+dy}`)||[]){
    const q=graph.point(node),qx=(q[0]-p[0])*scaleX,qy=(q[1]-p[1])*scaleY;
    for(let edge=graph.offsets[node];edge<graph.offsets[node+1];edge++){
     const other=graph.targets[edge];if(other<node&&graph.hasEdge(other,node))continue;
     const r=graph.point(other),ex=(r[0]-q[0])*scaleX,ey=(r[1]-q[1])*scaleY,el=Math.hypot(ex,ey);if(el<1||Math.abs((ex*vx+ey*vy)/(el*len))<.96)continue;
     const u=-(qx*ex+qy*ey)/(el*el);if(u<.1||u>.9)continue;
     const distance=Math.hypot(qx+ex*u,qy+ey*u);if(distance<=12)candidates.push({node,other,edge,distance});
    }
   }
   candidates.sort((x,y)=>x.distance-y.distance);const best=candidates[0];if(!best||best.distance>6)continue;
   const rival=candidates.find(c=>c.node!==best.node&&c.node!==best.other&&c.other!==best.node&&c.other!==best.other);
   if(rival&&rival.distance<best.distance+4)continue;
   blocked.add(best.edge);
   for(let edge=graph.offsets[best.other];edge<graph.offsets[best.other+1];edge++)if(graph.targets[edge]===best.node)blocked.add(edge);
  }
 }
 return blocked;
}
