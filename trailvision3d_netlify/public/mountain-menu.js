// Keep native details semantics; JavaScript only adds pointer and dismiss behavior.
(() => {
 const menus=[...document.querySelectorAll('.mountain-menu')];
 for(const menu of menus){
  const summary=menu.querySelector('summary');
  let openedByHover=false;
  menu.addEventListener('pointerenter',event=>{
   if(event.pointerType==='mouse'&&matchMedia('(hover: hover)').matches&&!menu.open){openedByHover=true;menu.open=true;}
  });
  menu.addEventListener('pointerleave',event=>{
   if(event.pointerType==='mouse'&&!menu.contains(document.activeElement))menu.open=false;
  });
  menu.addEventListener('focusout',event=>{
   if(!menu.contains(event.relatedTarget))menu.open=false;
  });
  menu.addEventListener('keydown',event=>{
   if(event.key==='Escape'&&menu.open){event.preventDefault();menu.open=false;summary.focus();}
  });
  menu.addEventListener('click',event=>{
   if(summary.contains(event.target)&&event.detail>0&&menu.open&&openedByHover){event.preventDefault();openedByHover=false;}
   if(event.target.closest('a'))menu.open=false;
  });
 }
 document.addEventListener('pointerdown',event=>{
  for(const menu of menus)if(!menu.contains(event.target))menu.open=false;
 });
 window.addEventListener('pageshow',()=>{for(const menu of menus)menu.open=false;});
})();
