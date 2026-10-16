import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
import ts from 'typescript';
import {moveWaypoint} from '../src/waypoints.mjs';
// Execute the production list renderer/handlers with a DOM adapter (not a browser).
function fixture(){
 class Element{
  constructor(){this.children=[];this.dataset={};this.value='';}
  append(...items){this.children.push(...items);}
  replaceChildren(){this.children=[];}
  setAttribute(){}
  focus(){this.focused=true;}
  querySelector(selector){return this.children.flatMap(c=>[c,...(c.children||[])]).find(c=>c.dataset?.move!==undefined&&!c.disabled&&(!selector.includes('="')||selector.includes(`="${c.dataset.move}"`)));}
 }
 const elements=new Map();const el=id=>{if(!elements.has(id))elements.set(id,new Element());return elements.get(id);};
 const source=fs.readFileSync(new URL('../src/planner.ts',import.meta.url),'utf8');
 const render=source.slice(source.indexOf('  function render() {'),source.indexOf('  async function calculate() {'));
 const ctx=vm.createContext({el,document:{createElement:()=>new Element()},icon:()=>'',moveWaypoint});
 vm.runInContext(ts.transpileModule(`
 let points=[{id:1,name:'Stóg',distance:0},{id:2,name:'Przystanek',distance:0},{id:3,name:'Okraj',distance:0}];
 let destinationSet=true,pendingEnd,result,recalculations=0,stops=0,saved;
 const mapSelection={stop(){stops++;}};function draw(){}
 function calculate(){recalculations++;saved=points.map(p=>p.id);render();}
 ${render}
 render();`,{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText,ctx);
 return {el,run:code=>vm.runInContext(code,ctx)};
}
test('moving a via to start updates labels, endpoint inputs and calculation order',()=>{
 const f=fixture();const row=f.el('plan-points').children[1];row.children[2].children[0].onclick();
 assert.equal(f.el('plan-start-input').value,'Przystanek');
 assert.equal(f.el('plan-end-input').value,'Okraj');
 assert.deepEqual(Array.from(f.run('saved')),[2,1,3]);assert.equal(f.run('recalculations'),1);assert.equal(f.run('stops'),1);
 assert.match(f.el('plan-points').children[0].children[1].children[0].textContent,/Start: Przystanek/);
 assert.equal(f.el('plan-points').children[0].children[2].children[0].disabled,true);
});
test('moving a via to destination preserves completion and disables movement past the end',()=>{
 const f=fixture();f.el('plan-points').children[1].children[2].children[1].onclick();
 assert.equal(f.el('plan-end-input').value,'Przystanek');assert.equal(f.run('destinationSet'),true);
 assert.deepEqual(Array.from(f.run('saved')),[1,3,2]);
 const last=f.el('plan-points').children[2];assert.match(last.children[1].children[0].textContent,/Cel: Przystanek/);
 assert.equal(last.children[2].children[1].disabled,true);
});
