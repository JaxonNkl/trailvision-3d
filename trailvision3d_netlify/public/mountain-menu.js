// Native disclosure plus gentle pointer timing; no framework dependencies.
(() => {
 const menus=[...document.querySelectorAll('.mountain-menu')];
 const closers=[];
 for(const menu of menus){
  const summary=menu.querySelector('summary');
  let openedByHover=false,keyboard=false,timer;
  const cancel=()=>clearTimeout(timer);
  const close=(restoreFocus=false)=>{
   cancel();menu.open=false;openedByHover=false;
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
   if(event.pointerType!=='mouse')return;
   cancel();timer=setTimeout(()=>{
    if(!keyboard)close(menu.contains(document.activeElement));
   },200);
  });
  menu.addEventListener('focusin',cancel);
  menu.addEventListener('focusout',event=>{
   if(!menu.contains(event.relatedTarget))close();
  });
  menu.addEventListener('keydown',event=>{
   keyboard=true;cancel();
   if(event.key==='Escape'&&menu.open){event.preventDefault();close(true);}
  });
  menu.addEventListener('click',event=>{
   if(event.detail>0)keyboard=false;
   if(summary.contains(event.target)&&event.detail>0&&menu.open&&openedByHover){event.preventDefault();openedByHover=false;}
   if(event.target.closest('a'))close();
  });
  document.addEventListener('pointerdown',event=>{
   if(!menu.contains(event.target))close();
  });
 }
 window.addEventListener('pageshow',()=>{for(const close of closers)close();});
})();
