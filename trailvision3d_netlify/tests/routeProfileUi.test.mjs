import {WALKING_TIME_NOTE} from '../src/walkingTime.mjs';
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';import ts from 'typescript';
import {indexAtDistance,profilePlotIndices,formatDuration} from '../src/routeProfile.mjs';
import {formatKm} from '../src/routeFacts.mjs';
import {plannerFixture,tick} from './plannerFixture.mjs';
function viewFixture(options){
 const elements=new Map();class Element{
  constructor(){this.children=[];this.listeners=new Map();this.attributes={};this.value='';this.hidden=false;this.disabled=false;this.dataset={};const classes=new Set();this.classes=classes;this.classList={add:c=>classes.add(c),remove:c=>classes.delete(c),contains:c=>classes.has(c)};}
  querySelector(k){if(!elements.has(k))elements.set(k,new Element());return elements.get(k);}
  append(...items){this.children.push(...items);}replaceChildren(){this.children=[];}
  setAttribute(k,v){this.attributes[k]=v;}removeAttribute(k){delete this.attributes[k];}remove(){}
  addEventListener(k,fn){this.listeners.set(k,fn);}setPointerCapture(){}hasPointerCapture(){return false;}releasePointerCapture(){}
  getBoundingClientRect(){return {left:0,width:600};}
  event(type,extra={}){return this.listeners.get(type)?.({...extra,type});}
 }
 const ctx=vm.createContext({WALKING_TIME_NOTE,document:{createElement:()=>new Element()},options,indexAtDistance,profilePlotIndices,formatDuration,formatKm,currentLocale:()=>'pl-PL',performance:{now:()=>1000}});
 const source=fs.readFileSync(new URL('../src/routeProfileUi.ts',import.meta.url),'utf8').replace(/^import.*;\n/gm,'').replace('export function installRouteProfile','function installRouteProfile');
 const ui=vm.runInContext(ts.transpileModule(source+'\ninstallRouteProfile(options);',{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText,ctx);
 return {ui,el:key=>elements.get(key)};
}
test('profile appears after terrain, selection updates the actual map marker and clearing removes it',async()=>{
 let view;const f=plannerFixture({terrain:true,sampleTerrain:async(_p,cs)=>cs.map((p,i)=>({...p,height:100+i*100})),profileInstaller:options=>{view=viewFixture(options);return view.ui;}});
 await f.add([15.3,50.9],'Stóg','start');await f.add([15.31,50.9],'Cel','end');await tick();
 assert.equal(view.el('[data-chart]').hidden,false);assert.equal(view.el('[data-min]').textContent,'100 m');assert.equal(view.el('[data-max]').textContent,'200 m');
 assert.match(view.el('[data-legs]').children[0].children[0].textContent,/Stóg → Cel/);
 const seek=view.el('#plan-profile-seek');seek.value='1000';seek.event('input');seek.event('change');
 assert.ok(f.entities.some(e=>e.name==='Punkt profilu planowanej trasy'));assert.match(view.el('[data-selection]').textContent,/200 m/);
 f.el('plan-clear').click();await tick();assert.equal(view.el('[data-chart]').hidden,true);assert.equal(f.entities.some(e=>e.name==='Punkt profilu planowanej trasy'),false);
});
test('without terrain only distances and a walking estimate are shown, with no invented elevation',async()=>{
 let view;const f=plannerFixture({profileInstaller:options=>{view=viewFixture(options);return view.ui;}});
 await f.add([15.3,50.9],'A','start');await f.add([15.31,50.9],'B','end');
 assert.equal(view.el('[data-chart]').hidden,true);assert.match(view.el('[data-legs]').children[0].children[1].textContent,/↑ — · ↓ —/);assert.match(view.el('[data-legs]').children[0].children[1].textContent,/bez podejść/);assert.equal(f.el('plan-use').disabled,false);
});
test('failed heights leave the route playable and retry fills profile and GPX',async()=>{
 let view,attempt=0;const f=plannerFixture({terrain:true,sampleTerrain:async(_p,cs)=>{if(!attempt++)throw Error('offline');return cs.map(p=>({...p,height:500}));},profileInstaller:options=>{view=viewFixture(options);return view.ui;}});
 await f.add([15.3,50.9],'A','start');await f.add([15.31,50.9],'B','end');await tick();
 assert.equal(view.el('[data-retry]').hidden,false);assert.equal(f.el('plan-use').disabled,false);
 view.el('[data-retry]').onclick();await tick();await tick();assert.equal(view.el('[data-chart]').hidden,false);assert.equal(view.el('[data-min]').textContent,'500 m');
 f.el('plan-export').click();assert.match(await f.blob().text(),/<ele>500.0<\/ele>/);
});

test('a new profile draws itself when it is first seen, and only once',async()=>{
 let view;const f=plannerFixture({terrain:true,sampleTerrain:async(_p,cs)=>cs.map((p,i)=>({...p,height:100+i*100})),profileInstaller:options=>{view=viewFixture(options);return view.ui;}});
 await f.add([15.3,50.9],'Stóg','start');await f.add([15.31,50.9],'Cel','end');await tick();
 const svg=view.el('[data-svg]'),details=view.el('.profile-details');
 assert.equal(svg.dataset.fresh,'1','drawn later, when the collapsed details are opened');assert.equal(svg.classes.has('is-drawing'),false);
 details.open=true;details.event('toggle');
 assert.equal(svg.classes.has('is-drawing'),true);assert.equal(svg.dataset.fresh,undefined);
 assert.match(svg.innerHTML,/class="profile-line" pathLength="1"/);
});
