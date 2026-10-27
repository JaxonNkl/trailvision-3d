import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
function fixture(){
 const nodes=new Map(),events=new Map(),shown=[],media={matches:true,addEventListener(){}};
 class Element{
  constructor(){this.children=[];this.dataset={};this.attrs={};this.listeners={};this.textContent='';this.hidden=false;const classes=new Set();this.classList={contains:name=>classes.has(name),add:name=>classes.add(name),toggle:(name,on)=>{if(on)classes.add(name);else classes.delete(name);}};}
  append(...items){for(const child of items){if(child.parentElement)child.parentElement.children=child.parentElement.children.filter(x=>x!==child);child.parentElement=this;this.children.push(child);}}
  prepend(...items){this.append(...items);this.children=[...items,...this.children.filter(x=>!items.includes(x))];}
  before(...items){this.parentElement?.append(...items);}
  get nextElementSibling(){const siblings=this.parentElement?.children||[];return siblings[siblings.indexOf(this)+1]||null;}
  querySelector(selector){return nodes.get(selector);}
  setAttribute(key,value){this.attrs[key]=value;}
  removeAttribute(key){delete this.attrs[key];}
  addEventListener(key,fn){this.listeners[key]=fn;}
  contains(target){return target===this||this.children.some(c=>c.contains(target));}
  matches(selector){return nodes.get(selector)===this;}
 }
 const get=key=>{if(!nodes.has(key))nodes.set(key,new Element());return nodes.get(key);};
 const shell=get('.planner-shell'),scroll=get('.planner-scroll');shell.closest=()=>get('.plan-pane');
 shell.append(get('.planner-body'));get('.planner-body').append(scroll);
 for(const key of ['.route-fields','.route-tools','#plan-trip','#plan-profile-mount','#trip-brief-mount','.trip-settings','#plan-restrictions-mount','.planner-more','#my-routes-mount','#trip-assistant-toggle','#trip-assistant-mount','#plan-save','#plan-share','#plan-export'])scroll.append(get(key));
 get('#my-routes-mount').append(get('.saved-routes'));get('#trip-endpoints');
 const doc={body:{dataset:{mode:'plan'}},activeElement:null,createElement:()=>new Element(),getElementById:id=>get('#'+id),addEventListener:(key,fn)=>events.set(key,fn),dispatchEvent:event=>events.get(event.type)?.(event)};
 const context=vm.createContext({document:doc,matchMedia:()=>media,Event:class{constructor(type){this.type=type;}},queueMicrotask,t:s=>s,panel:get('.panel'),show:value=>shown.push(value)});
 const source=readFileSync(new URL('../src/plannerSheet.ts',import.meta.url),'utf8').replace(/^import .*;\n/gm,'').replace('export function installPlannerSheet','function installPlannerSheet');
 vm.runInContext(ts.transpileModule(source+'\nconst installed=installPlannerSheet(panel,show);',{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText,context);
 const nav=get('.planner-body').children.find(x=>x.className==='planner-sheet-nav');
 return {get,doc,shown,shell,view:()=>shell.dataset.planView,button:id=>nav.children.find(b=>b.dataset.planView===id),state:(ready,revision)=>events.get('atlas:plan-state')({detail:{ready,revision}}),event:type=>events.get(type)?.(),extras:()=>vm.runInContext('installed.extras',context)};
}
test('a ready route opens summary once per calculation; elevation updates do not interrupt details',()=>{
 const f=fixture();assert.equal(f.view(),'edit');f.get('#trip-endpoints').textContent='Karpacz → Szrenica';
 f.state(true,1);assert.equal(f.view(),'summary');assert.equal(f.get('#sheet-peek-title').textContent,'Karpacz → Szrenica');
 f.button('details').onclick();assert.equal(f.view(),'details');f.state(true,1);assert.equal(f.view(),'details');
 f.state(false,2);assert.equal(f.button('details').disabled,true);f.state(true,2);assert.equal(f.view(),'summary');
});
test('route completion never hides a focused editor; blur reveals result when ready',async()=>{
 const f=fixture();f.doc.activeElement=f.get('.route-fields');f.state(true,1);assert.equal(f.view(),'edit');
 f.doc.activeElement=null;f.shell.listeners.focusout();await Promise.resolve();assert.equal(f.view(),'summary');
 f.event('atlas:plan-edit');assert.equal(f.view(),'edit');
});
test('focused options and saved names are not hidden by recalculation; failure leaves editing reachable',async()=>{
 const f=fixture();f.state(true,1);f.button('details').onclick();
 f.doc.activeElement=f.get('.trip-settings');f.state(false,2);assert.equal(f.view(),'edit');f.state(true,2);assert.equal(f.view(),'edit');
 f.button('details').onclick();assert.equal(f.view(),'details');f.doc.activeElement=null;f.shell.listeners.focusout();await Promise.resolve();assert.equal(f.view(),'details');
 f.state(false,3);assert.equal(f.view(),'edit');
});
test('route calculation during 3D playback cannot reopen planner; return restores summary',()=>{
 const f=fixture();f.doc.body.dataset.mode='playback';f.state(true,1);assert.equal(f.shown.length,0);f.doc.body.dataset.mode='plan';f.event('atlas:plan-mode');assert.equal(f.view(),'summary');
});
test('save and library reveal details; failed/cleared plans cannot retain summary',()=>{
 const f=fixture();f.state(true,1);f.get('#plan-save').listeners.click();assert.equal(f.view(),'details');
 f.button('summary').onclick();f.get('.saved-routes').open=true;f.extras().listeners.toggle({target:f.get('.saved-routes')});assert.equal(f.view(),'details');
 f.button('summary').onclick();f.state(false,2);assert.equal(f.view(),'edit');assert.equal(f.button('summary').hidden,true);assert.equal(f.shell.dataset.routeReady,'false');
});

test('switching edit and details restores each scroll position; repeated tab does not jump',()=>{
 const f=fixture(),scroll=f.get('.planner-scroll');scroll.scrollTop=85;f.state(true,1);f.button('details').onclick();scroll.scrollTop=210;
 f.button('edit').onclick();assert.equal(scroll.scrollTop,85);scroll.scrollTop=120;f.button('edit').onclick();assert.equal(scroll.scrollTop,120);
 f.button('details').onclick();assert.equal(scroll.scrollTop,210);
});

test('a result arriving after the visitor minimized the panel cannot reopen it',async()=>{
 for(const className of ['sheet-peek','collapsed']){
  const f=fixture();f.get('.panel').classList.add(className);f.doc.activeElement=f.get('.route-fields');f.state(true,1);assert.equal(f.view(),'edit');
  f.doc.activeElement=null;f.shell.listeners.focusout();await Promise.resolve();assert.equal(f.view(),'summary');assert.equal(f.shown.length,0);assert.equal(f.get('.panel').classList.contains(className),true);
 }
});

test('scroll memory follows the outer pane when a short screen uses a single surface',()=>{
 const f=fixture(),scroll=f.get('.planner-scroll'),pane=f.get('.plan-pane');
 f.shell.closest=()=>pane;scroll.clientHeight=100;scroll.scrollHeight=100;pane.clientHeight=80;pane.scrollHeight=500;
 pane.scrollTop=65;f.state(true,1);f.button('details').onclick();pane.scrollTop=220;f.button('edit').onclick();assert.equal(pane.scrollTop,65);f.button('details').onclick();assert.equal(pane.scrollTop,220);
});
