import test from 'node:test';
import assert from 'node:assert/strict';
import {wirePlaceSelection} from '../src/placeSelection.mjs';
import {plannerFixture,tick} from './plannerFixture.mjs';

function button(){const handlers={};return {addEventListener:(type,fn)=>handlers[type]=fn,handlers};}
function pointer(type,extra={}){return {type,pointerId:1,button:0,isPrimary:true,clientX:50,clientY:50,preventDefault(){this.defaultPrevented=true;},...extra};}
test('suggestion commits on pointerup without waiting for a compatibility click',()=>{
 const b=button();let count=0;wirePlaceSelection(b,()=>count++);
 const down=pointer('pointerdown');b.handlers.pointerdown(down);
 assert.equal(down.defaultPrevented,true);assert.equal(count,0);
 b.handlers.pointerup(pointer('pointerup'));assert.equal(count,1);
 b.onclick();assert.equal(count,1);
});
test('scrolling or cancelling a touch does not choose a suggestion',()=>{
 const b=button();let count=0;wirePlaceSelection(b,()=>count++);
 b.handlers.pointerdown(pointer('pointerdown'));
 b.handlers.pointermove(pointer('pointermove',{clientY:80}));
 b.handlers.pointerup(pointer('pointerup',{clientY:50}));assert.equal(count,0);
 b.handlers.pointerdown(pointer('pointerdown'));
 b.handlers.pointercancel();b.handlers.pointerup(pointer('pointerup'));assert.equal(count,0);
});
test('keyboard and assistive activation choose a suggestion once',()=>{
 const b=button();let count=0;wirePlaceSelection(b,()=>count++);b.onclick();b.onclick();assert.equal(count,1);
});
test('Karpacz to Szrenica: first tap advances focus synchronously, second accepts goal and enables 3D',async()=>{
 let release;const ready=new Promise(resolve=>release=resolve);
 const f=plannerFixture({routingClient:async()=>{await ready;return {nearest:async point=>({id:point[0],point,distance:0}),plan:async()=>({distance:20000,points:[[15.75,50.77],[15.51,50.79]],legs:[]})};},placeSearch:q=>[{name:q.toLowerCase().startsWith('kar')?'Karpacz':'Szrenica',point:q.toLowerCase().startsWith('kar')?[15.75,50.77]:[15.51,50.79]}]});
 const start=f.el('plan-start-input'),end=f.el('plan-end-input');
 start.focus();start.value='Karp';start.dispatchEvent({type:'input'});
 const first=f.el('plan-start-results').children[0];
 first.dispatchEvent(pointer('pointerdown'));
 assert.equal(f.doc.activeElement,start);
 const pendingStart=first.dispatchEvent(pointer('pointerup'));
 assert.equal(start.value,'Karpacz');assert.equal(f.doc.activeElement,end);
 // Focus has already advanced even though the network is not ready yet.
 end.value='Szre';end.dispatchEvent({type:'input'});
 const second=f.el('plan-end-results').children[0];second.dispatchEvent(pointer('pointerdown'));
 const pendingEnd=second.dispatchEvent(pointer('pointerup'));
 assert.equal(end.value,'Szrenica');assert.equal(f.doc.activeElement,undefined);
 release();await pendingStart;await pendingEnd;await tick();await tick();
 assert.equal(f.el('plan-use').disabled,false);
 f.el('plan-use').click();assert.equal(f.activated.length,1);
});
test('editing start preserves an existing goal and does not steal keyboard focus',async()=>{
 const f=plannerFixture();await f.search('end','Śnieżka');
 const input=f.el('plan-start-input');input.focus();await f.search('start','Samotnia');
 assert.notEqual(f.doc.activeElement,f.el('plan-end-input'));
 assert.equal(f.el('plan-end-input').value,'Śnieżka');assert.equal(f.el('plan-use').disabled,false);
});
