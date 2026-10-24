// Native scrolling stays in charge. No animation loop at rest or hidden content without JS.
(()=>{
 const photo=document.querySelector('.mountain-photo');if(!photo)return;
 const scene=document.querySelector('.mountain-scene');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'),small=matchMedia('(max-width:700px)');
 const journey=document.body.matches('.scenic-journey,.scenic-catalog');
 const header=document.querySelector('.site-header');
 const sections=journey?[...document.querySelectorAll('main section[id]')].filter(section=>['pasma','trasy','poradnik'].includes(section.id)):[];
 const links=[...document.querySelectorAll('.site-header>nav:first-of-type>a')];
 let active='',frame=0,range=1;
 function updateNavigation(){
  const marker=(header?.getBoundingClientRect().bottom||0)+innerHeight*.22;
  let current='';
  for(const section of sections){const box=section.getBoundingClientRect();if(box.top<=marker&&box.bottom>marker)current=section.id;}
  if(current===active)return;active=current;
  for(const link of links){if(link.hash==='#'+current&&current)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current');}
 }

 function draw(){
  frame=0;if(document.hidden)return;
  updateNavigation();
  if(reduced.matches){photo.style.transform='none';scene?.style.setProperty('--journey-progress','0');return;}
  const p=Math.min(1,Math.max(0,window.scrollY/range)),mobile=small.matches;
  photo.style.transform=`translate3d(${(-p*(mobile?1:3)).toFixed(3)}%,${(-p*(mobile?7:13)).toFixed(3)}%,0) scale(${(1+p*(mobile?.06:.15)).toFixed(4)})`;
  if(journey)scene?.style.setProperty('--journey-progress',p.toFixed(4));
 }
 function queue(){if(!frame)frame=requestAnimationFrame(draw);}
 function measure(){const height=document.documentElement.scrollHeight-innerHeight;range=Math.max(1,journey?Math.min(height,innerHeight*3):height);queue();}
 addEventListener('scroll',queue,{passive:true});addEventListener('resize',measure,{passive:true});
 addEventListener('pageshow',measure);addEventListener('load',measure,{once:true});
 addEventListener('pagehide',()=>{cancelAnimationFrame(frame);frame=0;});
 reduced.addEventListener('change',queue);small.addEventListener('change',measure);
 document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(frame);frame=0;}else measure();});
 // FAQ expansion also changes the scroll range.
 document.querySelectorAll('details').forEach(item=>item.addEventListener('toggle',measure));
 // Small one-time entrances never gate navigation or access to text.
 if(journey&&'IntersectionObserver' in window&&!reduced.matches){
  const observer=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){entry.target.classList.add('is-visible');observer.unobserve(entry.target);}},{rootMargin:'0px 0px 40px 0px',threshold:.05});
  const targets=document.querySelectorAll('.journey-reveal');
  targets.forEach(target=>observer.observe(target));document.body.classList.add('motion-ready');
  reduced.addEventListener('change',()=>{if(reduced.matches){observer.disconnect();document.body.classList.remove('motion-ready');}});
 }
 measure();
})();
