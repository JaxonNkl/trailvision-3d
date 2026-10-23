import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import zlib from 'node:zlib';import {createHash} from 'node:crypto';
import manifest from '../pilot-szwajcaria/graph-manifest.json' with {type:'json'};
import {createSwissRoutingService,createSwissGraph,validateSwissGraph,planSwissRoute,swissGpx} from '../pilot-szwajcaria/routing.mjs';
import {PLACES,ROUTE_COPY} from '../pilot-szwajcaria/route-copy.mjs';
import {walkingEstimate} from '../src/walkingTime.mjs';
const packed=fs.readFileSync(new URL('../public/data/swiss-pilot/'+manifest.file,import.meta.url)),raw=zlib.gunzipSync(packed),data=JSON.parse(raw),networks=new Map();
const network=mode=>{if(!networks.has(mode))networks.set(mode,createSwissGraph(data,mode));return networks.get(mode);};
const place=id=>PLACES.find(p=>p.id===id).point;
test('Swiss graph source, compressed asset and manifest are bound by checksum and keep the LN02 datum',()=>{
 assert.equal(createHash('sha256').update(raw).digest('hex'),manifest.hash);assert.equal(raw.length,manifest.bytes);assert.equal(packed.length,manifest.compressedBytes);assert.ok(packed.length<25*1024**2);assert.equal(validateSwissGraph(data,manifest),data);assert.equal(data.verticalDatum,'LN02 (EPSG:5728)');assert.deepEqual(data.bbox,[7.45,46.35,8.45,46.82]);assert.throws(()=>validateSwissGraph({...data,version:'stale'},manifest),/DATA/);
});
test('real Swiss inter-valley route follows graph edges, reports categories and shares the walking-time model',()=>{
 const net=network('mountain'),route=planSwissRoute(net,data,[place('grindelwald'),place('lauterbrunnen')]);
 assert.ok(route.distance>15000&&route.distance<50000);assert.ok(route.up>500&&route.down>500);assert.ok(route.categoryMetres[0]>0&&route.categoryMetres[1]>0);assert.ok(Math.abs(route.categoryMetres.reduce((a,b)=>a+b,0)-route.distance)<.01);
 assert.equal(route.availability,'unknown');assert.equal(route.dogs,'unknown');assert.equal(route.sac,'unknown');assert.ok(route.points.every(p=>p.length===3&&Number.isFinite(p[2])));
 assert.ok(walkingEstimate(route).minutes>route.distance/4000*60);
 for(let i=1;i<route.points.length;i++)assert.ok(route.points[i][0]>=data.bbox[0]&&route.points[i][0]<=data.bbox[2]);
});
test('hiking-only filter removes mountain edges rather than merely recoloring the route',()=>{
 const route=planSwissRoute(network('hiking'),data,[place('kandersteg'),place('adelboden')]);assert.equal(route.categoryMetres[1],0);assert.ok(route.distance>10000);
 assert.throws(()=>planSwissRoute(network('hiking'),data,[place('grindelwald'),place('lauterbrunnen')]),/NO_PATH/);
});
test('ordered stops are routed as separate legs and reversing keeps source heights meaningful',()=>{
 const net=network('mountain'),route=planSwissRoute(net,data,[place('grindelwald'),place('scheidegg'),place('lauterbrunnen')]),reverse=planSwissRoute(net,data,[place('lauterbrunnen'),place('scheidegg'),place('grindelwald')]);
 assert.equal(route.legs.length,2);assert.equal(route.snapped.length,3);assert.ok(Math.abs(route.distance-reverse.distance)<10);assert.ok(Math.abs(route.up-reverse.down)<10);assert.ok(Math.abs(route.down-reverse.up)<10);
 assert.throws(()=>planSwissRoute(net,data,[[9,47],place('grindelwald')]),/OUTSIDE/);assert.throws(()=>planSwissRoute(net,data,[place('grindelwald')]),/INVALID/);assert.throws(()=>createSwissGraph(data,'alpine'),/INVALID/);
});
test('expanded Bernese Oberland graph has real source-edge routes to Kandersteg, Adelboden and Meiringen',()=>{
 const net=network('mountain');for(const pair of [['kandersteg','adelboden'],['meiringen','grindelwald']]){const route=planSwissRoute(net,data,pair.map(place));assert.ok(route.distance>10000);assert.ok(route.points.length>2);assert.equal(route.version,manifest.version);assert.ok(route.snapped.every(point=>point.distance<=250));}
});
test('separate source components are never bridged with straight shortcuts',()=>{
 const fixture={version:'fixture',bbox:[7.8,46.5,8.2,46.8],verticalDatum:'LN02 (EPSG:5728)',nodes:[[8,46.6,1000],[8.001,46.6,1010],[8.02,46.6,900],[8.021,46.6,910]],paths:[[0,[0,1],'a'],[0,[2,3],'b']]},net=createSwissGraph(fixture,'hiking');
 assert.throws(()=>planSwissRoute(net,fixture,[[8,46.6],[8.02,46.6]]),/NO_PATH/);
});
test('Swiss Worker service supports concurrent initialization and rejects unsupported commands',async()=>{
 let loads=0;const handle=createSwissRoutingService(async()=>{loads++;return data;});
 const replies=await Promise.all([handle({id:1,method:'load'}),handle({id:2,method:'load'})]);const broken=createSwissRoutingService(async()=>{throw Error('');});assert.equal((await broken({id:99,method:'load'})).error,'DATA');assert.equal(loads,1);assert.ok(replies.every(r=>r.result.version===manifest.version));
 assert.equal((await handle({id:3,method:'plan',args:[[place('grindelwald'),place('scheidegg')],'alpine']})).error,'INVALID');assert.equal((await handle({id:4,method:'delete'})).error,'INVALID');
});
test('GPX preserves Swiss source heights and attributes actual sources rather than claiming OSM',()=>{
 const route=planSwissRoute(network('hiking'),data,[place('kandersteg'),place('adelboden')]);const gpx=swissGpx(route,'A&B <test>');assert.match(gpx,/©swisstopo/);assert.match(gpx,/GLAMOS/);assert.match(gpx,/LN02/);assert.match(gpx,/A&amp;B &lt;test&gt;/);assert.match(gpx,/<ele>/);assert.doesNotMatch(gpx,/OpenStreetMap/);
});
test('Swiss planner has complete language dictionaries including failures and unknown availability',()=>{
 for(const copy of Object.values(ROUTE_COPY)){assert.deepEqual(Object.keys(copy).sort(),Object.keys(ROUTE_COPY.pl).sort());assert.ok(copy.unknown.length>100);assert.ok(copy.NO_PATH.length>30);}
});
