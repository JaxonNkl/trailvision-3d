import test from 'node:test';import assert from 'node:assert/strict';
import {analyseRoute,elevationIndices,applyElevations,indexAtDistance,profilePlotIndices,routeDistances} from '../src/routeProfile.mjs';
import {WalkingGraph} from '../src/routing.mjs';
import {plannerFixture,tick} from './plannerFixture.mjs';
test('route legs track repeated stops and out-and-back traversal without matching ambiguous coordinates',()=>{
 const graph=new WalkingGraph({bbox:[15,50,16,51],nodes:[[15.1,50.1],[15.11,50.1],[15.12,50.1]],links:[[0,1],[1,0],[1,2],[2,1]]});
 const plan=graph.plan([0,2,2,0]);assert.deepEqual(plan.legs,[{fromIndex:0,toIndex:2},{fromIndex:2,toIndex:2},{fromIndex:2,toIndex:4}]);
 const stats=analyseRoute(plan);assert.equal(stats.legs[1].distance,0);assert.ok(Math.abs(stats.legs.reduce((s,l)=>s+l.distance,0)-stats.distance)<.001);
});
test('elevation totals, extremes and each leg sum correctly for a loop',()=>{
 const route={points:[[15,50,100],[15.001,50,150],[15.002,50,120],[15.001,50,180],[15,50,100]],hasElevation:true,legs:[{fromIndex:0,toIndex:2},{fromIndex:2,toIndex:4}]};
 const result=analyseRoute(route);assert.equal(result.up,110);assert.equal(result.down,110);assert.equal(result.min,100);assert.equal(result.max,180);
 assert.equal(result.legs[0].up,50);assert.equal(result.legs[1].up,60);assert.ok(Math.abs(result.legs.reduce((s,l)=>s+l.minutes,0)-result.minutes)<1e-9);
});
test('missing or partial heights remain unavailable rather than pretending the terrain is flat',()=>{
 for(const points of [[[15,50],[15.01,50]],[[15,50,100],[15.01,50,NaN]]]){
  const result=analyseRoute({points,hasElevation:true,legs:[{fromIndex:0,toIndex:1}]});assert.equal(result.elevated,false);assert.equal(result.up,null);assert.equal(result.min,null);assert.equal(result.legs[0].up,null);assert.equal(result.minutes,result.distance/4000*60);
 }
});
test('sampling budget preserves endpoints and all stop boundaries',()=>{
 const points=Array.from({length:12000},(_,i)=>[15+i*.00001,50]);const route={points,legs:[{fromIndex:0,toIndex:4321},{fromIndex:4321,toIndex:11999}]};
 const indices=elevationIndices(route);assert.ok(indices.length<=1200);for(const i of [0,4321,11999])assert.ok(indices.includes(i));assert.ok(indices.every((n,i)=>i===0||n>indices[i-1]));
});
test('height interpolation uses distance instead of vertex count and rejects incomplete results atomically',()=>{
 const route={points:[[15,50],[15.001,50],[15.01,50]]};const heights=applyElevations(route,[0,2],[100,200]);assert.ok(Math.abs(heights[1][2]-110)<.01);assert.equal(route.points[0].length,2);
 assert.throws(()=>applyElevations(route,[0,2],[100,undefined]));assert.throws(()=>applyElevations(route,[0,1],[100,200]));
});
test('distance selection is clamped and plot thinning retains local peaks within its budget',()=>{
 const distances=[0,100,300];assert.equal(indexAtDistance(distances,-1),0);assert.equal(indexAtDistance(distances,1000),2);assert.equal(indexAtDistance(distances,190),1);assert.equal(indexAtDistance([],0),-1);
 const points=Array.from({length:12000},(_,i)=>[15,50,i===5555?2000:100]);const plot=profilePlotIndices(points);assert.ok(plot.length<=600);assert.ok(plot.includes(5555));assert.equal(plot[0],0);assert.equal(plot.at(-1),11999);
});
test('terrain completion updates profile and playback, while a late old result cannot overwrite a new plan',async()=>{
 const requests=[],updates=[];const f=plannerFixture({terrain:true,sampleTerrain:(_provider,cartographics)=>new Promise(resolve=>requests.push({cartographics,resolve})),profileInstaller:()=>({update:(route,analysis)=>updates.push({route,analysis}),restore(){}})});
 await f.add([15.3,50.9],'A','start');await f.add([15.31,50.9],'B','end');await tick();assert.equal(requests.length,1);
 await f.add([15.32,50.9],'C','append');await tick();assert.equal(requests.length,2);
 requests[1].resolve(requests[1].cartographics.map((p,i)=>({...p,height:100+i*50})));await tick();await tick();
 assert.equal(updates.at(-1).analysis.max,200);assert.equal(f.run('planner.play()'),true);assert.equal(f.activated.at(-1).length,3);assert.equal(f.activated.at(-1)[2][2],200);
 requests[0].resolve(requests[0].cartographics.map(p=>({...p,height:9999})));await tick();assert.equal(updates.at(-1).analysis.max,200);
});
test('a plan made before terrain is ready acquires a profile when terrain becomes available',async()=>{
 let ready=false;const updates=[];const f=plannerFixture({terrain:()=>ready,sampleTerrain:async(_p,cs)=>cs.map((p,i)=>({...p,height:100+i*10})),profileInstaller:()=>({update:(route,analysis)=>updates.push({route,analysis}),restore(){}})});
 await f.add([15.3,50.9],'A','start');await f.add([15.31,50.9],'B','end');assert.equal(updates.at(-1).analysis.elevated,false);
 ready=true;f.run('planner.terrainChanged()');await tick();await tick();assert.equal(updates.at(-1).analysis.elevated,true);assert.equal(updates.at(-1).analysis.max,110);
});

test('durations use readable hours/minutes and handle rounding at an hour boundary',async()=>{
 const {formatDuration}=await import('../src/routeProfile.mjs');assert.equal(formatDuration(637),'10 h 37 min');assert.equal(formatDuration(59.8),'1 h');assert.equal(formatDuration(0),'0 min');assert.equal(formatDuration(NaN),'—');
});
