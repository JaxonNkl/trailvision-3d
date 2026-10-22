// Actual Vite Worker with a local fetch adapter; this is not a WebGL test.
import {Worker} from 'node:worker_threads';import {readdirSync} from 'node:fs';import {resolve} from 'node:path';import {pathToFileURL} from 'node:url';import assert from 'node:assert/strict';
const root=resolve(import.meta.dirname,'..');
const bundle=readdirSync(root+'/dist/assets').find(n=>/^swissRoutingWorker-.*\.js$/.test(n));assert.ok(bundle,'Build the pilot first');
for(const corrupt of [false,true]){
 const boot=`const {parentPort}=await import('node:worker_threads');const {readFile}=await import('node:fs/promises');globalThis.self={postMessage:data=>parentPort.postMessage(data)};globalThis.fetch=async url=>{let bytes=await readFile(${JSON.stringify(root+'/dist')}+url);if(${corrupt})bytes[bytes.length-15]^=1;return {ok:true,arrayBuffer:async()=>bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)}};await import(${JSON.stringify(pathToFileURL(root+'/dist/assets/'+bundle).href)});parentPort.on('message',data=>self.onmessage({data}));parentPort.postMessage({ready:true});`;
 const worker=new Worker(new URL('data:text/javascript,'+encodeURIComponent(boot)),{type:'module'});const pending=new Map();let seq=0;
 const receive=(id,message)=>new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Worker timeout')),30000);pending.set(id,data=>{clearTimeout(timer);resolve(data);});if(message)worker.postMessage(message);});
 worker.on('message',data=>{const key=data.ready?'ready':data.id;pending.get(key)?.(data);pending.delete(key);});
 try{
  await receive('ready');const load=await receive(++seq,{id:seq,method:'load'});
  if(corrupt){assert.ok(load.error);console.log('Swiss built Worker: corrupted gzip rejected — OK');continue;}
  assert.match(load.result.version,/jungfrau/);
  const reply=await receive(++seq,{id:seq,method:'plan',args:[[[8.03216743,46.62469482],[7.90959024,46.59249878]],'mountain']});assert.ok(reply.result.distance>15000&&reply.result.distance<50000);assert.equal(reply.result.verticalDatum,'LN02 (EPSG:5728)');
  const bad=await receive(++seq,{id:seq,method:'plan',args:[[[9,47],[8.03216743,46.62469482]],'mountain']});assert.equal(bad.error,'OUTSIDE');console.log('Swiss built Worker: inter-valley route '+Math.round(reply.result.distance)+' m, source heights and outside error — OK');
 }finally{await worker.terminate();}
}
