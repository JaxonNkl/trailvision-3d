import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import * as Cesium from 'cesium';
import {playbackViewport,cameraPlaneOffset,PLAYBACK_INK} from '../src/playbackView.mjs';
test('tracking anchor remains above the phone card and clear of desktop panel',()=>{
 for(const [width,height,mobile,panelRight,toolsBottom] of [[390,844,true,382,160],[375,667,true,367,160],[1280,800,false,412,148],[844,390,false,366,148]]){
  const f=playbackViewport({width,height,mobile,panelRight,toolsBottom});
  assert.ok(f.x>=(mobile?16:panelRight));assert.ok(f.y>toolsBottom);
  assert.ok(f.y<height-(mobile?160:24));assert.ok(f.fit>=1);
  const offset=cameraPlaneOffset(f,430,Math.PI/3),mpp=2*430*Math.tan(Math.PI/6)/height;
  assert.ok(Math.abs(width/2-offset.right/mpp-f.x)<1e-9);
  assert.ok(Math.abs(height/2+offset.up/mpp-f.y)<1e-9);
 }
});
test('phone framing does not jump when its panel changes between expanded and collapsed',()=>{
 const open=playbackViewport({width:390,height:844,mobile:true,panelRight:382,toolsBottom:160});
 const closed=playbackViewport({width:390,height:844,mobile:true,panelRight:0,toolsBottom:160});
 assert.deepEqual(open,closed);
});
test('overview offset keeps the original route centre at the requested screen point',()=>{
 const frame=playbackViewport({width:1280,height:800,panelRight:412,toolsBottom:148});
 const pitch=-65*Math.PI/180,range=5000*frame.fit,offset=cameraPlaneOffset(frame,range,Math.PI/3);
 const up=new Cesium.Cartesian3(0,-Math.sin(pitch),Math.cos(pitch));
 const forward=new Cesium.Cartesian3(0,Math.cos(pitch),Math.sin(pitch));
 const shift=new Cesium.Cartesian3(offset.right,up.y*offset.up,up.z*offset.up);
 const pos=Cesium.Cartesian3.subtract(shift,Cesium.Cartesian3.multiplyByScalar(forward,range,new Cesium.Cartesian3()),new Cesium.Cartesian3());
 const towards=Cesium.Cartesian3.negate(pos,new Cesium.Cartesian3());
 const depth=Cesium.Cartesian3.dot(towards,forward),mpp=2*depth*Math.tan(Math.PI/6)/frame.height;
 assert.ok(Math.abs(frame.width/2+towards.x/mpp-frame.x)<1e-6);
 assert.ok(Math.abs(frame.height/2-Cesium.Cartesian3.dot(towards,up)/mpp-frame.y)<1e-6);
});
test('route contrast uses one outlined ground primitive and retains slope colouring',()=>{
 const source=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8');
 const fn=source.slice(source.indexOf('function drawRoute()'),source.indexOf('el("showslope").addEventListener'));
 const added=[];let slope=false;
 const context=vm.createContext({Cesium,PLAYBACK_INK,viewer:{entities:{add:e=>{added.push(e);return e;},remove(){}}},el:()=>({checked:slope})});
 vm.runInContext('let routeSegments=[],activeRoute="gpx",workspaceMode="playback",routeElevationAvailable=true,pts=[[15,50,100],[15.001,50,110]],distances=[0,100];'+ts.transpileModule(fn,{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText,context);
 vm.runInContext('drawRoute()',context);assert.equal(added.length,1);
 assert.equal(added[0].polyline.clampToGround,true);assert.equal(added[0].polyline.width,9);
 const material=added[0].polyline.material.getValue(Cesium.JulianDate.now());
 assert.equal(material.outlineWidth,3);assert.ok(material.outlineColor.red<.1);assert.ok(material.color.green>.9);
 slope=true;vm.runInContext('drawRoute()',context);assert.equal(added.length,2);
 const slopeMaterial=added[1].polyline.material.getValue(Cesium.JulianDate.now());assert.ok(slopeMaterial.color.red>.9);
});

test('production tracking applies cached screen framing after looking at the walker',()=>{
 const source=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8');
 const fn=source.slice(source.indexOf('function framePlaybackPoint('),source.indexOf('function focusOnWalker('));
 const moves=[],frame=playbackViewport({width:390,height:844,mobile:true,toolsBottom:160});
 const context=vm.createContext({Cesium,cameraPlaneOffset,playbackScreen:()=>frame,viewer:{camera:{frustum:{fovy:Math.PI/3},moveRight:v=>moves.push(['right',v]),moveUp:v=>moves.push(['up',v])}}});
 vm.runInContext(ts.transpileModule(fn+'framePlaybackPoint(430);',{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText,context);
 const expected=cameraPlaneOffset(frame,430,Math.PI/3);
 assert.deepEqual(moves,[['right',expected.right],['up',expected.up]]);
});
test('production overview flies once to a padded sphere and retains route geometry',()=>{
 const source=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8');
 const fn=source.slice(source.indexOf('function showOverview('),source.indexOf('function selectOverviewCamera('));
 const flights=[],points=[[15,50,100],[15.1,50.1,1000]],frame=playbackViewport({width:1280,height:800,panelRight:412,toolsBottom:148});
 const original=Cesium.BoundingSphere.fromPoints(points.map(p=>Cesium.Cartesian3.fromDegrees(...p)));
 const context=vm.createContext({Cesium,playbackScreen:()=>frame,cameraPlaneOffset,clearCameraSmoothing(){},activeRoute:'plan',pts:points,terrainReady:true,routeElevationAvailable:true,viewer:{camera:{frustum:{fovy:Math.PI/3},lookAtTransform(){},flyToBoundingSphere:(sphere,options)=>flights.push({sphere,options})}}});
 vm.runInContext(ts.transpileModule(fn+'showOverview(1.1);',{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText,context);
 assert.equal(flights.length,1);assert.equal(flights[0].options.duration,1.1);
 assert.equal(flights[0].sphere.radius,original.radius);
 assert.ok(Math.abs(flights[0].options.offset.range-original.radius*2.8*frame.fit)<1e-6);
 assert.ok(Cesium.Cartesian3.distance(flights[0].sphere.center,original.center)>100);
 assert.deepEqual(points,[[15,50,100],[15.1,50.1,1000]]);
});
