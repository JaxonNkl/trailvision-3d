import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdtempSync,rmSync,symlinkSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {readCandidate} from '../tools/region_candidate.mjs';
import {stagingBuildPaths,regionBuildPaths} from '../tools/region_build_paths.mjs';
import {loadBinaryRouting} from '../src/binaryRouting.mjs';
import {loadGraphElevations,elevatedPlan} from '../src/graphElevations.mjs';
import {WalkingGraph} from '../src/routing.mjs';
import {validateRoutingManifest} from '../src/routingManifest.mjs';
const folder=fileURLToPath(new URL('../prepared-regions/rudawy-janowickie/',import.meta.url));
const config=JSON.parse(readFileSync(new URL('../tools/regions/rudawy-janowickie.json',import.meta.url)));
const hash=b=>createHash('sha256').update(b).digest('hex');
test('Rudawy candidate preserves every source node and directed edge, heights and display hashes',async()=>{
 const {index:packageIndex,files}=readCandidate(folder),json=name=>JSON.parse(files.get(name));
 const index=json('routing.json'),binary=json('routing-binary.json'),heightManifest=json('routing-elevations.json');
 assert.equal(packageIndex.regionId,config.id);validateRoutingManifest(index,config);
 for(const [name,digest] of Object.entries(index.fileHashes))assert.equal(hash(files.get(name)),digest);
 const read=async name=>{const b=files.get(name);assert.ok(b,name);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);};
 const compact=await loadBinaryRouting(read,binary,index),graph=new WalkingGraph(compact);
 const nodes=index.nodeFiles.flatMap(name=>json(name)),edges=index.linkFiles.flatMap(name=>json(name));
 assert.equal(graph.nodeCount,97258);assert.equal(graph.nodeCount,nodes.length);assert.equal(graph.targets.length,edges.length);
 nodes.forEach((point,id)=>assert.deepEqual(graph.point(id),point));
 const cursors=graph.offsets.slice(0,graph.nodeCount);
 for(const [a,b] of edges)assert.equal(graph.targets[cursors[a]++],b);
 const heights=await loadGraphElevations(read,heightManifest,index,graph.nodeCount);
 assert.equal(heightManifest.coverage.missing,0);
 const audit=JSON.parse(readFileSync(new URL('../tools/regions/rudawy-janowickie-audit-2026-10-26.json',import.meta.url)));
 for(const route of audit.routes){
  const a=graph.nearest(config.auditSamples[route.start]),b=graph.nearest(config.auditSamples[route.end]);
  assert.ok(a&&b);
  const plan=elevatedPlan(graph.plan([a.id,b.id]),heights);
  assert.ok(Math.abs(plan.distance-route.distanceMetres)<2,route.start+' → '+route.end);
  assert.equal(plan.hasElevation,true);
  assert.ok(plan.points.every(p=>p[2]>250&&p[2]<1400&&p[3]>40&&p[3]<45));
 }
 for(const name of ['trail-display.json','surface-display.json']){
  const display=json(name);
  for(const entry of Object.values(display.levels)){
   assert.equal(hash(files.get(entry.file)),entry.hash);
   assert.ok(files.get(entry.file).length<8*1024**2);
  }
  assert.ok(display.levels.overview.vertices<=12000);
 }
 assert.ok(files.has('NOTICE.txt'));
});
test('candidate corruption is rejected before data can be used',()=>{
 const temp=mkdtempSync(join(tmpdir(),'trailvision-candidate-'));
 try{
  const index=JSON.parse(readFileSync(join(folder,'index.json'))),packed=readFileSync(join(folder,index.file));
  packed[100]^=255;
  writeFileSync(join(temp,'index.json'),JSON.stringify(index));writeFileSync(join(temp,index.file),packed);
  assert.throws(()=>readCandidate(temp),/hash mismatch/);
  index.expandedBytes=100*1024**2;writeFileSync(join(temp,'index.json'),JSON.stringify(index));
  assert.throws(()=>readCandidate(temp),/descriptor/);
 }finally{rmSync(temp,{recursive:true,force:true});}
});
test('offline staging builders reject public data paths, including symlinks',()=>{
 const temp=mkdtempSync(join(tmpdir(),'trailvision-staging-'));
 const publicPath=fileURLToPath(new URL('../public/',import.meta.url)),configPath=fileURLToPath(new URL('../tools/regions/rudawy-janowickie.json',import.meta.url));
 try{
  assert.throws(()=>stagingBuildPaths(publicPath,configPath),/outside public/);
  symlinkSync(publicPath,join(temp,'public-alias'));
  assert.throws(()=>stagingBuildPaths(join(temp,'public-alias'),configPath),/outside public/);
  assert.equal(stagingBuildPaths(temp,configPath).data.protocol,'file:');
  assert.throws(()=>stagingBuildPaths(temp,fileURLToPath(new URL('../src/region.json',import.meta.url))),/preparation-only/);
  assert.throws(()=>regionBuildPaths('rudawy-janowickie'),/Unknown prepared region/);
 }finally{rmSync(temp,{recursive:true,force:true});}
});
