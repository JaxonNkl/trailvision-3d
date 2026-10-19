import test from 'node:test';import assert from 'node:assert/strict';
import {tripTiming,arrivalLabel} from '../src/tripTiming.mjs';
import {plannerFixture,tick} from './plannerFixture.mjs';
test('trip arrival includes walking, ascent and one total break budget',()=>{
 const timing=tripTiming({distance:12000,up:600,down:0},'08:30',45);
 assert.equal(timing.walking,240);assert.equal(timing.total,285);assert.equal(arrivalLabel(timing),'13:15');assert.equal(timing.elevated,true);
});
test('clock rollover identifies the next day and multi-day trips',()=>{
 assert.equal(arrivalLabel(tripTiming({distance:8000},'23:30',0)),'01:30 · następnego dnia');
 assert.equal(arrivalLabel(tripTiming({distance:200000},'08:00',0)),'10:00 · za 2 dni');
});
test('missing heights stay explicit while zero ascent remains known',()=>{
 assert.equal(tripTiming({distance:4000},'08:00',0).elevated,false);
 assert.equal(tripTiming({distance:4000,up:0,down:0},'08:00',0).elevated,true);
 assert.equal(tripTiming({distance:4000,up:NaN},'08:00',0).walking,60);
});
test('invalid clock or breaks cannot produce a misleading arrival',()=>{
 for(const departure of ['', '24:00','08:60','8:00']){const t=tripTiming({distance:4000},departure,0);assert.equal(t.arrival,null);assert.equal(t.total,60);}
 for(const breaks of ['',-1,1.5,1441,NaN,'abc']){const t=tripTiming({distance:4000},'08:00',breaks);assert.equal(t.arrival,null);assert.equal(t.total,null);}
 assert.equal(tripTiming({distance:4000},'00:00',1440).days,1);
});
test('empty or invalid routes hide timing and zero distance has a minimal estimate',()=>{
 for(const route of [null,{}, {distance:NaN},{distance:-1}])assert.equal(tripTiming(route),null);
 assert.equal(tripTiming({distance:0},'00:00',0).walking,1);
});
test('planner timing updates immediately without rerouting and resets on clear',async()=>{
 const f=plannerFixture();f.el('trip-departure').value='08:30';f.el('trip-breaks').value='0';
 assert.equal(f.el('plan-trip').hidden,true);assert.equal(f.el('plan-save').disabled,true);
 await f.add([15.3,50.9],'Start','start');await f.add([15.8,50.7],'Cel','end');
 assert.equal(f.el('plan-trip').hidden,false);assert.equal(f.el('trip-endpoints').textContent,'Start → Cel');assert.equal(f.el('trip-arrival').textContent,'08:33');assert.match(f.el('trip-note').textContent,/nie uwzględnia podejść/);
 const count=f.plans.length;f.el('trip-breaks').value='30';f.el('trip-breaks').dispatchEvent({type:'input'});
 assert.equal(f.el('trip-arrival').textContent,'09:03');assert.equal(f.plans.length,count);
 f.el('trip-departure').value='';f.el('trip-departure').dispatchEvent({type:'input'});assert.equal(f.el('trip-arrival').textContent,'—');assert.match(f.el('trip-validation').textContent,/Podaj godzinę/);
 assert.equal(f.el('plan-use').disabled,false);assert.equal(f.el('plan-export').disabled,false);
 f.el('plan-clear').click();await tick();assert.equal(f.el('plan-trip').hidden,true);assert.equal(f.el('plan-save').disabled,true);
});
test('save action opens the library editor only for a ready route',async()=>{
 let opens=0;const f=plannerFixture({savedInstaller:()=>({refresh(){},beginSave(){opens++;}})});
 f.el('plan-save').click();assert.equal(opens,0);
 await f.add([15.3,50.9],'A','start');await f.add([15.8,50.7],'B','end');f.el('plan-save').click();assert.equal(opens,1);
});
