/**
 * Non-modal panels: preserve native link/touch activation inside, and never
 * steal focus from the outside control the visitor has just chosen.
 * @param {HTMLElement} panel
 * @param {HTMLElement} trigger
 * @param {(restoreFocus:boolean)=>void} close
 * @param {Document} root
 */
export function installPopoverDismiss(panel,trigger,close,root=document){
 const outside=event=>{
  if(panel.hidden)return;
  const target=event.target;
  if(target&&!panel.contains(target)&&!trigger.contains(target))close(false);
 };
 const escape=event=>{
  if(!panel.hidden&&event.key==='Escape'&&!event.defaultPrevented&&!root.querySelector('dialog[open]')){
   event.preventDefault();close(true);
  }
 };
 root.addEventListener('pointerdown',outside,true);
 root.addEventListener('focusin',outside);
 root.addEventListener('keydown',escape);
 return ()=>{root.removeEventListener('pointerdown',outside,true);root.removeEventListener('focusin',outside);root.removeEventListener('keydown',escape);};
}
