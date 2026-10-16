import test from 'node:test';import assert from 'node:assert/strict';import {insertWaypoint,moveWaypoint} from '../src/waypoints.mjs';
const empty=()=>({points:[],destinationSet:false});const a={name:'Start'},b={name:'Cel'},via={name:'Przystanek'};
test('destination can be chosen before start without becoming the start',()=>{let state=insertWaypoint(empty(),b,'end');assert.equal(state.points.length,0);assert.equal(state.pendingEnd,b);state=insertWaypoint(state,a,'start');assert.deepEqual(state.points,[a,b]);assert.equal(state.destinationSet,true);assert.equal(state.pendingEnd,undefined);});
test('intermediate point survives subsequent destination selection',()=>{let state=insertWaypoint(empty(),a,'start');state=insertWaypoint(state,via,'via');state=insertWaypoint(state,b,'end');assert.deepEqual(state.points,[a,via,b]);const changed=insertWaypoint(state,{name:'Nowy cel'},'end');assert.equal(changed.points[1],via);assert.equal(state.points[2],b);});
test('twelve-point limit is enforced without mutating the previous plan',()=>{let state=empty();for(let i=0;i<12;i++)state=insertWaypoint(state,{name:String(i)},'append');assert.throws(()=>insertWaypoint(state,via,'via'),/12/);assert.equal(state.points.length,12);assert.equal(insertWaypoint(state,b,'end').points.length,12);});

test('via can become start or destination without losing any snapped point',()=>{
 const state={points:[a,via,b],destinationSet:true};
 const moved=moveWaypoint(state,1,0);assert.deepEqual(moved.points,[via,a,b]);assert.equal(moved.destinationSet,true);
 assert.deepEqual(moveWaypoint(state,1,2).points,[a,b,via]);assert.deepEqual(state.points,[a,via,b]);
 assert.equal(moved.points[0],via);
});
test('repeated moves support any order including equal points in a loop',()=>{
 const state={points:[a,via,b,a],destinationSet:true};
 const moved=moveWaypoint(moveWaypoint(state,3,2),2,1);
 assert.deepEqual(moved.points,[a,a,via,b]);assert.equal(moved.points.length,4);
 assert.deepEqual(moveWaypoint(moved,0,3).points,[a,via,b,a]);
});
test('incomplete and pending destination plans retain their state when reordered',()=>{
 const state={points:[a,via],destinationSet:false,pendingEnd:b};
 const moved=moveWaypoint(state,1,0);assert.equal(moved.destinationSet,false);assert.equal(moved.pendingEnd,b);
 for(const [from,to] of [[-1,0],[0,2],[0,0.5],[9,0]])assert.equal(moveWaypoint(state,from,to),state);
});
