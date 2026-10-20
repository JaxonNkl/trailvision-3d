// Runs the actual Vite worker bundle in Node with adapters for self/fetch.
// This verifies bundle messaging and data delivery, not browser/WebGL rendering.
import {Worker} from 'node:worker_threads';
import {readdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const root=resolve(import.meta.dirname,'..');
const corrupt=process.argv.includes('--tamper');
const bundle=readdirSync(root+'/dist/assets').find(n=>/^routingWorker-.*\.js$/.test(n));
assert.ok(bundle,'Build the app first');
const boot=`
const {parentPort}=await import('node:worker_threads');
const {readFile}=await import('node:fs/promises');
const {gunzipSync}=await import('node:zlib');
globalThis.self={postMessage:data=>parentPort.postMessage(data)};
let dataReads=0;
globalThis.fetch=async url=>{dataReads++;let content=await readFile(${JSON.stringify(root+'/dist')}+url.split('?')[0]);if(url.endsWith('.gz'))content=gunzipSync(content);if(${JSON.stringify(corrupt)}&&url.includes('routing-csr-coordinates-'))content[0]^=255;return {ok:true,json:async()=>JSON.parse(content.toString()),arrayBuffer:async()=>content.buffer.slice(content.byteOffset,content.byteOffset+content.byteLength)};};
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
 const unknown=await receive(10,{id:10,method:'load',args:['not-prepared']});assert.match(unknown.error,/jeszcze dostępny/);
 assert.equal((await receive(11,{id:11,method:'readCount'})).result,0,'Unknown regions must not download the default graph');
 const loaded=await receive(1,{id:1,method:'load'});
 if(corrupt){assert.match(loaded.error,/niekompletne|nieaktualne/);console.log('Built worker: mismatched data hash rejected — OK');}else{assert.ok(loaded.result.version.includes('sudety'));assert.equal(loaded.result.regionId,'karkonosze-izery');
 const a=await receive(2,{id:2,method:'nearest',args:[[15.3332153,50.9093388]]});
 const b=await receive(3,{id:3,method:'nearest',args:[[15.3038222,50.8910033]]});
 const plan=await receive(4,{id:4,method:'plan',args:[[a.result.id,b.result.id]]});
 assert.ok(plan.result.distance>3000&&plan.result.distance<5000);
 assert.equal(plan.result.hasElevation,true);assert.equal(plan.result.elevationDatum,'EGM2008');
 assert.ok(plan.result.points.every(p=>Number.isFinite(p[2])&&p[3]>25&&p[3]<60));
 const bad=await receive(5,{id:5,method:'nearest',args:[[14,50]]});assert.match(bad.error,/poza/);
 console.log('Built worker: ready, compact binary graph, snapping, Stóg route '+Math.round(plan.result.distance)+' m, error reply — OK');
 }
}finally{await worker.terminate();}
