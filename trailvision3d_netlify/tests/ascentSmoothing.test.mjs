import test from "node:test";
import assert from "node:assert/strict";
import { analyseRoute, smoothHeights, routeDistances } from "../src/routeProfile.mjs";
import {createGpxPreviewDraft,savePreviewRoute} from '../src/playbackSaveState.mjs';
import {createSavedRoutes} from '../src/savedRoutes.mjs';
function rng(seed){let s=seed;return()=>(s=(s*1664525+1013904223)>>>0)/4294967296;}
function noisyClimb({length=10000,spacing=2,sigma=1,gain=500,seed=1}={}){
  const r=rng(seed),g=()=>Math.sqrt(-2*Math.log(r()+1e-12))*Math.cos(2*Math.PI*r()),n=Math.round(length/spacing),points=[];
  for(let i=0;i<=n;i++)points.push([15.7,50.7+i*spacing/111320,800+gain*i/n+g()*sigma]);
  return points;
}
test("raw summation of noisy GPS heights is badly inflated (documents the problem)", () => {
  const raw = analyseRoute({ points: noisyClimb(), hasElevation: true });
  assert.ok(raw.up > 2000);
});
test("smoothed GPX ascent stays close to the true gain", () => {
  for (const sigma of [1, 2, 3]) {
    const r = analyseRoute({ points: noisyClimb({ sigma }), hasElevation: true }, { smooth: true });
    assert.ok(Math.abs(r.up - 500) < 80, `sigma ${sigma}: ${r.up}`);
    assert.ok(r.down < 80, `sigma ${sigma}: down ${r.down}`);
  }
});
test("a flat noisy track reports almost no climbing", () => {
  const r = analyseRoute({ points: noisyClimb({ gain: 0, sigma: 2 }), hasElevation: true }, { smooth: true });
  assert.ok(r.up < 40 && r.down < 40, `${r.up}/${r.down}`);
});
test("real relief survives: a 300 m climb then 300 m descent is kept", () => {
  const a = noisyClimb({ length: 6000, gain: 300, sigma: 1 }), b = a.slice().reverse().map((p, i) => [p[0], 50.7 + (a.length + i) * 2 / 111320, p[2]]);
  const r = analyseRoute({ points: [...a, ...b], hasElevation: true }, { smooth: true });
  assert.ok(Math.abs(r.up - 300) < 60 && Math.abs(r.down - 300) < 60, `${r.up}/${r.down}`);
});
test("default behaviour is unchanged without the smooth option", () => {
  const points = [[15, 50, 100], [15, 50.001, 150], [15, 50.002, 120]];
  const r = analyseRoute({ points, hasElevation: true });
  assert.equal(r.up, 50); assert.equal(r.down, 30);
});
test("smoothing handles tiny and duplicate-position tracks", () => {
  assert.deepEqual(smoothHeights([[0, 0, 5]], [0]), [5]);
  const pts = [[15, 50, 10], [15, 50, 20], [15, 50, 30]];
  const out = smoothHeights(pts, routeDistances(pts));
  assert.ok(out.every(Number.isFinite));
  assert.deepEqual(out,[20,20,20]);
});

test('short genuine climbs and descents are not flattened by the distance window',()=>{
  for(const heights of [[100,110],[100,105,110],[110,105,100]]){
    const points=heights.map((h,i)=>[15+i*.0001,50,h]);
    const result=analyseRoute({points,hasElevation:true},{smooth:true});
    assert.equal(result.up,heights[0]===100?10:0);
    assert.equal(result.down,heights[0]===100?0:10);
  }
});

test('sparse and dense recordings of the same monotonic climb retain their real gain',()=>{
  for(const spacing of [2,20,100]){
    const points=noisyClimb({spacing,sigma:0});
    const result=analyseRoute({points,hasElevation:true},{smooth:true});
    assert.ok(Math.abs(result.up-500)<=2,`${spacing} m sampling: ${result.up}`);
    assert.equal(result.down,0);
  }
});

test('missing, partial and absent elevations remain unknown with smoothing enabled',()=>{
  for(const route of [
    {points:[[15,50],[15.001,50]],hasElevation:false},
    {points:[[15,50,100],[15.001,50,NaN]],hasElevation:true},
    {points:[],hasElevation:true},
  ]){
    const result=analyseRoute(route,{smooth:true});
    assert.equal(result.up,null);assert.equal(result.down,null);assert.equal(result.elevated,false);
  }
});

test('saved GPX uses filtered totals without changing its original geometry or duplicate identity',()=>{
  const points=noisyClimb({sigma:3}).map(p=>Object.freeze(p));Object.freeze(points);
  const before=JSON.stringify(points),store=new Map();
  const library=createSavedRoutes({storage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)}});
  const draft=createGpxPreviewDraft(points,true,'Szum GPS','Wysokości z GPX');
  assert.ok(Math.abs(draft.stats.up-500)<80);assert.ok(draft.stats.down<80);
  const saved=savePreviewRoute(library,draft);
  assert.equal(savePreviewRoute(library,{...draft,name:'Ten sam GPX'}).id,saved.id);
  assert.equal(library.list().length,1);assert.equal(library.list()[0].stats.up,draft.stats.up);
  assert.equal(JSON.stringify(library.list()[0].track.points),before);
  assert.equal(JSON.stringify(points),before);
});

test('invalid smoothing settings fail explicitly instead of corrupting elevation totals',()=>{
  const points=[[15,50,100],[15.001,50,120]],distances=routeDistances(points);
  for(const window of [-1,0,NaN,Infinity])assert.throws(()=>smoothHeights(points,distances,window),/okno/);
  assert.throws(()=>analyseRoute({points,hasElevation:true},{smooth:true,threshold:-1}),/próg/);
});
