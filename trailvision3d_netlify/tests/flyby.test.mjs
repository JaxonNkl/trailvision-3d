import test from 'node:test';import assert from 'node:assert/strict';
import {makeFlightPath,liftFlightPath,flightPose,easeFlight} from '../src/flybyPath.mjs';
const points=[[15.7,50.7,0],[15.71,50.71,0],[15.72,50.705,0]];
test('flight sampling and duration are bounded',()=>{const p=makeFlightPath([[14,50],[18,51]]);assert.equal(p.poses.length,320);assert.equal(p.duration,100);assert.ok(makeFlightPath(points).duration>=25);});
test('short and invalid routes fail clearly',()=>{for(const p of [[],[[0,0]],[[0,0],[0,0]],[[NaN,0],[1,0]]])assert.throws(()=>makeFlightPath(p));});
test('duplicates and bends produce finite camera coordinates',()=>{const p=makeFlightPath([points[0],points[0],...points,points[2]]);for(const pose of p.poses)assert.ok([...pose.camera,...pose.target].every(Number.isFinite));});
test('terrain envelope clears neighbouring ridges and rejects unknown heights',()=>{const p=makeFlightPath(points),h=Array(p.poses.length*2).fill(1000);h[6]=1600;const poses=liftFlightPath(p.poses,h);assert.equal(poses[0].camera[2],2050);assert.equal(poses[0].target[2],1035);h[0]=NaN;assert.throws(()=>liftFlightPath(p.poses,h));assert.throws(()=>liftFlightPath(p.poses,[]));});
test('interpolation includes endpoints and clamps progress',()=>{const p=makeFlightPath(points),poses=liftFlightPath(p.poses,Array(p.poses.length*2).fill(1000));assert.deepEqual(flightPose(poses,0),poses[0]);assert.deepEqual(flightPose(poses,1),poses.at(-1));assert.deepEqual(flightPose(poses,-1),poses[0]);});
test('easing is monotonic and starts and ends slowly',()=>{let last=0;for(let i=0;i<=100;i++){const x=easeFlight(i/100);assert.ok(x>=last&&x<=1);last=x;}assert.equal(easeFlight(-1),0);assert.equal(easeFlight(2),1);assert.ok(easeFlight(.01)<.001);assert.ok(1-easeFlight(.99)<.001);});
