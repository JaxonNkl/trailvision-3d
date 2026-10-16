import test from 'node:test';import assert from 'node:assert/strict';import {createFrameSample,frameContextKey} from '../src/frameSample.mjs';
test('frame sampler computes FPS and slow intervals from actual frame timestamps',()=>{
 const s=createFrameSample();for(const t of [0,10,20,30,100])s.frame(t);const r=s.finish();assert.equal(r.fps,40);assert.equal(r.p95ms,70);assert.equal(r.slowFrames,1);assert.equal(r.frames,5);
});
test('empty, duplicate and invalid frames never produce an infinite FPS',()=>{
 const s=createFrameSample();assert.equal(s.finish().fps,0);for(const t of [NaN,Infinity,5,5,3])s.frame(t);assert.equal(s.finish().frames,1);assert.equal(s.finish().fps,0);
});
test('a comparison run detects layer and viewport changes but allows camera-dependent display counts',()=>{
 const c={layer:'hybrid',terrain:true,layers:{trails:true},width:400,height:800,pixelRatio:2,trails:{vertices:100}};
 assert.equal(frameContextKey(c),frameContextKey({...c,trails:{vertices:500}}));assert.notEqual(frameContextKey(c),frameContextKey({...c,width:800}));assert.notEqual(frameContextKey(c),frameContextKey({...c,layers:{trails:false}}));
});
