import test from 'node:test';import assert from 'node:assert/strict';
import {createPlanHistory,replaceWaypoint,removeWaypoint} from '../src/planHistory.mjs';
import {plannerFixture,tick} from './plannerFixture.mjs';
const a={id:1,name:'A',point:[15.3,50.9],distance:0},b={id:2,name:'B',point:[15.4,50.8],distance:0};
const empty={points:[],destinationSet:false};
async function route(){const f=plannerFixture();await f.add([15.3,50.9],'Stóg','start');await f.add([15.8,50.7],'Okraj','end');await f.add([15.4,50.8],'Przystanek','via');return f;}
const names=f=>f.stored().points.map(p=>p.name);
const edit=(f,index)=>f.el('plan-points').children[index].children[1].children[0].click();
test('history snapshots are independent, bounded and omit no-op edits',()=>{
 const h=createPlanHistory(empty,2);assert.equal(h.canUndo(),false);
 h.commit({points:[a],destinationSet:false});a.point[0]=16;assert.equal(h.read().points[0].point[0],15.3);a.point[0]=15.3;
 assert.equal(h.commit(h.read()),false);h.commit({points:[a,b],destinationSet:true});h.commit(empty);
 assert.equal(h.undo().points.length,2);assert.equal(h.undo().points.length,1);assert.equal(h.undo(),undefined);
 assert.equal(h.redo().destinationSet,true);h.commit(empty);assert.equal(h.canRedo(),false);
});
test('replacement preserves completion and pending destination; removal validates indexes',()=>{
 const state={points:[a],destinationSet:false,pendingEnd:b};
 assert.equal(replaceWaypoint(state,1,a).pendingEnd,a);assert.equal(replaceWaypoint(state,0,b).points[0],b);
 assert.equal(removeWaypoint(state,1).pendingEnd,undefined);assert.throws(()=>replaceWaypoint(state,8,a));
 assert.equal(removeWaypoint(state,-1),state);
});
test('editing a middle point through search replaces it in place and undo/redo restore exact states',async()=>{
 const f=await route();edit(f,1);assert.equal(f.el('plan-edit-field').hidden,false);await f.search('edit','Samotnia');
 assert.deepEqual(names(f),['Stóg','Samotnia','Okraj']);assert.equal(f.el('plan-edit-field').hidden,true);
 f.el('plan-undo').click();await tick();assert.deepEqual(names(f),['Stóg','Przystanek','Okraj']);
 f.el('plan-redo').click();await tick();assert.deepEqual(names(f),['Stóg','Samotnia','Okraj']);
 assert.equal(f.run('planner.play()'),true);assert.equal(f.activated.at(-1)[1][0],15.7);
 f.el('plan-export').click();assert.match(await f.blob().text(),/lon="15.7000000"/);
});
test('start and destination are editable in place with their endpoint fields synchronized',async()=>{
 const f=await route();edit(f,0);await f.search('edit','Śnieżka');assert.equal(f.el('plan-start-input').value,'Śnieżka');
 edit(f,2);await f.search('edit','Samotnia');assert.equal(f.el('plan-end-input').value,'Samotnia');assert.equal(f.stored().destinationSet,true);
});
test('clear and deletion can be undone rather than deleting another final point',async()=>{
 const f=await route();f.el('plan-points').children[1].children[3].click();await tick();assert.deepEqual(names(f),['Stóg','Okraj']);
 f.el('plan-undo').click();await tick();assert.deepEqual(names(f),['Stóg','Przystanek','Okraj']);
 f.el('plan-clear').click();await tick();assert.deepEqual(names(f),[]);assert.equal(f.el('plan-undo').disabled,false);
 f.el('plan-undo').click();await tick();assert.deepEqual(names(f),['Stóg','Przystanek','Okraj']);
 f.el('plan-reverse').click();await tick();assert.deepEqual(names(f),['Okraj','Przystanek','Stóg']);assert.equal(f.el('plan-redo').disabled,true);
 f.el('plan-undo').click();await tick();assert.deepEqual(names(f),['Stóg','Przystanek','Okraj']);
});
test('cancelled editor leaves the plan and history unchanged',async()=>{
 const f=await route();edit(f,1);f.el('plan-edit-cancel').click();assert.deepEqual(names(f),['Stóg','Przystanek','Okraj']);
 f.el('plan-undo').click();await tick();assert.deepEqual(names(f),['Stóg','Okraj']);
});
test('late replacement cannot overwrite a newer plan after clear',async()=>{
 let resolve;const f=plannerFixture({nearest:()=>new Promise(r=>{resolve=r;})});
 const pending=f.add([15.3,50.9],'Late','start');await tick();f.el('plan-clear').click();resolve(a);await pending;
 assert.equal(f.el('plan-point-count').textContent,'0 punktów');assert.equal(f.el('plan-undo').disabled,true);
});
test('editing pending destination before start retains its role and supports undo',async()=>{
 const f=plannerFixture();await f.add([15.8,50.7],'Okraj','end');edit(f,0);await f.search('edit','Samotnia');
 assert.equal(f.stored().points.length,0);assert.equal(f.stored().pendingEnd.name,'Samotnia');assert.equal(f.el('plan-start-input').value,'');
 f.el('plan-undo').click();await tick();assert.equal(f.stored().pendingEnd.name,'Okraj');
});
test('point replacement on the map keeps the list length and ends selection',async()=>{
 const f=await route();edit(f,1);await f.el('pick-edit').click();await tick();
 f.run('planner.handleClick({point:[15.65,50.78]})');await tick();await tick();
 assert.deepEqual(names(f),['Stóg','Punkt na mapie','Okraj']);assert.equal(f.el('plan-enabled').checked,false);assert.equal(f.el('plan-edit-field').hidden,true);
});
test('reordering via arrows is undoable and restoring a saved plan is an undoable action',async()=>{
 const f=await route();f.el('plan-points').children[1].children[2].children[0].click();await tick();assert.deepEqual(names(f),['Przystanek','Stóg','Okraj']);
 f.el('plan-undo').click();await tick();assert.deepEqual(names(f),['Stóg','Przystanek','Okraj']);
 const saved={points:[{point:[15.7,50.75],name:'Zapisany start'},{point:[15.8,50.7],name:'Zapisany cel'}],destinationSet:true};
 const other=plannerFixture({stored:saved});await other.el('plan-restore').click();await tick();assert.deepEqual(names(other),['Zapisany start','Zapisany cel']);
 other.el('plan-undo').click();await tick();assert.deepEqual(names(other),[]);
});

test('dragging a point commits a single undoable reorder through the production pointer handlers',async()=>{
 const f=await route(),list=f.el('plan-points'),last=list.children[2],handle=list.children[0].children[0];
 f.doc.elementFromPoint=()=>({closest:()=>last});last.getBoundingClientRect=()=>({top:100,height:40});
 handle.dispatchEvent({type:'pointerdown',button:0,clientX:20,clientY:20,pointerId:1});
 f.doc.dispatchEvent({type:'pointermove',clientX:20,clientY:135,pointerId:1,preventDefault(){}});
 f.doc.dispatchEvent({type:'pointerup',pointerId:1});await tick();assert.deepEqual(names(f),['Przystanek','Okraj','Stóg']);
 f.el('plan-undo').click();await tick();assert.deepEqual(names(f),['Stóg','Przystanek','Okraj']);
});
test('editing the final point of a closed loop never changes its identical start',async()=>{
 const f=await route();f.el('plan-loop').click();await tick();assert.deepEqual(names(f),['Stóg','Przystanek','Okraj','Stóg']);
 edit(f,3);await f.search('edit','Samotnia');assert.deepEqual(names(f),['Stóg','Przystanek','Okraj','Samotnia']);
 f.el('plan-undo').click();await tick();assert.deepEqual(names(f),['Stóg','Przystanek','Okraj','Stóg']);
 f.el('plan-undo').click();await tick();assert.deepEqual(names(f),['Stóg','Przystanek','Okraj']);
});
