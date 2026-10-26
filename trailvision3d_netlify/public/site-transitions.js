// The WebGL app is a separate workspace, outside document view transitions.
// Normal navigation keeps its URL, history, loading state and keyboard behavior.
(() => {
 window.addEventListener('pageswap',event=>{
  const transition=event.viewTransition,destination=event.activation?.entry?.url;
  if(!transition||!destination)return;
  let target;try{target=new URL(destination,location.href);}catch{return;}
  if(target.origin!==location.origin||target.pathname!=='/mapa/')return;
  transition.skipTransition();
  // ready rejects when an animation is deliberately skipped; navigation still runs.
  transition.ready?.catch(()=>{});
 });
})();
