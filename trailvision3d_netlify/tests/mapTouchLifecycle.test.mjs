import test from 'node:test';
import assert from 'node:assert/strict';
import {bindMapTouchLifecycle} from '../src/mapTouchLifecycle.mjs';
class Pointer extends Event{constructor(type,props={}){super(type,{bubbles:true,cancelable:true});const {bubbles,cancelable,...fields}=props;Object.assign(this,fields);}}
globalThis.PointerEvent=Pointer;
const {default:Handler}=await import('@cesium/engine/Source/Core/ScreenSpaceEventHandler.js');
const {default:Type}=await import('@cesium/engine/Source/Core/ScreenSpaceEventType.js');
function fixture(repair=true){
 const win=new EventTarget(),doc=new EventTarget(),canvas=new EventTarget();win.PointerEvent=Pointer;doc.defaultView=win;canvas.ownerDocument=doc;
 canvas.setPointerCapture=()=>{};canvas.getBoundingClientRect=()=>({left:0,top:0});globalThis.document=doc;
 const handler=new Handler(canvas),moves=[];let starts=0,ends=0,renders=0;
 handler.setInputAction(()=>starts++,Type.PINCH_START);handler.setInputAction(()=>ends++,Type.PINCH_END);
 handler.setInputAction(event=>moves.push(event.distance.endPosition.y-event.distance.startPosition.y),Type.PINCH_MOVE);
 const dispose=repair?bindMapTouchLifecycle(canvas,{requestRender:()=>renders++}):()=>{};
 function pointer(type,id,x){const e=new Pointer(type,{pointerId:id,pointerType:'touch',clientX:x,clientY:200});canvas.dispatchEvent(e);if(type==='pointerup'||type==='pointercancel')win.dispatchEvent(new Pointer(type,{pointerId:id,pointerType:'touch'}));}
 function gesture(base,delta,finish='normal'){
  pointer('pointerdown',base,100);pointer('pointerdown',base+1,200);
  pointer('pointermove',base,100-delta);pointer('pointermove',base+1,200+delta);
  if(finish==='normal'){pointer('pointerup',base,100-delta);pointer('pointerup',base+1,200+delta);}
  else if(finish==='lost'){pointer('lostpointercapture',base,100-delta);pointer('lostpointercapture',base+1,200+delta);}
  else if(finish==='touchend'){const event=new Event('touchend');event.touches=[];win.dispatchEvent(event);}
  else if(finish==='blur')win.dispatchEvent(new Event('blur'));
  else if(finish==='hidden'){doc.hidden=true;doc.dispatchEvent(new Event('visibilitychange'));doc.hidden=false;}
 }
 return {gesture,pointer,win,doc,moves,get starts(){return starts;},get ends(){return ends;},get renders(){return renders;},close(){dispose();handler.destroy();}};
}
test('installed Cesium loses subsequent pinch after missing pointer ends; lost capture repair restores both directions',()=>{
 const broken=fixture(false);try{broken.gesture(1,20,'lost');const count=broken.moves.length;broken.gesture(3,20);assert.equal(broken.moves.length,count,'stale touches reproduce the second-pinch failure');}finally{broken.close();}
 for(const finish of ['normal','lost','touchend','blur','hidden']){
  const f=fixture();try{
   for(const [i,delta] of [20,20,-20,-20,20].entries()){
    const count=f.moves.length;f.gesture(i*2+1,delta,finish);
    assert.ok(f.moves.length>count,`${finish}: gesture ${i+1} must move`);
    assert.ok(f.moves.slice(count).every(value=>Math.sign(value)===Math.sign(delta)));
   }
   assert.equal(f.starts,5);assert.equal(f.ends,5);assert.ok(f.renders>0);
  }finally{f.close();}
 }
});
test('lost capture after a normal release does not emit a second pinch end; cancellation and pointer reuse remain usable',()=>{
 const f=fixture();try{
  f.gesture(1,20);const ends=f.ends;f.pointer('lostpointercapture',1,80);f.pointer('lostpointercapture',2,220);assert.equal(f.ends,ends);
  f.pointer('pointerdown',1,100);f.pointer('pointerdown',2,200);f.pointer('pointercancel',1,100);f.pointer('pointercancel',2,200);
  const count=f.moves.length;f.gesture(1,-20);assert.ok(f.moves.length>count);assert.equal(f.starts,f.ends);
 }finally{f.close();}
});
test('mouse input and browsers without PointerEvent are left untouched',()=>{
 const f=fixture();try{const ends=f.ends;f.win.dispatchEvent(new Pointer('pointerup',{pointerId:90,pointerType:'mouse'}));assert.equal(f.ends,ends);}finally{f.close();}
 assert.doesNotThrow(()=>bindMapTouchLifecycle({ownerDocument:{defaultView:{}}})());
});
