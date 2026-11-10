// Shared motion for the map and the site: one spring, one easing family, and
// "reduce motion" respected everywhere. Colours and type come from the existing
// tokens in style.css (--surface-raised, --text, --accent, Inter); nothing new.
export const SPRING={omega:14,zeta:0.68};
const WD=SPRING.omega*Math.sqrt(1-SPRING.zeta**2),A=SPRING.zeta*SPRING.omega;

// Exact damped-spring step: continues smoothly from the current position and speed.
export function stepSpring(state,target,dt){
 const e0=state.x-target,B=(state.v+A*e0)/WD,d=Math.exp(-A*dt),c=Math.cos(WD*dt),s=Math.sin(WD*dt);
 state.x=target+d*(e0*c+B*s);state.v=d*(state.v*c-(A*B+e0*WD)*s);
 return state;
}

export const reducedMotion=()=>typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion:reduce)').matches;

// Animate a number from → to on the spring, calling onFrame(value); resolves when settled.
// A newer call on the same key cancels the older one.
const running=new Map();
export function springTo(key,from,to,onFrame,{velocity=0}={}){
 if(typeof cancelAnimationFrame==='function')cancelAnimationFrame(running.get(key));
 if(reducedMotion()||typeof requestAnimationFrame!=='function'){onFrame(to);return Promise.resolve();}
 const state={x:from,v:velocity};let last=performance.now();
 return new Promise(resolve=>{
  const tick=now=>{
   stepSpring(state,to,Math.min(0.05,(now-last)/1000));last=now;onFrame(state.x);
   if(Math.abs(state.x-to)<0.5&&Math.abs(state.v)<5){onFrame(to);running.delete(key);resolve();return;}
   running.set(key,requestAnimationFrame(tick));
  };
  running.set(key,requestAnimationFrame(tick));
 });
}

// Past the edge a drag moves less and less (rubber band), like a native sheet.
export function rubberBand(overshoot,limit=120){
 const sign=Math.sign(overshoot),x=Math.abs(overshoot);
 return sign*limit*(1-1/(x/limit+1));
}

// Which snap height a released sheet should settle on: the nearest one, unless the
// flick was fast enough (px/s) to carry it to the next one in that direction.
export function nearestSnap(height,snaps,velocity=0){
 const sorted=[...snaps].sort((a,b)=>a-b);
 if(Math.abs(velocity)>600){
  const ahead=velocity<0?sorted.find(s=>s>height+8):[...sorted].reverse().find(s=>s<height-8);
  if(ahead!==undefined)return ahead;
 }
 return sorted.reduce((best,s)=>Math.abs(s-height)<Math.abs(best-height)?s:best,sorted[0]);
}

// Odometer: characters that changed slide in from below, right to left, a little apart.
// The element keeps its full text for assistive technology.
export function rollText(el,text){
 const previous=el.dataset.rollValue??el.textContent??'';
 el.dataset.rollValue=text;el.setAttribute('aria-label',text);
 if(previous===text&&el.querySelector('.roll-char'))return;
 const fresh=[...text],old=[...previous],offset=fresh.length-old.length;
 el.replaceChildren(...fresh.map((ch,i)=>{
  const span=document.createElement('span');span.className='roll-char';span.textContent=ch;span.setAttribute('aria-hidden','true');
  const before=old[i-offset];
  if(previous&&previous!=='—'&&before!==ch&&/[0-9]/.test(ch)&&!reducedMotion()){span.classList.add('is-rolling');span.style.animationDelay=`${(fresh.length-1-i)*28}ms`;}
  return span;
 }));
}
