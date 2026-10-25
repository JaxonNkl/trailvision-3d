/** Keep the keyboard/layout stable until a suggestion tap is committed. */
export function wirePlaceSelection(button, select) {
  let press, selected=false;
  function activate() {
    if(selected)return;
    selected=true;
    return select();
  }
  button.addEventListener('pointerdown',event=>{
    if(event.button!==0||event.isPrimary===false)return;
    // Prevent focus moving from the input to the suggestion before pointerup.
    event.preventDefault();
    press={id:event.pointerId,x:event.clientX,y:event.clientY,moved:false};
  });
  button.addEventListener('pointermove',event=>{
    if(press?.id===event.pointerId&&Math.hypot(event.clientX-press.x,event.clientY-press.y)>10)press.moved=true;
  });
  button.addEventListener('pointercancel',()=>{press=undefined;});
  button.addEventListener('pointerup',event=>{
    const tap=press;press=undefined;
    if(!tap||tap.id!==event.pointerId||tap.moved)return;
    if(Math.hypot(event.clientX-tap.x,event.clientY-tap.y)>10)return;
    event.preventDefault();
    // Commit while Safari still treats the event as a keyboard-opening gesture.
    return activate();
  });
  // Enter, screen readers and browsers without Pointer Events still work.
  button.onclick=()=>activate();
}
