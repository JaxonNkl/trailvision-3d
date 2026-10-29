import test from 'node:test';import assert from 'node:assert/strict';import * as Cesium from 'cesium';import vm from 'node:vm';import ts from 'typescript';import {readFileSync} from 'node:fs';
import {routeViewport,routeCameraFrame} from '../src/routeFraming.mjs';
function assertVisible(positions,frame,camera,fovy){
 const original=Cesium.BoundingSphere.fromPoints(positions),inverse=Cesium.Matrix4.inverseTransformation(Cesium.Transforms.eastNorthUpToFixedFrame(original.center),new Cesium.Matrix4());
 const target=Cesium.Matrix4.multiplyByPoint(inverse,camera.sphere.center,new Cesium.Cartesian3()),pitch=camera.offset.pitch;
 const forward=new Cesium.Cartesian3(0,Math.cos(pitch),Math.sin(pitch)),up=new Cesium.Cartesian3(0,-Math.sin(pitch),Math.cos(pitch));
 const eye=Cesium.Cartesian3.subtract(target,Cesium.Cartesian3.multiplyByScalar(forward,camera.offset.range,new Cesium.Cartesian3()),new Cesium.Cartesian3());
 for(const position of positions){const local=Cesium.Matrix4.multiplyByPoint(inverse,position,new Cesium.Cartesian3()),delta=Cesium.Cartesian3.subtract(local,eye,new Cesium.Cartesian3()),depth=Cesium.Cartesian3.dot(delta,forward);assert.ok(depth>0);
 const scale=frame.height/(2*Math.tan(fovy/2)*depth),x=frame.width/2+delta.x*scale,y=frame.height/2-Cesium.Cartesian3.dot(delta,up)*scale;
 assert.ok(x>=frame.left&&x<=frame.right,`x ${x} outside ${frame.left}..${frame.right}`);assert.ok(y>=frame.top&&y<=frame.bottom,`y ${y} outside ${frame.top}..${frame.bottom}`);
 }
}
test('complete routes fit the actual unoccluded phone and desktop rectangle in all directions',()=>{
 const frames=[{width:390,height:844,mobile:true,panel:{top:520,bottom:816,right:382},toolsBottom:168},{width:375,height:667,mobile:true,panel:{top:350,bottom:639,right:367},toolsBottom:168},{width:1440,height:900,panel:{top:104,bottom:872,right:412},toolsBottom:148},{width:667,height:375,mobile:true,toolsBottom:168}];
 for(const input of frames)for(const [lon,lat,alt]of [[15.7,50.7,1400],[20,49.2,2300],[8,46.6,2800],[9.9,46.5,3500]])for(const angle of [0,Math.PI/4,Math.PI/2]){
  const frame=routeViewport(input),positions=Array.from({length:80},(_,i)=>{const a=i/79*2*Math.PI,east=14000*Math.cos(a),north=1500*Math.sin(a);return Cesium.Cartesian3.fromDegrees(lon+(east*Math.cos(angle)-north*Math.sin(angle))/75000,lat+(east*Math.sin(angle)+north*Math.cos(angle))/111000,alt+700*Math.sin(a));});
  const fovy=Math.PI/3,camera=routeCameraFrame(positions,frame,{fovy,minRange:1200});assertVisible(positions,frame,camera,fovy);
 }
});
test('production planner fit uses source heights, current panels and clears a short landscape screen',()=>{
 const source=readFileSync(new URL('../src/planner.ts',import.meta.url),'utf8'),fn=source.slice(source.indexOf('  function fit(){'),source.indexOf('\n  profileUi=',source.indexOf('  function fit(){')));
 for(const short of [false,true]){
  const width=short?667:390,height=short?375:844,coords=[[8.03,46.62,1050],[8.05,46.66,2200],[8.03,46.62,1050]],flights=[];let hidden=false,cleared=0;
  const bounds=()=>hidden?{width:0,height:0,top:0,right:0,bottom:0}:{width:width-16,height:300,top:short?178:520,right:width-8,bottom:height-28};
  const viewer={canvas:{getBoundingClientRect:()=>({width,height,top:0,left:0})},scene:{globe:{getHeight:()=>0}},camera:{cancelFlight(){},lookAtTransform(){},frustum:{fovy:Math.PI/3},flyToBoundingSphere:(sphere,options)=>flights.push({sphere,offset:options.offset})}};
  const context={Cesium,routeViewport,routeCameraFrame,Number,Math,document:{getElementById:()=>undefined,querySelector:s=>({getBoundingClientRect:s==='.panel'?bounds:()=>({bottom:s==='.map-tools'?168:112})})},matchMedia:()=>({matches:true}),options:{viewer:()=>viewer,terrain:()=>true,pause(){},fitSpace(){cleared++;hidden=true;}},result:{points:coords,hasElevation:true},points:[],pendingEnd:undefined};
  vm.runInNewContext(ts.transpileModule(fn+'fit();',{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText,context);
  assert.equal(flights.length,1);assert.equal(cleared,short?1:0);
  const frame=routeViewport({width,height,mobile:true,panel:hidden?undefined:bounds(),toolsBottom:168,headerBottom:112});
  assertVisible(coords.map(p=>Cesium.Cartesian3.fromDegrees(...p)),frame,flights[0],Math.PI/3);
 }
});
