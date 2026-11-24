import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {readCandidate} from '../tools/region_candidate.mjs';
import {loadBinaryRouting} from '../src/binaryRouting.mjs';
import {loadGraphElevations,elevatedPlan} from '../src/graphElevations.mjs';
import {WalkingGraph} from '../src/routing.mjs';
import {getTripCatalog} from '../src/tripCatalog.mjs';
import {sitePages} from '../site/render.mjs';
import {weatherResponse} from '../server/weatherService.mjs';
import {imgwWarningsResponse} from '../server/imgwWarningsService.mjs';
import {imgwCoverage,IMGW_ALL_COUNTIES} from '../src/imgwWarnings.mjs';
const hash=b=>createHash('sha256').update(b).digest('hex');
for(const [id,nodeCount] of [['gory-stolowe',225252],['masyw-snieznika',124968]])test(id+' candidate preserves every source node, directed edge, elevation and bounded LOD',async()=>{
 const {index:pkg,files}=readCandidate(fileURLToPath(new URL('../prepared-regions/'+id+'/',import.meta.url)));
 assert.equal(pkg.regionId,id);
 const json=name=>JSON.parse(files.get(name)),index=json('routing.json'),binary=json('routing-binary.json');
 const read=async name=>{const b=files.get(name);assert.ok(b,name);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);};
 const graph=new WalkingGraph(await loadBinaryRouting(read,binary,index));
 const nodes=index.nodeFiles.flatMap(json),edges=index.linkFiles.flatMap(json);
 assert.equal(graph.nodeCount,nodeCount);assert.equal(nodes.length,graph.nodeCount);assert.equal(edges.length,graph.targets.length);
 nodes.forEach((point,n)=>assert.deepEqual(graph.point(n),point));
 const cursors=graph.offsets.slice(0,graph.nodeCount);for(const [a,b] of edges)assert.equal(graph.targets[cursors[a]++],b);
 const elevations=await loadGraphElevations(read,json('routing-elevations.json'),index,graph.nodeCount);
 for(const trip of getTripCatalog(id).local){
  const snaps=trip.points.map(p=>graph.nearest(p.point));assert.ok(snaps.every(p=>p.distance<250));
  const plan=elevatedPlan(graph.plan(snaps.map(p=>p.id)),elevations);
  assert.equal(plan.hasElevation,true);assert.ok(plan.points.every(p=>Number.isFinite(p[2])&&p[3]>40&&p[3]<45));
 }
 for(const name of ['trail-display.json','surface-display.json']){
  const display=json(name);assert.ok(display.levels.overview.vertices<=12000);
  for(const level of Object.values(display.levels))assert.equal(hash(files.get(level.file)),level.hash);
 }
 assert.ok(files.has('NOTICE.txt'));
});

test('both new ranges have localized public links, route pages and licensed photography',()=>{
 const pages=sitePages();
 for(const id of ['gory-stolowe','masyw-snieznika'])for(const prefix of ['', '/en', '/de']){
  for(const path of ['/', '/trasy/'])assert.ok(pages.get(prefix+path).includes('href="'+prefix+'/'+id+'/"'));
  const page=pages.get(prefix+'/'+id+'/');assert.ok(page.includes('region='+id+'&amp;pasmo='+id));
  assert.ok(page.includes('/images/'+id+'-landscape-1920.webp'));
  assert.ok(page.includes(id==='gory-stolowe'?'CC BY 3.0':'CC BY-SA 4.0'));
  for(const trip of getTripCatalog(id).local){
   const {PUBLIC_TRIPS}=publicCatalogue;const item=PUBLIC_TRIPS.find(t=>t.id===trip.id);assert.ok(item);
   const html=pages.get(prefix+'/trasy/'+item.slug+'/');assert.ok(html.includes('trasa='+trip.id));
   if(prefix)for(const text of [item.intro,item.planning,item.logistics])assert.ok(!html.includes(text),prefix+' '+trip.id+' '+text);
  }
  if(id==='gory-stolowe'){assert.ok(page.includes('https://pngs.gov.pl/komunikat-turystyczny'));assert.ok(page.includes('https://pngs.gov.pl/pies-w-parku'));}
 }
});
import * as publicCatalogue from '../site/catalog.mjs';
for(const [id,places] of [['gory-stolowe',['karlow','szczeliniec','pasterka']],['masyw-snieznika',['miedzygorze','snieznik','czarna-gora']]])test(id+' forecasts and IMGW warning scope never reuse another mountain',async()=>{
 const now=Date.parse('2026-10-26T12:00:00Z'),time=new Date(now).toISOString(),scope=imgwCoverage(id,id);
 const weather=await weatherResponse(new Request('https://batch-test.invalid/api/weather?region='+id),{now,fetcher:async url=>new Response(JSON.stringify(url.includes('imgw')?[]:{properties:{meta:{updated_at:time},timeseries:[{time,data:{instant:{details:{air_temperature:4,wind_speed:3}}}}]}}))});
 const body=await weather.json();assert.equal(body.regionId,id);assert.deepEqual(body.places.map(p=>p.id),places);assert.ok(body.places.every(p=>p.kind==='forecast'));
 assert.deepEqual(scope.counties,['0208']);
 const row={id:'synthetic-klodzko',nazwa_zdarzenia:'Silny wiatr',stopien:'2',teryt:['0208'],obowiazuje_od:'2026-10-26T10:00:00Z',obowiazuje_do:'2026-10-26T20:00:00Z',opublikowano:'2026-10-26T09:00:00Z',tresc:'Synthetic test warning.'};
 const response=await imgwWarningsResponse(new Request('https://batch-test.invalid/api/weather-warnings?region='+id+'&pasmo='+id),{now,fetcher:async()=>new Response(JSON.stringify([row]))});
 const warnings=await response.json();assert.equal(response.status,200);assert.equal(warnings.regionId,id);assert.equal(warnings.warnings.length,1);assert.deepEqual(warnings.counties,['0208']);
});

import {compactDiagram} from '../site/diagramGeometry.mjs';
test('catalogue SVG compaction bounds visual error and retains endpoints without changing route data',()=>{
 const straight=Array.from({length:200},(_,i)=>[i,20]);assert.deepEqual(compactDiagram(straight),[straight[0],straight.at(-1)]);
 const corner=[[0,0],[25,0],[50,0],[50,50],[0,50],[0,0]];assert.deepEqual(compactDiagram(corner),[[0,0],[50,0],[50,50],[0,50],[0,0]]);
 const points=Array.from({length:400},(_,i)=>[i,Math.sin(i/20)*10]),copy=structuredClone(points),result=compactDiagram(points);
 assert.deepEqual(points,copy);assert.deepEqual(result[0],points[0]);assert.deepEqual(result.at(-1),points.at(-1));
 for(const [x,y] of points){let nearest=Infinity;for(let i=1;i<result.length;i++){const a=result[i-1],b=result[i],dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy)));nearest=Math.min(nearest,Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy));}assert.ok(nearest<=1.000001);}
});
