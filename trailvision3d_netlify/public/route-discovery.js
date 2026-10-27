// Progressive enhancement: all route links remain available without JavaScript.
(()=>{
 const root=document.querySelector('[data-route-discovery]');if(!root)return;
 const filters=root.querySelector('.route-filters'),buttons=[...filters.querySelectorAll('button[data-region]')];
 const cards=[...root.querySelectorAll('[data-route-region]')],count=root.querySelector('.route-results-count');
 const more=root.querySelector('.route-show-more'),empty=root.querySelector('.route-empty');
 const mobile=matchMedia('(max-width:700px)');let selected='all',expanded=false;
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
  selected=button.dataset.region;expanded=false;render();
 });
 more.addEventListener('click',()=>{expanded=!expanded;render();if(!expanded)more.scrollIntoView({block:'center',behavior:'instant'});});
 mobile.addEventListener('change',render);
 render();filters.hidden=false;count.hidden=false;
})();
