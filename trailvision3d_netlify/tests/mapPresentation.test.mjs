import test from 'node:test';
import assert from 'node:assert/strict';
import {mapResolution,MAP_PIXEL_BUDGET,createLabelMeasure} from '../src/mapPresentation.mjs';
import {cameraGroundClearance,trailLevel} from '../src/trailGeometry.mjs';
test('Retina labels render at 2x on phones without following unbounded device DPR',()=>{
 for(const dpr of [2,3,4]){const r=mapResolution(390,844,dpr);assert.equal(r.ratio,2);assert.equal(r.scale*dpr,2);}
 assert.equal(mapResolution(390,844,1).ratio,1);
});
test('supersampling stays within its budget without blurring below CSS resolution',()=>{
 for(const [w,h] of [[390,844],[844,390],[1920,1080],[3840,2160],[1000,700]])for(const dpr of [1,2,3,4]){
  const r=mapResolution(w,h,dpr);assert.ok(r.ratio>=1&&r.ratio<=2&&r.ratio<=dpr);assert.ok(w*h*r.ratio**2<=Math.max(w*h,MAP_PIXEL_BUDGET)+1);
 }
 assert.equal(mapResolution(390,844,3).ratio,mapResolution(844,390,3).ratio);
 for(const args of [[0,0,0],[NaN,Infinity,NaN]])assert.ok(Number.isFinite(mapResolution(...args).scale));
});
test('same height above terrain gets the same trail detail in lowlands and high mountains',()=>{
 assert.equal(cameraGroundClearance(7200,3000),4200);
 assert.equal(trailLevel(cameraGroundClearance(7200,3000)),trailLevel(cameraGroundClearance(4200,0)));
 assert.equal(trailLevel(cameraGroundClearance(7200,3000)),'detail');
 assert.equal(trailLevel(cameraGroundClearance(24000,3000)),'overview');
 assert.equal(cameraGroundClearance(7000,undefined),7000);
 assert.equal(cameraGroundClearance(1000,1200),0);
 assert.equal(cameraGroundClearance(NaN,1000),Infinity);
});

test('label collisions use actual glyph width and cache measurements by font',()=>{
 let calls=0;const context={font:'',measureText(text){calls++;return {width:text==='WWW'?45:12};}},measure=createLabelMeasure(context);
 assert.equal(measure('WWW'),45);assert.equal(measure('iii'),12);assert.equal(measure('WWW'),45);assert.equal(calls,2);
 measure('WWW','500 13px system-ui');assert.equal(calls,3);assert.equal(context.font,'500 13px system-ui');
 for(let i=0;i<600;i++)measure('Place '+i);assert.ok(calls>500);assert.equal(measure('WWW'),45);
});
