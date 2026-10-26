import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {getTripCatalog,tripCandidates} from '../src/tripCatalog.mjs';import {resolveTripEntry} from '../src/routeEntry.mjs';
import {loadBinaryRouting} from '../src/binaryRouting.mjs';import {loadGraphElevations,elevatedPlan} from '../src/graphElevations.mjs';import {WalkingGraph} from '../src/routing.mjs';import {analyseRoute} from '../src/routeProfile.mjs';
test('recommendations and entry links never route another region through the active graph',()=>{
 for(const id of ['tatry','bieszczady']){const c=getTripCatalog(id);assert.equal(c.bases.length,3);assert.equal(c.local.length,6);assert.equal(c.regional.length,3);
  for(const trip of c.local){assert.equal(resolveTripEntry('?region='+id+'&trasa='+trip.id).id,trip.id);assert.equal(resolveTripEntry('?trasa='+trip.id),undefined);}
  for(const base of c.bases){assert.ok(tripCandidates(base.id,6,'any',id).every(t=>!t.oneWay));assert.ok(tripCandidates(base.id,12,'oneway',id).every(t=>t.oneWay));}
 }
 assert.throws(()=>getTripCatalog('../other'));assert.equal(resolveTripEntry('?region=tatry&trasa=bieszczady-tarnica'),undefined);
});
test('Swiss route ideas respect trail category, base, and A-to-B time gate',()=>{
 const c=getTripCatalog('swiss-alps');assert.equal(c.bases.length,6);assert.equal(c.local.length,10);assert.equal(c.regional.length,11);
 for(const base of c.bases){
  const hiking=tripCandidates(base.id,6,'any','swiss-alps','hiking'),mountain=tripCandidates(base.id,6,'any','swiss-alps','mountain');
  assert.ok(hiking.every(t=>t.categories.includes('hiking')),base.id);assert.ok(mountain.every(t=>t.categories.includes('mountain')),base.id);
  assert.ok(tripCandidates(base.id,8,'any','swiss-alps','mountain').every(t=>!t.oneWay));
  assert.ok(tripCandidates(base.id,12,'oneway','swiss-alps','mountain').every(t=>t.oneWay&&t.categories.includes('mountain')));
 }
 assert.equal(tripCandidates('lauterbrunnen',6,'any','swiss-alps','hiking').length,0);
 assert.equal(tripCandidates('grindelwald',8,'any','swiss-alps','mountain').length,3);
 assert.equal(tripCandidates('grindelwald',12,'oneway','swiss-alps','hiking').length,0);
 assert.equal(tripCandidates('kandersteg',12,'oneway','swiss-alps','hiking').length,1);
 assert.equal(tripCandidates('meiringen',12,'oneway','swiss-alps','mountain').length,1);
});
test('every Swiss route suggestion snaps and follows connected source edges in its advertised category',async()=>{
 const zlib=await import('node:zlib'),manifest=(await import('../pilot-szwajcaria/graph-manifest.json',{with:{type:'json'}})).default;
 const data=JSON.parse(zlib.gunzipSync(fs.readFileSync(new URL('../public/data/swiss-pilot/'+manifest.file,import.meta.url))));
 const {createSwissGraph,planSwissRoute}=await import('../pilot-szwajcaria/routing.mjs');
 const nets=new Map(['hiking','mountain'].map(category=>[category,createSwissGraph(data,category)])),catalog=getTripCatalog('swiss-alps');
 for(const [trip,oneWay] of [...catalog.local.map(t=>[t,false]),...catalog.regional.map(t=>[t,true])])for(const category of trip.categories){
  const route=planSwissRoute(nets.get(category),data,trip.points.map(p=>p.point));
  assert.ok(route.snapped.every(p=>p.distance<=250),trip.id+' '+category);
  assert.ok(route.distance>1000&&route.up>=0&&route.down>=0&&route.up+route.down>0,trip.id+' '+category);
  if(!oneWay)assert.deepEqual(trip.points[0].point,trip.points.at(-1).point,trip.id);
 }
});
test('every new itinerary connects on its bundled graph and has real elevation totals',async()=>{
 for(const id of ['tatry','bieszczady','rudawy-janowickie','gory-sowie','gory-stolowe','masyw-snieznika']){const base=new URL('../public/data/'+id+'/',import.meta.url),json=n=>JSON.parse(fs.readFileSync(new URL(n,base))),read=async n=>{const b=fs.readFileSync(new URL(n,base));return b.buffer.slice(b.byteOffset,b.byteOffset+b.length);};
 const index=json('routing.json'),binary=json('routing-binary.json'),data=await loadBinaryRouting(read,binary,index),elevations=await loadGraphElevations(read,json('routing-elevations.json'),index,binary.nodeCount),graph=new WalkingGraph(data),catalog=getTripCatalog(id);
 for(const trip of [...catalog.local,...catalog.regional]){const snaps=trip.points.map(p=>graph.nearest(p.point));assert.ok(snaps.every(p=>p.distance<=250),trip.id);const route=elevatedPlan(graph.plan(snaps.map(p=>p.id)),elevations),stats=analyseRoute(route,{smooth:true});assert.ok(route.hasElevation&&stats.up>0&&stats.down>0,trip.id);assert.ok(route.distance>1000&&route.points.length<=12000,trip.id);}
 }
});
