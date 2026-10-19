import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import fs from 'node:fs';import ts from 'typescript';
import {createFrameSample,frameContextKey} from '../src/frameSample.mjs';
import {APP_VERSION} from '../src/appVersion.mjs';
function fixture(){
 const elements=new Map(),frames=new Set(),timers=new Map(),events=new Map();let now=0;
 class Element{
  constructor(){this.children=[];this.disabled=false;}
  querySelector(key){if(!elements.has(key))elements.set(key,new Element());return elements.get(key);}
  append(...items){this.children.push(...items);}replaceChildren(){this.children=[];}remove(){}
 }
 const doc={hidden:false,createElement:()=>new Element(),getElementById:()=>new Element(),addEventListener:(key,fn)=>events.set(key,fn),removeEventListener:key=>events.delete(key)};
 const context={layer:'hybrid',terrain:true,layers:{'osm-trails':false},width:400,height:800,pixelRatio:2,trails:{pending:false,vertices:0}};
 const options={context:()=>structuredClone(context),viewer:()=>({camera:{positionWC:{x:1,y:2,z:3}},scene:{postRender:{addEventListener(fn){frames.add(fn);return ()=>frames.delete(fn);}}}})};
 const ctx=vm.createContext({APP_VERSION,document:doc,options,createFrameSample,frameContextKey,performance:{now:()=>now},setTimeout:(fn,ms)=>{timers.set(ms,fn);return ms;},clearTimeout:id=>timers.delete(id)});
 const source=fs.readFileSync(new URL('../src/performancePanel.ts',import.meta.url),'utf8').replace(/^import.*;\n/gm,'').replace('export function installPerformancePanel','function installPerformancePanel');
 vm.runInContext(ts.transpileModule(source+'\nconst installed=installPerformancePanel(options);',{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText,ctx);
 return {elements,frames,timers,events,context,doc,frame(time){now=time;for(const fn of [...frames])fn();},dispose:()=>vm.runInContext('installed.dispose()',ctx)};
}
test('performance measurement is opt-in, finishes and cleans listeners without JS memory support',()=>{
 const f=fixture();assert.equal(f.frames.size,0);f.elements.get('[data-measure]').onclick();assert.equal(f.frames.size,1);
 for(let t=0;t<=1000;t+=10)f.frame(t);f.timers.get(15000)();assert.equal(f.frames.size,0);assert.equal(f.events.size,0);
 const result=f.elements.get('[data-results]').children[0].textContent;assert.match(result,/100.0 FPS/);assert.match(result,/brak danych/);assert.match(result,/OFF/);assert.equal(f.elements.get('[data-download]').disabled,false);f.dispose();
});
test('changing layers or hiding the tab cancels a run rather than reporting misleading results',()=>{
 for(const mode of ['layer','visibility']){
  const f=fixture();f.elements.get('[data-measure]').onclick();
  if(mode==='layer'){f.context.layers['osm-trails']=true;f.frame(10);}else{f.doc.hidden=true;f.events.get('visibilitychange')();}
  assert.equal(f.frames.size,0);assert.equal(f.events.size,0);assert.equal(f.elements.get('[data-results]').children.length,0);f.dispose();
 }
});
test('pending trail geometry prevents a premature run and manual cancel removes all sampling hooks',()=>{
 const f=fixture();f.context.trails.pending=true;f.elements.get('[data-measure]').onclick();assert.equal(f.frames.size,0);
 f.context.trails.pending=false;f.elements.get('[data-measure]').onclick();assert.equal(f.frames.size,1);f.elements.get('[data-measure]').onclick();assert.equal(f.frames.size,0);assert.equal(f.events.size,0);f.dispose();
});

test('pending surface geometry prevents misleading performance measurements',()=>{
 const f=fixture();f.context.surfaces={pending:true};f.elements.get('[data-measure]').onclick();assert.equal(f.frames.size,0);f.dispose();
});
test('an idle render-on-demand view is not described as a zero-FPS performance failure',()=>{
 const f=fixture();f.elements.get('[data-measure]').onclick();f.timers.get(15000)();
 const text=f.elements.get('[data-results]').children[0].textContent;assert.match(text,/widok nieruchomy/);assert.doesNotMatch(text,/0\.0 FPS/);f.dispose();
});
