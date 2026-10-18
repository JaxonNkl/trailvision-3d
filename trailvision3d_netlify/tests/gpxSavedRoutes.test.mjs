import test from 'node:test';
import assert from 'node:assert/strict';
import {createSavedRoutes,parseRouteLibrary,ROUTE_LIBRARY_KEY} from '../src/savedRoutes.mjs';
import {createGpxPreviewDraft,capturePreviewDraft,savePreviewRoute} from '../src/playbackSaveState.mjs';
import {plannerFixture} from './plannerFixture.mjs';
const geometry=[[15.3,50.8,1100],[15.31,50.81,1150],[15.305,50.795,1120],[15.32,50.82,1200]];
function fixture(){const storage=new Map();let id=0;const library=createSavedRoutes({storage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)},id:()=>String(++id)});return {storage,library};}
const draft=(points=geometry,hasElevation=true,name='Moja wycieczka')=>createGpxPreviewDraft(points,hasElevation,name,'Wysokości ze śladu GPX');
test('GPX save, reload and backup roundtrip retain every coordinate, height and filename',()=>{
 const {library}=fixture();const item=savePreviewRoute(library,capturePreviewDraft(draft()));
 assert.equal(item.kind,'gpx');assert.equal(item.name,'Moja wycieczka');assert.deepEqual(library.list()[0].track.points,geometry);assert.equal(item.stats.up,130);
 const backup=library.export();assert.equal(JSON.parse(backup).version,3);
 const other=fixture();other.library.import(backup);assert.deepEqual(other.library.list()[0].track,item.track);
});
test('GPX snapshot is independent of later file imports or playback changes',()=>{
 const positions=geometry.map(p=>[...p]),snapshot=capturePreviewDraft(draft(positions));positions[1][2]=999;positions.push([16,51,0]);assert.deepEqual(snapshot.track.points,geometry);
});
test('repeated GPX saves and the same file under another name deduplicate by original geometry',()=>{
 const {library}=fixture();for(let i=0;i<5;i++)savePreviewRoute(library,draft(geometry,true,'Plik '+i));assert.equal(library.list().length,1);
 const changed=geometry.map(p=>[...p]);changed[1][0]+=.001;savePreviewRoute(library,draft(changed));assert.equal(library.list().length,2);
});
test('a file without elevation stays unknown rather than acquiring zero ascent',()=>{
 const {library}=fixture();const item=savePreviewRoute(library,draft(geometry.map(p=>[p[0],p[1],0]),false));assert.equal(item.track.hasElevation,false);assert.equal(item.stats.up,undefined);assert.equal(item.stats.down,undefined);
});
test('versions 1 and 2 migrate together with a GPX, preserving existing ids and plans',()=>{
 for(const version of [1,2]){const f=fixture();const plan=f.library.save('Plan',{points:draft().points});const legacy=JSON.parse(f.library.export());legacy.version=version;f.storage.set(ROUTE_LIBRARY_KEY,JSON.stringify(legacy));savePreviewRoute(f.library,draft());assert.equal(f.library.list().length,2);assert.deepEqual(f.library.list().find(r=>r.id===plan.id),plan);assert.equal(parseRouteLibrary(f.library.export()).length,2);}
});
test('maximum 12000-point track is retained without thinning; invalid geometry is rejected atomically',()=>{
 const f=fixture();const points=Array.from({length:12000},(_,i)=>[15+i*.000001,50.8,1100+i%20]);savePreviewRoute(f.library,draft(points));assert.deepEqual(f.library.list()[0].track.points,points);const before=f.storage.get(ROUTE_LIBRARY_KEY);
 for(const invalid of [[...points,points[0]],[[181,50,0],[15,50,0]],[[15,50,NaN],[15.1,50,0]],[[15,50,0],[15,50,0]]])assert.throws(()=>savePreviewRoute(f.library,draft(invalid)));
 assert.equal(f.storage.get(ROUTE_LIBRARY_KEY),before);
});
test('opening saved GPX uses its track directly and never loads or snaps to the routing graph',async()=>{
 let captured,opened,calls=0;
 plannerFixture({openGpx:record=>{opened=record;},routingClient:async()=>{calls++;throw Error('Must not route GPX');},savedInstaller:options=>{captured=options;return {refresh(){}};}});
 const record={...draft(),id:'gpx'};assert.equal(await captured.open(record),true);assert.equal(opened,record);assert.deepEqual(opened.track.points,geometry);assert.equal(calls,0);
});
