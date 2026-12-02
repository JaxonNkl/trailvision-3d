(()=>{
 const KEY='trailvision-visit-counted-v1';
 const labels={pl:'Odwiedziny',en:'Visits',de:'Besuche'};
 let request,visits=null;
 const paint=count=>{
  const language=document.documentElement.lang||'pl';
  const number=new Intl.NumberFormat(language).format(count);
  visits=count;
  const text=`${labels[language]||labels.pl}: ${number}`;
  // Writing text is itself a DOM change: only write when it differs, or the
  // observer below would repaint forever and freeze the page.
  document.querySelectorAll('[data-visit-count]').forEach(node=>{if(node.textContent!==text)node.textContent=text;});
 };
 const update=()=>{
  if(request)return request;
  request=(async()=>{
   let counted=false;
   try{counted=Boolean(sessionStorage.getItem(KEY));}catch{}
   // Automated browsers (tests, crawlers) only read the total, never add to it.
   try{if(navigator.webdriver)counted=true;}catch{}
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
 // Only react to new counter elements appearing (e.g. a re-rendered footer),
 // never to changes inside a counter, which this script makes itself.
 const insideCounter=node=>(node.nodeType===1?node:node.parentElement)?.closest?.('[data-visit-count]');
 const observer=new MutationObserver(records=>{
  if(records.every(record=>insideCounter(record.target)))return;
  if(!document.querySelector('[data-visit-count]'))return;
  if(visits!==null)paint(visits);else void update();
 });
 observer.observe(document.documentElement,{childList:true,subtree:true});
 document.addEventListener('trailvision:language',()=>{if(visits!==null)paint(visits);});
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>void update(),{once:true});
 else void update();
})();
