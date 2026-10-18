import test from 'node:test';
import assert from 'node:assert/strict';
import {createSavedRoutes,ROUTE_LIBRARY_KEY} from '../src/savedRoutes.mjs';
import {capturePreviewDraft,findPreviewRecord,savePreviewRoute} from '../src/playbackSaveState.mjs';
const draft=()=>({ready:true,points:[{name:'Stóg Izerski',point:[15.3,50.8]},{name:'Szrenica',point:[15.5,50.7]}],schedule:{departure:'08:00',breakMinutes:30},stats:{distance:23580,up:779,down:535},networkVersion:'test'});
function fixture(){const storage=new Map();let id=0;return {storage,library:createSavedRoutes({storage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)},id:()=>String(++id)})};}
test('save from preview persists the captured route with schedule, stats and endpoint name',()=>{
 const {library}=fixture(),snapshot=capturePreviewDraft(draft());
 const record=savePreviewRoute(library,snapshot);
 assert.equal(record.name,'Stóg Izerski → Szrenica');assert.deepEqual(record.points,snapshot.points);assert.deepEqual(record.schedule,snapshot.schedule);assert.deepEqual(record.stats,snapshot.stats);
});
test('later edits to the planner do not change the preview snapshot',()=>{
 const {library}=fixture(),plan=draft(),snapshot=capturePreviewDraft(plan);
 plan.points[0].name='Inny start';plan.points[0].point[0]=16;plan.schedule.departure='12:00';plan.stats.distance=999;
 const record=savePreviewRoute(library,snapshot);
 assert.equal(record.points[0].name,'Stóg Izerski');assert.equal(record.points[0].point[0],15.3);assert.equal(record.schedule.departure,'08:00');assert.equal(record.stats.distance,23580);
});
test('repeated taps and an existing custom name never create duplicate routes',()=>{
 const {library}=fixture(),plan=draft();const first=library.save('Moja sobota',plan);
 for(let n=0;n<5;n++)assert.equal(savePreviewRoute(library,plan).id,first.id);
 assert.equal(library.list().length,1);assert.equal(findPreviewRecord(library,plan).name,'Moja sobota');
});
test('an unavailable preview cannot save the current planner by accident',()=>{
 const {library}=fixture();assert.equal(capturePreviewDraft(undefined),undefined);
 assert.throws(()=>savePreviewRoute(library,undefined));assert.throws(()=>savePreviewRoute(library,{...draft(),ready:false}));assert.equal(library.list().length,0);
});
test('save failure preserves the existing library and is reported to the caller',()=>{
 const {library,storage}=fixture();library.save('Istniejąca',draft());const before=storage.get(ROUTE_LIBRARY_KEY);
 const broken=createSavedRoutes({storage:{getItem:k=>storage.get(k)??null,setItem:()=>{throw Error('quota');}}});
 const plan=draft();plan.points[0].name='Nowy start';assert.throws(()=>savePreviewRoute(broken,plan),/Nie zapisano/);assert.equal(storage.get(ROUTE_LIBRARY_KEY),before);
});
