// Native links and disclosure on touch screens; hover is an enhancement only.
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
  menu.addEventListener('pointerdown',()=>{keyboard=false;cancel();});
  menu.addEventListener('focusin',cancel);
  menu.addEventListener('focusout',event=>{
   // Safari may blur a summary to null between touchend and its delayed click.
   // Only a known keyboard destination outside the menu closes it here.
   if(keyboard&&event.relatedTarget&&!menu.contains(event.relatedTarget))close();
  });
  menu.addEventListener('keydown',event=>{
   keyboard=true;cancel();
   if(event.key==='Escape'&&menu.open){event.preventDefault();close(true);}
  });
  menu.addEventListener('click',event=>{
   if(event.detail>0)keyboard=false;
   if(summary.contains(event.target)&&event.detail>0&&menu.open&&openedByHover){event.preventDefault();openedByHover=false;}
   // Never hide a link during activation. Safari can dispatch its synthetic
   // click after pointerup timers. Native href handles navigation and new tabs.
  });
  // No pointercancel handler: native touch scrolling cancels the pointer and
  // must leave the list open so another item can be selected afterwards.
  document.addEventListener('pointerdown',event=>{
   if(!menu.contains(event.target))close();
  });
 }
 const closeAll=()=>{for(const close of closers)close();};
 window.addEventListener('pageshow',closeAll);
 window.addEventListener('hashchange',closeAll);
})();
