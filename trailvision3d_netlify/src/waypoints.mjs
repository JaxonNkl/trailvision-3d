export function insertWaypoint(state,point,role){
 const points=[...state.points];let destinationSet=state.destinationSet,pendingEnd=state.pendingEnd;
 if(role==='start'){
  if(points.length)points[0]=point;else points.push(point);
  if(pendingEnd){points.push(pendingEnd);pendingEnd=undefined;destinationSet=true;}
 }else if(role==='end'){
  if(!points.length)pendingEnd=point;
  else{if(destinationSet&&points.length>=2)points[points.length-1]=point;else points.push(point);destinationSet=points.length>=2;}
 }else if(role==='via'){
  if(!points.length)throw Error('Najpierw wybierz punkt startowy.');
  if(destinationSet&&points.length>=2)points.splice(points.length-1,0,point);else points.push(point);
 }else{
  points.push(point);if(pendingEnd){points.push(pendingEnd);pendingEnd=undefined;}destinationSet=points.length>=2;
 }
 if(points.length+(pendingEnd?1:0)>12)throw Error('Maksymalnie 12 punktów planu.');
 return {points,destinationSet,pendingEnd};
}
