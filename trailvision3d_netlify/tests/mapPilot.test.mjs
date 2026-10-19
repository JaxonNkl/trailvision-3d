import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {decodePilotHeights,validatePilotRegion,samplePilotHeight,summarizePilotFrames,pilotGeometricError} from '../src/mapPilotData.mjs';
import {parsePilotPack} from '../tools/unpack_map_pilot.mjs';

test('raster sampling preserves north/south orientation and cell centres',()=>{
 const heights=new Int16Array([10000,12000,14000,16000]),bbox=[10,40,12,42];
 assert.equal(samplePilotHeight(heights,2,bbox,10.5,41.5),1000);
 assert.equal(samplePilotHeight(heights,2,bbox,11.5,40.5),1600);
 assert.equal(samplePilotHeight(heights,2,bbox,11,41),1300);
 assert.equal(samplePilotHeight(heights,2,bbox,10,42),1000);
 assert.equal(samplePilotHeight(heights,2,bbox,12,40),1600);
});
test('pilot packages contain all bounded LOD tiles with matching hashes and real heights',()=>{
 const root=new URL('../public/',import.meta.url),manifest=JSON.parse(readFileSync(new URL('pilot-data/manifest.json',root)));
 assert.equal(manifest.version,1);assert.equal(manifest.regions.length,2);
 let total=0;
 for(const region of manifest.regions){
  const file=region.files.find(f=>f.path.endsWith('/height-dm.bin')),bytes=readFileSync(new URL(file.path,root));
  const heights=decodePilotHeights(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));
  validatePilotRegion(region,heights);
  assert.ok(region.interpolatedGapCells/region.gridCells<.001);
  assert.ok(region.areaKm2<7);assert.ok(Math.max(...heights)-Math.min(...heights)>3000);
  assert.ok(region.verticalOffsetRange.every(n=>n>30&&n<50));
  for(let z=0;z<=2;z++)for(let y=0;y<2**z;y++)for(let x=0;x<2**z;x++)assert.ok(region.files.some(f=>f.path===`pilot-data/${region.id}/ortho/${z}/${y}/${x}.webp`));
  for(const entry of region.files){const data=readFileSync(new URL(entry.path,root));assert.equal(data.length,entry.bytes);assert.equal(createHash('sha256').update(data).digest('hex'),entry.sha256);total+=entry.bytes;}
 }
 assert.ok(total<5*1024**2,'Two bounded patches must stay below 5 MiB');
});
test('missing heights never become a zero-altitude terrain',()=>{
 assert.throws(()=>decodePilotHeights(new ArrayBuffer(12)));
 assert.throws(()=>validatePilotRegion({bbox:[10,40,12,42],gridSize:257,maxImageLevel:2},new Int16Array(257**2)));
});
test('frame measurement includes slow frames and uses elapsed time',()=>{
 const summary=summarizePilotFrames([...Array(98).fill(10),100,100]);
 assert.equal(summary.fps,84.7);assert.equal(summary.over50Ms,2);assert.equal(summary.p95Ms,10);
 assert.throws(()=>summarizePilotFrames([16]));
});
test('pilot remains isolated from public entry, routing and paid imagery services',()=>{
 const source=readFileSync(new URL('../src/mapPilot.ts',import.meta.url),'utf8');
 assert.ok(!source.includes('createWorldTerrainAsync'));assert.ok(!source.includes('createWorldImageryAsync'));assert.ok(!source.includes('VITE_CESIUM_TOKEN'));
 assert.ok(!source.includes('routing.json'));assert.ok(!source.includes('tile.openstreetmap.org'));
 assert.match(source,/childTileMask:level<maxLevel\?15:0/);
 assert.match(source,/requestRenderMode:true/);
 const entry=readFileSync(new URL('../pilot/index.html',import.meta.url),'utf8');assert.match(entry,/noindex,nofollow/);
 const bootstrap=readFileSync(new URL('../src/bootstrap.ts',import.meta.url),'utf8');assert.ok(!bootstrap.includes('mapPilot'));
});
test('last terrain LOD stops refinement without collapsing Cesium imagery to level zero',()=>{
 // Cesium ImageryLayer uses round(log2(rootTexelSpacing/error)) | 0.
 // An exact zero error becomes Infinity and then integer zero: a real regression.
 const imageryLevel=error=>Math.round(Math.log2(4/error))|0;
 assert.equal(imageryLevel(0),0);
 for(const size of [33,65,129]){
  const error=pilotGeometricError(2400,size,3,3);
  assert.ok(error>0&&error<.001);
  assert.ok(imageryLevel(error)>=3);
  assert.ok(pilotGeometricError(2400,size,1,3)>error);
 }
});
test('HD package has real finer data, complete LODs and the same baseline extent',()=>{
 const root=new URL('../public/',import.meta.url),manifest=JSON.parse(readFileSync(new URL('pilot-data-v2/manifest.json',root)));
 assert.equal(manifest.version,2);
 const region=manifest.regions.find(r=>r.id==='kotly');
 assert.deepEqual(region.bbox,region.baseline.bbox);assert.deepEqual(region.focus,region.baseline.focus);assert.equal(region.range,region.baseline.range);
 assert.equal(region.gridSize,1025);assert.equal(region.imagerySize,8192);assert.equal(region.tileSize,1024);
 assert.ok(region.totalBytes<45*1024**2);
 const entry=region.files.find(f=>f.path.endsWith('/height-dm.bin')),bytes=readFileSync(new URL(entry.path,root));
 const heights=decodePilotHeights(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),region.gridSize);validatePilotRegion(region,heights);
 assert.ok(region.interpolatedGapCells/region.gridCells<.001);
 for(let z=0;z<=3;z++)for(let y=0;y<2**z;y++)for(let x=0;x<2**z;x++)assert.ok(region.files.some(f=>f.path===`pilot-data-v2/kotly/ortho/${z}/${y}/${x}.webp`));
 for(const file of region.files){const data=readFileSync(new URL(file.path,root));assert.equal(data.length,file.bytes);assert.equal(createHash('sha256').update(data).digest('hex'),file.sha256);}
});
test('HD build packs reject corruption instead of deploying mismatched imagery',()=>{
 const folder=new URL('../pilot-sources/hd-v2/',import.meta.url),index=JSON.parse(readFileSync(new URL('index.json',folder)));
 const entry=index.packs[0],bytes=readFileSync(new URL(entry.file,folder));assert.ok(parsePilotPack(bytes,entry).length>0);
 const damaged=Buffer.from(bytes);damaged[damaged.length-10]^=1;
 assert.throws(()=>parsePilotPack(damaged,entry),/checksum/);
});
