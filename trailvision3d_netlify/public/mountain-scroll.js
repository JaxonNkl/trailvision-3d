(()=>{
const photo=document.querySelector('.mountain-photo');if(!photo)return;
const scene=document.querySelector('.mountain-scene');
const reduced=matchMedia('(prefers-reduced-motion: reduce)'),small=matchMedia('(max-width:700px), (hover:none) and (pointer:coarse)');
const journey=document.body.matches('.scenic-journey,.scenic-catalog');
const header=document.querySelector('.site-header');
const sections=journey?[...document.querySelectorAll('main section[id]')].filter(section=>['pasma','trasy','poradnik'].includes(section.id)):[];
const links=[...document.querySelectorAll('.site-header>nav:first-of-type>a')];
const hero=journey?document.querySelector('.hero-copy'):null;
const note=journey?document.querySelector('.summit-note'):null;
let active='',frame=0,range=1,headerBottom=0,positions=[],stops=[],lastProgress=-1;
let viewWidth=innerWidth,viewHeight=innerHeight;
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
const marker=Math.max(0,window.scrollY)+headerBottom+viewHeight*.22;
let current='';
for(const section of positions)if(section.top<=marker&&section.bottom>marker)current=section.id;
if(current===active)return;active=current;
for(const link of links){if(link.hash==='#'+current&&current)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current');}
}
function draw(){
frame=0;if(document.hidden)return;
updateNavigation();
if(reduced.matches){
photo.style.transform='none';scene?.style.setProperty('--journey-progress','0');
if(hero)hero.style.transform='none';if(note)note.style.transform='none';
lastProgress=-1;return;
}
// Touch scrolling and the photo must share the browser's scroll timeline.
// No JS catch-up, moving text, or repeated style writes on mobile.
if(small.matches){
if(lastProgress!==0){photo.style.transform='';scene?.style.setProperty('--journey-progress','0');if(hero)hero.style.transform='none';if(note)note.style.transform='none';lastProgress=0;}
return;
}
const p=clamp(progressAt(window.scrollY));
if(p!==lastProgress){
const approach=Math.log1p(p*1.6)/Math.log(2.6);
photo.style.transform=`translate3d(${(-approach*4).toFixed(3)}%,${(-approach*19).toFixed(3)}%,0) scale(${(1+approach*.62).toFixed(4)})`;
scene?.style.setProperty('--journey-progress',p.toFixed(4));
lastProgress=p;
}
const departure=clamp(Math.max(0,window.scrollY)/Math.max(1,viewHeight));
if(hero)hero.style.transform=`translate3d(0,${(departure*64).toFixed(2)}px,0)`;
if(note)note.style.transform=`translate3d(0,${(-departure*32).toFixed(2)}px,0)`;
}
function queue(){if(!frame&&!document.hidden)frame=requestAnimationFrame(draw);}
function measure(){
range=Math.max(1,document.documentElement.scrollHeight-viewHeight);
const y=window.scrollY;
headerBottom=header?.getBoundingClientRect().bottom||0;
positions=sections.map(section=>{const box=section.getBoundingClientRect();return {id:section.id,top:box.top+y,bottom:box.bottom+y};});
stops=[[0,0]];
if(positions.length){
const weights={pasma:.34,trasy:.62,poradnik:.82};
for(const section of positions){const at=Math.min(range,Math.max(0,section.top));if(at>stops.at(-1)[0]&&at<range)stops.push([at,weights[section.id]]);}
}else if(range>viewHeight*1.4)stops.push([Math.min(range-1,viewHeight),.38]);
stops.push([range,1]);lastProgress=-1;queue();
}
function resize(){
if(small.matches&&innerWidth===viewWidth){queue();return;}
viewWidth=innerWidth;viewHeight=innerHeight;measure();
}
addEventListener('scroll',queue,{passive:true});addEventListener('resize',resize,{passive:true});
addEventListener('pageshow',measure);addEventListener('load',measure,{once:true});
addEventListener('pagehide',()=>{cancelAnimationFrame(frame);frame=0;});
reduced.addEventListener('change',queue);small.addEventListener('change',measure);
document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(frame);frame=0;}else measure();});
document.querySelectorAll('details').forEach(item=>item.addEventListener('toggle',measure));
if('ResizeObserver' in window){const content=document.querySelector('main');if(content)new ResizeObserver(measure).observe(content);}
if(journey&&'IntersectionObserver' in window&&!reduced.matches){
const observer=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){entry.target.classList.add('is-visible');observer.unobserve(entry.target);}},{rootMargin:'0px 0px 40px 0px',threshold:.05});
const targets=document.querySelectorAll('.journey-reveal');
targets.forEach(target=>observer.observe(target));document.body.classList.add('motion-ready');
reduced.addEventListener('change',()=>{if(reduced.matches){observer.disconnect();document.body.classList.remove('motion-ready');}});
}
measure();
})();
