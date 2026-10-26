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
const id='gory-sowie',hash=b=>createHash('sha256').update(b).digest('hex');
test('Sowie candidate preserves every source node and directed edge, elevations and bounded LODs',async()=>{
 const {index:pkg,files}=readCandidate(fileURLToPath(new URL('../prepared-regions/gory-sowie/',import.meta.url)));
 assert.equal(pkg.regionId,id);
 const json=name=>JSON.parse(files.get(name)),index=json('routing.json'),binary=json('routing-binary.json');
 const read=async name=>{const b=files.get(name);assert.ok(b,name);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);};
 const graph=new WalkingGraph(await loadBinaryRouting(read,binary,index));
 const nodes=index.nodeFiles.flatMap(json),edges=index.linkFiles.flatMap(json);
 assert.equal(graph.nodeCount,222657);assert.equal(nodes.length,graph.nodeCount);assert.equal(edges.length,graph.targets.length);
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
test('Sowie public navigation and three route pages retain the selected language and graph',()=>{
 const pages=sitePages();
 for(const prefix of ['', '/en', '/de']){
  for(const path of ['/', '/trasy/'])assert.ok(pages.get(prefix+path).includes('href="'+prefix+'/'+id+'/"'));
  const page=pages.get(prefix+'/'+id+'/');assert.ok(page.includes('region='+id+'&amp;pasmo='+id));
  assert.ok(page.includes('/images/'+id+'-landscape-1920.webp'));assert.ok(page.includes('CC BY-SA 4.0'));
  assert.ok(!page.includes('komunikat-turystyczny'));
 }
});
test('Sowie forecasts use local places and warning cache is scoped to the expanded county set',async()=>{
 const now=Date.parse('2026-10-26T12:00:00Z'),time=new Date(now).toISOString();
 const weather=await weatherResponse(new Request('https://sowie-test.invalid/api/weather?region='+id),{now,fetcher:async url=>new Response(JSON.stringify(url.includes('imgw')?[]:{properties:{meta:{updated_at:time},timeseries:[{time,data:{instant:{details:{air_temperature:4,wind_speed:3}}}}]}}))});
 const body=await weather.json();assert.equal(body.regionId,id);
 assert.deepEqual(body.places.map(p=>p.id),['sowie-sokolec','wielka-sowa','kalenica']);assert.ok(body.places.every(p=>p.kind==='forecast'));
 const scope=imgwCoverage(id,id);assert.deepEqual(scope.counties,['0202','0208','0219','0221','0224']);
 const row={id:'synthetic-sowie-warning',nazwa_zdarzenia:'Silny wiatr',stopien:'2',teryt:['0202'],obowiazuje_od:'2026-10-26T10:00:00Z',obowiazuje_do:'2026-10-26T20:00:00Z',opublikowano:'2026-10-26T09:00:00Z',tresc:'Synthetic test warning.'};
 let cacheKey;
 const response=await imgwWarningsResponse(new Request('https://sowie-test.invalid/api/weather-warnings?region='+id+'&pasmo='+id),{now,cache:{match:async key=>{cacheKey=key.url;},put:async()=>{}},fetcher:async()=>new Response(JSON.stringify([row]))});
 const warnings=await response.json();assert.equal(response.status,200);assert.equal(warnings.regionId,id);assert.equal(warnings.warnings.length,1);
 for(const code of IMGW_ALL_COUNTIES)assert.ok(cacheKey.includes(code));
});
