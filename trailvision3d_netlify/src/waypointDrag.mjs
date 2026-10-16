export function waypointDropIndex(from,hover,after,count){
 let target=hover+(after?1:0);if(target>from)target--;
 return Math.max(0,Math.min(count-1,target));
}
// Pointer Events work with mouse, pen and touch; scrolling remains available
// everywhere except the small dedicated drag handle. Arrow buttons stay usable.
export function wireWaypointDrag({handle,list,index,count,onMove,onStart,doc=document}){
 handle.addEventListener('pointerdown',event=>{
  if(event.button!==0||count<2||event.isPrimary===false)return;
  let active=false,target=index,hoverRow;
  const x=event.clientX,y=event.clientY,id=event.pointerId;
  function clean(){
   handle.classList.remove('dragging');hoverRow?.removeAttribute('data-drop');
   doc.removeEventListener('pointermove',move);doc.removeEventListener('pointerup',up);doc.removeEventListener('pointercancel',cancel);doc.removeEventListener('keydown',key);
   if(handle.hasPointerCapture?.(id))handle.releasePointerCapture(id);
  }
  function move(e){
   if(e.pointerId!==id)return;
   if(!active&&Math.hypot(e.clientX-x,e.clientY-y)<6)return;
   active=true;handle.classList.add('dragging');e.preventDefault();
   const row=doc.elementFromPoint(e.clientX,e.clientY)?.closest('[data-waypoint-index]');
   hoverRow?.removeAttribute('data-drop');hoverRow=undefined;
   if(!row||!list.contains(row)){target=index;return;}
   const hover=Number(row.dataset.waypointIndex);if(hover>=count)return;
   const box=row.getBoundingClientRect(),after=e.clientY>box.top+box.height/2;
   target=waypointDropIndex(index,hover,after,count);hoverRow=row;row.dataset.drop=after?'after':'before';
   const scroll=list.closest('.planner-scroll');if(scroll){const bounds=scroll.getBoundingClientRect();if(e.clientY<bounds.top+40)scroll.scrollBy(0,-18);else if(e.clientY>bounds.bottom-40)scroll.scrollBy(0,18);}
  }
  function up(e){if(e.pointerId!==id)return;clean();if(active&&target!==index)onMove(index,target);}
  function cancel(e){if(e.pointerId===id)clean();}
  function key(e){if(e.key==='Escape'){e.preventDefault();clean();}}
  onStart(clean);handle.setPointerCapture?.(id);
  doc.addEventListener('pointermove',move,{passive:false});doc.addEventListener('pointerup',up);doc.addEventListener('pointercancel',cancel);doc.addEventListener('keydown',key);
 });
}
