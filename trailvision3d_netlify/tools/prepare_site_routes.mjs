import {readFileSync,writeFileSync} from 'node:fs';
import {WalkingGraph} from '../src/routing.mjs';
import {loadBinaryRouting} from '../src/binaryRouting.mjs';
import {getRegion} from '../src/regionCatalog.mjs';
import {PUBLIC_TRIPS,REGIONS} from '../site/catalog.mjs';
const routes={},networkVersions={};
for(const id of ['karkonosze-izery','gory-sowie','rudawy-janowickie','gory-stolowe','masyw-snieznika','tatry','bieszczady']){
 const region=getRegion(id),root=new URL('../public'+region.dataPath,import.meta.url);
 const json=name=>JSON.parse(readFileSync(new URL(name,root))),index=json('routing.json'),binary=json('routing-binary.json');
 const data=await loadBinaryRouting(async name=>{const b=readFileSync(new URL(name,root));return b.buffer.slice(b.byteOffset,b.byteOffset+b.length);},binary,index),graph=new WalkingGraph(data);
 networkVersions[id]=data.version;
 for(const trip of PUBLIC_TRIPS.filter(trip=>REGIONS.find(r=>r.id===trip.region).mapRegion===id)){
  const anchors=trip.points.map(p=>graph.nearest(p.point));if(anchors.some(p=>p.distance>250))throw Error('Bad anchor: '+trip.id);
  const route=graph.plan(anchors.map(p=>p.id)),step=Math.max(1,Math.ceil(route.points.length/140));
  const outline=route.points.filter((_,i)=>i%step===0||i===route.points.length-1).map(p=>p.slice(0,2));
  routes[trip.id]={regionId:id,networkVersion:data.version,distance:Math.round(route.distance),outline,maxSnap:Math.round(Math.max(...anchors.map(p=>p.distance)))};
  console.log(trip.id,(route.distance/1000).toFixed(2),'km');
 }
}
writeFileSync(new URL('../site/routes.json',import.meta.url),JSON.stringify({networkVersions,routes},null,2)+'\n');
