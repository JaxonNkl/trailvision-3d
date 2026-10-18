import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {trailColor,simplifyTrail,selectTrails,trailLevel,TRAIL_VERTEX_BUDGET} from '../src/trailGeometry.mjs';
import {createTrailLayer} from '../src/trailLayer.mjs';
const base=new URL('../public/data/',import.meta.url);
const manifest=JSON.parse(fs.readFileSync(new URL('trail-display.json',base)));
const data=Object.fromEntries(Object.entries(manifest.levels).map(([key,value])=>[key,JSON.parse(fs.readFileSync(new URL(value.file,base)))]));
const tick=()=>new Promise(resolve=>setTimeout(resolve,0));
const view={bbox:[15,50.6,15.9,51],height:60000};
const local={bbox:[15.28,50.88,15.32,50.9],height:2500};
function fixture(overrides={}){
 const calls=[],handles=[],messages=[];
 const layer=createTrailLayer({manifest,notify:message=>messages.push(message),read:async(file,signal)=>{calls.push(file);return data[Object.keys(manifest.levels).find(k=>manifest.levels[k].file===file)];},render:async(lines,signal)=>{const h={lines,shown:0,destroyed:0,show(){this.shown++;},destroy(){this.destroyed++;}};handles.push(h);return h;},...overrides});
 return {layer,calls,handles,messages};
}
test('display catalogues match their source and hashes, cover five colours and fit overview budget',()=>{
 assert.equal(createHash('sha256').update(fs.readFileSync(new URL('trails.json',base))).digest('hex'),manifest.sourceHash);
 for(const [level,entry] of Object.entries(manifest.levels)){
  assert.equal(createHash('sha256').update(fs.readFileSync(new URL(entry.file,base))).digest('hex'),entry.hash);
  assert.equal(data[level].lines.reduce((sum,l)=>sum+l.points.length,0),entry.vertices);
  assert.equal(new Set(data[level].lines.map(l=>l.color)).size,5);
  assert.ok(data[level].lines.every(l=>l.points.length>=2&&l.points.length<=64&&new Set(l.points.map(p=>p.join(','))).size>=2&&l.points.every(p=>p.length===2&&p.every(Number.isFinite))));
 }
 assert.ok(manifest.levels.overview.vertices<=TRAIL_VERTEX_BUDGET);
 assert.ok(manifest.levels.overview.vertices<manifest.sourceVertices*.05);
 assert.equal(JSON.parse(fs.readFileSync(new URL(manifest.viewpoints.file,base))).elements.length,257);
});
test('display simplification preserves ends, bends and closed loops, colours follow existing OSM policy',()=>{
 const points=[[15,51],[15.001,51],[15.002,51],[15.002,51.003]];
 assert.deepEqual(simplifyTrail(points,5),[points[0],points[2],points[3]]);
 const loop=[[15,51],[15.01,51],[15.01,51.01],[15,51.01],[15,51]];
 assert.deepEqual(simplifyTrail(loop,5),loop);
 assert.deepEqual(simplifyTrail([[15,51],[15.00001,51],[15.00001,51.00001],[15,51]],100),[[15,51],[15.00001,51],[15.00001,51.00001],[15,51]]);
 assert.equal(trailColor({'osmc:symbol':'red:white:red_bar'}),'#e53935');assert.equal(trailColor({colour:'purple'}),null);
});
test('enabling is lazy, overview is bounded, repeated views reuse the batch, OFF releases cache and geometry',async()=>{
 const f=fixture();assert.equal(f.calls.length,0);f.layer.setEnabled(true,view);await tick();
 assert.equal(f.handles.length,1);assert.equal(f.handles[0].shown,1);assert.ok(f.layer.stats().vertices<=TRAIL_VERTEX_BUDGET);
 await f.layer.update(view);assert.equal(f.handles.length,1);
 f.layer.setEnabled(false);assert.equal(f.handles[0].destroyed,1);assert.equal(f.layer.stats().cachedLevels,0);assert.equal(f.layer.stats().vertices,0);
 f.layer.dispose();
});
test('local views select fewer lines; overly broad detailed views fall back without dropping routes',async()=>{
 assert.ok(selectTrails(data.detail,local.bbox).vertices<manifest.levels.detail.vertices*.2);
 const f=fixture();f.layer.setEnabled(true,{...view,height:1000});await tick();
 assert.equal(f.layer.stats().level,'overview');assert.equal(f.layer.stats().vertices,manifest.levels.overview.vertices);
 assert.equal(f.calls.length,3);f.layer.dispose();
});
test('disabling during a download prevents render and a late response cannot repopulate the cache',async()=>{
 let resolve;const f=fixture({read:()=>new Promise(r=>{resolve=r;})});
 f.layer.setEnabled(true,view);f.layer.setEnabled(false);resolve(data.overview);await tick();
 assert.equal(f.handles.length,0);assert.equal(f.layer.stats().cachedLevels,0);f.layer.dispose();
});
test('late geometry after OFF is destroyed and never shown',async()=>{
 let finish;const handle={shown:0,destroyed:0,show(){this.shown++;},destroy(){this.destroyed++;}};
 const f=fixture({render:()=>new Promise(r=>{finish=()=>r(handle);})});
 f.layer.setEnabled(true,view);await tick();f.layer.setEnabled(false);finish();await tick();
 assert.equal(handle.shown,0);assert.equal(handle.destroyed,1);assert.equal(f.layer.stats().vertices,0);f.layer.dispose();
});
test('replacement preserves the old batch until ready, then destroys it exactly once',async()=>{
 const f=fixture();f.layer.setEnabled(true,view);await tick();
 await f.layer.update(local);assert.equal(f.handles.length,2);assert.equal(f.handles[0].destroyed,1);assert.equal(f.handles[1].shown,1);
 f.layer.dispose();assert.equal(f.handles[1].destroyed,1);
});
test('failed loading can be retried and does not leave a populated layer',async()=>{
 let fail=true;const f=fixture({read:async()=>{if(fail)throw Error('offline');return data.overview;}});
 f.layer.setEnabled(true,view);await tick();assert.equal(f.layer.stats().vertices,0);
 fail=false;f.layer.setEnabled(false);f.layer.setEnabled(true,view);await tick();assert.ok(f.layer.stats().vertices>0);f.layer.dispose();
});
test('camera thresholds use hysteresis and leaving the region releases geometry',async()=>{
 assert.equal(trailLevel(6000,'detail'),'detail');assert.equal(trailLevel(17000,'overview'),'overview');assert.equal(trailLevel(20000,'region'),'region');
 const f=fixture();f.layer.setEnabled(true,view);await tick();await f.layer.update({bbox:[17,52,18,53],height:2000});
 assert.equal(f.handles[0].destroyed,1);assert.equal(f.layer.stats().cachedLevels,0);f.layer.dispose();
});
test('rapid camera scheduling keeps only the newest requested area',async()=>{
 const f=fixture({delay:2,maxWait:5});f.layer.setEnabled(true,view);await tick();
 for(let i=0;i<20;i++)f.layer.schedule({...local,bbox:[15.28+i*.001,50.88,15.32+i*.001,50.9]});
 await new Promise(r=>setTimeout(r,25));assert.equal(f.handles.length,2);f.layer.dispose();
});

test('zooming into a broad budget fallback restores fine detail rather than retaining the coarse batch',async()=>{
 const f=fixture();f.layer.setEnabled(true,{...view,height:1000});await tick();assert.equal(f.layer.stats().level,'overview');
 await f.layer.update({...local,height:1000});assert.equal(f.layer.stats().level,'detail');assert.ok(f.layer.stats().vertices<=TRAIL_VERTEX_BUDGET);f.layer.dispose();
});

test('colour multiselect renders only selected colours, reuses data and releases geometry when empty',async()=>{
 const f=fixture();f.layer.setColors(['red']);assert.equal(f.calls.length,0);
 f.layer.setEnabled(true,view);await tick();
 assert.ok(f.handles[0].lines.length);assert.ok(f.handles[0].lines.every(l=>l.color==='#e53935'));
 assert.deepEqual(f.layer.stats().colors,['red']);const reads=f.calls.length;
 f.layer.setColors(['green','red']);await tick();
 assert.equal(f.calls.length,reads);assert.ok(f.handles.at(-1).lines.every(l=>['#e53935','#27994a'].includes(l.color)));
 const count=f.handles.length;f.layer.setColors([]);await tick();
 assert.equal(f.layer.stats().vertices,0);assert.equal(f.handles.length,count);assert.equal(f.handles.at(-1).destroyed,1);
 f.layer.setColors(['blue']);await tick();assert.ok(f.handles.at(-1).lines.every(l=>l.color==='#1976d2'));
 assert.equal(f.calls.length,reads);f.layer.dispose();
});
test('changing colours cancels an older pending render and cannot flash its unwanted colours',async()=>{
 const pending=[];const f=fixture({render:(lines)=>new Promise(resolve=>pending.push({lines,resolve}))});
 f.layer.setEnabled(true,view);await tick();f.layer.setColors(['green']);await tick();
 const old={shown:0,destroyed:0,show(){this.shown++;},destroy(){this.destroyed++;}};
 pending[0].resolve(old);await tick();assert.equal(old.shown,0);assert.equal(old.destroyed,1);
 const current={show(){},destroy(){}};assert.ok(pending[1].lines.every(l=>l.color==='#27994a'));
 pending[1].resolve(current);await tick();assert.ok(f.layer.stats().vertices<=TRAIL_VERTEX_BUDGET);f.layer.dispose();
});
