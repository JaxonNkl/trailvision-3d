import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {WalkingGraph,metres} from '../src/routing.mjs';
import {GRAPH_ARRAYS,GRAPH_FORMAT,compactGraph,validateCompactGraph} from '../src/compactGraph.mjs';
import {loadBinaryRouting,sha256} from '../src/binaryRouting.mjs';
import {createBinaryCache} from '../src/binaryCache.mjs';
import {encodeGraphArray,decodeGraphArray} from '../src/graphEncoding.mjs';
import {gunzipSync,gzipSync} from 'node:zlib';
import {readRegionalGraph} from './data.mjs';
const source=()=>({version:'fixture',bbox:[15,50,16,51],nodes:[[15.5,50.5],[15.501,50.5],[15.502,50.5],[15.55,50.55]],links:[[0,1],[1,0],[1,2]]});
async function fixture(){
 const input=source(),data=compactGraph(input,metres),files=new Map();
 const index={version:input.version,bbox:input.bbox,fileHashes:{source:'a'.repeat(64)}};
 const manifest={format:GRAPH_FORMAT,endianness:'LE',version:input.version,bbox:input.bbox,sourceHashes:index.fileHashes,nodeCount:input.nodes.length,edgeCount:data.targets.length,mainComponent:data.mainComponent,arrays:{}};
 for(const key of Object.keys(GRAPH_ARRAYS)){
  const {array,encoding}=encodeGraphArray(key,data),bytes=array.buffer.slice(0),hash=await sha256(bytes),file=`routing-csr-${key}-${hash.slice(0,12)}.bin.gz`;
  files.set(file,bytes);manifest.arrays[key]={...(key==='lengths'?{}:{file}),hash,bytes:bytes.byteLength,encoding};
 }
 return {input,data,index,manifest,files};
}
test('compact graph retains coordinates, edge order, lengths, direction and disconnections',()=>{
 const original=source(),data=compactGraph(original,metres),g=new WalkingGraph(data);
 assert.deepEqual(Array.from({length:g.nodeCount},(_,i)=>g.point(i)),original.nodes);
 assert.equal(g.targets.length,original.links.length);assert.deepEqual(g.route(0,2),[0,1,2]);
 assert.throws(()=>g.route(2,0),/Brak połączenia/);assert.throws(()=>g.route(0,3),/Brak połączenia/);
 for(const [a,b] of original.links)assert.ok(g.hasEdge(a,b));
 assert.equal(g.plan([0,2]).distance,metres(original.nodes[0],original.nodes[1])+metres(original.nodes[1],original.nodes[2]));
 assert.equal('adj' in g,false);assert.equal('nodes' in g,false);
});
test('malformed compact offsets, indices, weights and components are rejected',()=>{
 for(const change of [d=>d.offsets[0]=1,d=>d.offsets[2]=0,d=>d.targets[0]=99,d=>d.lengths[0]=NaN,d=>d.component[0]=-1,d=>d.mainComponent=99]){
  const data=compactGraph(source(),metres);change(data);assert.throws(()=>validateCompactGraph(data),/Nieprawidłowa/);
 }
 const empty=new WalkingGraph({version:'empty',bbox:[15,50,16,51],nodes:[],links:[]});assert.equal(empty.nodeCount,0);
});
test('verified binary cache avoids network and JSON parsing on the next load',async()=>{
 const f=await fixture(),stored=new Map();let reads=0,pruned=0;
 const cache={get:k=>stored.get(k),put:(k,v)=>stored.set(k,v),delete:k=>stored.delete(k),prune:keys=>{pruned++;assert.equal(keys.size,5);}};
 const read=async name=>{reads++;return f.files.get(name).slice(0);};
 const first=new WalkingGraph(await loadBinaryRouting(read,f.manifest,f.index,cache));assert.equal(reads,4);
 const second=new WalkingGraph(await loadBinaryRouting(()=>{throw Error('network must not be used');},f.manifest,f.index,cache));
 assert.deepEqual(first.plan([0,2]),second.plan([0,2]));assert.equal(pruned,2);
});
test('corrupt cache is replaced only with a hash-verified response',async()=>{
 const f=await fixture(),stored=new Map(Object.values(f.manifest.arrays).map(e=>[e.hash,new ArrayBuffer(e.bytes)]));let reads=0;
 const cache={get:k=>stored.get(k),put:(k,v)=>stored.set(k,v),delete:k=>stored.delete(k)};
 const data=await loadBinaryRouting(async name=>{reads++;return f.files.get(name).slice(0);},f.manifest,f.index,cache);
 assert.equal(reads,4);assert.deepEqual(new WalkingGraph(data).route(0,2),[0,1,2]);
 await assert.rejects(()=>loadBinaryRouting(async name=>new ArrayBuffer(f.files.get(name).byteLength),f.manifest,f.index),/niekompletne|nieaktualne/);
});
test('CDN gzip payloads are decoded, size-limited, verified and cached as raw arrays',async()=>{
 const f=await fixture(),stored=new Map(),cache={get:k=>stored.get(k),put:(k,v)=>stored.set(k,v),delete:k=>stored.delete(k)};
 const compress=bytes=>{const b=gzipSync(new Uint8Array(bytes));return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);};
 const data=await loadBinaryRouting(async name=>compress(f.files.get(name)),f.manifest,f.index,cache);
 assert.deepEqual(new WalkingGraph(data).route(0,2),[0,1,2]);
 for(const key of ['coordinates','offsets','targets','component'])assert.equal(stored.get(f.manifest.arrays[key].hash).byteLength,f.manifest.arrays[key].bytes);
 await assert.rejects(()=>loadBinaryRouting(async()=>compress(new ArrayBuffer(4096)),f.manifest,f.index),/przekraczają/);
 await assert.rejects(()=>loadBinaryRouting(async name=>compress(new ArrayBuffer(f.files.get(name).byteLength)),f.manifest,f.index),/niekompletne|nieaktualne/);
});
test('storage refusal and quota errors do not prevent network routing',async()=>{
 const f=await fixture(),fail=()=>{throw Error('QuotaExceededError');};
 const data=await loadBinaryRouting(async name=>f.files.get(name).slice(0),f.manifest,f.index,{get:fail,put:fail,delete:fail,prune:fail});
 assert.ok(new WalkingGraph(data).plan([0,2]).distance>0);
 const absent=createBinaryCache(undefined);assert.equal(await absent.get('key'),undefined);await absent.put('key',new ArrayBuffer(0));
});
test('wrong versions, coverage, source hashes or array sizes fail before network access',async()=>{
 const f=await fixture();
 for(const changed of [{...f.manifest,version:'old'},{...f.manifest,bbox:[15,50,15.1,50.1]},{...f.manifest,sourceHashes:{}},{...f.manifest,nodeCount:99}]){
  await assert.rejects(()=>loadBinaryRouting(()=>{throw Error('Network called');},changed,f.index),/niezgodna/);
 }
});
test('generated full graph has every original directed edge and preserves known mountain routes',async()=>{
 const manifest=JSON.parse(readFileSync(new URL('../public/data/routing-binary.json',import.meta.url))),index=JSON.parse(readFileSync(new URL('../public/data/routing.json',import.meta.url)));
 const compact=await loadBinaryRouting(async file=>{const b=gunzipSync(readFileSync(new URL('../public/data/'+file,import.meta.url)));return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);},manifest,index);
 const g=new WalkingGraph(compact),raw=readRegionalGraph();
 assert.equal(g.nodeCount,raw.nodes.length);assert.equal(g.targets.length,raw.links.length);
 for(let i=0;i<raw.nodes.length;i++)assert.deepEqual(g.point(i),raw.nodes[i]);
 const cursors=g.offsets.slice(0,g.nodeCount);
 for(const [a,b] of raw.links){const edge=cursors[a]++;assert.equal(g.targets[edge],b);assert.equal(g.lengths[edge],metres(raw.nodes[a],raw.nodes[b]));}
 const a=g.nearest([15.3038222,50.8910033]),b=g.nearest([15.7864961,50.7457226]);
 const route=g.plan([a.id,b.id]);assert.ok(route.distance>35000&&route.distance<65000);
});

test('compact coordinate encoding is lossless and falls back for higher-precision sources',()=>{
 const graph=compactGraph(source(),metres),encoded=encodeGraphArray('coordinates',graph);
 assert.equal(encoded.encoding,'int32-e7');assert.deepEqual(decodeGraphArray('coordinates',encoded.array.buffer,encoded.encoding,4),graph.coordinates);
 graph.coordinates[0]=15.123456789123;const fallback=encodeGraphArray('coordinates',graph);
 assert.equal(fallback.encoding,'native');assert.deepEqual(decodeGraphArray('coordinates',fallback.array.buffer,fallback.encoding,4),graph.coordinates);
});

test('derived weights tolerate cross-engine rounding and repair a corrupt local checksum',async()=>{
 const f=await fixture(),stored=new Map(),cache={get:k=>stored.get(k),put:(k,v)=>stored.set(k,v),delete:k=>stored.delete(k)};
 f.manifest.arrays.lengths.hash='b'.repeat(64);
 const data=await loadBinaryRouting(async file=>f.files.get(file).slice(0),f.manifest,f.index,cache);
 const expected=data.lengths.slice(),record=stored.get('b'.repeat(64));new Uint8Array(record.bytes)[0]^=255;
 const repaired=await loadBinaryRouting(()=>{throw Error('verified source bytes should be cached');},f.manifest,f.index,cache);
 assert.deepEqual(repaired.lengths,expected);assert.ok(new WalkingGraph(repaired).plan([0,2]).distance>0);
});
test('a privacy-mode IndexedDB getter or open failure leaves caching optional',async()=>{
 const descriptor=Object.getOwnPropertyDescriptor(globalThis,'indexedDB');
 try{
  Object.defineProperty(globalThis,'indexedDB',{configurable:true,get(){throw Error('SecurityError');}});
  assert.equal(await createBinaryCache().get('key'),undefined);
 }finally{if(descriptor)Object.defineProperty(globalThis,'indexedDB',descriptor);else delete globalThis.indexedDB;}
 const blocked=createBinaryCache({open(){throw Error('SecurityError');}});
 assert.equal(await blocked.get('key'),undefined);await blocked.put('key',new ArrayBuffer(1));
});
