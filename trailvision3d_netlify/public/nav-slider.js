// Header tab slider (desktop): each section is a dot; the active one stretches into a
// bold line with its name above, the others move aside on a spring. Pointing at a dot
// previews it. The real links and the mountain menu stay in place, only restyled.
(()=>{
 const ink=a=>`rgba(242,239,230,${a})`;
 const OMEGA=14,ZETA=0.68,IDLE=58,DOT=29,H=52,CY=38,TRAIL=[6,5,4,3,2,1];
 // Damped spring toward 0/1, advanced with the exact solution (springF(14, 0.68) from rest),
 // so a change of target mid-way continues smoothly from the current position and speed.
 const WD=OMEGA*Math.sqrt(1-ZETA*ZETA),A=ZETA*OMEGA;
 const stepSpring=(s,target,dt)=>{const e0=s.x-target,B=(s.v+A*e0)/WD,d=Math.exp(-A*dt),c=Math.cos(WD*dt),n=Math.sin(WD*dt);s.x=target+d*(e0*c+B*n);s.v=d*(s.v*c-(A*B+e0*WD)*n);};
 const clamp=x=>Math.max(0,Math.min(1,x));
 // Slots left to right, centred: idle at least 58 px (wide enough for the name), active idle + span px. Dot 29 px from the slot start.
 const layout=(ks,span,center,idle=ks.map(()=>IDLE))=>{const widths=ks.map((k,i)=>idle[i]+span*k),total=widths.reduce((a,b)=>a+b,0);let left=center-total/2;return widths.map((w,i)=>{const slot={left,width:w,x:left+DOT,k:ks[i]};left+=w;return slot;});};
 const api={stepSpring,layout,clamp};
 if(typeof window==='undefined'||!window.document){globalThis.__navSlider=api;return;}
 globalThis.__navSlider=api;
 const nav=document.querySelector('header.site-header>nav:first-of-type');
 if(!nav)return;
 const items=[...nav.children].filter(el=>el.matches('details.mountain-menu,a:not(.button)')).slice(0,3);
 if(items.length<2)return;
 const desktop=matchMedia('(min-width:781px)'),still=matchMedia('(prefers-reduced-motion:reduce)');
 const strip=()=>location.pathname.replace(/^\/(en|de)(?=\/)/,'');
 // Which tab belongs to this page: route and guide pages by path, mountain pages to the first tab.
 const indexOfHash=hash=>items.findIndex(el=>(el.getAttribute('href')||'').endsWith(hash));
 const pageTab=()=>{const path=strip();if(/^\/(trasy|routes|touren)\//.test(path))return Math.max(0,indexOfHash('#trasy'));if(/^\/(poradnik|guide|ratgeber)\//.test(path))return Math.max(0,indexOfHash('#poradnik'));return 0;};
 let root,canvas,ctx,labels=[],idle=[],springs,current=pageTab(),preview=null,frame=0,last=0,history=[],taps=[],span=90,observer;
 const target=()=>preview??current;
 function wrap(){
  root=document.createElement('div');root.className='nav-slider';
  canvas=document.createElement('canvas');canvas.className='nav-slider-canvas';canvas.setAttribute('aria-hidden','true');
  items[0].before(root);root.append(canvas,...items);
  labels=items.map(item=>{
   const host=item.matches('details')?item.querySelector('summary'):item;
   const clip=document.createElement('span');clip.className='nav-slider-clip';
   const text=document.createElement('span');text.className='nav-slider-label';
   for(const node of [...host.childNodes])if(node.nodeType===3&&node.textContent.trim())text.append(node);
   clip.append(text);host.prepend(clip);item.classList.add('nav-slider-item');
   return {item,host,clip,text};
  });
  // The active line is as long as the longest name (at least 90 px), so no name is cut.
  span=Math.max(90,...labels.map(l=>Math.ceil(l.text.scrollWidth)+4));
  // Inactive tabs keep their name visible (dimmed) instead of a bare dot, so every section is readable.
  idle=labels.map(l=>Math.max(IDLE,Math.ceil(l.text.scrollWidth)+DOT+12));
  root.style.width=(idle.reduce((a,b)=>a+b,0)+span+48)+'px';
  springs=items.map((_,i)=>({x:i===target()?1:0,v:0}));
  ctx=canvas.getContext('2d');resize();
  root.addEventListener('pointerover',event=>{const i=items.findIndex(el=>el.contains(event.target));if(i>=0&&i!==preview){preview=i;wake();}});
  root.addEventListener('pointerleave',()=>{preview=null;wake();});
  root.addEventListener('focusin',event=>{const i=items.findIndex(el=>el.contains(event.target));if(i>=0){preview=i;wake();}});
  root.addEventListener('focusout',event=>{if(!root.contains(event.relatedTarget)){preview=null;wake();}});
  root.addEventListener('click',event=>{const i=items.findIndex(el=>el.contains(event.target));if(i<0)return;const slot=layout(springs.map(s=>Math.max(0,s.x)),span,root.clientWidth/2,idle)[i];taps.push({x:slot.x,start:performance.now()});current=i;preview=i;wake();});
  watchSections();wake();
 }
 function unwrap(){
  if(!root)return;cancelAnimationFrame(frame);frame=0;observer?.disconnect();
  for(const {item,host,clip,text} of labels){host.prepend(...text.childNodes);clip.remove();item.classList.remove('nav-slider-item');item.style.cssText='';clip.style.cssText='';}
  root.before(...items);root.remove();root=null;
 }
 // Home page: the tab of the last section whose top has passed 40% of the screen;
 // above the first section (the hero) the first tab.
 function watchSections(){
  const sections=items.map(el=>{const href=el.getAttribute('href')||'';const id=el.matches('details')?'pasma':href.includes('#')?href.split('#')[1]:'';return id&&document.getElementById(id);});
  if(!sections.some(Boolean))return;
  let pending=0;
  const update=()=>{pending=0;const line=innerHeight*0.4;let best=-1,top=-Infinity;
   sections.forEach((section,i)=>{if(!section)return;const y=section.getBoundingClientRect().top;if(y<=line&&y>top){top=y;best=i;}});
   const next=best<0?0:best;if(next!==current){current=next;wake();}};
  const onScroll=()=>{if(!pending)pending=requestAnimationFrame(update);};
  addEventListener('scroll',onScroll,{passive:true});observer={disconnect:()=>removeEventListener('scroll',onScroll)};update();
 }
 function resize(){const dpr=Math.min(3,window.devicePixelRatio||1),w=root.clientWidth+80;canvas.width=Math.round(w*dpr);canvas.height=Math.round(H*dpr);canvas.style.width=w+'px';canvas.style.height=H+'px';ctx.setTransform(dpr,0,0,dpr,40*dpr,0);}
 function wake(){if(root&&!frame){last=performance.now();frame=requestAnimationFrame(tick);}}
 function tick(now){
  frame=0;const dt=Math.min(0.05,(now-last)/1000);last=now;
  springs.forEach((s,i)=>{if(still.matches){s.x=i===target()?1:0;s.v=0;}else stepSpring(s,i===target()?1:0,dt);});
  const slots=layout(springs.map(s=>Math.max(0,s.x)),span,root.clientWidth/2,idle);
  history.push({t:now,slots});while(history.length&&now-history[0].t>260)history.shift();
  taps=taps.filter(tap=>now-tap.start<400);
  draw(now,slots);place(slots);
  const moving=springs.some((s,i)=>Math.abs(s.v)>0.002||Math.abs(s.x-(i===target()?1:0))>0.002);
  const trailing=history.length>1&&history[0].slots.some((slot,i)=>Math.abs(slot.k-slots[i].k)>0.002);
  if(moving||trailing||taps.length)frame=requestAnimationFrame(tick);else history=[];
 }
 function draw(now,slots){
  const w=root.clientWidth;ctx.clearRect(-40,0,w+80,H);ctx.lineCap='round';
  ctx.lineWidth=1;ctx.strokeStyle=ink(0.10);ctx.beginPath();ctx.moveTo(0,CY+14);ctx.lineTo(w,CY+14);ctx.stroke();
  if(!still.matches)for(const k of TRAIL){
   const at=now-30*k,past=history.find(h=>h.t>=at)||history[0];if(!past)continue;
   ctx.strokeStyle=ink(0.04+0.025*(6-k));
   for(const slot of past.slots)if(slot.k>0.02){ctx.beginPath();ctx.moveTo(slot.x,CY+14);ctx.lineTo(slot.x+span*slot.k,CY+14);ctx.stroke();}
  }
  for(const slot of slots){
   const k=clamp(slot.k);
   if(slot.k>0.01){ctx.lineWidth=7;ctx.strokeStyle=ink(1);ctx.beginPath();ctx.moveTo(slot.x,CY);ctx.lineTo(slot.x+span*slot.k,CY);ctx.stroke();}
   ctx.fillStyle=ink(0.35+0.65*k);ctx.beginPath();ctx.arc(slot.x,CY,2.6+0.9*k,0,Math.PI*2);ctx.fill();
  }
  for(const tap of taps){
   const a=(now-tap.start)/1000,op=clamp(1-(a-0.12)/0.25);ctx.lineWidth=1;
   ctx.strokeStyle=ink(0.35*op);ctx.beginPath();ctx.arc(tap.x,CY,20,0,Math.PI*2);ctx.stroke();
   ctx.strokeStyle=ink(0.3*(1-a/0.4));ctx.beginPath();ctx.arc(tap.x,CY,20+110*a,0,Math.PI*2);ctx.stroke();
  }
 }
 // The real link or menu button covers its slot; its name fades in above the line.
 function place(slots){
  slots.forEach((slot,i)=>{
   const {item,clip,text}=labels[i],k=slot.k;
   item.style.transform=`translateX(${slot.left}px)`;item.style.width=slot.width+'px';
   clip.style.width=Math.max(idle[i]-DOT+8,span*k+12)+'px';clip.style.opacity=String(0.62+0.38*clamp((k-0.3)/0.6));
   text.style.transform=`translateX(${10*k-2}px)`;
   item.classList.toggle('is-active',i===current);
  });
 }
 const apply=()=>{if(desktop.matches&&!root)wrap();else if(!desktop.matches&&root)unwrap();};
 desktop.addEventListener('change',apply);addEventListener('resize',()=>{if(root){resize();wake();}});
 if(document.fonts?.ready)document.fonts.ready.then(()=>{if(root){unwrap();apply();}});
 apply();
})();
