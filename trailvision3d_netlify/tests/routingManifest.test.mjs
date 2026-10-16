import test from 'node:test';
import assert from 'node:assert/strict';
import {validateRoutingManifest} from '../src/routingManifest.mjs';
import {readData,readRegionalGraph} from './data.mjs';
import {readFileSync} from 'node:fs';
import {WalkingGraph} from '../src/routing.mjs';
const region=JSON.parse(readFileSync(new URL('../src/region.json',import.meta.url)));
test('rejects the old Karkonosze-only graph currently served by the site',()=>{
 assert.throws(()=>validateRoutingManifest({version:'karkonosze-2026-10-15-v1',bbox:[15.35,50.6,15.9,50.85]},region),/niezgodna/);
 const current=readData('routing.json');assert.equal(validateRoutingManifest(current,region),current);
 assert.throws(()=>validateRoutingManifest({...current,fileHashes:{}},region),/niezgodna/);
});
test('click locations on Stog Izerski and Sowia Przelecz snap to the expanded graph and produce a route',()=>{
 const graph=new WalkingGraph(readRegionalGraph());
 const a=graph.nearest([15.3038222,50.8910033]),b=graph.nearest([15.7864961,50.7457226]);
 assert.ok(a.distance<20);assert.ok(b.distance<50);
 const route=graph.plan([a.id,b.id]);assert.ok(route.distance>35000&&route.distance<65000);
 assert.ok(route.points.length<12000);console.log('Stóg Izerski → Sowia Przełęcz:',Math.round(route.distance),'m');
});
