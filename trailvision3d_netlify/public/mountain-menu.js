// Native disclosure plus gentle pointer timing; no framework dependencies.
(() => {
 const menus=[...document.querySelectorAll('.mountain-menu')];
 const closers=[];
 for(const menu of menus){
  const summary=menu.querySelector('summary');
  let openedByHover=false,keyboard=false,pointerLink=false,timer;
  const cancel=()=>clearTimeout(timer);
  const close=(restoreFocus=false)=>{
   cancel();menu.open=false;openedByHover=false;pointerLink=false;
   if(restoreFocus)summary.focus();
  };
  closers.push(close);
  menu.addEventListener('pointerenter',event=>{
   cancel();
   if(event.pointerType==='mouse'&&matchMedia('(hover: hover)').matches){
    keyboard=false;
    if(!menu.open){openedByHover=true;menu.open=true;}
   }
  });
  menu.addEventListener('pointerleave',event=>{
   if(event.pointerType!=='mouse'||pointerLink)return;
   cancel();timer=setTimeout(()=>{
    if(!keyboard)close(menu.contains(document.activeElement));
   },200);
  });
  menu.addEventListener('focusin',cancel);
  menu.addEventListener('focusout',event=>{
   // A pointer can blur the summary before mouseup/click (notably WebKit).
   // Keep the anchor rendered until its native activation has completed.
   if(!pointerLink&&!menu.contains(event.relatedTarget))close();
  });
  menu.addEventListener('keydown',event=>{
   keyboard=true;cancel();
   if(event.key==='Escape'&&menu.open){event.preventDefault();close(true);}
  });
  menu.addEventListener('pointerdown',event=>{
   pointerLink=!!event.target.closest('a');cancel();
  });
  menu.addEventListener('pointercancel',()=>close());
  menu.addEventListener('click',event=>{
   if(event.detail>0)keyboard=false;
   if(summary.contains(event.target)&&event.detail>0&&menu.open&&openedByHover){event.preventDefault();openedByHover=false;}
   if(event.target.closest('a')){
    // Closing a disclosure synchronously can hide the activation target.
    // Let the browser follow the original href, including modified clicks.
    cancel();timer=setTimeout(()=>close(),0);
   }
  });
  document.addEventListener('pointerup',event=>{
   if(pointerLink&&!menu.contains(event.target))close();
   else if(pointerLink)setTimeout(()=>{pointerLink=false;},0);
  });
  document.addEventListener('pointerdown',event=>{
   if(!menu.contains(event.target))close();
  });
 }
 window.addEventListener('pageshow',()=>{for(const close of closers)close();});
})();
