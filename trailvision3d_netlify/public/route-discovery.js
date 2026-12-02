// Progressive enhancement: all route links remain available without JavaScript.
(()=>{
 const root=document.querySelector('[data-route-discovery]');if(!root)return;
 const filters=root.querySelector('.route-filters'),buttons=[...filters.querySelectorAll('button[data-region]')];
 const cards=[...root.querySelectorAll('[data-route-region]')],count=root.querySelector('.route-results-count');
 const more=root.querySelector('.route-show-more'),empty=root.querySelector('.route-empty'),refine=root.querySelector('.route-refine');
 const selects=refine?[...refine.querySelectorAll('select')]:[],reset=root.querySelector('[data-reset]');
 const mobile=matchMedia('(max-width:700px)');let selected='all',expanded=false,choice={time:'',effort:'',sort:''};
 // Same thresholds as site/tripEffort.mjs (effort from walking time and ascent, never technical difficulty).
 const effort=c=>{const m=+c.dataset.minutes,u=+c.dataset.up;return !(m>=0&&u>=0)?'':m<=150&&u<=450?'1':m>300||u>950?'3':'2';};
 const time=c=>{const m=+c.dataset.minutes;return !(m>=0)?'':m<=120?'krotko':m<=240?'pol-dnia':'caly-dzien';};
 const order=new Map(cards.map((c,i)=>[c,i]));
 // Keep the choice on this history entry, independently of language, other
 // tabs and the user's route library. Storage may be unavailable in Safari.
 const stateKey='trailvisionDiscovery';
 function readState(){try{return history.state?.[stateKey];}catch{return null;}}
 function restoreChoice(){
  const state=readState();
  if(![1,2].includes(state?.version)||!buttons.some(button=>button.dataset.region===state.selected))return null;
  selected=state.selected;expanded=state.expanded===true;if(state.version===2)choice={...choice,...state.choice};return state;
 }
 function savePosition(){
  try{history.replaceState({...history.state,[stateKey]:{version:2,selected,expanded,choice,y:scrollY}},'');}catch{}
 }
 // Shortcuts such as /?czas=krotko#trasy preselect a time range on a fresh visit.
 try{const wanted=new URLSearchParams(location.search).get('czas');if(['krotko','pol-dnia','caly-dzien'].includes(wanted))choice.time=wanted;}catch{}
 restoreChoice();
 function render(){
  const matching=cards.filter(card=>(selected==='all'||(card.dataset.routeRegion===selected||selected==='swiss-alps'&&card.dataset.routeRegion==='swiss-engadin'))
   &&(!choice.time||time(card)===choice.time)&&(!choice.effort||effort(card)===choice.effort));
  const key=choice.sort.replace('-',''),sign=choice.sort.startsWith('-')?-1:1;
  if(key)matching.sort((a,b)=>sign*(a.dataset[key]-b.dataset[key])||order.get(a)-order.get(b));else matching.sort((a,b)=>order.get(a)-order.get(b));
  const parent=cards[0]?.parentNode;if(parent?.append)for(const card of [...matching,...cards.filter(c=>!matching.includes(c))])parent.append(card);
  const limit=root.dataset?.routeDiscovery==='all'?Infinity:mobile.matches?3:6,visible=new Set(expanded?matching:matching.slice(0,limit));
  for(const card of cards)card.hidden=!visible.has(card);
  for(const button of buttons)button.setAttribute('aria-pressed',String(button.dataset.region===selected));
  for(const select of selects)select.value=choice[select.dataset.filter]||'';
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
 for(const select of selects)select.addEventListener('change',()=>{choice[select.dataset.filter]=select.value;expanded=false;render();savePosition();});
 reset?.addEventListener('click',()=>{selected='all';choice={time:'',effort:'',sort:''};expanded=false;render();savePosition();});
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
 render();filters.hidden=false;count.hidden=false;if(refine)refine.hidden=false;
})();
