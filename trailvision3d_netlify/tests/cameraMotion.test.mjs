import test from 'node:test';
import assert from 'node:assert/strict';
import {advanceCameraHeading,cameraLookAhead,cameraGroundHeight} from '../src/cameraMotion.mjs';

test('critically damped turns preserve angular velocity and agree at 30/60/120 Hz',()=>{
 const results=[];
 for(const fps of [30,60,120]){
  let angle=0,velocity=0,previous=0;
  for(let i=0;i<fps;i++){
   const state=advanceCameraHeading(angle,velocity,Math.PI/2,1/fps,7);
   assert.ok(state.angle>=previous&&state.angle<=Math.PI/2);previous=angle=state.angle;velocity=state.velocity;
  }
  results.push(angle);
 }
 assert.ok(Math.max(...results)-Math.min(...results)<1e-10);
});
test('heading crosses north by the short arc and remains finite at long or zero frame intervals',()=>{
 const state=advanceCameraHeading(Math.PI-.01,0,-Math.PI+.01,1/60,7);
 assert.ok(state.angle>Math.PI-.01&&state.angle<Math.PI+.01);
 assert.deepEqual(advanceCameraHeading(1,0,2,0,7),{angle:1,velocity:0});
 for(const dt of [NaN,-1,5]){const next=advanceCameraHeading(1,0,2,dt,7);assert.ok(Number.isFinite(next.angle)&&Number.isFinite(next.velocity));}
});
test('starting a sharp turn reduces the angular step relative to the previous first-order filter',()=>{
 for(const smooth of [1,7,10]){
  const oldStep=(Math.PI/2)*(1-Math.exp(-(3.5-(smooth-1)*.32)/60));
  const next=advanceCameraHeading(0,0,Math.PI/2,1/60,smooth);
  assert.ok(next.angle<oldStep*.55);assert.ok(next.velocity>0);
 }
});
test('look-ahead anticipates faster playback but stays bounded in both camera modes',()=>{
 assert.equal(cameraLookAhead('drone',0),160);assert.equal(cameraLookAhead('hiker',0),35);
 assert.ok(cameraLookAhead('drone',800)>cameraLookAhead('drone',100));
 assert.equal(cameraLookAhead('drone',100000),600);assert.equal(cameraLookAhead('hiker',100000),90);
});
test('terrain height filtering reduces LOD jumps with a bounded 45 metre tracking error',()=>{
 const height=cameraGroundHeight(1000,1020,1/60);assert.ok(height>1000&&height<1002);
 assert.equal(cameraGroundHeight(1000,2000,1/60),1955);
 assert.equal(cameraGroundHeight(2000,1000,1/60),1045);
 let filtered=1000;for(let i=0;i<300;i++)filtered=cameraGroundHeight(filtered,1020,1/60);assert.ok(Math.abs(filtered-1020)<.001);
});
