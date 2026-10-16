import test from 'node:test';
import assert from 'node:assert/strict';
import {plannerFixture} from './plannerFixture.mjs';
async function fixture(){const f=plannerFixture();await f.add([15.3,50.9],'Stóg','start');await f.add([15.8,50.7],'Okraj','end');await f.add([15.4,50.8],'Przystanek','via');return f;}
test('moving a via to start updates labels, endpoint inputs and calculation order',async()=>{
 const f=await fixture();const row=f.el('plan-points').children[1];row.children[2].children[0].onclick();
 assert.equal(f.el('plan-start-input').value,'Przystanek');
 assert.equal(f.el('plan-end-input').value,'Okraj');
 assert.deepEqual(f.stored().points.map(p=>p.name),['Przystanek','Stóg','Okraj']);
 assert.match(f.el('plan-points').children[0].children[1].children[0].textContent,/Start: Przystanek/);
 assert.equal(f.el('plan-points').children[0].children[2].children[0].disabled,true);
});
test('moving a via to destination preserves completion and disables movement past the end',async()=>{
 const f=await fixture();f.el('plan-points').children[1].children[2].children[1].onclick();
 assert.equal(f.el('plan-end-input').value,'Przystanek');assert.equal(f.stored().destinationSet,true);
 assert.deepEqual(f.stored().points.map(p=>p.name),['Stóg','Okraj','Przystanek']);
 const last=f.el('plan-points').children[2];assert.match(last.children[1].children[0].textContent,/Cel: Przystanek/);
 assert.equal(last.children[2].children[1].disabled,true);
});
