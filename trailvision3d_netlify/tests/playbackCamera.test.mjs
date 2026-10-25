import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {advanceCameraHeading,cameraLookAhead,cameraGroundHeight} from '../src/cameraMotion.mjs';
import {createCameraViewBlend,stepCameraViewBlend} from '../src/cameraControls.mjs';
import {Cartesian3,Cartographic,Math as CesiumMath,HeadingPitchRange} from 'cesium';
const source=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8');
const focus=source.slice(source.indexOf('function focusOnWalker('),source.indexOf('\nfunction update() {'));
function fixture({length=120000,rate=16,fps=60,smooth=10,terrain=true,elevated=true,ellipsoidal=true,ground=1100}={}){
 let terrainHeight=ground;const calls=[];
 const sample=f=>[15+f*.8,50.7+Math.sin(f*24)*.02,1200,40];
 const viewer={scene:{globe:{getHeight:()=>terrainHeight}},camera:{lookAt(target,offset){calls.push({target:Cartesian3.clone(target),heading:offset.heading,pitch:offset.pitch,range:offset.range});}}};
 const context=vm.createContext({framePlaybackPoint:()=>{},isSwiss:false,routeHeightsEllipsoidal:ellipsoidal,viewer,createCameraViewBlend,stepCameraViewBlend,advanceCameraHeading,cameraLookAhead,cameraGroundHeight,Cesium:{Cartesian3,Cartographic,Math:CesiumMath,HeadingPitchRange},sample,rad:Math.PI/180});
 vm.runInContext(`let playing=true,playbackSpeed=${rate},BASE_DURATION_SECONDS=300;let activeRoute='gpx',mode='drone',freeCamera=false,fraction=.1,total=${length},terrainReady=${terrain},routeElevationAvailable=${elevated},cinematic=true,smoothness=${smooth};let cameraHeadingVelocity=0,cameraViewBlend,cameraTargetHeight=35;let cameraTarget,cameraHeading,cameraPitch,cameraRange,cameraGround;`+ts.transpileModule(focus,{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText,context);
 return {calls,sample,run:code=>vm.runInContext(code,context),height:value=>{terrainHeight=value;},step(){vm.runInContext(`fraction=Math.min(1,fraction+${rate/300/fps});focusOnWalker(${1/fps});`,context);return sample(vm.runInContext('fraction',context));}};
}
test('camera target follows the current route point at every speed, smoothness and frame rate',()=>{
 for(const length of [5000,120000])for(const rate of [1,2,4,8,16])for(const fps of [30,60,120])for(const smooth of [1,7,10]){
  const f=fixture({length,rate,fps,smooth});
  for(let frame=0;frame<30;frame++){
   const p=f.step(),expected=Cartesian3.fromDegrees(p[0],p[1],1135),actual=f.calls.at(-1).target;
   assert.ok(Cartesian3.distance(actual,expected)<.000001,`${length} m, ×${rate}, ${fps} fps, smooth ${smooth}: camera lagged`);
  }
 }
});
test('position lock retains gradual heading changes and wraps angles by the shortest arc',()=>{
 const f=fixture();f.run('cameraTarget=Cesium.Cartesian3.fromDegrees(15,50.7,1135);cameraHeading=Math.PI-.01;cameraPitch=-.5;cameraRange=430;');
 const before=f.run('cameraHeading');f.step();const after=f.calls.at(-1).heading;assert.ok(Math.abs(after-before)<.15);assert.ok(Number.isFinite(after));assert.equal(f.calls.at(-1).range,430);
});
test('missing terrain tiles cannot leave the camera behind a moving point',()=>{
 const f=fixture({terrain:true,elevated:false,ground:undefined});f.height(undefined);
 const first=f.step(),second=f.step();assert.equal(f.calls.length,2);assert.notDeepEqual(first,second);assert.equal(f.calls.at(-1).range,8000);assert.equal(f.calls.at(-1).pitch,-Math.PI/4);assert.equal(f.run('routeElevationAvailable'),false);
 const expected=Cartesian3.fromDegrees(second[0],second[1],35);assert.ok(Cartesian3.distance(f.calls.at(-1).target,expected)<.000001);
 f.height(1400);const next=f.step();const actualHeight=Cartographic.fromCartesian(f.calls.at(-1).target).height;assert.ok(actualHeight>=1390&&actualHeight<=1435.001);assert.ok(f.calls.at(-1).range<8000);
});
test('GPX heights remain the camera fallback when terrain tiles have not arrived',()=>{
 const f=fixture();f.height(undefined);const p=f.step();assert.ok(Cartesian3.distance(f.calls.at(-1).target,Cartesian3.fromDegrees(p[0],p[1],1275))<.000001);assert.equal(f.calls.at(-1).range,430);
});
test('hiker mode follows without lag and free camera/overview remain under user control',()=>{
 const f=fixture();f.run("mode='hiker'");const p=f.step();assert.ok(Cartesian3.distance(f.calls.at(-1).target,Cartesian3.fromDegrees(p[0],p[1],1102.3))<.000001);assert.equal(f.calls.at(-1).range,32);
 for(const code of ["freeCamera=true","freeCamera=false;mode='overview'","mode='drone';activeRoute=null"]){const count=f.calls.length;f.run(code);f.step();assert.equal(f.calls.length,count);}
});

test('LN02 source heights are not used as ellipsoidal camera fallback while Swiss terrain is missing',()=>{
 const f=fixture({ground:undefined,elevated:true,ellipsoidal:false});f.height(undefined);f.step();assert.equal(f.calls.at(-1).range,8000);
 f.height(2000);f.step();assert.ok(f.calls.at(-1).range<8000);
});

test('direct mode bypasses smoothing while hiker terrain clearance remains immediate',()=>{
 const f=fixture();f.run("cinematic=false;sample=f=>[15+f,50,1100];cameraHeading=-2;cameraTarget=Cesium.Cartesian3.fromDegrees(15,50,1135);cameraPitch=-.5;cameraRange=430;");
 f.step();assert.ok(Math.abs(f.calls.at(-1).heading-Math.PI/2)<1e-9);assert.equal(f.run('cameraHeadingVelocity'),0);
 f.run("cinematic=true;mode='hiker'");f.height(1800);f.step();const p=f.run('sample(fraction)');assert.ok(Cartesian3.distance(f.calls.at(-1).target,Cartesian3.fromDegrees(p[0],p[1],1802.3))<1e-6);
});
test('drone terrain-LOD corrections are smoothed vertically without introducing horizontal lag',()=>{
 const f=fixture();f.step();f.height(1120);const p=f.step(),target=Cartographic.fromCartesian(f.calls.at(-1).target);
 assert.ok(target.height>1135&&target.height<1137);assert.ok(Math.abs(target.longitude*180/Math.PI-p[0])<1e-9);assert.ok(Math.abs(target.latitude*180/Math.PI-p[1])<1e-9);
});

test('switching camera view keeps the current route anchor and settles to the new offset',()=>{
 const f=fixture();f.step();f.run("cameraViewBlend=createCameraViewBlend(cameraPitch,cameraRange,cameraTargetHeight);mode='hiker'");
 f.step();assert.ok(f.calls.at(-1).range<430&&f.calls.at(-1).range>400);
 for(let i=0;i<40;i++)f.step();assert.equal(f.calls.at(-1).range,32);assert.equal(f.run('cameraViewBlend'),undefined);
});
