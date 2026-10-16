import test from 'node:test';import assert from 'node:assert/strict';import {waypointDropIndex,wireWaypointDrag} from '../src/waypointDrag.mjs';
test('insertion target accounts for the removed source before or after a hovered row',()=>{
 assert.equal(waypointDropIndex(0,2,true,3),2);assert.equal(waypointDropIndex(2,0,false,3),0);assert.equal(waypointDropIndex(1,2,false,3),1);assert.equal(waypointDropIndex(1,0,true,3),1);
});
function fixture(){
 const events=new Map(),moves=[],attrs=new Map();let start;
 const row={dataset:{waypointIndex:'2'},getBoundingClientRect:()=>({top:100,height:40}),removeAttribute:k=>attrs.delete(k)};
 const doc={addEventListener:(k,f)=>events.set(k,f),removeEventListener:k=>events.delete(k),elementFromPoint:()=>({closest:()=>row})};
 const handle={classList:{add(){},remove(){}},addEventListener:(k,f)=>{start=f;},setPointerCapture(){},hasPointerCapture:()=>false};
 wireWaypointDrag({handle,list:{contains:()=>true,closest:()=>undefined},index:0,count:3,onMove:(...args)=>moves.push(args),onStart(){},doc});
 return {events,moves,start:()=>start({button:0,clientX:20,clientY:20,pointerId:1}),move:()=>events.get('pointermove')({clientX:20,clientY:135,pointerId:1,preventDefault(){}})};
}
test('touch/mouse drag commits once on release and removes temporary listeners',()=>{
 const f=fixture();f.start();f.move();f.events.get('pointerup')({pointerId:1});assert.deepEqual(f.moves,[[0,2]]);assert.equal(f.events.size,0);
});
test('escape or pointer cancellation removes listeners without changing order',()=>{
 for(const type of ['pointercancel','keydown']){const f=fixture();f.start();f.move();f.events.get(type)({pointerId:1,key:'Escape',preventDefault(){}});assert.equal(f.moves.length,0);assert.equal(f.events.size,0);}
});
