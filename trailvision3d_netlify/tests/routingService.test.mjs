import test from 'node:test';
import assert from 'node:assert/strict';
import {createRoutingService} from '../src/routingService.mjs';
test('worker service shares graph loading, routes points and preserves message identities',async()=>{
 let reads=0;const handle=createRoutingService(async()=>{reads++;return {version:'test',bbox:[15,50,16,51],nodes:[[15.3,50.9],[15.301,50.9]],links:[[0,1],[1,0]]};});
 const [loaded,nearest]=await Promise.all([handle({id:1,method:'load'}),handle({id:2,method:'nearest',args:[[15.3,50.9]]})]);
 assert.equal(reads,1);assert.equal(loaded.result.version,'test');assert.equal(nearest.id,2);assert.equal(nearest.result.id,0);
 const plan=await handle({id:3,method:'plan',args:[[0,1]]});assert.ok(plan.result.distance>0);
 const bad=await handle({id:4,method:'nearest',args:[[14,50]]});assert.match(bad.error,/poza/);assert.equal(bad.id,4);
});
test('worker service reports loading failure and allows retry',async()=>{
 let reads=0;const handle=createRoutingService(async()=>{if(++reads===1)throw Error('brak danych');return {version:'ok',bbox:[15,50,16,51],nodes:[],links:[]};});
 assert.equal((await handle({id:1,method:'load'})).error,'brak danych');assert.equal((await handle({id:2,method:'load'})).result.version,'ok');
});

test('chunked routing loader reassembles all nodes and links',async()=>{
 const {loadRoutingData}=await import('../src/loadRouting.mjs');
 const files={'routing.json':{version:'parts',nodeFiles:['n1','n2'],linkFiles:['e1'],nodes:[],links:[]},n1:[[15.3,50.9]],n2:[[15.301,50.9]],e1:[[0,1]]};
 const result=await loadRoutingData(async(name)=>files[name]);
 assert.equal(result.nodes.length,2);assert.deepEqual(result.links,[[0,1]]);
 await assert.rejects(()=>loadRoutingData(async(name)=>{if(name==='n2')throw Error('missing');return files[name];}),/missing/);
});
