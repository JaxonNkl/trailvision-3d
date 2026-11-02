import {createMapStartup} from '../src/mapStartup.mjs';
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync}from'node:fs';import vm from'node:vm';import ts from'typescript';import * as Cesium from'cesium';
import {routeMetrics,METRICS_MODEL}from'../site/routeMetrics.mjs';import {walkingEstimate}from'../src/walkingTime.mjs';import {sitePages}from'../site/render.mjs';import {PUBLIC_TRIPS}from'../site/catalog.mjs';import {createRouteOpening}from'../src/routeOpening.mjs';import {createPreviewLaunch,trackingFlight}from'../src/previewLaunch.mjs';import {playbackViewport}from'../src/playbackView.mjs';import {cameraLookAhead}from'../src/cameraMotion.mjs';
const data=JSON.parse(readFileSync(new URL('../site/routes.json',import.meta.url)));
test('all public trip metrics use known graph heights and the shared standard walking estimate',()=>{
 for(const trip of PUBLIC_TRIPS){const r=data.routes[trip.id];assert.equal(r.metricsModel,METRICS_MODEL);assert.ok(r.up>=0&&r.down>=0&&r.walkingMinutes>0,trip.id);assert.ok(Math.abs(walkingEstimate(r).minutes-r.walkingMinutes)<.2,trip.id);}
 const first=data.routes['swiss-first-faulhorn-loop'];assert.equal(first.up,583);assert.equal(Math.round(first.walkingMinutes),264);
 const unknown=routeMetrics({points:[[15,50],[15.1,50.1]],distance:1000,hasElevation:false});assert.equal(unknown.up,null);assert.equal(unknown.walkingMinutes,null);
});
test('cards show honest comparable metrics in all languages, without loading the map',()=>{
 const pages=sitePages();for(const [prefix,label,note]of [['','Marsz · ok.','Tempo standardowe · bez przerw'],['/en','Walk · approx.','Standard pace · no breaks'],['/de','Gehzeit · ca.','Standardtempo · ohne Pausen']]){
  for(const path of ['/', '/trasy/','/swiss-oberland/']){const html=pages.get(prefix+path);assert.ok(html.includes(label));assert.ok(html.includes(note));assert.doesNotMatch(html,/>Sprawdź w planerze</);assert.ok(Buffer.byteLength(html)<100000);}
 }
});
test('first map reveal waits for a prepared route but stays usable after a bounded deadline',()=>{
 let now=0;const gate=createRouteOpening({pending:true,now:()=>now});assert.equal(gate.canReveal(),false);now=17999;assert.equal(gate.canReveal(),false);now=18000;assert.equal(gate.canReveal(),true);assert.equal(gate.pending,true);gate.settle();assert.equal(gate.pending,false);
 const immediate=createRouteOpening({now:()=>0});assert.equal(immediate.canReveal(),true);
 const complete=createRouteOpening({pending:true,now:()=>0});complete.settle();assert.equal(complete.canReveal(),true);
});
test('cancelled and superseded preview launches cannot restart playback',()=>{
 const state=createPreviewLaunch(),a=state.begin();assert.equal(state.pending,true);state.cancel(a);assert.equal(state.finish(a),false);const b=state.begin(),c=state.begin();assert.equal(state.finish(b),false);assert.equal(state.finish(c),true);assert.equal(state.finish(c),false);assert.equal(state.pending,false);
});
function launchFixture(){
 const source=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8'),fn=source.slice(source.indexOf('function beginTrackingPreview('),source.indexOf('function selectPlaybackRoute('));const elements=new Map();
 const context={Cesium,document:{dispatchEvent(){}},Event,createPreviewLaunch,trackingFlight,cameraLookAhead,playbackScreen:()=>playbackViewport({width:390,height:844,mobile:true,toolsBottom:168}),Math,rad:Math.PI/180,terrainReady:true,routeElevationAvailable:true,routeHeightsEllipsoidal:true,cinematic:true,matchMedia:()=>({matches:false}),total:10000,playbackSpeed:2,BASE_DURATION_SECONDS:300,el:id=>{if(!elements.has(id))elements.set(id,{});return elements.get(id);},clearCameraSmoothing(){},refreshCameraButtons(){},update(){},schedulePlayback(){},sample:()=>[8.03,46.6,2000],previewLaunch:createPreviewLaunch()};
 const flights=[];context.viewer={scene:{globe:{getHeight:()=>2000}},camera:{cancelFlight(){},lookAtTransform(){},frustum:{fovy:Math.PI/3},flyToBoundingSphere:(sphere,options)=>flights.push(options)}};
 const scope=vm.createContext(context);vm.runInContext('let activeRoute="plan",pts=[[8.03,46.6,2000]],playing=false,fraction=0,mode="overview",freeCamera=false;'+ts.transpileModule(fn,{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText,scope);
 return {scope,flights,run:s=>vm.runInContext(s,scope)};
}
test('production preview holds route progress during fly-in and starts only on completion',()=>{
 const f=launchFixture();f.run('beginTrackingPreview("drone",true)');assert.equal(f.run('playing'),false);assert.equal(f.run('mode'),'overview');assert.equal(f.run('fraction'),0);assert.equal(f.flights[0].duration,.85);f.flights[0].complete();assert.equal(f.run('playing'),true);assert.equal(f.run('mode'),'drone');
 const cancelled=launchFixture();cancelled.run('beginTrackingPreview("drone",true)');cancelled.flights[0].cancel();cancelled.flights[0].complete();assert.equal(cancelled.run('playing'),false);
 const paused=launchFixture();paused.run('beginTrackingPreview("hiker",false)');paused.flights[0].complete();assert.equal(paused.run('playing'),false);assert.equal(paused.run('mode'),'hiker');
});

test('the mobile layout resize cannot interrupt an in-flight preview launch',()=>{
 const source=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8'),line=source.split('\n').find(s=>s.startsWith('window.addEventListener("resize"'));
 let handler,calls=0;const state=createPreviewLaunch();state.begin();
 const context={window:{addEventListener:(_,fn)=>handler=fn},previewLaunch:state,activeRoute:'plan',freeCamera:false,mode:'overview',viewer:{scene:{requestRender(){}}},profile(){},refreshPlaces(){},showOverview(){calls++;},focusOnWalker(){}};
 vm.runInNewContext(ts.transpileModule('let playbackViewportCache;'+line,{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText,context);handler();assert.equal(calls,0);state.cancel();handler();assert.equal(calls,1);
});
test('compact playback controls recognise pause after PL, EN and DE decoration',()=>{
 const source=readFileSync(new URL('../src/atlasUi.ts',import.meta.url),'utf8'),line=source.split('\n').find(s=>s.includes('const playLabelShowsPause='));
 for(const pause of ['Pauza','Pause'])for(const text of ['Ⅱ '+pause,pause]){
  const scope=vm.createContext({el:()=>({textContent:text}),t:()=>pause});vm.runInContext(line+';result=playLabelShowsPause();',scope);assert.equal(scope.result,true);
 }
});


test('route preparation precedes the quiet tile period for the first visible camera frame',()=>{
 let time=0;const opening=createRouteOpening({pending:true,now:()=>time}),map=createMapStartup({now:()=>time});
 const ready=tiles=>opening.canReveal()&&map.update({resourcesSettled:true,tilesLoaded:tiles});
 time=4000;assert.equal(ready(true),false);opening.settle();assert.equal(ready(false),false);
 time=4100;assert.equal(ready(true),false);time=4549;assert.equal(ready(true),false);time=4550;assert.equal(ready(true),true);
});

 test('pause in whole-route view keeps the selected camera and resume launches tracking',()=>{
 const source=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8'),handler=source.slice(source.indexOf('el("play").onclick ='),source.indexOf('el("reset").onclick ='));
 const button={},launches=[];const scope=vm.createContext({el:()=>button,viewer:{camera:{cancelFlight(){}}},activeRoute:'plan',previewLaunch:createPreviewLaunch(),playing:true,mode:'overview',freeCamera:false,fraction:.25,clearCameraSmoothing(){},refreshCameraButtons(){},schedulePlayback(){},beginTrackingPreview:(...args)=>launches.push(args)});
 vm.runInContext(handler,scope);button.onclick();assert.equal(scope.playing,false);assert.equal(scope.mode,'overview');assert.equal(launches.length,0);assert.equal(scope.fraction,.25);button.onclick();assert.deepEqual(launches,[['drone',true]]);
 });
