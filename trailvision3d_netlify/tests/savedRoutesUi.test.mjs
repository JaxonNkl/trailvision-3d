import {tripTiming,arrivalLabel} from '../src/tripTiming.mjs';
import {formatDuration} from '../src/routeProfile.mjs';
import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import fs from 'node:fs';import ts from 'typescript';
import {createSavedRoutes,routeFingerprint,ROUTE_LIBRARY_KEY,ROUTE_LIBRARY_BACKUP_LIMIT} from '../src/savedRoutes.mjs';
import {plannerFixture,tick} from './plannerFixture.mjs';
function uiFixture(options,{storage=new Map()}={}){
 const elements=new Map(),events=new Map();let blob,writeError=false,seq=0;
 class Element{
  constructor(){this.children=[];this.dataset={};this.listeners=new Map();this.value='';this.disabled=false;}
  querySelector(selector){if(!elements.has(selector))elements.set(selector,new Element());return elements.get(selector);}
  append(...items){this.children.push(...items);}replaceChildren(...items){this.children=[];this.append(...items);}setAttribute(){}focus(){}remove(){}
  addEventListener(key,fn){this.listeners.set(key,fn);}click(){return this.onclick?.();}
 }
 const doc={createElement:()=>new Element()};
 const localStorage={getItem:k=>storage.get(k)??null,setItem(k,v){if(writeError)throw Error('quota');storage.set(k,v);}};
 const ctx=vm.createContext({document:doc,options,tripTiming,arrivalLabel,formatDuration,createSavedRoutes:args=>createSavedRoutes({...args,id:()=>`route-${++seq}`}),routeFingerprint,ROUTE_LIBRARY_KEY,ROUTE_LIBRARY_BACKUP_LIMIT,localStorage,window:{addEventListener:(k,fn)=>events.set(k,fn),removeEventListener:k=>events.delete(k)},Blob,URL:{createObjectURL:b=>{blob=b;return 'blob:test';},revokeObjectURL(){}},setTimeout});
 const source=fs.readFileSync(new URL('../src/savedRoutesUi.ts',import.meta.url),'utf8').replace(/^import.*;\n/gm,'').replace('export function installSavedRoutes','function installSavedRoutes');
 const ui=vm.runInContext(ts.transpileModule(source+'\ninstallSavedRoutes(options);',{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText,ctx);
 return {ui,el:key=>elements.get(key),storage,records:()=>JSON.parse(storage.get(ROUTE_LIBRARY_KEY)||'{"routes":[]}').routes,blob:()=>blob,failWrites:()=>{writeError=true;},events};
}
async function fixture(config={}){
 let captured,ui;
 const planner=plannerFixture({...config,savedInstaller:options=>{captured=options;return {refresh(){ui?.ui.refresh();}};}});
 await planner.add([15.3,50.9],'Stóg','start');await planner.add([15.8,50.7],'Okraj','end');
 ui=uiFixture(captured);return {planner,ui,async save(name='Weekend'){ui.el('#saved-route-name').value=name;ui.el('[data-save]').click();await tick();},row:()=>ui.el('[data-list]').children[0]};
}
test('saving, opening and undoing a library plan uses the actual planner and survives re-reading storage',async()=>{
 const f=await fixture();await f.save();assert.equal(f.ui.records().length,1);assert.equal(f.ui.records()[0].name,'Weekend');
 f.planner.el('plan-clear').click();await tick();assert.equal(f.planner.el('plan-use').disabled,true);
 await f.row().children[2].children[0].click();await tick();assert.deepEqual(f.planner.stored().points.map(p=>p.name),['Stóg','Okraj']);assert.equal(f.planner.el('plan-use').disabled,false);
 f.planner.el('plan-undo').click();await tick();assert.equal(f.planner.stored().points.length,0);assert.equal(f.ui.records().length,1);
 const fresh=uiFixture({mount:{append(){}},draft:()=>({points:[],ready:false}),open:async()=>false},{storage:f.ui.storage});assert.equal(fresh.el('[data-list]').children[0].children[0].textContent,'Weekend');
});
test('editing a map plan never overwrites its saved version until explicit update; save-as creates a copy',async()=>{
 const f=await fixture();await f.save();await f.planner.add([15.4,50.8],'Przystanek','via');
 assert.equal(f.ui.records()[0].points.length,2);assert.equal(f.ui.el('[data-update]').disabled,false);assert.match(f.ui.el('[data-state]').textContent,/niezapisane/);
 f.ui.el('#saved-route-name').value='Nowy weekend';f.ui.el('[data-update]').click();assert.equal(f.ui.records().length,1);assert.equal(f.ui.records()[0].points.length,3);assert.equal(f.ui.records()[0].name,'Nowy weekend');
 await f.save('Kopia');assert.equal(f.ui.records().length,2);
});
test('deletion is confirmed inline and never clears the currently displayed plan',async()=>{
 const f=await fixture();await f.save();f.row().children[2].children[1].click();f.row().children[2].children[2].click();assert.equal(f.ui.records().length,1);
 f.row().children[2].children[1].click();f.row().children[2].children[1].click();assert.equal(f.ui.records().length,0);assert.equal(f.planner.stored().points.length,2);assert.equal(f.planner.el('plan-use').disabled,false);
});
test('quota failures show an error without a fake saved record',async()=>{
 const f=await fixture();f.ui.failWrites();await f.save();assert.equal(f.ui.records().length,0);assert.match(f.ui.el('[data-status]').textContent,/Nie zapisano/);
});
test('backup download/import restores named plans as new records without touching the map plan',async()=>{
 const f=await fixture();await f.save();f.ui.el('[data-export]').click();const text=await f.ui.blob().text();assert.equal(JSON.parse(text).routes[0].name,'Weekend');
 const input=f.ui.el('[data-file]');input.files=[{size:text.length,text:async()=>text}];await input.onchange();assert.equal(f.ui.records().length,2);assert.equal(input.value,'');assert.equal(f.planner.stored().points.length,2);
});
test('a late library opening cannot overwrite a newer map edit',async()=>{
 let defer=false,resolve,counter=0;
 const f=await fixture({nearest:async point=>{if(defer)return new Promise(r=>{resolve=r;});return {id:++counter,point:[...point],distance:0};}});
 await f.save();defer=true;const opening=f.row().children[2].children[0].click();await tick();f.planner.el('plan-clear').click();
 resolve({id:9,point:[15.3,50.9],distance:0});await opening;await tick();assert.equal(f.planner.stored().points.length,0);assert.match(f.ui.el('[data-status]').textContent,/przerwano/);
});

test('rapid repeated save taps create only one record and keep the saved state disabled',async()=>{
 const f=await fixture();f.ui.el('#saved-route-name').value='Weekend';
 for(let i=0;i<8;i++)f.ui.el('[data-save]').click();
 assert.equal(f.ui.records().length,1);assert.equal(f.ui.el('[data-save]').disabled,true);assert.equal(f.ui.el('[data-save]').textContent,'Trasa zapisana');
 f.ui.el('#saved-route-name').value='Kopia';f.ui.el('#saved-route-name').listeners.get('input')();assert.equal(f.ui.el('[data-save]').disabled,false);
 f.ui.el('[data-save]').click();assert.equal(f.ui.records().length,2);
});
test('editing the plan enables saving again and undo recognises an existing saved plan',async()=>{
 const f=await fixture();await f.save();assert.equal(f.ui.el('[data-save]').disabled,true);
 await f.planner.add([15.4,50.8],'Przystanek','via');assert.equal(f.ui.el('[data-save]').disabled,false);
 f.planner.el('plan-undo').click();await tick();assert.equal(f.ui.el('[data-save]').disabled,true);
});

test('a saved expedition reopens with schedule, recomputes arrival and undo restores previous settings',async()=>{
 const f=await fixture();f.planner.el('trip-departure').value='23:30';f.planner.el('trip-breaks').value='45';f.planner.el('trip-breaks').dispatchEvent({type:'input'});await f.save();
 assert.equal(f.ui.records()[0].schedule.departure,'23:30');assert.match(f.row().children[1].textContent,/1 etap.*km.*z przerwami.*wyjście 23:30/);
 let options;const planner=plannerFixture({savedInstaller:o=>{options=o;return {refresh(){}};}});
 await planner.add([15.2,50.8],'Inny start','start');await planner.add([15.4,50.9],'Inny cel','end');planner.el('trip-departure').value='07:00';planner.el('trip-breaks').value='0';planner.el('trip-departure').dispatchEvent({type:'input'});
 const ui=uiFixture(options,{storage:f.ui.storage});await ui.el('[data-list]').children[0].children[2].children[0].click();await tick();
 assert.equal(planner.el('trip-departure').value,'23:30');assert.equal(planner.el('trip-breaks').value,'45');assert.equal(planner.el('trip-arrival').textContent,'00:18 · następnego dnia');
 planner.el('plan-undo').click();await tick();assert.equal(planner.el('trip-departure').value,'07:00');assert.equal(planner.el('trip-breaks').value,'0');
});
test('schedule edits mark the opened expedition dirty; invalid fields disable saving; update preserves identity',async()=>{
 const f=await fixture();await f.save();const id=f.ui.records()[0].id;
 f.planner.el('trip-breaks').value='30';f.planner.el('trip-breaks').dispatchEvent({type:'input'});assert.equal(f.ui.el('[data-update]').disabled,false);assert.match(f.ui.el('[data-state]').textContent,/niezapisane/);
 f.ui.el('[data-update]').click();assert.equal(f.ui.records().length,1);assert.equal(f.ui.records()[0].id,id);assert.equal(f.ui.records()[0].schedule.breakMinutes,30);assert.equal(f.ui.el('[data-save]').disabled,true);
 f.planner.el('trip-departure').value='';f.planner.el('trip-departure').dispatchEvent({type:'input'});assert.equal(f.ui.el('[data-save]').disabled,true);assert.equal(f.ui.el('[data-update]').disabled,true);assert.equal(f.planner.el('plan-save').disabled,true);
});
test('duplicate confirmation creates one named copy without changing the current plan or schedule',async()=>{
 const f=await fixture();await f.save();const before=JSON.stringify(f.planner.stored());
 f.row().children[2].children[2].click();let actions=f.row().children[2];actions.children[2].click();assert.equal(f.ui.records().length,1);
 f.row().children[2].children[2].click();actions=f.row().children[2];const yes=actions.children[1];for(let i=0;i<5;i++)yes.click();
 assert.equal(f.ui.records().length,2);assert.ok(f.ui.records().some(r=>r.name==='Weekend — kopia'));assert.equal(JSON.stringify(f.planner.stored()),before);
});

test('repeated delete confirmation does not replace the successful deletion message with an error',async()=>{
 const f=await fixture();await f.save();f.row().children[2].children[1].click();const yes=f.row().children[2].children[1];for(let i=0;i<5;i++)yes.click();assert.equal(f.ui.records().length,0);assert.match(f.ui.el('[data-status]').textContent,/Usunięto zapis/);
});

test('a route saved from 3D refreshes the library count and list in the same tab',()=>{
 const f=uiFixture({mount:{append(){}},draft:()=>({points:[],ready:false}),open:async()=>false});
 const library=createSavedRoutes({storage:{getItem:k=>f.storage.get(k)??null,setItem:(k,v)=>f.storage.set(k,v)},id:()=> 'preview-route'});
 library.save('Z podglądu 3D',{points:[{name:'Stóg',point:[15.3,50.9]},{name:'Szrenica',point:[15.5,50.8]}],schedule:{departure:'08:00',breakMinutes:30}});
 f.events.get('atlas:library-changed')();
 assert.equal(f.el('[data-count]').textContent,'1');assert.equal(f.el('[data-list]').children[0].children[0].textContent,'Z podglądu 3D');
});

test('saved GPX opens as a track, keeps the map plan and cannot overwrite its geometry with planner points',async()=>{
 const f=uiFixture({mount:{append(){}},draft:()=>({points:[],ready:false}),open:async()=>true});
 const library=createSavedRoutes({storage:{getItem:k=>f.storage.get(k)??null,setItem:(k,v)=>f.storage.set(k,v)},id:()=> 'gpx'});
 library.save('Plik GPX',{kind:'gpx',points:[{name:'Start',point:[15,50]},{name:'Meta',point:[15.1,50.1]}],track:{points:[[15,50,1000],[15.05,50.08,1100],[15.1,50.1,1050]],hasElevation:true,summary:'GPX'}});
 f.events.get('atlas:library-changed')();const row=f.el('[data-list]').children[0];assert.match(row.children[1].textContent,/Ślad GPX/);assert.doesNotMatch(row.children[1].textContent,/wyjście/);
 await row.children[2].children[0].click();assert.equal(f.el('[data-update]').disabled,true);assert.match(f.el('[data-status]').textContent,/oryginalny ślad GPX/);
});

test('saved route expedition is opt-in, duplicate taps are blocked and the saved record is unchanged',async()=>{
 let finish,calls=0,record;const f=await fixture({expedition:item=>{calls++;record=item;return new Promise(resolve=>finish=resolve);}});await f.save('Wyprawa testowa');const before=JSON.stringify(f.ui.records());
 const begin=f.row().children[2].children[0];assert.equal(begin.textContent,'Rozpocznij wyprawę');const opening=begin.click();begin.click();assert.equal(calls,1);assert.equal(record.name,'Wyprawa testowa');finish(true);await opening;assert.equal(JSON.stringify(f.ui.records()),before);assert.match(f.ui.el('[data-status]').textContent,/Wyprawa gotowa/);
});
test('failed expedition preparation shows the error and leaves library actions usable',async()=>{
 const f=await fixture({expedition:async()=>{throw Error('GPS test failure');}});await f.save();await f.row().children[2].children[0].click();assert.match(f.ui.el('[data-status]').textContent,/GPS test failure/);assert.equal(f.row().children[2].children[0].disabled,false);
});

test('preparing a saved hike with an empty planner leaves its draft and status unchanged',async()=>{
 const f=plannerFixture(),beforeStatus=f.el('plan-status').textContent,beforeFeedback=f.el('plan-feedback').textContent;
 const route=await f.run('planner.prepareExpeditionTrip([{point:[15.3,50.9],name:"Start"},{point:[15.4,50.8],name:"End"}])');
 assert.equal(route.points.length,2);assert.equal(f.el('plan-status').textContent,beforeStatus);assert.equal(f.el('plan-feedback').textContent,beforeFeedback);assert.equal(f.el('plan-use').disabled,true);assert.equal(f.stored(),null);
});
