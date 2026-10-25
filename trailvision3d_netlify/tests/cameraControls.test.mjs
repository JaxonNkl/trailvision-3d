import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {tuneCameraControls,createCameraViewBlend,stepCameraViewBlend} from '../src/cameraControls.mjs';

test('camera input tuning limits zoom/drag impulse and preserves native gesture bindings and collisions',()=>{
 const controller={zoomEventTypes:['wheel','pinch'],tiltEventTypes:['pinch'],enableCollisionDetection:true};
 const bindings=controller.zoomEventTypes;
 for(const mobile of [false,true]){
  tuneCameraControls(controller,{mobile});assert.ok(controller.zoomFactor<5);assert.ok(controller.maximumMovementRatio<.1);
  assert.ok(controller.inertiaZoom>0&&controller.inertiaZoom<.8);assert.ok(controller.inertiaSpin<.9);
  assert.equal(controller.zoomEventTypes,bindings);assert.equal(controller.enableCollisionDetection,true);
 }
 tuneCameraControls(controller,{reducedMotion:true});assert.equal(controller.inertiaZoom,0);assert.equal(controller.inertiaSpin,0);assert.equal(controller.inertiaTranslate,0);
});
test('drone/hiker view blending reaches the exact view in bounded time without overshooting at 30/60/120 Hz',()=>{
 for(const fps of [30,60,120])for(const [start,end] of [[430,32],[32,430]]){
  const blend=createCameraViewBlend(-.6,start,35);let last=start,state;
  for(let i=0;i<Math.ceil(.45*fps)+1;i++){
   state=stepCameraViewBlend(blend,1/fps,-.14,end,2.3);
   assert.ok(state.range>=Math.min(start,end)-1e-10&&state.range<=Math.max(start,end)+1e-10);
   assert.ok(end<start?state.range<=last:state.range>=last);last=state.range;
  }
  assert.equal(state.done,true);assert.equal(state.range,end);assert.equal(state.height,2.3);
 }
});
const source=readFileSync(new URL('../src/atlasUi.ts',import.meta.url),'utf8');
function mobileReveal(isMobile){
 const events=[],handlers=new Map(),focus=[];
 const elements=new Map();const el=id=>{if(!elements.has(id))elements.set(id,{addEventListener(_,fn){handlers.set(id,fn);},focus(options){focus.push({id,options});}});return elements.get(id);};
 const context=vm.createContext({matchMedia:()=>({matches:isMobile}),el,sheet:open=>events.push(open)});
 const code=source.slice(source.indexOf('function revealCameraView()'),source.indexOf(" el('map-layers').onclick"));
 vm.runInContext(ts.transpileModule(code,{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText,context);
 return {events,handlers,focus};
}
test('every mobile camera preset hides the sheet and moves focus to the visible map toggle; desktop stays open',()=>{
 for(const mobile of [true,false]){
  const f=mobileReveal(mobile);assert.deepEqual([...f.handlers.keys()],['drone','hiker','overview','freecam','follow']);
  for(const action of f.handlers.values())action();
  assert.equal(f.events.length,mobile?5:0);assert.ok(f.events.every(open=>open===false));
  assert.equal(f.focus.length,mobile?5:0);assert.ok(f.focus.every(item=>item.id==='panel-toggle'&&item.options.preventScroll));
 }
});

test('reselecting an active follow view does not restart motion; switching modes schedules a bounded blend',()=>{
 const main=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8');
 const code=main.slice(main.indexOf('for (const m of ["drone", "hiker", "overview"] as const)'),main.indexOf('let lastUi = 0;'));
 const buttons=Object.fromEntries(['drone','hiker','overview'].map(id=>[id,{classList:{toggle(){}}}]));
 const context=vm.createContext({el:id=>buttons[id],viewer:{camera:{cancelFlight(){}}},createCameraViewBlend,matchMedia:()=>({matches:false})});
 vm.runInContext(`let mode='drone',freeCamera=false,cinematic=true,cameraPitch=-.5,cameraRange=430,cameraTargetHeight=35,cameraViewBlend,clears=0,schedules=0;function clearCameraSmoothing(){clears++;cameraViewBlend=undefined;}function refreshCameraButtons(){}function update(){}function schedulePlayback(){schedules++;}function selectOverviewCamera(){mode='overview';}`+ts.transpileModule(code,{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText,context);
 buttons.drone.onclick();assert.equal(vm.runInContext('schedules',context),0);
 buttons.hiker.onclick();assert.equal(vm.runInContext('mode',context),'hiker');assert.equal(vm.runInContext('cameraViewBlend.duration',context),.45);assert.equal(vm.runInContext('schedules',context),1);
 buttons.hiker.onclick();assert.equal(vm.runInContext('schedules',context),1);assert.equal(vm.runInContext('clears',context),0);
});
