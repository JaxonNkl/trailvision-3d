import * as Cesium from 'cesium';
import {cameraPlaneOffset} from './playbackView.mjs';

// Bounds are CSS pixels, relative to the canvas. Leave room for endpoint labels.
export function routeViewport({width,height,mobile=false,panel,toolsBottom=0,headerBottom=0,padding=32}){
 const left=mobile?padding:Math.max(padding,panel?.right>0?panel.right+padding:padding);
 const right=width-padding,top=Math.max(padding,toolsBottom+padding,headerBottom+padding);
 const bottom=Math.min(height-padding,mobile&&panel?.bottom>0?panel.top-padding:height-padding);
 return {width,height,left,right,top,bottom,x:(left+right)/2,y:(top+bottom)/2};
}
// Distance from an off-axis sphere to each frustum plane, rather than a fixed
// multiple of its radius. This remains valid in portrait and behind side panels.
export function routeSphereRange(radius,frame,fovy,minRange=650){
 const scale=2*Math.tan(fovy/2)/frame.height;
 const cx=(frame.x-frame.width/2)*scale,cy=(frame.height/2-frame.y)*scale;
 const edges=[[(frame.right-frame.width/2)*scale,cx],[(frame.width/2-frame.left)*scale,-cx],[(frame.height/2-frame.top)*scale,cy],[(frame.bottom-frame.height/2)*scale,-cy]];
 return Math.max(minRange,...edges.map(([edge,center])=>radius*1.06*Math.hypot(1,edge)/Math.max(.001,edge-center)));
}
export function routeCameraFrame(positions,frame,{fovy,pitch=-Math.PI/3,minRange=650}){
 const sphere=Cesium.BoundingSphere.fromPoints(positions),range=routeSphereRange(sphere.radius,frame,fovy,minRange);
 const shift=cameraPlaneOffset(frame,range,fovy);
 const local=new Cesium.Cartesian3(shift.right,-Math.sin(pitch)*shift.up,Math.cos(pitch)*shift.up);
 const world=Cesium.Matrix4.multiplyByPointAsVector(Cesium.Transforms.eastNorthUpToFixedFrame(sphere.center),local,new Cesium.Cartesian3());
 return {sphere:new Cesium.BoundingSphere(Cesium.Cartesian3.add(sphere.center,world,new Cesium.Cartesian3()),sphere.radius),offset:new Cesium.HeadingPitchRange(0,pitch,range)};
}
