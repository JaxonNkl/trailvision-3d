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
