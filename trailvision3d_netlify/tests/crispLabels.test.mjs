import test from 'node:test';import assert from 'node:assert/strict';
import {createCrispLabels} from '../src/crispLabels.mjs';import {createDeferredLabels} from '../src/deferredLabels.mjs';
class Element{
 constructor(){this.children=[];this.style={};this.dataset={};this.hidden=false;this.textContent='';this.listeners={};}
 addEventListener(key,fn){this.listeners[key]=fn;}
 set innerHTML(value){throw Error('Use plain text');}
 setAttribute(key,value){this[key]=value;}
 append(node){node.parent=this;this.children.push(node);}
 remove(){if(this.parent)this.parent.children=this.parent.children.filter(node=>node!==this);}
}
function fixture(){const root=new Element();let point={text:'Śnieżka <test>',font:'600 15px system-ui',x:123.4,y:234.6,bottom:true};const layer=createCrispLabels({root,project:()=>point,createElement:()=>new Element()});return {root,layer,position:value=>point=value};}
test('HTML names retain Unicode and render as plain browser text at snapped coordinates',()=>{
 const f=fixture(),entity={};f.layer.set(entity,{},true);f.layer.update();const node=f.root.children[0];
 assert.equal(node.textContent,'Śnieżka <test>');assert.equal(node.translate,'no');assert.equal(node.style.left,'123px');assert.equal(node.style.top,'235px');assert.equal(node.dataset.anchor,'bottom');assert.equal(node.hidden,false);
 f.position({text:'Jelenia Góra',font:'600 14px system-ui',x:200,y:300,bottom:false});f.layer.update();assert.equal(f.root.children[0],node);assert.equal(node.textContent,'Jelenia Góra');assert.equal(node.dataset.anchor,'center');
});
test('only selected labels allocate nodes and OFF/disposal release every node',()=>{
 const f=fixture(),entities=Array.from({length:5000},()=>({}));for(const e of entities)f.layer.set(e,{},false);assert.equal(f.layer.size(),0);
 for(const e of entities.slice(0,20))f.layer.set(e,{},true);assert.equal(f.root.children.length,20);
 f.layer.set(entities[0],{},false);assert.equal(f.root.children.length,19);assert.equal(f.layer.size(),19);f.layer.dispose();assert.equal(f.root.children.length,0);
});
test('off-screen/occluded text hides without losing its selected label allocation',()=>{
 const f=fixture();f.layer.set({}, {},true);f.layer.update();const node=f.root.children[0];f.position(null);f.layer.update();assert.equal(node.hidden,true);assert.equal(f.layer.size(),1);
});
test('HTML presentation does not allocate Cesium labels for thousands of deferred POIs',()=>{
 const calls=[],labels=createDeferredLabels({setVisible(){throw Error('GPU text must not be enabled');},present:(...args)=>calls.push(args)}),entity={};
 labels.register(entity,{text:'Stóg Izerski',font:'600 14px system-ui'});labels.set(entity,true);assert.equal(entity.label,undefined);assert.equal(calls[0][1].text,'Stóg Izerski');assert.equal(calls[0][2],true);
 labels.set(entity,false);assert.equal(calls[1][2],false);assert.equal(labels.text(entity),'Stóg Izerski');
});

test('interactive names preserve object selection and use native keyboard-accessible buttons',()=>{
 const root=new Element(),entity={},calls=[];let tag;
 const layer=createCrispLabels({root,project:()=>null,onSelect:(...args)=>calls.push(args),createElement:value=>{tag=value;return new Element();}});
 layer.set(entity,{},true);assert.equal(tag,'button');assert.equal(root.children[0].type,'button');const event={detail:1};root.children[0].listeners.click(event);assert.equal(calls[0][0],entity);assert.equal(calls[0][1],event);
});
