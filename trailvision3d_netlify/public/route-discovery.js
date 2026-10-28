// Progressive enhancement: all route links remain available without JavaScript.
(()=>{
 const root=document.querySelector('[data-route-discovery]');if(!root)return;
 const filters=root.querySelector('.route-filters'),buttons=[...filters.querySelectorAll('button[data-region]')];
 const cards=[...root.querySelectorAll('[data-route-region]')],count=root.querySelector('.route-results-count');
 const more=root.querySelector('.route-show-more'),empty=root.querySelector('.route-empty');
 const mobile=matchMedia('(max-width:700px)');let selected='all',expanded=false;
 // Keep the choice on this history entry, independently of language, other
 // tabs and the user's route library. Storage may be unavailable in Safari.
 const stateKey='trailvisionDiscovery';
 function readState(){try{return history.state?.[stateKey];}catch{return null;}}
 function restoreChoice(){
  const state=readState();
  if(state?.version!==1||!buttons.some(button=>button.dataset.region===state.selected))return null;
  selected=state.selected;expanded=state.expanded===true;return state;
 }
 function savePosition(){
  try{history.replaceState({...history.state,[stateKey]:{version:1,selected,expanded,y:scrollY}},'');}catch{}
 }
 restoreChoice();
 function render(){
  const matching=cards.filter(card=>selected==='all'||(card.dataset.routeRegion===selected||selected==='swiss-alps'&&card.dataset.routeRegion==='swiss-engadin')),limit=mobile.matches?3:6;
  const visible=new Set(expanded?matching:matching.slice(0,limit));
  for(const card of cards)card.hidden=!visible.has(card);
  for(const button of buttons)button.setAttribute('aria-pressed',String(button.dataset.region===selected));
  count.querySelector('[data-shown]').textContent=String(visible.size);
  count.querySelector('[data-total]').textContent=String(matching.length);
  empty.hidden=matching.length>0;
  more.hidden=matching.length<=limit;more.setAttribute('aria-expanded',String(expanded));
  more.querySelector('[data-more-label]').hidden=expanded;more.querySelector('[data-less-label]').hidden=!expanded;
 }
 filters.addEventListener('click',event=>{
  const button=event.target.closest('button[data-region]');if(!button||!filters.contains(button))return;
  if(selected===button.dataset.region)return;
  selected=button.dataset.region;expanded=false;render();savePosition();
 });
 more.addEventListener('click',()=>{expanded=!expanded;render();if(!expanded)more.scrollIntoView({block:'center',behavior:'instant'});savePosition();});
 window.addEventListener('pagehide',savePosition);
 window.addEventListener('pageshow',()=>{
  const state=restoreChoice();if(!state)return;
  render();
  // Restore only after the filtered layout and the browser's own restoration.
  // Never animate a back-navigation or override a fresh anchor visit.
  if(Number.isFinite(state.y)&&state.y>=0)requestAnimationFrame(()=>requestAnimationFrame(()=>scrollTo({top:state.y,behavior:'instant'})));
 });
 mobile.addEventListener('change',render);
 render();filters.hidden=false;count.hidden=false;
})();
