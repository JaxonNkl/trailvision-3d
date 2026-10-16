import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import ts from 'typescript';
import {plannerFixture,tick} from './plannerFixture.mjs';
const source=fs.readFileSync(new URL('../src/main.ts',import.meta.url),'utf8');
function fixture(){
 const f=plannerFixture();
 const anchor=source.indexOf('["poi-plan-start", "start"]');
 const begin=source.lastIndexOf('for (const [id, role] of [',anchor),end=source.indexOf('atlasUi=initAtlasUi',anchor);
 // Execute the actual POI card buttons wired in production, not only planner.add.
 f.run(ts.transpileModule(`const el=id=>document.getElementById(id);let selectedObject;${source.slice(begin,end)}`,{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText);
 return {...f,async select(id,name,lon,lat){f.run(`selectedObject=${JSON.stringify({name,lon,lat})}`);f.el(id).click();await tick();await tick();}};
}
test('card Start → Add to route → Add to route draws a line, preserves click order and enables playback',async()=>{
 const f=fixture();await f.select('poi-plan-start','Start',15.3,50.9);
 assert.equal(f.el('plan-use').disabled,true);
 await f.select('poi-plan-via','Drugie miejsce',15.4,50.85);assert.equal(f.el('plan-use').disabled,false);
 await f.select('poi-plan-via','Trzecie miejsce',15.6,50.8);
 assert.deepEqual(f.stored().points.map(p=>p.name),['Start','Drugie miejsce','Trzecie miejsce']);
 assert.equal(f.el('plan-end-input').value,'Trzecie miejsce');
 assert.ok(f.entities.some(e=>e.name==='Zaplanowana trasa'&&e.polyline.positions.length===3));
 assert.equal(f.run('planner.play()'),true);assert.deepEqual(Array.from(f.activated.at(-1),p=>p[0]),[15.3,15.4,15.6]);
 f.el('plan-export').click();assert.match(await f.blob().text(),/lon="15.6000000"/);
 f.el('plan-undo').click();await tick();assert.deepEqual(f.stored().points.map(p=>p.name),['Start','Drugie miejsce']);assert.equal(f.el('plan-use').disabled,false);
});
test('restoring a legacy multi-point plan without an explicit destination draws a playable route',async()=>{
 const f=plannerFixture({stored:{points:[{point:[15.3,50.9],name:'A'},{point:[15.4,50.85],name:'B'},{point:[15.6,50.8],name:'C'}],destinationSet:false}});
 await f.el('plan-restore').click();await tick();assert.equal(f.el('plan-use').disabled,false);assert.equal(f.el('plan-end-input').value,'C');assert.ok(f.entities.some(e=>e.name==='Zaplanowana trasa'));
});
test('removing the last point promotes the preceding point and recalculates while two points remain',async()=>{
 const f=fixture();await f.select('poi-plan-start','A',15.3,50.9);await f.select('poi-plan-via','B',15.4,50.85);await f.select('poi-plan-via','C',15.6,50.8);
 f.el('plan-points').children[2].children[3].click();await tick();assert.equal(f.el('plan-end-input').value,'B');assert.equal(f.el('plan-use').disabled,false);
 f.el('plan-points').children[1].children[3].click();await tick();assert.equal(f.el('plan-use').disabled,true);
 f.el('plan-undo').click();await tick();assert.equal(f.el('plan-use').disabled,false);
});
