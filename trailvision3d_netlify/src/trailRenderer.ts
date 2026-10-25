import * as Cesium from 'cesium';
import {createTrailLayer} from './trailLayer.mjs';
import {cameraGroundClearance} from './trailGeometry.mjs';
export function createLineRenderer(viewer:Cesium.Viewer,notify:(text:string)=>void,config:{manifest:any;dataPath?:string;pattern:RegExp;palette?:Record<string,string>;label?:string;subject?:string;overviewNote?:string;levelForView?:(view:any,current?:string)=>string}){
 const manifest=config.manifest;
 const scene=viewer.scene;
 const layer=createTrailLayer({manifest,notify,palette:config.palette,label:config.label,subject:config.subject,overviewNote:config.overviewNote,levelForView:config.levelForView,
  read:async(file:string,signal:AbortSignal)=>{
   if(!config.pattern.test(file))throw Error('Niepoprawny katalog szlaków');
   const response=await fetch((config.dataPath||'/data/')+file,{signal});if(!response.ok)throw Error('Brak danych szlaków');
   const data=await response.json();if(data.version!==1||!Array.isArray(data.lines))throw Error('Niepoprawna geometria warstwy');return data;
  },
  render:async(lines:any[],signal:AbortSignal)=>{
   const instances:Cesium.GeometryInstance[]=[];
   for(let i=0;i<lines.length;i++){
    if(signal.aborted)throw new DOMException('Cancelled','AbortError');
    const line=lines[i];
    instances.push(new Cesium.GeometryInstance({
     geometry:new Cesium.GroundPolylineGeometry({positions:Cesium.Cartesian3.fromDegreesArray(line.points.flat()),width:4}),
     id:i,
     attributes:{color:Cesium.ColorGeometryInstanceAttribute.fromColor(Cesium.Color.fromCssColorString(line.color)),show:new Cesium.ShowGeometryInstanceAttribute(false)},
    }));
    // Bound synchronous work even on the first overview load.
    if(i%40===39)await new Promise(resolve=>setTimeout(resolve,0));
   }
   if(signal.aborted)throw new DOMException('Cancelled','AbortError');
   const primitive=scene.groundPrimitives.add(new Cesium.GroundPolylinePrimitive({
    geometryInstances:instances,appearance:new Cesium.PolylineColorAppearance({translucent:false}),
    classificationType:Cesium.ClassificationType.TERRAIN,allowPicking:false,
    asynchronous:true,releaseGeometryInstances:true,
   }),0);
   let destroyed=false;
   const destroy=()=>{if(!destroyed){destroyed=true;scene.groundPrimitives.remove(primitive);scene.requestRender();}};
   // GroundPolylinePrimitive has no readyPromise. Wait via the documented ready
   // flag without exposing a half-built replacement or leaking its listener.
   try{
    await new Promise<void>((resolve,reject)=>{
     let remove:()=>void=()=>{};
     const cleanup=()=>{remove();clearTimeout(timeout);signal.removeEventListener('abort',abort);};
     const abort=()=>{cleanup();reject(new DOMException('Cancelled','AbortError'));};
     const timeout=setTimeout(()=>{cleanup();reject(Error('Szlaki nie zostały przygotowane.'));},20000);
     remove=scene.postRender.addEventListener(()=>{if(primitive.ready){cleanup();resolve();}else scene.requestRender();});
     signal.addEventListener('abort',abort,{once:true});if(signal.aborted)abort();
     scene.requestRender();
    });
    // Ready geometry is hidden until the controller atomically swaps batches.
    primitive.show=false;
    return {destroy,show(){if(!destroyed){
     for(let i=0;i<lines.length;i++)primitive.getGeometryInstanceAttributes(i).show=Cesium.ShowGeometryInstanceAttribute.toValue(true);
     primitive.show=true;scene.requestRender();
    }}};
   }catch(error){destroy();throw error;}
  },
 });
 function view(){
  const rectangle=viewer.camera.computeViewRectangle(scene.globe.ellipsoid);
  return {bbox:rectangle?[rectangle.west,rectangle.south,rectangle.east,rectangle.north].map(Cesium.Math.toDegrees):manifest.bbox,height:cameraGroundClearance(viewer.camera.positionCartographic.height,scene.globe.getHeight(viewer.camera.positionCartographic))};
 }
 let enabled=false,lastCheck=0,lastPosition:Cesium.Cartesian3|undefined,lastDirection:Cesium.Cartesian3|undefined;
 const changed=()=>{if(enabled)layer.schedule(view());};
 // Following a hiker may never emit moveEnd. Check at most once a second,
 // without generating new batches while the camera stays inside its buffer.
 const removeFrame=scene.preRender.addEventListener(()=>{
  if(!enabled||performance.now()-lastCheck<1000)return;
  lastCheck=performance.now();
  const camera=viewer.camera;
  if(lastPosition&&lastDirection&&Cesium.Cartesian3.equalsEpsilon(lastPosition,camera.positionWC,0,1)&&Cesium.Cartesian3.equalsEpsilon(lastDirection,camera.directionWC,0,.0001))return;
  lastPosition=Cesium.Cartesian3.clone(camera.positionWC);lastDirection=Cesium.Cartesian3.clone(camera.directionWC);changed();
 });
 const removeChanged=viewer.camera.changed.addEventListener(changed);
 const removeEnd=viewer.camera.moveEnd.addEventListener(changed);
 return {setColors:(colors:string[])=>layer.setColors(colors,view()),setEnabled:(on:boolean)=>{enabled=on;layer.setEnabled(on,on?view():undefined);},stats:layer.stats,dispose(){removeFrame();removeChanged();removeEnd();layer.dispose();}};
}

export function createTrailRenderer(viewer:Cesium.Viewer,notify:(text:string)=>void,assets:{manifest:any;dataPath:string}){
 return createLineRenderer(viewer,notify,{...assets,pattern:/^trail-display-(detail|region|overview)-[a-f0-9]{12}\.json$/});
}
