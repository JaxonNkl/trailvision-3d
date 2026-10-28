// Offline only: verify candidate reachability before shipping a bounded catalogue.
import {readFileSync,writeFileSync} from 'node:fs';import {gunzipSync} from 'node:zlib';import {createHash} from 'node:crypto';
import {createSwissGraph,validateSwissGraph} from '../pilot-szwajcaria/routing.mjs';
const root=new URL('../',import.meta.url),candidates=JSON.parse(readFileSync(process.argv[2],'utf8'));
const quotas={town:150,peak:160,pass:100,station:100,viewpoint:50,waterfall:40},output={},audit={source:'©swisstopo · swissNAMES3D 2026',sourceUrl:'https://data.geo.admin.ch/ch.swisstopo.swissnames3d/swissnames3d_2026/swissnames3d_2026_2056.csv.zip',terms:'https://www.swisstopo.admin.ch/en/terms-and-conditions',selection:'Within region; snap within 200m to the main connected component in mountain mode. Per-kind quotas with spatial round-robin; not an accessibility or SAC grade claim.',quotas,regions:{}};
for(const [region,file] of [['swiss-alps','graph-manifest.json'],['swiss-engadin','engadin-manifest.json']]){
 const manifest=JSON.parse(readFileSync(new URL('pilot-szwajcaria/'+file,root))),raw=gunzipSync(readFileSync(new URL('public/data/swiss-pilot/'+manifest.file,root)));
 if(createHash('sha256').update(raw).digest('hex')!==manifest.hash)throw Error('Wrong graph hash');
 const source=validateSwissGraph(JSON.parse(raw),manifest),network=createSwissGraph(source,'mountain'),seen=new Set(),seenIds=new Set(),valid=[];
 for(const point of candidates[region]){
  const name=point.tags.name.toLocaleLowerCase().normalize('NFKC'),key=name+':'+Math.round(point.lon*1000)+':'+Math.round(point.lat*1000);
  if(seen.has(key)||seenIds.has(point.id))continue;
  try{const snap=network.snap([point.lon,point.lat]);if(snap.distance>200||network.graph.component[snap.id]!==network.graph.mainComponent)continue;point.trailDistance=Math.round(snap.distance);valid.push(point);seen.add(key);seenIds.add(point.id);}catch{}
 }
 const selected=[];
 for(const [kind,quota] of Object.entries(quotas)){
  const cells=new Map();
  for(const point of valid.filter(p=>p.kind===kind).sort((a,b)=>a.trailDistance-b.trailDistance||a.tags.name.localeCompare(b.tags.name,'de'))){
   const cell=Math.floor(point.lon/.025)+':'+Math.floor(point.lat/.025);if(!cells.has(cell))cells.set(cell,[]);cells.get(cell).push(point);
  }
  let groups=[...cells.entries()].sort(([a],[b])=>a.localeCompare(b)).map(([,points])=>points);
  if(groups.length>quota)groups=Array.from({length:quota},(_,i)=>groups[Math.floor(i*(groups.length-1)/(quota-1))]);
  let count=0;
  while(count<quota&&groups.some(g=>g.length))for(const group of groups){if(!group.length||count>=quota)continue;selected.push(group.shift());count++;}
 }
 output[region]={towns:selected.filter(p=>p.kind==='town'),nature:selected.filter(p=>p.kind!=='town')};
 audit.regions[region]={routingVersion:manifest.version,graphHash:manifest.hash,candidates:candidates[region].length,reachable:valid.length,selected:selected.length,kinds:Object.fromEntries(Object.keys(quotas).map(kind=>[kind,selected.filter(p=>p.kind===kind).length]))};
}
writeFileSync(new URL('src/swissPlanningPoints.json',root),JSON.stringify(output)+'\n');writeFileSync(new URL('docs/SWISS-PLANNING-POINTS-AUDIT.json',root),JSON.stringify(audit,null,2)+'\n');console.log(JSON.stringify(audit.regions,null,2));
