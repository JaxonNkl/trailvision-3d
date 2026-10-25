import {Cartesian3,Cartographic,EllipsoidalOccluder,SceneTransforms,VerticalOrigin,Viewer,Entity,LabelGraphics} from 'cesium';
import {createCrispLabels} from './crispLabels.mjs';
import {MAP_LABEL_FONT} from './mapPresentation.mjs';
export function installCrispMapLabels(viewer:Viewer,onSelect:(entity:Entity,event:MouseEvent)=>void){
 const root=document.createElement('div');viewer.container.append(root);
 const scene=viewer.scene,occluder=new EllipsoidalOccluder(scene.globe.ellipsoid,viewer.camera.positionWC);
 const value=(property:any,fallback:any)=>property?.getValue?property.getValue(viewer.clock.currentTime):property??fallback;
 const visibility=new WeakMap<Entity,{at:number;visible:boolean}>();let rayBudget=0,pendingDepth=false;
 const layer=createCrispLabels({root,onSelect,project:(entity:Entity,options:any)=>{
  if(!entity.isShowing)return null;
  const position=entity.position?.getValue(viewer.clock.currentTime);if(!position)return null;
  const cartographic=Cartographic.fromCartesian(position),ground=scene.globe.getHeight(cartographic);
  const world=Cartesian3.fromRadians(cartographic.longitude,cartographic.latitude,ground??cartographic.height);
  occluder.cameraPosition=viewer.camera.positionWC;
  if(!occluder.isPointVisible(world))return null;
  const point=SceneTransforms.worldToWindowCoordinates(scene,world);if(!point)return null;
  const offset=value(options.pixelOffset,{x:0,y:0}),x=point.x+offset.x,y=point.y+offset.y;
  if(x<0||y<0||x>viewer.canvas.clientWidth||y>viewer.canvas.clientHeight)return null;
  // Preserve depth hiding for distant POIs, with bounded ray work per frame.
  // Town labels explicitly opt out of depth tests, just as in the Cesium layer.
  const distance=Cartesian3.distance(viewer.camera.positionWC,world),depthDistance=value(options.disableDepthTestDistance,0);
  if(distance>depthDistance){
   let cached=visibility.get(entity);const now=performance.now();
   if((!cached||now-cached.at>250)&&rayBudget>0){
    rayBudget--;const ray=viewer.camera.getPickRay(point),hit=ray&&scene.globe.pick(ray,scene);
    cached={at:now,visible:!hit||Cartesian3.distance(viewer.camera.positionWC,hit)>=distance-40};visibility.set(entity,cached);
   }
   if((!cached||now-cached.at>250)&&rayBudget===0)pendingDepth=true;
   if(!cached?.visible)return null;
  }
  return {text:String(value(options.text,'')),font:String(value(options.font,MAP_LABEL_FONT)),x,y,bottom:value(options.verticalOrigin,VerticalOrigin.CENTER)===VerticalOrigin.BOTTOM};
 }});
 const remove=scene.preRender.addEventListener(()=>{rayBudget=4;pendingDepth=false;layer.update();if(pendingDepth)scene.requestRender();});
 return {set:(entity:Entity,options:LabelGraphics|LabelGraphics.ConstructorOptions,visible:boolean)=>layer.set(entity,options,visible),dispose(){remove();layer.dispose();}};
}
