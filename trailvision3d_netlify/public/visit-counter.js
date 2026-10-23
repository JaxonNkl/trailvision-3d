(()=>{
 const KEY='trailvision-visit-counted-v1';
 const labels={pl:'Odwiedziny',en:'Visits',de:'Besuche'};
 let request,visits=null;
 const paint=count=>{
  const language=document.documentElement.lang||'pl';
  const number=new Intl.NumberFormat(language).format(count);
  visits=count;
  document.querySelectorAll('[data-visit-count]').forEach(node=>{
   node.textContent=`${labels[language]||labels.pl}: ${number}`;
  });
 };
 const update=()=>{
  if(request)return request;
  request=(async()=>{
   let counted=false;
   try{counted=Boolean(sessionStorage.getItem(KEY));}catch{}
   if(!counted){
    try{sessionStorage.setItem(KEY,'pending');}catch{}
    try{
     const response=await fetch('/api/visits',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}',cache:'no-store',keepalive:true});
     if(!response.ok)throw Error('Counter unavailable');
     const data=await response.json();
     if(!Number.isFinite(data.visits))throw Error('Invalid counter response');
     try{sessionStorage.setItem(KEY,'1');}catch{}
     paint(data.visits);
     return;
    }catch{try{sessionStorage.removeItem(KEY);}catch{}return;}
   }
   try{
    const response=await fetch('/api/visits',{cache:'no-store'});
    if(!response.ok)return;
    const data=await response.json();
    if(Number.isFinite(data.visits))paint(data.visits);
   }catch{}
  })();
  return request;
 };
 const observer=new MutationObserver(()=>{if(!document.querySelector('[data-visit-count]'))return;if(visits!==null)paint(visits);else void update();});
 observer.observe(document.documentElement,{childList:true,subtree:true});
 document.addEventListener('trailvision:language',()=>{if(visits!==null)paint(visits);});
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>void update(),{once:true});
 else void update();
})();
