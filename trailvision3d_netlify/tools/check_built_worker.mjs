// Runs the actual Vite worker bundle in Node with adapters for self/fetch.
// This verifies bundle messaging and data delivery, not browser/WebGL rendering.
import {Worker} from 'node:worker_threads';
import {readdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const root=resolve(import.meta.dirname,'..');
const corrupt=process.argv.includes('--tamper');
const regionId=process.argv.find(arg=>arg.startsWith('--region='))?.slice(9)||'karkonosze-izery';
const cases={
 'karkonosze-izery':{a:[15.3332153,50.9093388],b:[15.3038222,50.8910033],min:3000,max:5000},
 'rudawy-janowickie':{a:[15.9208773,50.87828],b:[15.9000581,50.8084793],min:9000,max:10500},
 'gory-stolowe':{a:[16.3388069,50.4755803],b:[16.3410065,50.4848143],min:1000,max:2500},
 'masyw-snieznika':{a:[16.7668681,50.2279399],b:[16.848,50.207],min:6500,max:8500},
 'beskid-slaski':{a:[19.0254613,49.7165976],b:[19.0302741,49.6845736],min:3500,max:5500},
 'beskid-zywiecki':{a:[19.5826943,49.5881498],b:[19.5293303,49.5730231],min:3800,max:5500},
 'gory-sowie':{a:[16.4731325,50.6543708],b:[16.4855556,50.6802778],min:3000,max:4000},
 tatry:{a:[19.9805,49.2695],b:[20.0066,49.2433],min:4000,max:5500},
 bieszczady:{a:[22.6808,49.0658],b:[22.7265,49.0744],min:4000,max:5500},
 'swiss-engadin':{a:[9.83533859,46.48878479],b:[9.90154743,46.49477768],min:6500,max:8000,swiss:true},
 'swiss-alps':{a:[7.6756,46.495],b:[7.5628,46.4935],min:10000,max:35000,swiss:true},
};
const route=cases[regionId];assert.ok(route,'Unsupported test region');
const bundle=readdirSync(root+'/dist/assets').find(n=>(route.swiss?/^swissRoutingWorker-.*\.js$/:/^routingWorker-.*\.js$/).test(n));
assert.ok(bundle,'Build the app first');
const boot=`
const {parentPort}=await import('node:worker_threads');
const {readFile}=await import('node:fs/promises');
const {gunzipSync}=await import('node:zlib');
globalThis.self={postMessage:data=>parentPort.postMessage(data)};
let dataReads=0;
globalThis.fetch=async url=>{dataReads++;let content=await readFile(${JSON.stringify(root+'/dist')}+url.split('?')[0]);if(url.endsWith('.gz')&&!url.includes('/swiss-pilot/'))content=gunzipSync(content);if(${JSON.stringify(corrupt)}&&url.includes('routing-csr-coordinates-'))content[0]^=255;return {ok:true,json:async()=>JSON.parse(content.toString()),arrayBuffer:async()=>content.buffer.slice(content.byteOffset,content.byteOffset+content.byteLength)};};
await import(${JSON.stringify(pathToFileURL(root+'/dist/assets/'+bundle).href)});
parentPort.on('message',data=>data.method==='readCount'?parentPort.postMessage({id:data.id,result:dataReads}):self.onmessage({data}));
parentPort.postMessage({ready:true});
`;
const worker=new Worker(new URL('data:text/javascript,'+encodeURIComponent(boot)),{type:'module'});
const tasks=new Map();
worker.on('message',message=>{if(message.ready){tasks.get('ready')?.(message);return;}tasks.get(message.id)?.(message);tasks.delete(message.id);});
worker.on('error',error=>{console.error(error);process.exitCode=1;});
const receive=(key,send)=>new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Worker timeout')),30000);tasks.set(key,value=>{clearTimeout(timer);resolve(value);});if(send)worker.postMessage(send);});
try{
 await receive('ready');
 if(!route.swiss){const unknown=await receive(10,{id:10,method:'load',args:['not-prepared']});assert.match(unknown.error,/jeszcze dostępny/);assert.equal((await receive(11,{id:11,method:'readCount'})).result,0,'Unknown regions must not download the default graph');}
 const loaded=await receive(1,{id:1,method:'load',args:[regionId]});
 if(corrupt){assert.match(loaded.error,/niekompletne|nieaktualne/);console.log('Built worker: mismatched data hash rejected — OK');}else{assert.equal(loaded.result.regionId,regionId);
 if(route.swiss){const a=await receive(2,{id:2,method:'nearest',args:[route.a,'mountain']}),b=await receive(3,{id:3,method:'nearest',args:[route.b,'mountain']});const plan=await receive(4,{id:4,method:'planIds',args:[[a.result.id,b.result.id],'mountain']});assert.ok(plan.result.distance>route.min&&plan.result.distance<route.max);assert.equal(plan.result.elevationDatum,'LN02');assert.equal(plan.result.hasElevation,true);assert.ok(plan.result.points.every(p=>p.length===3&&Number.isFinite(p[2])));assert.equal((await receive(5,{id:5,method:'nearest',args:[[9,47],'mountain']})).error,'OUTSIDE');assert.equal((await receive(6,{id:6,method:'readCount'})).result,1);console.log('Built Swiss worker: '+regionId+', source snapping, route '+Math.round(plan.result.distance)+' m, LN02 heights, bounded graph — OK');}
 else {
 const a=await receive(2,{id:2,method:'nearest',args:[route.a]});
 const b=await receive(3,{id:3,method:'nearest',args:[route.b]});
 const plan=await receive(4,{id:4,method:'plan',args:[[a.result.id,b.result.id]]});
 assert.ok(plan.result.distance>route.min&&plan.result.distance<route.max);
 assert.equal(plan.result.hasElevation,true);assert.equal(plan.result.elevationDatum,'EGM2008');
 assert.ok(plan.result.points.every(p=>Number.isFinite(p[2])&&p[3]>25&&p[3]<60));
 const dogData={format:'osm-dog-v1',regionId,routingVersion:loaded.result.version,records:[{id:'fixture',name:'Synthetic blocked route for regression',reason:'OSM: dog=no',kind:'closed',from:null,to:null,paths:[plan.result.points.map(p=>p.slice(0,2))]}]};
 const restricted=await receive(20,{id:20,method:'plan',args:[[a.result.id,b.result.id],{dogData}]});
 if(restricted.result){
  assert.ok(restricted.result.avoidedEdges>0);
  const excluded=new Set();for(let i=1;i<plan.result.ids.length;i++){const x=plan.result.ids[i-1],y=plan.result.ids[i];excluded.add(x+','+y);excluded.add(y+','+x);}
  for(let i=1;i<restricted.result.ids.length;i++)assert.ok(!excluded.has(restricted.result.ids[i-1]+','+restricted.result.ids[i]),'Blocked edge was used');
 }else assert.match(restricted.error,/pominięciem/);
 const unchanged=await receive(21,{id:21,method:'plan',args:[[a.result.id,b.result.id]]});assert.deepEqual(unchanged.result.ids,plan.result.ids,'Avoidance must not change the underlying graph');
 const bad=await receive(5,{id:5,method:'nearest',args:[[14,50]]});assert.match(bad.error,/poza/);
 console.log('Built worker: '+regionId+', snapping, route '+Math.round(plan.result.distance)+' m, restriction mask, unchanged graph, error reply — OK');
 }
 }
}finally{await worker.terminate();}
