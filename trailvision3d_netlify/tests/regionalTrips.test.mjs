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
test('every new itinerary connects on its bundled graph and has real elevation totals',async()=>{
 for(const id of ['tatry','bieszczady']){const base=new URL('../public/data/'+id+'/',import.meta.url),json=n=>JSON.parse(fs.readFileSync(new URL(n,base))),read=async n=>{const b=fs.readFileSync(new URL(n,base));return b.buffer.slice(b.byteOffset,b.byteOffset+b.length);};
 const index=json('routing.json'),binary=json('routing-binary.json'),data=await loadBinaryRouting(read,binary,index),elevations=await loadGraphElevations(read,json('routing-elevations.json'),index,binary.nodeCount),graph=new WalkingGraph(data),catalog=getTripCatalog(id);
 for(const trip of [...catalog.local,...catalog.regional]){const snaps=trip.points.map(p=>graph.nearest(p.point));assert.ok(snaps.every(p=>p.distance<=250),trip.id);const route=elevatedPlan(graph.plan(snaps.map(p=>p.id)),elevations),stats=analyseRoute(route,{smooth:true});assert.ok(route.hasElevation&&stats.up>0&&stats.down>0,trip.id);assert.ok(route.distance>1000&&route.points.length<=12000,trip.id);}
 }
});
