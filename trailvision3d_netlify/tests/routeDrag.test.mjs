import test from 'node:test';
import assert from 'node:assert/strict';
import {nearestSegment,legOfSegment,insertWaypointAt,createRouteDrag} from '../src/routeDrag.mjs';

test('the nearest segment is found in screen pixels, skipping points off screen',()=>{
 const screen=[[0,0],[100,0],[100,100],undefined,[300,100]];
 assert.deepEqual(nearestSegment(screen,50,4),{segment:0,distance:4});
 assert.equal(nearestSegment(screen,104,50).segment,1);
 assert.equal(nearestSegment(screen,104,50).distance,4);
 assert.equal(nearestSegment(screen,200,100).distance>50,true,'the gap around an off-screen point is not a segment');
 assert.equal(nearestSegment([[0,0]],0,0),undefined);
});

test('a segment belongs to the leg between the two plan points around it',()=>{
 const legs=[{fromIndex:0,toIndex:40},{fromIndex:40,toIndex:100}];
 assert.equal(legOfSegment(legs,0),0);assert.equal(legOfSegment(legs,39),0);
 assert.equal(legOfSegment(legs,40),1);assert.equal(legOfSegment(legs,99),1);
 assert.equal(legOfSegment([],3),-1);
});

test('a dragged stop is inserted inside the grabbed leg and the plan stays complete',()=>{
 const state={points:['A','B','C'],destinationSet:true,pendingEnd:undefined};
 assert.deepEqual(insertWaypointAt(state,'X',1).points,['A','X','B','C']);
 assert.deepEqual(insertWaypointAt(state,'X',2).points,['A','B','X','C']);
 assert.equal(insertWaypointAt(state,'X',1).destinationSet,true);
 assert.throws(()=>insertWaypointAt(state,'X',0));assert.throws(()=>insertWaypointAt(state,'X',3));
 assert.throws(()=>insertWaypointAt({points:Array(12).fill('P'),destinationSet:true},'X',5),/12/);
 assert.deepEqual(state.points,['A','B','C'],'the original plan is not changed');
});

function drag(hitResult){
 const calls=[];
 const d=createRouteDrag({hit:()=>hitResult,begin:g=>calls.push(['begin',g]),move:(x,y)=>calls.push(['move',x,y]),end:(x,y,g)=>calls.push(['end',x,y,g]),cancel:g=>calls.push(['cancel',g])});
 return {d,calls};
}
const ev=(x,y,extra={})=>({x,y,button:0,pointerId:1,isPrimary:true,...extra});

test('pressing away from the route leaves the map alone',()=>{
 const {d,calls}=drag(undefined);
 assert.equal(d.down(ev(10,10)),false);assert.equal(d.move(ev(50,50)),false);assert.equal(d.up(ev(50,50)),false);
 assert.deepEqual(calls,[]);
});

test('a click on the route is not a drag; a move past the threshold is',()=>{
 const {d,calls}=drag({leg:1});
 assert.equal(d.down(ev(10,10)),true);assert.equal(d.move(ev(13,12)),true);assert.equal(d.dragging,false);
 assert.equal(d.up(ev(13,12)),false);assert.deepEqual(calls,[['begin',{leg:1}],['cancel',{leg:1}]]);
 calls.length=0;
 d.down(ev(10,10));d.move(ev(30,10));assert.equal(d.dragging,true);d.move(ev(60,20));
 assert.equal(d.up(ev(60,20)),true);
 assert.deepEqual(calls,[['begin',{leg:1}],['move',30,10],['move',60,20],['end',60,20,{leg:1}]]);
});

test('other buttons, second fingers and other pointers do not take over a drag',()=>{
 const {d,calls}=drag({leg:0});
 assert.equal(d.down(ev(0,0,{button:2})),false);
 assert.equal(d.down(ev(0,0,{isPrimary:false})),false);
 d.down(ev(0,0));assert.equal(d.down(ev(5,5,{pointerId:2})),false);
 assert.equal(d.move(ev(40,0,{pointerId:2})),false);assert.equal(d.dragging,false);
 d.cancel();assert.deepEqual(calls.map(c=>c[0]),['begin','cancel']);assert.equal(d.pressed,false);
});

test('the planner grabs the line before the camera does and inserts the stop in the grabbed leg',async()=>{
 const {readFileSync}=await import('node:fs');
 const planner=readFileSync(new URL('../src/planner.ts',import.meta.url),'utf8');
 assert.match(planner,/map\.addEventListener\('pointerdown',event=>\{if\(routeDrag\.down\(local\(event\)\)\)\{event\.stopPropagation\(\);/,'a press on the line never reaches the camera controls');
 assert.match(planner,/\{capture:true\}\);\n\s*map\.addEventListener\('pointermove'/);
 assert.match(planner,/insertWaypointAt\(\{points,destinationSet,pendingEnd\},\{\.\.\.snapped,name:'Punkt na trasie'\},leg\+1\)/);
 assert.match(planner,/commitPlan\(updated,enabled\.checked,true\)/,'the change goes through plan history, so undo works');
 assert.match(planner,/document\.body\.dataset\.picking==='true'\)return;/,'no grabbing while choosing points on the map');
 assert.match(planner,/if\(suppressClick\)\{suppressClick=false;event\.stopPropagation\(\);event\.preventDefault\(\);\}/,'releasing a drag is not also a click');
 assert.match(planner,/restoreCamera\(\)/);
});
