import {readFileSync,writeFileSync} from 'node:fs';
import {WalkingGraph} from '../src/routing.mjs';
import {loadRoutingData} from '../src/loadRouting.mjs';
import {TRIP_CATALOG,REGIONAL_TRIPS} from '../src/tripCatalog.mjs';
const root=new URL('../public/data/',import.meta.url);
const data=await loadRoutingData(async name=>JSON.parse(readFileSync(new URL(name,root))));
const graph=new WalkingGraph(data),routes={};
for(const trip of [...TRIP_CATALOG,REGIONAL_TRIPS[0]]){
 const anchors=trip.points.map(p=>graph.nearest(p.point));
 const route=graph.plan(anchors.map(p=>p.id));
 const step=Math.max(1,Math.ceil(route.points.length/140));
 const outline=route.points.filter((_,i)=>i%step===0||i===route.points.length-1).map(p=>p.slice(0,2));
 routes[trip.id]={distance:Math.round(route.distance),outline,maxSnap:Math.round(Math.max(...anchors.map(p=>p.distance)))};
 console.log(trip.id,(route.distance/1000).toFixed(2),'km');
}
writeFileSync(new URL('../site/routes.json',import.meta.url),JSON.stringify({networkVersion:data.version,routes},null,2)+'\n');
