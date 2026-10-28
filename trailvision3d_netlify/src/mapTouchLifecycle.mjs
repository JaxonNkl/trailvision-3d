// Cesium listens for pointerup/cancel, but not lostpointercapture. Safari may
// release capture without delivering an end to the canvas. Close that pointer
// through the same public DOM path so the next two-finger gesture starts cleanly.
export function bindMapTouchLifecycle(canvas,{requestRender=()=>{}}={}){
 const doc=canvas.ownerDocument,win=doc.defaultView;
 if(!win?.PointerEvent)return ()=>{};
 const active=new Map(),listeners=[];
 const on=(target,type,fn,options)=>{target.addEventListener(type,fn,options);listeners.push(()=>target.removeEventListener(type,fn,options));};
 const cancel=id=>{
  const point=active.get(id);if(!point)return;
  active.delete(id);
  canvas.dispatchEvent(new win.PointerEvent('pointercancel',{pointerId:id,pointerType:'touch',clientX:point.x,clientY:point.y,bubbles:true}));
  requestRender();
 };
 const reset=()=>{for(const id of [...active.keys()])cancel(id);};
 on(canvas,'pointerdown',event=>{if(event.pointerType==='touch'){active.set(event.pointerId,{x:event.clientX,y:event.clientY});requestRender();}},{capture:true,passive:true});
 on(canvas,'pointermove',event=>{if(active.has(event.pointerId)){active.set(event.pointerId,{x:event.clientX,y:event.clientY});requestRender();}},{passive:true});
 const end=event=>{
  if(event.target===canvas)active.delete(event.pointerId);
  else cancel(event.pointerId); // End outside the canvas after capture was lost.
 };
 on(win,'pointerup',end,{passive:true});on(win,'pointercancel',end,{passive:true});
 on(canvas,'lostpointercapture',event=>cancel(event.pointerId),{passive:true});
 // Touch identifiers and pointer IDs are different: only use the empty touch
 // list as an authoritative end, never attempt to match IDs across the APIs.
 const touchEnd=event=>{if(event.touches.length===0)reset();};
 on(win,'touchend',touchEnd,{passive:true});on(win,'touchcancel',touchEnd,{passive:true});
 on(win,'blur',reset);on(doc,'visibilitychange',()=>{if(doc.hidden)reset();});
 return ()=>{reset();for(const remove of listeners)remove();};
}
