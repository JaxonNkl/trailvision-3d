import {routeMetrics} from '../site/routeMetrics.mjs';
import {loadGraphElevations,elevatedPlan} from '../src/graphElevations.mjs';
import {gunzipSync} from 'node:zlib';
import {createSwissGraph,planSwissRoute,validateSwissGraph} from '../pilot-szwajcaria/routing.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
import {WalkingGraph} from '../src/routing.mjs';
import {loadBinaryRouting} from '../src/binaryRouting.mjs';
import {getRegion} from '../src/regionCatalog.mjs';
import {PUBLIC_TRIPS,REGIONS} from '../site/catalog.mjs';
const routes={},networkVersions={};
for(const id of ['karkonosze-izery','gory-sowie','rudawy-janowickie','gory-stolowe','masyw-snieznika','tatry','beskid-slaski','beskid-zywiecki','bieszczady']){
 const region=getRegion(id),root=new URL('../public'+region.dataPath,import.meta.url);
 const json=name=>JSON.parse(readFileSync(new URL(name,root))),index=json('routing.json'),binary=json('routing-binary.json');
 const data=await loadBinaryRouting(async name=>{const b=readFileSync(new URL(name,root));return b.buffer.slice(b.byteOffset,b.byteOffset+b.length);},binary,index),graph=new WalkingGraph(data);
 data.elevations=await loadGraphElevations(async name=>{const b=readFileSync(new URL(name,root));return b.buffer.slice(b.byteOffset,b.byteOffset+b.length);},json('routing-elevations.json'),index,binary.nodeCount);
 networkVersions[id]=data.version;
 for(const trip of PUBLIC_TRIPS.filter(trip=>REGIONS.find(r=>r.id===trip.region).mapRegion===id)){
  const anchors=trip.points.map(p=>graph.nearest(p.point));if(anchors.some(p=>p.distance>250))throw Error('Bad anchor: '+trip.id);
  const route=elevatedPlan(graph.plan(anchors.map(p=>p.id)),data.elevations),step=Math.max(1,Math.ceil(route.points.length/140));
  const outline=route.points.filter((_,i)=>i%step===0||i===route.points.length-1).map(p=>p.slice(0,2));
  routes[trip.id]={regionId:id,networkVersion:data.version,distance:Math.round(route.distance),...routeMetrics(route),outline,maxSnap:Math.round(Math.max(...anchors.map(p=>p.distance)))};
  console.log(trip.id,(route.distance/1000).toFixed(2),'km');
 }
}
for(const [regionId,manifestFile]of [['swiss-alps','graph-manifest.json'],['swiss-engadin','engadin-manifest.json']]){
const swissManifest=JSON.parse(readFileSync(new URL('../pilot-szwajcaria/'+manifestFile,import.meta.url)));
const swissData=validateSwissGraph(JSON.parse(gunzipSync(readFileSync(new URL('../public/data/swiss-pilot/'+swissManifest.file,import.meta.url)))),swissManifest),swissNetwork=createSwissGraph(swissData,'mountain');
networkVersions[regionId]=swissData.version;
for(const trip of PUBLIC_TRIPS.filter(trip=>trip.region===regionId)){
 const route=planSwissRoute(swissNetwork,swissData,trip.points.map(p=>p.point)),step=Math.max(1,Math.ceil(route.points.length/140));
 routes[trip.id]={regionId,networkVersion:swissData.version,distance:Math.round(route.distance),...routeMetrics(route),outline:route.points.filter((_,i)=>i%step===0||i===route.points.length-1).map(p=>p.slice(0,2)),maxSnap:Math.round(Math.max(...route.snapped.map(p=>p.distance)))};
 console.log(trip.id,(route.distance/1000).toFixed(2),'km');
}
}
writeFileSync(new URL('../site/routes.json',import.meta.url),JSON.stringify({networkVersions,routes},null,2)+'\n');
