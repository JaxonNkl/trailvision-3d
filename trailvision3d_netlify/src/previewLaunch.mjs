import * as Cesium from 'cesium';
import {cameraPlaneOffset} from './playbackView.mjs';
export function createPreviewLaunch(){
 let revision=0,active=false;
 return {begin(){active=true;return ++revision;},finish(ticket){if(!active||ticket!==revision)return false;active=false;return true;},cancel(ticket=revision){if(ticket===revision){active=false;revision++;}},get pending(){return active;}};
}
export function trackingFlight(point,heading,pitch,range,frame,fovy){
 const center=Cesium.Cartesian3.fromDegrees(...point),offset=cameraPlaneOffset(frame,range,fovy);
 const local=new Cesium.Cartesian3(Math.cos(heading)*offset.right-Math.sin(pitch)*Math.sin(heading)*offset.up,-Math.sin(heading)*offset.right-Math.sin(pitch)*Math.cos(heading)*offset.up,Math.cos(pitch)*offset.up);
 const shift=Cesium.Matrix4.multiplyByPointAsVector(Cesium.Transforms.eastNorthUpToFixedFrame(center),local,new Cesium.Cartesian3());
 return {sphere:new Cesium.BoundingSphere(Cesium.Cartesian3.add(center,shift,new Cesium.Cartesian3()),1),offset:new Cesium.HeadingPitchRange(heading,pitch,range)};
}
