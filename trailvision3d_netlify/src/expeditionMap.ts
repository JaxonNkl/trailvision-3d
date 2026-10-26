import * as Cesium from 'cesium';
export function expeditionMap(viewer:Cesium.Viewer,points:number[][]){
 const line=viewer.entities.add({polyline:{positions:Cesium.Cartesian3.fromDegreesArray(points.flatMap(p=>p.slice(0,2))),width:5,clampToGround:true,material:Cesium.Color.fromCssColorString('#91e0ca')}});
 const marker=viewer.entities.add({show:false,position:Cesium.Cartesian3.fromDegrees(points[0][0],points[0][1]),point:{pixelSize:12,color:Cesium.Color.fromCssColorString('#4bbcff'),outlineColor:Cesium.Color.WHITE,outlineWidth:3,heightReference:Cesium.HeightReference.CLAMP_TO_GROUND,disableDepthTestDistance:2000},ellipse:{semiMajorAxis:20,semiMinorAxis:20,material:Cesium.Color.fromCssColorString('#4bbcff').withAlpha(.15)}});
 let current:number[]|null=null;
 function fit(){
  const sphere=Cesium.BoundingSphere.fromPoints(points.map(p=>Cesium.Cartesian3.fromDegrees(p[0],p[1],Number.isFinite(p[2])?p[2]:(viewer.scene.globe.getHeight(Cesium.Cartographic.fromDegrees(p[0],p[1]))??0))));
  const card=document.querySelector('.expedition-card')?.getBoundingClientRect(),w=viewer.canvas.clientWidth,h=viewer.canvas.clientHeight,mobile=w<=700;
  const reserveW=mobile?0:(card?.width||370)+36,reserveH=mobile?(card?.height||300)+20:0;
  const fovy=(viewer.camera.frustum as Cesium.PerspectiveFrustum).fovy||Math.PI/3;
  const range=Math.max(500,sphere.radius/Math.sin(fovy/2)*Math.max(w/Math.max(100,w-reserveW),h/Math.max(100,h-reserveH-110))*1.15);
  viewer.camera.cancelFlight();viewer.camera.flyToBoundingSphere(sphere,{duration:.5,offset:new Cesium.HeadingPitchRange(0,Cesium.Math.toRadians(-55),range),complete:()=>{
   const pixel=2*range*Math.tan(fovy/2)/Math.max(1,h);viewer.camera.moveRight(reserveW/2*pixel);viewer.camera.moveDown((reserveH-100)/2*pixel);viewer.scene.requestRender();
  }});
 }
 return {fit,position(point:number[]|null,accuracy=20){current=point;marker.show=!!point;if(point){marker.position=new Cesium.ConstantPositionProperty(Cesium.Cartesian3.fromDegrees(point[0],point[1]));marker.ellipse!.semiMajorAxis=new Cesium.ConstantProperty(Math.max(1,accuracy));marker.ellipse!.semiMinorAxis=new Cesium.ConstantProperty(Math.max(1,accuracy));}viewer.scene.requestRender();},locate(){if(current){viewer.camera.cancelFlight();viewer.camera.flyToBoundingSphere(new Cesium.BoundingSphere(Cesium.Cartesian3.fromDegrees(current[0],current[1],viewer.scene.globe.getHeight(Cesium.Cartographic.fromDegrees(current[0],current[1]))??4000),100),{duration:.5,offset:new Cesium.HeadingPitchRange(0,Cesium.Math.toRadians(-65),1800)});}},dispose(){viewer.camera.cancelFlight();viewer.entities.remove(line);viewer.entities.remove(marker);viewer.scene.requestRender();}};
}
