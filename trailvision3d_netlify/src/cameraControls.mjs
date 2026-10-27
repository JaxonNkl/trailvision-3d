// Keep Cesium's native mouse/pinch bindings and terrain collision handling.
export function tuneCameraControls(controller,{mobile=false,reducedMotion=false}={}){
 // More distance per wheel/pinch sample; native distance-to-surface scaling
 // and collision limits still provide fine control close to terrain.
 controller.zoomFactor=mobile?4.5:6;
 controller.maximumMovementRatio=mobile?.06:.075;
 controller.inertiaSpin=reducedMotion?0:mobile?.72:.82;
 controller.inertiaTranslate=reducedMotion?0:mobile?.72:.82;
 // Stop promptly when fingers/wheel stop, especially on touch screens.
 controller.inertiaZoom=reducedMotion?0:mobile?.35:.5;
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
