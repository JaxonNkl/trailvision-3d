function snapshot(state){
 const copy=p=>({...p,point:[...p.point]});
 return {points:state.points.map(copy),destinationSet:Boolean(state.destinationSet),pendingEnd:state.pendingEnd?copy(state.pendingEnd):undefined,...(state.schedule?{schedule:{...state.schedule}}:{})};
}
// Keep only the small waypoint state, never routes, terrain samples or Cesium objects.
export function createPlanHistory(initial,limit=40){
 let present=snapshot(initial),past=[],future=[];
 return {
  setSchedule(schedule){present.schedule={...schedule};},
  read:()=>snapshot(present),canUndo:()=>past.length>0,canRedo:()=>future.length>0,
  commit(next){
   const copy=snapshot(next);
   if(JSON.stringify(copy)===JSON.stringify(present))return false;
   past.push(present);if(past.length>limit)past.shift();present=copy;future=[];return true;
  },
  undo(){if(!past.length)return;future.push(present);present=past.pop();return snapshot(present);},
  redo(){if(!future.length)return;past.push(present);present=future.pop();return snapshot(present);},
 };
}
export function replaceWaypoint(state,index,point){
 if(!Number.isInteger(index)||index<0)throw Error('Nie ma już wybranego punktu. Wybierz go ponownie.');
 if(index===state.points.length&&state.pendingEnd)return {...state,pendingEnd:point};
 if(index>=state.points.length)throw Error('Nie ma już wybranego punktu. Wybierz go ponownie.');
 const points=[...state.points];points[index]=point;return {...state,points};
}
export function removeWaypoint(state,index){
 if(index===state.points.length&&state.pendingEnd)return {...state,pendingEnd:undefined};
 if(!Number.isInteger(index)||index<0||index>=state.points.length)return state;
 const points=state.points.filter((_,i)=>i!==index);
 return {...state,points,destinationSet:points.length>=2};
}
