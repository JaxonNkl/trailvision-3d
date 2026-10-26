import test from 'node:test';import assert from 'node:assert/strict';
import {prepareExpedition,createExpeditionProgress,createExpeditionSession,nearestExpeditionPoint} from '../src/expedition.mjs';
const route={points:[[15,50,1000],[15.005,50,1100],[15.01,50,1000]],hasElevation:true,legs:[{fromIndex:0,toIndex:1},{fromIndex:1,toIndex:2}]};
const now=Date.parse('2026-10-25T14:00:00Z');
const fix=(lon,lat=50,accuracy=5,timestamp=now)=>({coords:{longitude:lon,latitude:lat,accuracy},timestamp});
test('preparation preserves geometry, stops and elevation uncertainty without modifying the route',()=>{
 const before=JSON.stringify(route),track=prepareExpedition(route,{waypoints:[{name:'Start'},{name:'Szczyt'},{name:'Cel'}]});assert.equal(JSON.stringify(route),before);assert.equal(track.points.length,3);assert.ok(track.total>700&&track.total<730);assert.equal(track.stops[0].name,'Szczyt');assert.equal(track.elevated,true);
 const flat=prepareExpedition({...route,hasElevation:false});assert.equal(flat.elevated,false);assert.ok(flat.costs.at(-1)<track.costs.at(-1));
 assert.throws(()=>prepareExpedition({points:[[15,50],[15,50]]}));assert.throws(()=>prepareExpedition({points:[[NaN,50],[15,50]]}));
});
test('progress and remaining walking cost follow the actual route and selected pace',()=>{
 const track=prepareExpedition(route),progress=createExpeditionProgress(track),a=progress.update(fix(15),now),b=progress.update(fix(15.0075,50,5,now+20000),now+20000);
 assert.ok(a.progress.along<1);assert.ok(b.progress.along>track.total*.7);assert.ok(b.remaining<track.total*.3);assert.ok(b.minutes<a.minutes);
 assert.ok(prepareExpedition(route,{pace:'slow'}).costs.at(-1)>track.costs.at(-1));
});
test('off-route needs three accurate independent fixes spanning ten seconds; returning uses hysteresis',()=>{
 const p=createExpeditionProgress(prepareExpedition(route));p.update(fix(15.002),now);
 assert.equal(p.update(fix(15.002,50.002,5,now+5000),now+5000).off,false);
 assert.equal(p.update(fix(15.002,50.002,5,now+10000),now+10000).off,false);
 const outside=p.update(fix(15.002,50.002,5,now+15000),now+15000);assert.equal(outside.off,true);assert.ok(outside.progress.along<200);
 assert.equal(p.update(fix(15.002,50,5,now+20000),now+20000).off,true);assert.equal(p.update(fix(15.002,50,5,now+25000),now+25000).off,false);
});
test('poor/stale/invalid/duplicate fixes cannot trigger off-route or advance route progress',()=>{
 const p=createExpeditionProgress(prepareExpedition(route));const a=p.update(fix(15),now);
 assert.equal(p.update(fix(15.009,50.01,120,now+5000),now+5000).quality,'poor');assert.equal(p.update(fix(15.009,50.01,5,now-60000),now).quality,'stale');assert.equal(p.update(fix(15.009,50.01,0,now+10000),now+10000).quality,'invalid');
 assert.equal(p.update(fix(15.009,50,5,now),now+1000).quality,'duplicate');assert.equal(a.progress.along,0);
 assert.equal(p.update(fix(15.002,50.002,5,now+15000),now+15000).off,false);
});
test('accuracy corridor touching the route is not an off-route alert',()=>{
 const p=createExpeditionProgress(prepareExpedition(route));for(let i=0;i<5;i++)assert.equal(p.update(fix(15.002,50.0004,30,now+i*5000),now+i*5000).off,false);
});
test('out-and-back does not complete at its shared start/end and follows the return branch',()=>{
 const track=prepareExpedition({points:[[15,50],[15.005,50],[15.01,50],[15.005,50],[15,50]],hasElevation:false}),p=createExpeditionProgress(track);
 for(let i=0;i<3;i++)assert.equal(p.update(fix(15,50,5,now+i*5000),now+i*5000).arrived,false);
 p.update(fix(15.005,50,5,now+120000),now+120000);const turn=p.update(fix(15.01,50,5,now+240000),now+240000);
 const back=p.update(fix(15.005,50,5,now+360000),now+360000);assert.ok(back.progress.along>turn.progress.along);
 let arrived;for(let i=0;i<3;i++)arrived=p.update(fix(15,50,5,now+480000+i*5000),now+480000+i*5000);assert.equal(arrived.arrived,true);
});
test('crossing branches retain the locally continuous route leg',()=>{
 const track=prepareExpedition({points:[[15,50],[15.01,50.01],[15,50.01],[15.01,50]],hasElevation:false});
 const result=nearestExpeditionPoint(track,[15.005,50.005],{along:600,window:300,accuracy:10});assert.ok(result.along<1000);
});
function sessionFixture(){let clock=now,success,error,watches=0,cleared=[],events=[];const geo={watchPosition(ok,bad,options){success=ok;error=bad;watches++;assert.equal(options.maximumAge,0);return 0;},clearWatch(id){cleared.push(id);}};const session=createExpeditionSession({track:prepareExpedition(route),geo,now:()=>clock,changed:state=>events.push(state)});return {session,advance:ms=>clock+=ms,fix:position=>success(position),error:code=>error({code}),watches:()=>watches,cleared,events};}
test('GPS is opt-in, repeated start creates one watch, pause clears watch zero and ignores late callbacks',()=>{
 const f=sessionFixture();assert.equal(f.watches(),0);f.session.start();f.session.start();assert.equal(f.watches(),1);f.fix(fix(15));assert.equal(f.session.snapshot().phase,'tracking');f.session.pause('hidden');assert.deepEqual(f.cleared,[0]);f.fix(fix(15.01));assert.equal(f.session.snapshot().phase,'hidden');f.session.start();assert.equal(f.watches(),2);f.session.stop();assert.equal(f.session.snapshot().phase,'ended');
});
test('GPS denial and timeout release their watch and can retry explicitly',()=>{
 for(const [code,phase] of [[1,'denied'],[2,'unavailable'],[3,'timeout']]){const f=sessionFixture();f.session.start();f.error(code);assert.equal(f.session.snapshot().phase,phase);assert.deepEqual(f.cleared,[0]);f.session.start();assert.equal(f.watches(),2);f.session.stop();}
});
test('watchdog clears current-position state when GPS stops reporting',()=>{
 const f=sessionFixture();f.session.start();f.fix(fix(15));f.advance(31000);f.session.poll();assert.equal(f.session.snapshot().phase,'stale');assert.equal(f.session.snapshot().fix,null);f.session.stop();
});
test('unavailable geolocation produces an explicit unsupported state without throwing',()=>{
 const s=createExpeditionSession({track:prepareExpedition(route),geo:undefined});s.start();assert.equal(s.snapshot().phase,'unsupported');s.stop();
});

test('a long signal gap resets partial deviation evidence before confirming any new alert',()=>{
 const p=createExpeditionProgress(prepareExpedition(route));p.update(fix(15.002,50.002,5,now),now);p.update(fix(15.002,50.002,5,now+5000),now+5000);
 const after=p.update(fix(15.002,50.002,5,now+60000),now+60000);assert.equal(after.off,false);assert.equal(after.offPending,true);
});
