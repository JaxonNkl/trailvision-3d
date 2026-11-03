// Dragging the planned line on the map: grab it, move, release, and a new stop
// is inserted into that part of the route. Pure logic; Cesium stays in the planner.

// Nearest segment of the projected route to the pointer, in CSS pixels.
// `screen` holds [x,y] per route point, or undefined for points off screen.
export function nearestSegment(screen,x,y){
 let best;
 for(let i=1;i<screen.length;i++){
  const a=screen[i-1],b=screen[i];if(!a||!b)continue;
  const dx=b[0]-a[0],dy=b[1]-a[1],len2=dx*dx+dy*dy;
  const t=len2?Math.min(1,Math.max(0,((x-a[0])*dx+(y-a[1])*dy)/len2)):0;
  const d=Math.hypot(x-(a[0]+dx*t),y-(a[1]+dy*t));
  if(!best||d<best.distance)best={segment:i-1,distance:d};
 }
 return best;
}

// Which leg (between two consecutive plan points) contains a route segment.
export function legOfSegment(legs,segment){
 if(!legs?.length)return -1;
 for(let i=0;i<legs.length;i++)if(segment>=legs[i].fromIndex&&segment<legs[i].toIndex)return i;
 return legs.length-1;
}

// Insert a stop after plan point `index`, i.e. inside leg `index`.
export function insertWaypointAt(state,point,index){
 const points=[...state.points];
 if(!Number.isInteger(index)||index<1||index>points.length-1)throw Error('Nie można dodać punktu w tym miejscu trasy.');
 points.splice(index,0,point);
 if(points.length+(state.pendingEnd?1:0)>12)throw Error('Maksymalnie 12 punktów planu.');
 return {...state,points};
}

// Pointer state machine. A press near the line grabs it; the move only becomes a
// drag past `threshold` pixels, so a plain click on the route still works as before.
export function createRouteDrag({hit,begin,move,end,cancel,threshold=6}){
 let pending;
 return {
  down(event){
   if(pending||event.button!==0||event.isPrimary===false)return false;
   const grabbed=hit(event.x,event.y,event.pointerType);if(!grabbed)return false;
   pending={id:event.pointerId,x:event.x,y:event.y,active:false,grabbed};begin(grabbed);return true;
  },
  move(event){
   if(!pending||event.pointerId!==pending.id)return false;
   if(!pending.active&&Math.hypot(event.x-pending.x,event.y-pending.y)<threshold)return true;
   pending.active=true;move(event.x,event.y,pending.grabbed);return true;
  },
  up(event){
   if(!pending||event.pointerId!==pending.id)return false;
   const done=pending;pending=undefined;
   if(done.active)end(event.x,event.y,done.grabbed);else cancel(done.grabbed);
   return done.active;
  },
  cancel(){if(!pending)return;const done=pending;pending=undefined;cancel(done.grabbed);},
  get dragging(){return Boolean(pending?.active);},
  get pressed(){return Boolean(pending);},
 };
}
