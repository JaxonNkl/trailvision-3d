import test from 'node:test';
import assert from 'node:assert/strict';
import {createMapSelection} from '../src/mapSelection.mjs';
const deferred=()=>{let resolve;const promise=new Promise(r=>resolve=r);return {promise,resolve};};
function setup(extra={}){const notices=[],modes=[],points=[];let completed=0;const picker=createMapSelection({prepare:async()=>{},locate:p=>p,add:async(p,r,current)=>{if(!current())return false;points.push({p,r});return true;},notify:t=>notices.push(t),changed:on=>modes.push(on),completed:()=>completed++,...extra});return {picker,notices,modes,points,completed:()=>completed};}
test('map picking reports loading immediately and consumes clicks until the graph is ready',async()=>{
 const wait=deferred(),f=setup({prepare:()=>wait.promise});const start=f.picker.start('append');
 assert.deepEqual(f.modes,[true]);assert.equal(f.picker.handle([15.3,50.9]),true);assert.match(f.notices.at(-1),/wczytuje/);assert.equal(f.points.length,0);
 wait.resolve();await start;f.picker.handle([15.3,50.9]);await f.picker.idle();assert.equal(f.points.length,1);
});
test('failed single-point selection remains active and the next valid click completes it',async()=>{
 let attempts=0;const f=setup({add:async()=>++attempts>1});await f.picker.start('start');
 f.picker.handle([15.3,50.9]);await f.picker.idle();assert.equal(f.completed(),0);assert.deepEqual(f.modes,[true]);
 f.picker.handle([15.31,50.9]);await f.picker.idle();assert.equal(f.completed(),1);assert.deepEqual(f.modes,[true,false]);assert.equal(f.picker.handle([0,0]),false);
});
test('rapid map clicks preserve order and cancellation cannot commit a queued point',async()=>{
 const wait=deferred();let attempts=0;const points=[];
 const f=setup({add:async(p,r,current)=>{if(++attempts===1)await wait.promise;if(!current())return false;points.push(p);return true;}});
 await f.picker.start('append');f.picker.handle([1,1]);f.picker.handle([2,2]);await Promise.resolve();f.picker.stop();wait.resolve();await f.picker.idle();assert.deepEqual(points,[]);
 await f.picker.start('append');f.picker.handle([3,3]);f.picker.handle([4,4]);await f.picker.idle();assert.deepEqual(points,[[3,3],[4,4]]);
});
test('missing terrain intersection explains the problem and preserves selection mode',async()=>{
 const f=setup({locate:()=>undefined});await f.picker.start('end');assert.equal(f.picker.handle([1,1]),true);assert.match(f.notices.at(-1),/powierzchni/);assert.deepEqual(f.modes,[true]);
});
test('cancelling graph initialization cannot restore map picking later',async()=>{
 const wait=deferred(),f=setup({prepare:()=>wait.promise});const start=f.picker.start('append');f.picker.stop();wait.resolve();await start;assert.equal(f.picker.handle([1,1]),false);assert.deepEqual(f.modes,[true,false]);
});
