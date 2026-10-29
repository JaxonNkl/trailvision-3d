// Native scroll; bounded descent; no idle animation loop.
(()=>{
 const photo=document.querySelector('.mountain-photo');if(!photo)return;
 const scene=document.querySelector('.mountain-scene');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'),small=matchMedia('(max-width:700px)');
 const journey=document.body.matches('.scenic-journey,.scenic-catalog');
 const header=document.querySelector('.site-header');
 const sections=journey?[...document.querySelectorAll('main section[id]')].filter(section=>['pasma','trasy','poradnik'].includes(section.id)):[];
 const links=[...document.querySelectorAll('.site-header>nav:first-of-type>a')];
 const hero=journey?document.querySelector('.hero-copy'):null;
 const note=journey?document.querySelector('.summit-note'):null;
 let active='',frame=0,range=1,headerBottom=0,positions=[],stops=[],lastProgress=-1;
 let viewportWidth=innerWidth,viewportHeight=innerHeight,renderedProgress=null,lastTime=0;
 const clamp=value=>Math.min(1,Math.max(0,value));
 function progressAt(y){
  const position=Math.min(range,Math.max(0,y));
  for(let i=1;i<stops.length;i++){
   const [end,to]=stops[i],[start,from]=stops[i-1];
   if(position<=end){const t=(position-start)/(end-start);return from+(to-from)*t*t*(3-2*t);}
  }
  return 1;
 }
 function updateNavigation(){
  const marker=Math.max(0,window.scrollY)+headerBottom+viewportHeight*.22;
  let current='';
  for(const section of positions)if(section.top<=marker&&section.bottom>marker)current=section.id;
  if(current===active)return;active=current;
  for(const link of links){if(link.hash==='#'+current&&current)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current');}
 }
 function draw(time){
  frame=0;if(document.hidden)return;
  updateNavigation();
  if(reduced.matches){
   photo.style.transform='none';scene?.style.setProperty('--journey-progress','0');
   if(hero)hero.style.transform='none';if(note)note.style.transform='none';
   lastProgress=-1;renderedProgress=null;lastTime=0;return;
  }
  const target=clamp(progressAt(window.scrollY)),mobile=small.matches;
  // A short, time-based catch-up absorbs coarse iOS scroll deliveries. It
  // settles fully, so there is no background animation once scrolling stops.
  const dt=lastTime?Math.min(50,Math.max(1,time-lastTime)):16.67;lastTime=time;
  if(renderedProgress===null||!mobile)renderedProgress=target;
  else renderedProgress+=(target-renderedProgress)*(1-Math.exp(-dt/65));
  if(Math.abs(target-renderedProgress)<.00015)renderedProgress=target;
  const p=renderedProgress;
  // Move into the valley as nearby ground rises out of the frame. Scale and
  // vertical travel are coupled to keep every edge covered, even on overscroll.
  if(p!==lastProgress){
   const approach=Math.log1p(p*1.6)/Math.log(2.6);
   photo.style.transform=`translate3d(${(-approach*(mobile?2:4)).toFixed(3)}%,${(-approach*(mobile?14:19)).toFixed(3)}%,0) scale(${(1+approach*(mobile?.38:.62)).toFixed(4)})`;
   scene?.style.setProperty('--journey-progress',p.toFixed(4));
   lastProgress=p;
  }
   const departure=clamp(Math.max(0,window.scrollY)/Math.max(1,viewportHeight));
  if(hero)hero.style.transform=mobile?'none':`translate3d(0,${(departure*64).toFixed(2)}px,0)`;
  if(note)note.style.transform=mobile?'none':`translate3d(0,${(-departure*32).toFixed(2)}px,0)`;
  if(p!==target)queue();
 }
 function queue(){if(!frame&&!document.hidden)frame=requestAnimationFrame(draw);}
 function measure(){
  range=Math.max(1,document.documentElement.scrollHeight-viewportHeight);
  const y=window.scrollY;
  headerBottom=header?.getBoundingClientRect().bottom||0;
  positions=sections.map(section=>{const box=section.getBoundingClientRect();return {id:section.id,top:box.top+y,bottom:box.bottom+y};});
  stops=[[0,0]];
  if(positions.length){
   const weights={pasma:.34,trasy:.62,poradnik:.82};
   for(const section of positions){const at=Math.min(range,Math.max(0,section.top));if(at>stops.at(-1)[0]&&at<range)stops.push([at,weights[section.id]]);}
  }else if(range>viewportHeight*1.4)stops.push([Math.min(range-1,viewportHeight),.38]);
  stops.push([range,1]);lastProgress=-1;queue();
 }
 function resize(){
  // Safari expands/collapses its chrome while scrolling. A height-only resize
  // must not rescale the photograph or rebuild its descent stops mid-gesture.
  if(small.matches&&innerWidth===viewportWidth){queue();return;}
  viewportWidth=innerWidth;viewportHeight=innerHeight;measure();
 }
 addEventListener('scroll',queue,{passive:true});addEventListener('resize',resize,{passive:true});
 addEventListener('pageshow',measure);addEventListener('load',measure,{once:true});
 addEventListener('pagehide',()=>{cancelAnimationFrame(frame);frame=0;});
 reduced.addEventListener('change',queue);small.addEventListener('change',measure);
 document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(frame);frame=0;}else measure();});
 document.querySelectorAll('details').forEach(item=>item.addEventListener('toggle',measure));
 // Track layout changes from filtering and translations.
 if('ResizeObserver' in window){const content=document.querySelector('main');if(content)new ResizeObserver(measure).observe(content);}
 // Entrances never gate content access.
 if(journey&&'IntersectionObserver' in window&&!reduced.matches){
  const observer=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){entry.target.classList.add('is-visible');observer.unobserve(entry.target);}},{rootMargin:'0px 0px 40px 0px',threshold:.05});
  const targets=document.querySelectorAll('.journey-reveal');
  targets.forEach(target=>observer.observe(target));document.body.classList.add('motion-ready');
  reduced.addEventListener('change',()=>{if(reduced.matches){observer.disconnect();document.body.classList.remove('motion-ready');}});
 }
 measure();
})();
