import test from 'node:test';import assert from 'node:assert/strict';
import {createSavedRoutes,parseRouteLibrary,routeFingerprint,ROUTE_LIBRARY_KEY} from '../src/savedRoutes.mjs';
const draft=()=>({points:[{name:'Stóg',point:[15.3,50.9]},{name:'Okraj',point:[15.8,50.7]}],stats:{distance:40000,up:800},networkVersion:'v2'});
function fixture(){const map=new Map();let n=0;const storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};return {map,storage,store:createSavedRoutes({storage,id:()=>`id-${++n}`,now:()=>`2026-10-16T12:00:${String(n).padStart(2,'0')}.000Z`})};}
test('named plans survive a fresh store and contain points rather than route geometry',()=>{
 const f=fixture(),d=draft();d.route=Array(1000).fill([1,2]);const saved=f.store.save('  Izery  ',d);d.points[0].point[0]=2;
 assert.equal(saved.name,'Izery');const reopened=createSavedRoutes({storage:f.storage}).list();assert.equal(reopened[0].points[0].point[0],15.3);assert.equal(reopened[0].stats.distance,40000);assert.equal(reopened[0].route,undefined);
 assert.ok(f.map.get(ROUTE_LIBRARY_KEY).length<1000);
});
test('updating a saved route supports rename and retains its identity; new save creates a copy',()=>{
 const f=fixture(),a=f.store.save('Pierwsza',draft()),d=draft();d.points[1].name='Nowy cel';
 const b=f.store.update(a,'Nowa nazwa',d);assert.equal(b.id,a.id);assert.equal(b.revision,2);assert.equal(b.createdAt,a.createdAt);assert.equal(f.store.list().length,1);
 f.store.save('Kopia',d);assert.equal(f.store.list().length,2);f.store.remove(b);assert.equal(f.store.list().length,1);
});
test('stale update/delete cannot overwrite edits from another tab or resurrect a deleted route',()=>{
 const f=fixture(),a=f.store.save('A',draft()),b=f.store.update(a,'B',draft());
 assert.throws(()=>f.store.update(a,'C',draft()),/innej karcie/);assert.throws(()=>f.store.remove(a),/innej karcie/);
 f.store.remove(b);assert.throws(()=>f.store.update(b,'C',draft()),/usunięta/);assert.equal(f.store.list().length,0);
});
test('corrupt or unsupported storage is preserved instead of silently replaced',()=>{
 const f=fixture();for(const value of ['bad','{"version":9,"routes":[]}','{"version":1,"routes":[{}]}']){f.map.set(ROUTE_LIBRARY_KEY,value);assert.throws(()=>f.store.save('A',draft()));assert.equal(f.map.get(ROUTE_LIBRARY_KEY),value);}
 const locked=createSavedRoutes({storage:{getItem(){throw Error('blocked');}}});assert.throws(()=>locked.list(),/nie udostępnia/);
});
test('failed writes report failure and do not claim to have saved a route',()=>{
 const store=createSavedRoutes({storage:{getItem:()=>null,setItem(){throw Error('quota');}},id:()=> 'test'});assert.throws(()=>store.save('A',draft()),/Nie zapisano/);
});
test('backup import validates every record and merges under new identities',()=>{
 const f=fixture();const a=f.store.save('A',draft()),backup=f.store.export();assert.equal(f.store.import(backup),1);
 const list=f.store.list();assert.equal(list.length,2);assert.equal(new Set(list.map(r=>r.id)).size,2);assert.equal(list.every(r=>r.name==='A'),true);
 assert.throws(()=>f.store.import('{"version":1,"routes":[{},{}]}'));assert.equal(f.store.list().length,2);
 const data=JSON.parse(backup);data.routes.push(data.routes[0]);assert.throws(()=>parseRouteLibrary(JSON.stringify(data)));
});
test('route and point limits, names and coordinates are enforced before changing storage',()=>{
 const f=fixture();assert.throws(()=>f.store.save(' ',draft()));assert.throws(()=>f.store.save('a'.repeat(81),draft()));
 for(const points of [[],[draft().points[0]],Array(13).fill(draft().points[0]),[{name:'A',point:[NaN,50]},{name:'B',point:[15,50]}],[{name:'A',point:[181,50]},{name:'B',point:[15,50]}]])assert.throws(()=>f.store.save('A',{points}));
 assert.equal(f.store.list().length,0);for(let i=0;i<50;i++)f.store.save('Trasa '+i,draft());assert.throws(()=>f.store.save('51',draft()),/50/);assert.throws(()=>f.store.import(f.store.export()),/50/);assert.equal(f.store.list().length,50);
});
test('dirty detection responds to waypoint edits, not later elevation statistics',()=>{
 const a=draft(),b=draft();b.stats.up=999;assert.equal(routeFingerprint(a),routeFingerprint(b));b.points.reverse();assert.notEqual(routeFingerprint(a),routeFingerprint(b));
});

test('repeated saves of the same named plan reuse the record without writing or changing revision',()=>{
 const f=fixture(),a=f.store.save('Weekend',draft()),before=f.map.get(ROUTE_LIBRARY_KEY);
 for(let i=0;i<8;i++){const b=f.store.save('  Weekend  ',draft());assert.equal(b.id,a.id);assert.equal(b.revision,1);}
 assert.equal(f.store.list().length,1);assert.equal(f.map.get(ROUTE_LIBRARY_KEY),before);
 const other=draft();other.points.reverse();f.store.save('Weekend',other);f.store.save('Kopia',draft());assert.equal(f.store.list().length,3);
});
test('duplicate save succeeds at the library limit and after reopening storage',()=>{
 const f=fixture();for(let i=0;i<50;i++)f.store.save('Trasa '+i,draft());
 const reopened=createSavedRoutes({storage:f.storage});const a=reopened.save('Trasa 0',draft());assert.equal(a.name,'Trasa 0');assert.equal(reopened.list().length,50);
});

test('schedule survives fresh reads, updates, export and import; old version one records receive defaults',()=>{
 const f=fixture(),d={...draft(),schedule:{departure:'23:30',breakMinutes:45}},a=f.store.save('Nocna',d);
 assert.deepEqual(createSavedRoutes({storage:f.storage}).list()[0].schedule,d.schedule);
 const backup=f.store.export();assert.equal(JSON.parse(backup).version,2);f.store.import(backup);assert.deepEqual(f.store.list()[1].schedule,d.schedule);
 const b=f.store.update(a,'Nocna',{...d,schedule:{departure:'06:15',breakMinutes:0}});assert.equal(b.schedule.departure,'06:15');
 const legacy={version:1,routes:[{...b}]};delete legacy.routes[0].schedule;assert.deepEqual(parseRouteLibrary(JSON.stringify(legacy))[0].schedule,{departure:'08:00',breakMinutes:0});
});
test('invalid schedule cannot be saved, updated or imported, and preserves the previous library',()=>{
 const f=fixture(),a=f.store.save('A',draft()),before=f.map.get(ROUTE_LIBRARY_KEY);
 for(const schedule of [null,{}, {departure:'24:00',breakMinutes:0},{departure:'08:00',breakMinutes:-1},{departure:'08:00',breakMinutes:1.5},{departure:'08:00',breakMinutes:1441},{departure:'08:00',breakMinutes:'30'}]){
  assert.throws(()=>f.store.save('B',{...draft(),schedule}));assert.throws(()=>f.store.update(a,'A',{...draft(),schedule}));
  assert.throws(()=>f.store.import(JSON.stringify({version:2,routes:[{...a,schedule}]})));assert.equal(f.map.get(ROUTE_LIBRARY_KEY),before);
 }
});
test('schedule affects duplicate detection but refreshed terrain statistics do not',()=>{
 const f=fixture(),d=draft();const a=f.store.save('A',d);const b=f.store.save('A',{...d,stats:{distance:123,up:999}});assert.equal(b.id,a.id);
 const changed={...d,schedule:{departure:'09:00',breakMinutes:30}};assert.notEqual(f.store.save('A',changed).id,a.id);assert.equal(f.store.list().length,2);
});
test('explicit duplicates preserve the whole expedition with unique bounded names and enforce stale/limit guards',()=>{
 const f=fixture(),d={...draft(),schedule:{departure:'06:00',breakMinutes:60}},a=f.store.save('A'.repeat(80),d),b=f.store.duplicate(a),c=f.store.duplicate(a);
 assert.notEqual(a.id,b.id);assert.notEqual(b.name,c.name);assert.ok(b.name.length<=80);assert.match(b.name,/kopia$/);assert.match(c.name,/kopia 2$/);assert.deepEqual(b.schedule,d.schedule);assert.deepEqual(b.points,a.points);
 f.store.update(a,'Nowa',d);assert.throws(()=>f.store.duplicate(a),/innej karcie/);
 for(let i=3;i<50;i++)f.store.save('Trasa '+i,d);assert.throws(()=>f.store.duplicate(b),/50/);assert.equal(f.store.list().length,50);
});
