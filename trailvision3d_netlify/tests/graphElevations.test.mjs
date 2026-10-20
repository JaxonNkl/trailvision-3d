import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {gzipSync} from 'node:zlib';
import {loadGraphElevations,elevatedPlan} from '../src/graphElevations.mjs';
import {sha256,loadBinaryRouting} from '../src/binaryRouting.mjs';
import {createRoutingService} from '../src/routingService.mjs';
import {analyseRoute} from '../src/routeProfile.mjs';
import {WalkingGraph,toGpx} from '../src/routing.mjs';
const buffer=bytes=>bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength);
async function fixture(){
 const bytes=buffer(new Int16Array([10000,4300,11000,4310]));
 const index={version:'test',bbox:[15,50,16,51],fileHashes:{nodes:'a'.repeat(64)}};
 const m={format:'node-elevation-v1',encoding:'int16-dm-geoid-cm',version:index.version,bbox:index.bbox,sourceHashes:index.fileHashes,nodeCount:2,bytes:8,verticalDatum:'EGM2008 (EPSG:3855)',missing:-32768,file:'routing-csr-elevation-123456789abc.bin.gz',hash:await sha256(bytes)};
 return {bytes,index,m};
}
test('height cache verifies content, tolerates disabled storage and accepts CDN gzip',async()=>{
 const {bytes,index,m}=await fixture(),stored=new Map(),cache={get:k=>stored.get(k),put:(k,v)=>stored.set(k,v)};
 const data=await loadGraphElevations(async()=>buffer(gzipSync(new Uint8Array(bytes))),m,index,2,cache);
 assert.deepEqual(Array.from(data.values),[10000,4300,11000,4310]);
 assert.deepEqual((await loadGraphElevations(()=>{throw Error('network');},m,index,2,cache)).values,data.values);
 new Uint8Array(stored.get(m.hash))[0]^=255;
 let repairs=0;await loadGraphElevations(async()=>{repairs++;return bytes.slice(0);},m,index,2,{get:()=>new ArrayBuffer(8),put(){throw Error('quota');}});assert.equal(repairs,1);
 await assert.rejects(()=>loadGraphElevations(async()=>new ArrayBuffer(8),m,index,2),/Niepełne/);
});
test('stale graph, wrong datum or wrong size is rejected before elevation network fetch',async()=>{
 const {bytes,index,m}=await fixture();
 for(const change of [{version:'old'},{nodeCount:3},{verticalDatum:'ellipsoid'},{sourceHashes:{}},{bytes:99}])await assert.rejects(()=>loadGraphElevations(()=>{throw Error('should not fetch');},{...m,...change},index,2),/nie pasują/);
});
test('physical heights drive ascent and GPX; geoid is separate; missing data stays unknown',()=>{
 const plan={points:[[15.5,50.7],[15.501,50.7]],ids:[0,1],distance:70,legs:[{fromIndex:0,toIndex:1}]};
 const route=elevatedPlan(plan,{values:new Int16Array([10000,4300,11000,4310]),missing:-32768,source:'Copernicus',datum:'EGM2008'});
 assert.deepEqual(route.points,[[15.5,50.7,1000,43],[15.501,50.7,1100,43.1]]);
 assert.equal(analyseRoute(route,{smooth:true}).up,100);assert.equal(route.points[0][2]+route.points[0][3],1043);
 assert.match(toGpx(route.points),/<ele>1000.0<\/ele>/);assert.doesNotMatch(toGpx(route.points),/1043/);
 const missing=elevatedPlan(plan,{values:new Int16Array([10000,4300,-32768,4310]),missing:-32768});assert.equal(missing.hasElevation,false);assert.equal(missing.points[1].length,2);assert.equal(analyseRoute(missing).up,null);
 assert.deepEqual(plan.points,[[15.5,50.7],[15.501,50.7]]);
});
test('every bundled graph node has a verified physical height and plausible geoid correction',async()=>{
 const read=name=>fs.readFileSync(new URL('../public/data/'+name,import.meta.url));
 const index=JSON.parse(read('routing.json')),manifest=JSON.parse(read('routing-elevations.json')),binary=JSON.parse(read('routing-binary.json'));
 const elevations=await loadGraphElevations(async name=>buffer(read(name)),manifest,index,binary.nodeCount);
 assert.equal(elevations.values.length,588693*2);
 for(let i=0;i<588693;i++){assert.ok(elevations.values[i*2]>2000&&elevations.values[i*2]<16500);assert.ok(elevations.values[i*2+1]>4200&&elevations.values[i*2+1]<4400);}
 const data=await loadBinaryRouting(async name=>buffer(read(name)),binary,index),g=new WalkingGraph(data);
 data.elevations=elevations;const handle=createRoutingService(()=>data);
 const a=g.nearest([15.3038222,50.8910033]).id,b=g.nearest([15.7864961,50.7457226]).id;
 const reply=await handle({id:1,method:'plan',args:[[a,b]]});assert.equal(reply.error,undefined);assert.equal(reply.result.hasElevation,true);
 assert.deepEqual(reply.result.ids,g.plan([a,b]).ids);assert.equal(reply.result.distance,g.plan([a,b]).distance);
 const stats=analyseRoute(reply.result,{smooth:true});assert.ok(stats.up>1000&&stats.down>1000);
 const summit=g.nearest([15.739,50.736]);const h=elevations.values[summit.id*2]/10;assert.ok(h>1550&&h<1620,`Sniezka sample ${h}`);
});

test('Carpathian peaks above 2500 m remain physical heights, while corrupt ranges are rejected',async()=>{
 const {index,m}=await fixture();
 for(const height of [26034,30001]){
  const bytes=buffer(new Int16Array([height,4200,15000,4100]));
  const manifest={...m,hash:await sha256(bytes)};
  if(height<=30000){const result=await loadGraphElevations(async()=>bytes,manifest,index,2);assert.equal(result.values[0],26034);}
  else await assert.rejects(()=>loadGraphElevations(async()=>bytes,manifest,index,2),/poza zakresem/);
 }
});
