import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
import ts from 'typescript';
import {createGpxPreviewDraft} from '../src/playbackSaveState.mjs';
// Exercise production handlers with a small DOM/Cesium adapter; this is not a browser test.
const main=fs.readFileSync(new URL('../src/main.ts',import.meta.url),'utf8');
const planner=fs.readFileSync(new URL('../src/planner.ts',import.meta.url),'utf8');
function fixture(){
 const elements=new Map();const el=id=>{if(!elements.has(id))elements.set(id,{textContent:'',value:'',disabled:false,attributes:{},setAttribute(name,value){this.attributes[name]=value;},removeAttribute(name){delete this.attributes[name];},getAttribute(name){return this.attributes[name]??null;},click(){this.clicked=true;}});return elements.get(id);};
 const context=vm.createContext({isSwiss:false,routeHeightsEllipsoidal:true,el,createGpxPreviewDraft,Cesium:{Cartesian3:{fromDegrees:(...p)=>p},ConstantProperty:class{constructor(value){this.value=value;}setValue(value){this.value=value;}},ConstantPositionProperty:class{constructor(value){this.value=value;}setValue(value){this.value=value;}},Matrix4:{IDENTITY:[]}}});
 const handlers=main.slice(main.indexOf('function selectPlaybackRoute('),main.indexOf('let atlasUi: ReturnType'));
 const play=planner.slice(planner.indexOf('  function play() {'),planner.indexOf('  el("plan-use").onclick = play;'));
 vm.runInContext(ts.transpileModule(`
 let activeRoute="gpx", importedGpx={points:[[1,2,3],[2,3,4]],elevation:true,name:"GPX",summary:"GPX"}, importRevision=0;
 let pts=importedGpx.points, routeElevationAvailable=true,playing=false,fraction=0,mode="overview",freeCamera=false,distances=[],total=100;
 let draws=0,updates=0,hidden=0,workspaceMode="plan";
 const viewer={camera:{cancelFlight(){},lookAtTransform(){}}};
 const startMarker={},finishMarker={},walker={};
 const previewLaunch={pending:false};function beginTrackingPreview(){mode="drone";playing=true;}function schedulePlayback(){}function drawRoute(){draws++;}function recomputeDistances(){}function clearCameraSmoothing(){}function refreshCameraButtons(){}function update(){updates++;}function showOverview(){}function releaseCamera(){}
 const atlasUi={setMode(mode){workspaceMode=mode;}};
 let result={points:[[15.7,50.7],[15.8,50.8]],hasElevation:false};
 const pointQueue={pending:0};let operation=0;function closeEditor(){}function clearProfileMarker(){}
 const mapSelection={stop(){}};function setPicking(){}function clearDrawing(){hidden++;}function status(){}
 const options={viewer:()=>viewer,activate:(points,elevation)=>selectPlaybackRoute(points,elevation,"plan","Zaplanowana trasa","Plan",true)};
 ${play}
 const previewDraft={ready:true,points:[]};let previewSavedDraft;
 const playbackSave={setDraft(draft){previewSavedDraft=draft;}};
 const playbackRestrictionsMount={hidden:true},playbackRestrictions={update(){},refresh:async()=>{}};
 const planner={play,hasPoints:()=>true,savedDraft:()=>previewDraft};
 ${handlers}
 `,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.None}}).outputText,context);
 return {context,el,run:code=>vm.runInContext(code,context)};
}
test('map plan replaces imported GPX in simulation and GPX remains selectable',()=>{
 const f=fixture();assert.equal(f.run('play()'),true);
 assert.equal(f.run('activeRoute'),'plan');assert.equal(f.run('pts[0][0]'),15.7);
 assert.equal(f.run('playing'),true);assert.equal(f.run('workspaceMode'),'playback');
 assert.equal(f.run('hidden'),1);
 assert.equal(f.run('previewSavedDraft===previewDraft'),true);
 f.el('use-gpx').onclick();assert.equal(f.run('previewSavedDraft.kind'),'gpx');assert.equal(f.run('previewSavedDraft.track.points[0][0]'),1);assert.equal(f.run('activeRoute'),'gpx');assert.equal(f.run('pts[0][0]'),1);
 assert.equal(f.el('route-kind').textContent,'TWOJA TRASA GPX');assert.equal(f.el('route-name').getAttribute('translate'),'no');
});
test('removing active GPX stops animation, clears points, disables playback and permits reimport',()=>{
 const f=fixture();f.run('playing=true');f.el('gpxfile').value='same.gpx';f.el('remove-gpx').onclick();
 assert.equal(f.run('activeRoute'),null);assert.equal(f.run('importedGpx'),undefined);assert.equal(f.run('pts.length'),0);
 assert.equal(f.run('playing'),false);assert.equal(f.el('play').disabled,true);assert.equal(f.el('use-gpx').disabled,true);
 assert.equal(f.el('gpxfile').value,'');assert.equal(f.run('importRevision'),1);
 assert.equal(f.run('play()'),true);assert.equal(f.run('activeRoute'),'plan');assert.equal(f.el('play').disabled,false);
});
test('deleting saved GPX preserves an active map plan and unavailable plan never falls back to GPX',()=>{
 const f=fixture();f.run('play()');f.el('remove-gpx').onclick();
 assert.equal(f.run('activeRoute'),'plan');assert.equal(f.run('pts[0][0]'),15.7);assert.equal(f.run('playing'),true);
 f.run('result=undefined');assert.equal(f.run('play()'),false);assert.equal(f.run('activeRoute'),'plan');
});
test('Polish file button opens native picker without displaying its localized label',()=>{
 const f=fixture();f.el('gpx-choose').onclick();assert.equal(f.el('gpxfile').clicked,true);
 assert.match(main, /id="gpxfile" type="file" hidden/);
 assert.match(main, /id="gpx-choose" type="button">Wybierz plik GPX/);
 assert.match(main, /id="osm-trails" type="checkbox" checked\//);
});

test('playback navigation from planning selects the plan and blocks stale GPX while plan is incomplete',()=>{
 const f=fixture();
 const callback=main.match(/beforePlayback:(\(\)=>\{.*?\}),pause:/)[1];
 f.run(`const beforePlayback=${callback}`);
 assert.equal(f.run('beforePlayback()'),true);assert.equal(f.run('activeRoute'),'plan');
 f.run('workspaceMode="plan";activeRoute="gpx";result=undefined');
 assert.equal(f.run('beforePlayback()'),true);assert.equal(f.run('workspaceMode'),'plan');
 f.run('workspaceMode="playback"');assert.equal(f.run('beforePlayback()'),false);
});

test('animation position updates retain the Cesium property wrapper',()=>{
 const f=fixture();f.run('setEntityPosition(walker,[1,2,3]);const property=walker.position;setEntityPosition(walker,[4,5,6]);');
 assert.equal(f.run('walker.position===property'),true);assert.equal(f.run('walker.position.value[0]'),4);
});
test('POI visibility updates retain a Property rather than assigning a raw boolean',()=>{
 const f=fixture();f.run('const graphic={};setGraphicVisibility(graphic,false);const show=graphic.show;setGraphicVisibility(graphic,true);');
 assert.equal(f.run('graphic.show===show'),true);assert.equal(f.run('graphic.show.value'),true);
});

