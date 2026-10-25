// Keep Cesium's native mouse/pinch bindings and terrain collision handling.
export function tuneCameraControls(controller,{mobile=false,reducedMotion=false}={}){
 controller.zoomFactor=mobile?2.5:3;
 controller.maximumMovementRatio=mobile?.06:.075;
 controller.inertiaSpin=reducedMotion?0:mobile?.72:.82;
 controller.inertiaTranslate=reducedMotion?0:mobile?.72:.82;
 controller.inertiaZoom=reducedMotion?0:.65;
}
export function createCameraViewBlend(pitch,range,height,duration=.45){
 return {pitch,range,height,elapsed:0,duration};
}
export function stepCameraViewBlend(blend,dt,pitch,range,height){
 blend.elapsed=Math.min(blend.duration,blend.elapsed+Math.max(0,Math.min(.1,dt)));
 const t=blend.elapsed/blend.duration,ease=t*t*(3-2*t);
 if(t>=1)return {pitch,range,height,done:true};
 return {pitch:blend.pitch+(pitch-blend.pitch)*ease,range:blend.range+(range-blend.range)*ease,height:blend.height+(height-blend.height)*ease,done:t>=1};
}
