import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {surfaceColor,surfaceLevel,surfaceOverview,SURFACE_COLORS} from '../src/surfaceGeometry.mjs';
import {TRAIL_VERTEX_BUDGET} from '../src/trailGeometry.mjs';
import {createTrailLayer} from '../src/trailLayer.mjs';
const base=new URL('../public/data/',import.meta.url),manifest=JSON.parse(readFileSync(new URL('surface-display.json',base)));
const levels=Object.fromEntries(Object.entries(manifest.levels).map(([key,e])=>[key,JSON.parse(readFileSync(new URL(e.file,base)))]));
const tick=()=>new Promise(resolve=>setTimeout(resolve,0));
const broad={bbox:manifest.bbox,height:2000};
function fixture(overrides={}){
 const calls=[],handles=[];
 const layer=createTrailLayer({manifest,palette:SURFACE_COLORS,levelForView:surfaceLevel,label:'Nawierzchnie',subject:'nawierzchni',
  read:async file=>{calls.push(file);return levels[Object.keys(manifest.levels).find(k=>manifest.levels[k].file===file)];},
  render:async lines=>{const handle={lines,shown:0,destroyed:0,show(){this.shown++;},destroy(){this.destroyed++;}};handles.push(handle);return handle;},...overrides});
 return {layer,calls,handles};
}
test('surface colours use exact tags: unpaved is never labelled as paved, unknown is absent',()=>{
 assert.equal(surfaceColor('asphalt'),SURFACE_COLORS.paved);assert.equal(surfaceColor('paving_stones'),SURFACE_COLORS.paved);
 assert.equal(surfaceColor('unpaved'),SURFACE_COLORS.other);assert.equal(surfaceColor('asphalt;gravel'),SURFACE_COLORS.other);
 assert.equal(surfaceColor('gravel'),SURFACE_COLORS.gravel);assert.equal(surfaceColor('ground'),SURFACE_COLORS.natural);
 assert.equal(surfaceColor(undefined),null);assert.equal(surfaceColor('unknown'),null);
});
test('generated surfaces match source hashes and fit geometry and file budgets',()=>{
 for(const [name,hash] of Object.entries(manifest.sourceHashes))assert.equal(createHash('sha256').update(readFileSync(new URL(name,base))).digest('hex'),hash);
 for(const [level,e] of Object.entries(manifest.levels)){
  const bytes=readFileSync(new URL(e.file,base));assert.equal(createHash('sha256').update(bytes).digest('hex'),e.hash);assert.equal(bytes.byteLength,e.bytes);
  assert.ok(e.bytes<8*1024**2);assert.equal(levels[level].lines.reduce((n,l)=>n+l.points.length,0),e.vertices);
  assert.ok(levels[level].lines.every(l=>Object.values(SURFACE_COLORS).includes(l.color)&&l.points.length>=2&&l.points.length<=64&&new Set(l.points.map(p=>p.join(','))).size>1));
 }
 assert.ok(manifest.unknownWays>0);assert.equal(manifest.levels.detail.sampled,false);assert.equal(manifest.levels.overview.sampled,true);
 assert.ok(manifest.levels.overview.vertices<=TRAIL_VERTEX_BUDGET);assert.ok(manifest.levels.overview.bytes<1024**2);
});
test('surface overview sampling is spread across cells and never joins separate lines',()=>{
 const line=(id,x,priority)=>({id,priority,length:100,bbox:[x,50,x+.001,50.001],points:[[x,50],[x+.001,50.001]]});
 const lines=[line(0,15,1),line(1,15,2),line(2,16,1),line(3,16,2)];
 const selected=surfaceOverview(lines,4);assert.deepEqual(selected.map(l=>l.id),[1,3]);assert.ok(selected.every(l=>lines.includes(l)));
});
test('wide tilted views select a small overview immediately; no surface data loads on startup',async()=>{
 const f=fixture();assert.equal(f.calls.length,0);f.layer.setEnabled(true,broad);await tick();
 assert.deepEqual(f.calls,[manifest.levels.overview.file]);assert.equal(f.handles.length,1);
 assert.ok(f.layer.stats().vertices<=TRAIL_VERTEX_BUDGET);assert.equal(f.layer.stats().level,'overview');
 await f.layer.update(broad);assert.equal(f.handles.length,1);f.layer.dispose();
});
test('nearby surface view restores detail; switching off releases catalogue and geometry',async()=>{
 const f=fixture();f.layer.setEnabled(true,broad);await tick();
 await f.layer.update({bbox:[15.297,50.887,15.307,50.897],height:1500});
 assert.equal(f.layer.stats().level,'detail');assert.ok(f.layer.stats().vertices<=TRAIL_VERTEX_BUDGET);
 f.layer.setEnabled(false);assert.equal(f.layer.stats().vertices,0);assert.equal(f.layer.stats().cachedLevels,0);
 assert.ok(f.handles.every(h=>h.destroyed===1));f.layer.dispose();
});
test('late surface downloads cannot render or retain data after switching off',async()=>{
 let finish;const f=fixture({read:()=>new Promise(resolve=>{finish=resolve;})});
 f.layer.setEnabled(true,broad);f.layer.setEnabled(false);finish(levels.overview);await tick();
 assert.equal(f.handles.length,0);assert.equal(f.layer.stats().cachedLevels,0);f.layer.dispose();
});
test('surface layer is lazy and no longer creates per-way Entities from raw surface catalogues',()=>{
 const main=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8');
 assert.doesNotMatch(main,/loadLocalOsm\(["']surface["']\)/);assert.doesNotMatch(main,/function fetchOsmSurface/);
 assert.match(main,/surfaceRendererLoading=import\('\.\/surfaceRenderer'\)/);
 assert.match(main,/id="osm-surface" type="checkbox"\//);
});
