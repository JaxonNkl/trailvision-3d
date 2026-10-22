import test from 'node:test';
import assert from 'node:assert/strict';
import {assessRestrictions,normaliseRestrictions,restrictionActive,validateRestrictionPayload,freshRestrictions,validDay,warsawDay} from '../src/trailRestrictions.mjs';
import {trailRestrictionsResponse} from '../server/trailRestrictionsService.mjs';
import {WalkingGraph,toGpx} from '../src/routing.mjs';
import {restrictionEdgeMask} from '../src/restrictionRouting.mjs';
import {createRegionalRoutingService} from '../src/regionalRoutingService.mjs';
import {readFileSync} from 'node:fs';
const now=Date.parse('2026-10-22T10:00:00Z'),day='2026-10-22',path=[[15.5,50.7],[15.502,50.7]];
const record=(overrides={})=>({id:'1',name:'Test',kind:'closed',reason:'Test closure',from:null,to:null,country:'PL',paths:[path],scheduleKnown:true,...overrides});
const data=(records=[record()],extra={})=>({regionId:'karkonosze-izery',state:'available',fetchedAt:new Date(now).toISOString(),records,...extra});
const esri=(attributes={},paths=[[[19.9,49.2],[19.901,49.201]]])=>({geometryType:'esriGeometryPolyline',spatialReference:{wkid:4326},features:[{attributes:{OBJECTID:1,ODCINEK:'A <script>x</script>',ZAMK_UTRUD:'3',POWOD:'Remont',OD_KIEDY:null,DO_KIEDY:null,...attributes},geometry:{paths}}]});
test('TPN domain 3 is an obstacle, not a closure; 1/2 closed and 4 absent',()=>{
 assert.equal(normaliseRestrictions(esri(),'tatry')[0].kind,'obstacle');
 for(const code of ['1','2'])assert.equal(normaliseRestrictions(esri({ZAMK_UTRUD:code}),'tatry')[0].kind,'closed');
 assert.deepEqual(normaliseRestrictions(esri({ZAMK_UTRUD:'4'}),'tatry'),[]);
 assert.equal(normaliseRestrictions(esri(),'tatry')[0].name,'A x');
 assert.throws(()=>normaliseRestrictions(esri({ZAMK_UTRUD:'new'}),'tatry'));
});
test('reject partial, wrong-coordinate-system and out-of-area official responses',()=>{
 for(const extra of [{exceededTransferLimit:true},{spatialReference:{wkid:3857}},{error:{message:'down'}}])assert.throws(()=>normaliseRestrictions({...esri(),...extra},'tatry'));
 assert.throws(()=>normaliseRestrictions(esri({},[path]),'tatry'));
 assert.throws(()=>validateRestrictionPayload(data([record({paths:[[[NaN,50.7],[15.5,50.7]]]})]),'karkonosze-izery'));
 assert.throws(()=>validateRestrictionPayload(data(),'tatry'));
});
test('inclusive date windows use Warsaw local day, not UTC; malformed dates rejected',()=>{
 const r=record({from:Date.parse('2026-10-21T23:00Z'),to:Date.parse('2026-10-22T22:30Z')});
 assert.equal(restrictionActive(r,'2026-10-21'),false);assert.equal(restrictionActive(r,'2026-10-22'),true);assert.equal(restrictionActive(r,'2026-10-23'),true);assert.equal(restrictionActive(r,'2026-10-24'),false);
 assert.equal(warsawDay(Date.parse('2026-10-21T23:00Z')),day);
 for(const value of ['2026-02-30','2026-13-01','','today'])assert.equal(validDay(value),false);
});
test('complex schedules and planned notices without a start date stay unknown',()=>{
 const r=normaliseRestrictions(esri({ZAMK_UTRUD:'1',PON:'1'}),'tatry')[0];assert.equal(restrictionActive(r,day),'unknown');
 assert.equal(restrictionActive(record({planned:true}),day),'unknown');
});
test('missing, stale, future-dated and empty sources never certify route availability',()=>{
 for(const value of [undefined,data([]),data([],{fetchedAt:new Date(now-600001).toISOString()}),data([],{fetchedAt:new Date(now+60001).toISOString()})]){
  const check=assessRestrictions(path,value,day,now);assert.notEqual(check.state,'open');assert.notEqual(check.state,'allowed');
 }
 assert.equal(freshRestrictions(data(),now),true);assert.equal(assessRestrictions(path,data([]),day,now).state,'partial');
});
test('whole route is checked, including its middle; GPX coordinates are never changed',()=>{
 const points=[[15.49,50.7],[15.501,50.7],[15.51,50.7,1200]],before=JSON.stringify(points),gpx=toGpx(points,'Original');
 assert.equal(assessRestrictions(points,data(),day,now).hits.length,1);
 assert.equal(JSON.stringify(points),before);assert.equal(toGpx(points,'Original'),gpx);
 assert.equal(assessRestrictions(points,data([record({to:now-86400000})]),day,now).hits.length,0);
});
const graph=(parallel=false)=>new WalkingGraph({version:'test',bbox:[15,50,16,51],nodes:[...path,[15.501,50.702],...(parallel?[[15.5,50.70002],[15.502,50.70002]]:[])],links:[[0,1],[1,0],[0,2],[2,0],[2,1],[1,2],...(parallel?[[3,4],[4,3]]:[])]});
test('a unique aligned closure is avoided in both directions; graph remains unchanged',()=>{
 const g=graph(),before=Array.from(g.targets),mask=restrictionEdgeMask(g,{data:data(),day},now);assert.equal(mask.size,2);
 assert.deepEqual(g.plan([0,1],mask).ids,[0,2,1]);assert.deepEqual(g.plan([1,0],mask).ids,[1,2,0]);assert.deepEqual(g.plan([0,1]).ids,[0,1]);assert.deepEqual(Array.from(g.targets),before);
});
test('near parallel trails are ambiguous and must not be blocked automatically',()=>{
 const mask=restrictionEdgeMask(graph(true),{data:data(),day},now);assert.equal(mask.size,0);
});
test('proximity, crossings, obstacles, future/stale notices never become blocking masks',()=>{
 const g=graph();
 for(const options of [{data:data([record({kind:'obstacle'})]),day},{data:data(),day:'2026-10-23'},{data:data([]),day},{data:data([record({paths:[[[15.501,50.699],[15.501,50.701]]]})]),day},{data:data([record({paths:[path.map(p=>[p[0],p[1]+.0001])]})]),day},{data:data([],{fetchedAt:new Date(now-600001).toISOString()}),day},{data:data([record({scheduleKnown:false})]),day}])assert.equal(restrictionEdgeMask(g,options,now).size,0);
});
test('restrictions from another region are rejected by the worker',async()=>{
 const handle=createRegionalRoutingService(id=>({id}),async()=>({version:'test',bbox:[15,50,16,51],nodes:path,links:[[0,1],[1,0]]}));await handle({id:1,method:'load',args:['tatry']});
 const reply=await handle({id:2,method:'plan',args:[[0,1],{data:data(),day}]});assert.match(reply.error,/regionu/);
});
test('public API returns attributed TPN obstacles, not closed hiking routes',async()=>{
 const r=await trailRestrictionsResponse(new Request('https://test/api/trail-restrictions?region=tatry'),{now,fetcher:async u=>{assert.match(u,/MapServer\/7\/query/);return new Response(JSON.stringify(esri()));}}),body=await r.json();
 assert.equal(r.status,200);assert.match(body.source,/Tatrzański/);assert.equal(body.records[0].kind,'obstacle');assert.equal(body.fetchedAt,new Date(now).toISOString());
});
test('API failures and incomplete upstream data stay unavailable and are not cached',async()=>{
 for(const fetcher of [async()=>{throw Error('offline')},async()=>new Response(JSON.stringify({...esri(),exceededTransferLimit:true}))]){
  const r=await trailRestrictionsResponse(new Request('https://test/api/trail-restrictions?region=tatry'),{now,fetcher});assert.equal(r.status,503);assert.equal(r.headers.get('cache-control'),'no-store');assert.equal((await r.json()).state,'unavailable');
 }
});
test('BdPN unknown coverage uses the official link without faking a live feed',async()=>{
 let called=false;const r=await trailRestrictionsResponse(new Request('https://test/api/trail-restrictions?region=bieszczady'),{now,fetcher:()=>{called=true;throw Error()}}),body=await r.json();assert.equal(called,false);assert.equal(body.state,'unavailable');assert.match(body.url,/bdpn.gov.pl/);
 const bad=await trailRestrictionsResponse(new Request('https://test/api/trail-restrictions?region=constructor'),{now});assert.equal(bad.status,400);
});
test('dog restrictions block only existing exact edges and retain one-way rules',()=>{
 const g=graph(),dogData={format:'osm-dog-v1',regionId:'karkonosze-izery',routingVersion:'test',records:[record()]};
 const mask=restrictionEdgeMask(g,{dogData},now);assert.equal(mask.size,2);assert.deepEqual(g.plan([0,1],mask).ids,[0,2,1]);
 assert.equal(restrictionEdgeMask(g,{dogData:{...dogData,records:[]}},now).size,0);
 assert.equal(restrictionEdgeMask(g,{dogData:{...dogData,records:[record({paths:[path.map(p=>[p[0],p[1]+.000001])]})]}},now).size,0);
 assert.throws(()=>restrictionEdgeMask(g,{dogData:{...dogData,routingVersion:'old'}},now),/sieci/);
});
test('generated dog data are small, region-bound snapshots with explicit prohibitions only',()=>{
 for(const [region,folder] of [['karkonosze-izery',''],['tatry','tatry/'],['bieszczady','bieszczady/']]){
  const bytes=readFileSync(new URL('../public/data/'+folder+'dog-access.json',import.meta.url)),value=JSON.parse(bytes);validateRestrictionPayload(value,region);
  assert.ok(bytes.length<100000);assert.equal(value.format,'osm-dog-v1');assert.ok(value.routingVersion);assert.ok(value.records.every(row=>row.reason==='OSM: dog=no'));
 }
});

// Exercise planner generation invalidation with the existing DOM adapter.
test('access date and forced source refresh recalculate; invalid dates disable the previous route',async()=>{
 const {plannerFixture,tick}=await import('./plannerFixture.mjs');let changed;
 const settings={day:warsawDay(),avoid:true,dog:false};
 const f=plannerFixture({restrictionInstaller:(_mount,options)=>{changed=options.changed;return {settings:()=>settings,update(){},setData(){},setDogData(){}};}});
 await f.add([15.5,50.7],'A','start');await f.add([15.502,50.7],'B','end');assert.equal(f.el('plan-use').disabled,false);
 const count=f.plans.length;changed(settings,true);assert.equal(f.el('plan-use').disabled,true);await tick();assert.equal(f.plans.length,count+1);assert.equal(f.el('plan-use').disabled,false);
 settings.day='';changed(settings);await tick();assert.equal(f.el('plan-use').disabled,true);assert.match(f.el('plan-status').textContent,/datę/);
 settings.day=warsawDay();changed(settings);await tick();assert.equal(f.el('plan-use').disabled,false);
});
