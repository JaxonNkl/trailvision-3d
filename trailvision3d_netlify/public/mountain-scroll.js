// One composited photo; native scrolling stays in charge. No animation loop at rest.
(()=>{
 const photo=document.querySelector('.mountain-photo');if(!photo)return;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'),small=matchMedia('(max-width:700px)');
 let frame=0,range=1;
 function draw(){
  frame=0;if(document.hidden)return;
  if(reduced.matches){photo.style.transform='none';return;}
  const p=Math.min(1,Math.max(0,window.scrollY/range)),mobile=small.matches;
  photo.style.transform=`translate3d(${(-p*(mobile?1:3)).toFixed(3)}%,${(-p*(mobile?7:13)).toFixed(3)}%,0) scale(${(1+p*(mobile?.06:.15)).toFixed(4)})`;
 }
 function queue(){if(!frame)frame=requestAnimationFrame(draw);}
 function measure(){range=Math.max(1,document.documentElement.scrollHeight-innerHeight);queue();}
 addEventListener('scroll',queue,{passive:true});addEventListener('resize',measure,{passive:true});
 addEventListener('pageshow',measure);addEventListener('load',measure,{once:true});
 reduced.addEventListener('change',queue);small.addEventListener('change',measure);
 document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(frame);frame=0;}else measure();});
 // FAQ expansion also changes the scroll range.
 document.querySelectorAll('details').forEach(item=>item.addEventListener('toggle',measure));
 measure();
})();
