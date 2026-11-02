// A plain click or tap on the map must not detach the camera from the hiker.
// Only a real gesture does: a drag past a few pixels, a second finger (pinch or
// tilt) or the mouse wheel. The first movement past the threshold releases once.
export const CAMERA_RELEASE_DISTANCE=8;

export function createCameraRelease({release,distance=CAMERA_RELEASE_DISTANCE}){
 const pointers=new Map();
 let released=false;
 const fire=()=>{if(released)return;released=true;release();};
 return {
  down(event){
   if(pointers.size===0)released=false;
   pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});
   if(pointers.size>1)fire();
  },
  move(event){
   const start=pointers.get(event.pointerId);
   if(start&&Math.hypot(event.clientX-start.x,event.clientY-start.y)>=distance)fire();
  },
  up(event){pointers.delete(event.pointerId);},
  wheel(){released=false;fire();},
 };
}

// Shown only while a route is playing and the camera no longer follows it.
export function cameraReturnVisible({freeCamera,workspaceMode,activeRoute,playing}){
 return Boolean(freeCamera&&workspaceMode==='playback'&&activeRoute&&playing);
}
