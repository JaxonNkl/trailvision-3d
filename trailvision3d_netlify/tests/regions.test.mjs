import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import {DEFAULT_REGION_ID,REGIONS,getRegion,assertPlanRegion} from '../src/regionCatalog.mjs';
import {createRegionalRoutingService} from '../src/regionalRoutingService.mjs';
import {createWorkerRpc} from '../src/workerRpc.mjs';
import {createSavedRoutes,parseRouteLibrary,routeFingerprint} from '../src/savedRoutes.mjs';
import {plannerFixture,tick} from './plannerFixture.mjs';

const graph={version:'fixture',bbox:[15,50,16,51],nodes:[[15.3,50.9],[15.301,50.9]],links:[[0,1],[1,0]]};
const resolve=id=>({id:id??'a',routingVersion:'fixture'});
test('available region matches the legacy build boundary and has isolated cache namespaces',()=>{
 const legacy=JSON.parse(fs.readFileSync(new URL('../src/region.json',import.meta.url)));
 const region=getRegion();assert.equal(region.id,DEFAULT_REGION_ID);
 for(const key of ['name','bbox','routingVersion'])assert.deepEqual(region[key],legacy[key]);
 assert.equal(new Set(REGIONS.map(r=>r.id)).size,REGIONS.length);
 for(const key of ['routingCache','elevationCache'])assert.equal(new Set(REGIONS.map(r=>r[key])).size,REGIONS.length);
 assert.throws(()=>getRegion('alpy'),/jeszcze dostępny/);assert.throws(()=>getRegion(null));
});
test('routing sessions load only the selected graph and cannot reuse IDs in a different region',async()=>{
 const loaded=[];const service=createRegionalRoutingService(resolve,async r=>{loaded.push(r.id);return graph;});
 assert.match((await service({id:0,method:'plan',args:[[0,1]]})).error,/Najpierw/);assert.deepEqual(loaded,[]);
 const replies=await Promise.all([service({id:1,method:'load',args:['b']}),service({id:2,method:'load',args:['b']})]);
 assert.deepEqual(loaded,['b']);assert.equal(replies[0].result.regionId,'b');assert.equal(replies[1].result.version,'fixture');
 assert.match((await service({id:3,method:'load',args:['a']})).error,/nowej sesji/);
 const plan=await service({id:4,method:'plan',args:[[0,1]]});assert.ok(plan.result.distance>0);
 assert.deepEqual(loaded,['b']);
});
test('unknown region performs no data reads and a failed load can retry the same session',async()=>{
 let reads=0;const service=createRegionalRoutingService(getRegion,async()=>{if(++reads===1)throw Error('offline');return graph;});
 assert.match((await service({id:1,method:'load',args:['unknown']})).error,/jeszcze dostępny/);assert.equal(reads,0);
 assert.equal((await service({id:2,method:'load'})).error,'offline');
 assert.equal((await service({id:3,method:'load'})).result.regionId,DEFAULT_REGION_ID);assert.equal(reads,2);
});
function library(){let text=null,n=0;const storage={getItem:()=>text,setItem:(_,v)=>{text=v;}};return createSavedRoutes({storage,id:()=>String(++n)});}
const draft={points:[{name:'A',point:[15.3,50.9]},{name:'B',point:[15.301,50.9]}],networkVersion:'fixture'};
test('legacy plans retain deduplication; unknown newer regions survive backup, duplicate and import',()=>{
 const store=library(),old=store.save('A',draft),current=store.save('A',{...draft,regionId:DEFAULT_REGION_ID});
 assert.equal(old.id,current.id);assert.equal(old.regionId,DEFAULT_REGION_ID);
 for(const version of [1,2,3]){const legacy={...old};delete legacy.regionId;assert.equal(parseRouteLibrary(JSON.stringify({version,routes:[legacy]}))[0].regionId,DEFAULT_REGION_ID);}
 const other=store.save('A',{...draft,regionId:'alpy'});assert.notEqual(other.id,old.id);
 assert.equal(store.duplicate(other).regionId,'alpy');const backup=store.export();store.import(backup);
 assert.equal(store.list().filter(r=>r.regionId==='alpy').length,4);
 assert.throws(()=>assertPlanRegion(other),/jeszcze dostępny/);
 assert.equal(routeFingerprint(draft),routeFingerprint({...draft,regionId:DEFAULT_REGION_ID}));
 const before=store.export();assert.throws(()=>store.save('Zła',{...draft,regionId:'../other'}));assert.equal(store.export(),before);
});
test('opening an unavailable region preserves the current map plan and original record',async()=>{
 let open;const f=plannerFixture({savedInstaller:options=>{open=options.open;return {refresh(){}};}});
 await f.add([15.3,50.9],'Start');await f.add([15.301,50.9],'Cel');await tick();
 const before=f.stored(),plans=f.plans.length;
 await assert.rejects(()=>open({...draft,regionId:'alpy'}),/jeszcze dostępny/);
 assert.deepEqual(f.stored(),before);assert.equal(f.plans.length,plans);
 assert.equal(f.run('planner.savedDraft().regionId'),DEFAULT_REGION_ID);
});

function clientFixture(){
 let worker;
 class Worker{constructor(){worker=this;this.messages=[];this.terminated=0;}postMessage(m){this.messages.push(m);}terminate(){this.terminated++;}reply(result){const {id}=this.messages.at(-1);this.onmessage({data:{id,result}});}}
 const context=vm.createContext({Worker,getRegion,DEFAULT_REGION_ID,createWorkerRpc,Error});
 const source=fs.readFileSync(new URL('../src/routingClient.ts',import.meta.url),'utf8').replace(/^import .*;\n/gm,'').replace("new URL('./routingWorker.ts',import.meta.url)","'worker.js'").replace('export async function','async function');
 vm.runInContext(ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.None}}).outputText,context);
 return {create:(...args)=>context.createRoutingClient(...args),worker:()=>worker};
}
test('client validates before creating a Worker and releases it on abort or mismatched dataset',async()=>{
 const f=clientFixture();await assert.rejects(()=>f.create('alpy'),/jeszcze dostępny/);assert.equal(f.worker(),undefined);
 const controller=new AbortController(),pending=f.create(DEFAULT_REGION_ID,{signal:controller.signal});
 assert.equal(f.worker().messages[0].args[0],DEFAULT_REGION_ID);controller.abort();await assert.rejects(()=>pending,/zakończone/);assert.equal(f.worker().terminated,1);
 const pendingMismatch=f.create();f.worker().reply({version:getRegion().routingVersion,regionId:'other'});await assert.rejects(()=>pendingMismatch,/nie pasuje/);assert.equal(f.worker().terminated,1);
 const ready=f.create();f.worker().reply({version:getRegion().routingVersion,regionId:DEFAULT_REGION_ID});const client=await ready;
 assert.equal(client.regionId,DEFAULT_REGION_ID);client.dispose();client.dispose();assert.equal(f.worker().terminated,1);assert.equal(client.isAvailable(),false);
});

test('region links resolve only supported graphs and old links retain the default',async()=>{
 const {regionFromSearch,regionUrl}=await import('../src/activeRegion.mjs');
 assert.equal(regionFromSearch('').id,DEFAULT_REGION_ID);
 assert.equal(regionFromSearch('?region=tatry').id,'tatry');
 assert.equal(regionFromSearch('?region=bieszczady').id,'bieszczady');
 assert.equal(regionFromSearch('?region=../unknown').id,DEFAULT_REGION_ID);
 assert.equal(regionUrl('tatry'),'/mapa/?region=tatry');assert.throws(()=>regionUrl('alpy'));
 for(const id of ['tatry','bieszczady']){
  const region=getRegion(id),index=JSON.parse(fs.readFileSync(new URL('../public'+region.dataPath+'routing.json',import.meta.url)));
  assert.equal(index.version,region.routingVersion);assert.deepEqual(index.bbox,region.bbox);
  assert.ok(region.opening.longitude>=region.bbox[0]&&region.opening.longitude<=region.bbox[2]);
 }
});
test('opening a saved route from another available region requests navigation without replacing this plan',async()=>{
 let open;const f=plannerFixture({savedInstaller:options=>{open=options.open;return {refresh(){}};}});
 await f.add([15.3,50.9],'Start');await f.add([15.301,50.9],'Cel');await tick();const before=f.stored();
 await assert.rejects(()=>open({...draft,id:'tatra1',regionId:'tatry'}),/Region navigation requested/);
 assert.deepEqual(f.stored(),before);
});
