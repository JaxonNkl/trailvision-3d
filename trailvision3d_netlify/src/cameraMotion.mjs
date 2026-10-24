// Camera motion is independent of route progress: never ease longitude/latitude.
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
export function cameraLookAhead(mode,speedMetresPerSecond){
 const hiker=mode==='hiker';
 return clamp(Math.max(0,speedMetresPerSecond)*.6,hiker?35:160,hiker?90:600);
}
// Exact critically damped spring for a fixed target over dt. Carry angular
// velocity across frames, and unwrap the target around the current heading.
export function advanceCameraHeading(angle,velocity,target,dt,smoothness){
 const step=clamp(Number.isFinite(dt)?dt:0,0,.1);
 const omega=10-(clamp(smoothness,1,10)-1)*.65;
 const error=-Math.atan2(Math.sin(target-angle),Math.cos(target-angle));
 const unwrapped=angle-error,decay=Math.exp(-omega*step),impulse=(velocity+omega*error)*step;
 return {angle:unwrapped+(error+impulse)*decay,velocity:(velocity-omega*impulse)*decay};
}
// Filter small terrain-LOD height changes, but bound vertical tracking error.
// The hiker view bypasses this filter to keep immediate ground clearance.
export function cameraGroundHeight(previous,desired,dt){
 const alpha=1-Math.exp(-5*clamp(Number.isFinite(dt)?dt:0,0,.1));
 return clamp(previous+(desired-previous)*alpha,desired-45,desired+45);
}
