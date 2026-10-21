import test from 'node:test';
import assert from 'node:assert/strict';
import {createDeferredLabels} from '../src/deferredLabels.mjs';
test('thousands of searchable entries allocate labels only when selected and release them when hidden',()=>{
 let allocations=0,live=0;
 class Entity{
  get label(){return this.graphic;}
  set label(value){if(this.graphic)live--;this.graphic=value?{...value}:undefined;if(value){allocations++;live++;}}
 }
 const labels=createDeferredLabels({setVisible:(graphic,visible)=>{graphic.show=visible;}});
 const entities=Array.from({length:5000},(_,i)=>{const e=new Entity();labels.register(e,{text:'Miejsce '+i,show:false});return e;});
 assert.equal(allocations,0);assert.equal(labels.text(entities[4999]),'Miejsce 4999');assert.ok(labels.supports(entities[4999]));
 for(let i=0;i<10;i++)labels.set(entities[i],true);
 assert.equal(allocations,10);assert.equal(live,10);assert.equal(entities[0].label.show,true);
 labels.set(entities[0],true);assert.equal(allocations,10);
 for(let i=0;i<10;i++)labels.set(entities[i],false);
 assert.equal(live,0);assert.equal(labels.text(entities[0]),'Miejsce 0');
 labels.set(entities[0],true);assert.equal(allocations,11);assert.equal(live,1);
});
test('hand-authored labels and property-backed text retain their normal visibility behavior',()=>{
 const labels=createDeferredLabels({setVisible:(graphic,visible)=>{graphic.show=visible;}});
 const entity={label:{show:true,text:{getValue:time=>'Szczyt '+time}}},original=entity.label;
 labels.set(entity,false);assert.equal(entity.label,original);assert.equal(original.show,false);assert.equal(labels.text(entity,5),'Szczyt 5');
 assert.equal(labels.supports({}),false);labels.set({},false);
});
