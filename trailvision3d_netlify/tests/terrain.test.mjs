import test from 'node:test';
import assert from 'node:assert/strict';
import {loadTerrain,withTimeout} from '../src/terrainLoading.mjs';
import {regionView,TERRAIN_PITCH} from '../src/terrainView.mjs';
test('missing terrain token never calls the provider or claims 3D is active',async()=>{
 let called=false;const result=await loadTerrain({token:' ',create:()=>{called=true;}});
 assert.equal(result.state,'missing');assert.equal(called,false);assert.equal(result.provider,undefined);
});
test('3D terrain becomes ready only after provider creation and real-height validation',async()=>{
 const events=[],provider={name:'terrain'};
 const result=await loadTerrain({token:' test ',create:async token=>{assert.equal(token,'test');events.push('create');return provider;},validate:async value=>{assert.equal(value,provider);events.push('validate');}});
 assert.equal(result.state,'ready');assert.equal(result.provider,provider);assert.deepEqual(events,['create','validate']);
 const flat=await loadTerrain({token:'test',create:async()=>provider,validate:async()=>{throw Error('no elevation');}});
 assert.equal(flat.state,'unavailable');assert.equal(flat.provider,undefined);
});
test('terrain errors and timeouts remain retryable and never disclose token text',async()=>{
 const failure=await loadTerrain({token:'private-test-value',create:async()=>{throw {statusCode:403,message:'private-test-value'};}});
 assert.equal(failure.state,'denied');assert.doesNotMatch(JSON.stringify(failure),/private-test-value/);
 const timeout=await loadTerrain({token:'test',timeout:5,create:()=>new Promise(()=>{})});assert.equal(timeout.state,'unavailable');
 const retry=await loadTerrain({token:'test',create:async()=>({ok:true})});assert.equal(retry.state,'ready');
 await assert.rejects(()=>withTimeout(()=>new Promise(()=>{}),5),/timeout/);
});
test('oblique region framing preserves extent and accounts for desktop and mobile panels',()=>{
 const bbox=[15,50.6,15.9,51];
 const desktop=regionView({bbox,width:1400,height:900,panelRight:410});
 const mobile=regionView({bbox,width:390,height:844,panelTop:690,mobile:true});
 assert.equal(TERRAIN_PITCH,-48);assert.equal(desktop.pitch,-48);assert.ok(desktop.west<15);assert.equal(desktop.east,15.9);
 assert.equal(mobile.west,15);assert.ok(mobile.south<50.6);assert.ok(mobile.north>=51);
});
