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
  tuneCameraControls(controller,{mobile});assert.ok(controller.zoomFactor>(mobile?2.5:3));assert.ok(controller.maximumMovementRatio<.1);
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

// Exercise the installed Cesium rate calculation, not a duplicate of app tuning.
// No WebGL is needed for this bounded input-to-distance part of handleZoom.
const cesiumSource=readFileSync(new URL('../node_modules/@cesium/engine/Source/Scene/ScreenSpaceCameraController.js',import.meta.url),'utf8');
const zoomStart=cesiumSource.indexOf('function handleZoom('),zoomEnd=cesiumSource.indexOf('  if (\n    object.enableCollisionDetection',zoomStart);
assert.ok(zoomStart>=0&&zoomEnd>zoomStart,'Installed Cesium zoom calculation changed; recheck compatibility');
const zoomContext=vm.createContext({defined:value=>value!==undefined&&value!==null,CesiumMath:{clamp:(value,min,max)=>Math.min(max,Math.max(min,value))}});
vm.runInContext(cesiumSource.slice(zoomStart,zoomEnd)+'return distance;}',zoomContext);
const nativeStep=(controls,height,delta,canvasHeight)=>{
 zoomContext.controls={...controls,minimumZoomDistance:1,maximumZoomDistance:Infinity,_minimumZoomRate:20,_maximumZoomRate:5906376272000,_scene:{canvas:{clientHeight:canvasHeight}}};zoomContext.height=height;zoomContext.delta=delta;
 return vm.runInContext('handleZoom(controls,{}, {startPosition:{y:0},endPosition:{y:delta}},controls.zoomFactor,height,1)',zoomContext);
};
test('native Cesium zoom travels further per small input while retaining proportional near-ground precision',()=>{
 for(const mobile of [false,true]){
  const before={zoomFactor:mobile?2.5:3,maximumMovementRatio:mobile?.06:.075},after={};tuneCameraControls(after,{mobile});
  for(const height of [20,2000,20000])for(const delta of [-8,8]){
   const oldStep=nativeStep(before,height,delta,900),newStep=nativeStep(after,height,delta,900);
   assert.equal(Math.sign(newStep),Math.sign(delta));assert.ok(Math.abs(newStep)>=Math.abs(oldStep)*(mobile?2.9:1.9));assert.ok(Math.abs(newStep)<=Math.abs(oldStep)*(mobile?3.1:2.1));
  }
  const fine=nativeStep(after,20,1,900),far=nativeStep(after,2000,1,900);assert.ok(Math.abs(fine)<.2,'One-pixel adjustment near the surface must remain small');assert.ok(far>fine*50);
  assert.ok(nativeStep(after,2000,10000,900)<2000*.5,'Large zoom-in impulse stays below half the target distance');
 }
 const desktop={},touch={};tuneCameraControls(desktop);tuneCameraControls(touch,{mobile:true});assert.ok(touch.inertiaZoom<desktop.inertiaZoom);assert.ok(desktop.inertiaZoom<.65);
});

test('mobile review increases pinch response without changing the accepted desktop behaviour',()=>{
 const desktop={},touch={};tuneCameraControls(desktop);tuneCameraControls(touch,{mobile:true});
 const acceptedDesktop={zoomFactor:6,maximumMovementRatio:.075},previousTouch={zoomFactor:4.5,maximumMovementRatio:.06};
 for(const height of [20,2000,20000])for(const delta of [-8,8]){
  assert.equal(nativeStep(desktop,height,delta,900),nativeStep(acceptedDesktop,height,delta,900));
  const ratio=Math.abs(nativeStep(touch,height,delta,844)/nativeStep(previousTouch,height,delta,844));assert.ok(ratio>1.6&&ratio<1.75);
 }
 assert.ok(touch.inertiaZoom<.35);assert.equal(desktop.inertiaZoom,.5);
});
