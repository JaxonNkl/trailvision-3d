import test from 'node:test';
import assert from 'node:assert/strict';
import {walkingEstimate,missingHeightNote} from '../src/walkingTime.mjs';
import {tripTiming} from '../src/tripTiming.mjs';
import {analyseRoute} from '../src/routeProfile.mjs';
import {selectTrips} from '../src/tripChoices.mjs';
import {normaliseSchedule,createSavedRoutes} from '../src/savedRoutes.mjs';
import {plannerFixture,tick} from './plannerFixture.mjs';
test('distance, climb and descent use one additive model; pace does not multiply breaks',()=>{
 const route={distance:4000,up:600,down:1000};
 assert.equal(walkingEstimate(route).minutes,180);
 assert.equal(walkingEstimate(route,'slow').minutes,225);assert.equal(walkingEstimate(route,'brisk').minutes,144);
 assert.equal(tripTiming(route,'08:00',30,'slow').total,255);assert.equal(tripTiming(route,'08:00',30,'slow').arrival,'12:15');
 assert.equal(tripTiming({...route,down:2000}).walking,240);
 assert.equal(walkingEstimate(route,'unknown'),null);
});
test('missing ascent or descent remains explicit; a known zero is valid',()=>{
 for(const down of [null,undefined,NaN,-1]){const value=walkingEstimate({distance:4000,up:0,down});assert.equal(value.elevated,false);assert.equal(value.minutes,60);assert.match(missingHeightNote(value),/zejść/);}
 assert.equal(walkingEstimate({distance:4000,up:0,down:0}).elevated,true);
 assert.equal(selectTrips([{distance:4000,up:100,highlights:1}],{hours:8}).length,0);
});
test('profile, recommendation and schedule agree including descent and selected pace',()=>{
 const route={points:[[15,50,100],[15.01,50,200],[15.02,50,50]],hasElevation:true,legs:[{fromIndex:0,toIndex:1},{fromIndex:1,toIndex:2}]};
 const stats=analyseRoute(route),timing=tripTiming(stats,'08:00',30,'slow');
 assert.ok(Math.abs(stats.legs.reduce((sum,leg)=>sum+leg.minutes,0)-stats.minutes)<1e-9);
 assert.equal(timing.walking,Math.max(1,Math.round(stats.minutes*1.25)));
 const choice=selectTrips([{...stats,id:'same',highlights:1}],{hours:8,breakMinutes:30,pace:'slow'})[0];assert.equal(choice.minutes,timing.total);
 assert.equal(selectTrips([{...stats,id:'same',highlights:1}],{hours:1,breakMinutes:30,pace:'slow'}).length,0);
});
test('legacy schedules remain canonical and pace survives save, reopen, backup and deduplication',()=>{
 const storage=new Map(),store=createSavedRoutes({storage:{getItem:key=>storage.get(key)??null,setItem:(key,v)=>storage.set(key,v)},id:()=>String(storage.size)+Math.random()});
 const draft={points:[{name:'A',point:[15,50]},{name:'B',point:[15.1,50]}],stats:{distance:4000,up:600,down:1000},schedule:{departure:'08:00',breakMinutes:30}};
 const original=store.save('Trasa',draft);assert.equal(store.save('Trasa',{...draft,schedule:{...draft.schedule,pace:'normal'}}).id,original.id);
 const paced=store.save('Spokojnie',{...draft,schedule:{...draft.schedule,pace:'slow'}});assert.equal(store.list().find(r=>r.id===paced.id).schedule.pace,'slow');
 store.import(store.export());assert.equal(store.list().filter(r=>r.schedule.pace==='slow').length,2);
 assert.deepEqual(normaliseSchedule({departure:'08:00',breakMinutes:0}),{departure:'08:00',breakMinutes:0});assert.throws(()=>normaliseSchedule({departure:'08:00',breakMinutes:0,pace:'__proto__'}));
});
test('planner pace updates footer, schedule and legs without requesting a new route',async()=>{
 let stats;const f=plannerFixture({profileInstaller:()=>({update(_r,next){stats=next;}})});
 await f.add([15.3,50.9],'A','start');await f.add([15.8,50.7],'B','end');const plans=f.plans.length;
 const old=stats.legs[0].minutes;f.el('trip-pace').value='slow';f.el('trip-pace').dispatchEvent({type:'change'});
 assert.equal(f.plans.length,plans);assert.equal(stats.legs[0].minutes,old*1.25);assert.equal(f.stored().schedule.pace,'slow');assert.match(f.el('plan-time').textContent,/4 min/);
 const restored=plannerFixture({stored:f.stored()});await restored.el('plan-restore').click();await tick();assert.equal(restored.el('trip-pace').value,'slow');
});
