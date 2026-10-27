import test from 'node:test';
import assert from 'node:assert/strict';
import {installPopoverDismiss} from '../src/popoverDismiss.mjs';
function fixture(){
 const listeners=new Map(),calls=[],inside={},triggerChild={};let dialog=false;
 const panel={hidden:false,contains:node=>node===inside},trigger={contains:node=>node===triggerChild};
 const root={querySelector:()=>dialog?{}:null,addEventListener:(type,fn)=>listeners.set(type,fn),removeEventListener:(type,fn)=>{if(listeners.get(type)===fn)listeners.delete(type);}};
 const dispose=installPopoverDismiss(panel,trigger,restore=>{panel.hidden=true;calls.push(restore);},root);
 return {panel,calls,inside,triggerChild,listeners,dispose,dialog:value=>{dialog=value;},event:(type,event)=>listeners.get(type)?.(event)};
}
test('inside links, scroll gestures and trigger activation keep the popover open',()=>{
 const f=fixture();let prevented=false;
 for(const target of [f.inside,f.triggerChild]){f.event('pointerdown',{target,preventDefault:()=>{prevented=true;}});f.event('focusin',{target});}
 assert.deepEqual(f.calls,[]);assert.equal(prevented,false);assert.equal(f.listeners.has('pointercancel'),false);assert.equal(f.listeners.has('pointerup'),false);
});
test('outside pointer or keyboard focus dismisses without stealing focus or cancelling action',()=>{
 for(const type of ['pointerdown','focusin']){const f=fixture();let prevented=false;f.event(type,{target:{},preventDefault:()=>{prevented=true;}});assert.deepEqual(f.calls,[false]);assert.equal(prevented,false);f.event(type,{target:{}});assert.equal(f.calls.length,1);}
});
test('Escape restores trigger focus, but cannot interfere with an open modal or consumed key',()=>{
 const f=fixture();let prevented=0;const event={key:'Escape',preventDefault:()=>{prevented++;}};
 f.dialog(true);f.event('keydown',event);assert.deepEqual(f.calls,[]);
 f.dialog(false);f.event('keydown',{...event,defaultPrevented:true});assert.deepEqual(f.calls,[]);
 f.event('keydown',event);assert.deepEqual(f.calls,[true]);assert.equal(prevented,1);f.dispose();assert.equal(f.listeners.size,0);
});
