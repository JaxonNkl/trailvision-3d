import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {createPlaybackProfile} from '../src/playbackProfile.mjs';
function context(){return {lines:0,draws:0,scale(){},setTransform(){},clearRect(){},drawImage(){this.draws++;},beginPath(){},lineTo(){this.lines++;},moveTo(){},arc(){},stroke(){},fill(){},fillText(){}};}
test('playback cursor reuses the rasterised profile instead of revisiting every point',()=>{
 const c=context(),bases=[],canvas={clientWidth:300,width:0,height:0,getContext:()=>c};
 const profile=createPlaybackProfile(canvas,{pixelRatio:()=>1,createCanvas:()=>{const ctx=context();bases.push(ctx);return {getContext:()=>ctx};}});
 const points=Array.from({length:5001},(_,i)=>[15,50,100+i*.1]),distances=points.map((_,i)=>i*2);
 const state={points,distances,total:10000,active:true,elevated:true,fraction:0,point:points[0]};
 for(let i=0;i<100;i++)profile.render({...state,fraction:i/100,point:points[i]});
 assert.equal(bases.length,1);assert.equal(bases[0].lines,5000);assert.equal(c.draws,100);
});
test('new geometry, resize, pixel ratio and missing height invalidate the cached profile',()=>{
 let ratio=1;const bases=[],c=context(),canvas={clientWidth:300,getContext:()=>c};
 const profile=createPlaybackProfile(canvas,{pixelRatio:()=>ratio,createCanvas:()=>{const ctx=context();bases.push(ctx);return {getContext:()=>ctx};}});
 let state={points:[[15,50,100],[15.001,50,120]],distances:[0,100],total:100,active:true,elevated:true,fraction:0,point:[15,50,100]};
 profile.render(state);state={...state,points:state.points.map(p=>[...p])};profile.render(state);
 canvas.clientWidth=400;profile.render(state);ratio=2;profile.render(state);profile.render({...state,elevated:false});
 assert.equal(bases.length,5);assert.equal(canvas.width,800);assert.equal(canvas.height,220);assert.equal(bases.at(-1).lines,0);
});
const source=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8');
function loop(){
 const queue=new Map();let next=0,draws=0;
 const context=vm.createContext({performance:{now:()=>100},requestAnimationFrame:fn=>{queue.set(++next,fn);return next;},viewer:{scene:{requestRender(){draws++;}}},Cesium:{},sample:()=>[15,50,100],setEntityPosition(){},focusOnWalker(){},update(){},refreshCameraReturn(){context.returnRefreshes++;},returnRefreshes:0,el:()=>({textContent:''})});
 const code=source.slice(source.indexOf('let lastUi = 0;'),source.indexOf('window.addEventListener("resize",'));
 vm.runInContext('let cameraViewBlend;let last=0,playing=false,activeRoute="gpx",fraction=0,playbackSpeed=1,BASE_DURATION_SECONDS=1800,walker=undefined,freeCamera=true,mode="overview";'+ts.transpileModule(code,{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText,context);
 return {queue,run:code=>vm.runInContext(code,context),step:now=>{const [id,fn]=queue.entries().next().value;queue.delete(id);fn(now);},draws:()=>draws};
}
test('paused playback has no animation loop, resume schedules one loop, pause stops it',()=>{
 const f=loop();f.run('schedulePlayback()');assert.equal(f.queue.size,0);
 f.run('playing=true;schedulePlayback();schedulePlayback()');assert.equal(f.queue.size,1);
 f.step(116);assert.equal(f.queue.size,1);assert.equal(f.draws(),1);
 f.run('playing=false');f.step(132);assert.equal(f.queue.size,0);
 f.run('playing=true;schedulePlayback()');assert.equal(f.queue.size,1);
});
test('reaching route end stops animation without an idle frame loop',()=>{
 const f=loop();f.run('fraction=.99999;playing=true;schedulePlayback()');f.step(200);
 assert.equal(f.run('fraction'),1);assert.equal(f.run('playing'),false);assert.equal(f.queue.size,0);
 assert.equal(f.run('returnRefreshes'),1,'the way back to the hiker is hidden once the route has ended');
});
test('main map requests rendering on demand and preparing a batch keeps its readiness advancing',()=>{
 assert.match(source,/requestRenderMode:true/);assert.match(source,/maximumRenderTimeChange:Infinity/);
 assert.doesNotMatch(source,/\nrequestAnimationFrame\(frame\);/);
 const renderer=readFileSync(new URL('../src/trailRenderer.ts',import.meta.url),'utf8');
 assert.match(renderer,/if\(primitive.ready\).*else scene.requestRender\(\)/);
});

test('a paused view change renders only until its transition completes without moving route progress',()=>{
 const f=loop();f.run("playing=false;fraction=.3;freeCamera=false;mode='drone';cameraViewBlend={};focusOnWalker=()=>{cameraViewBlend=undefined;};schedulePlayback()");
 assert.equal(f.queue.size,1);f.step(116);assert.equal(f.run('fraction'),.3);assert.equal(f.queue.size,0);assert.equal(f.draws(),1);
});
