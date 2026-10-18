import {KPN_LAYER,KPN_STATUS_URL,normaliseClosures} from '../src/trailStatus.mjs';
const inFlight=new Map();
export async function trailStatusResponse(request,{fetcher=fetch,cache,now=Date.now()}={}){
 const key=new Request(new URL('/__trail-status/v1',request.url));
 const read=async()=>{
  try{const cached=await cache?.match(key);if(cached){const value=await cached.json();if(now-Date.parse(value.fetchedAt)<300000)return value;}}catch{}
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),8000);
  try{
   const params=new URLSearchParams({f:'json',where:'zamkniety=1',outFields:'objectid,nazwa,zamkniety,zamkniety_od,zamkniety_do,kraj',outSR:'4326',returnGeometry:'true',resultRecordCount:'2000',maxAllowableOffset:'0.00005'});
   const response=await fetcher(KPN_LAYER+'?'+params,{signal:controller.signal,headers:{Accept:'application/json'}});if(!response.ok)throw Error('KPN niedostępny');
   if(Number(response.headers?.get('content-length')||0)>2000000)throw Error('Za duża odpowiedź');const text=await response.text();if(text.length>2000000)throw Error('Za duża odpowiedź');
   const closures=normaliseClosures(JSON.parse(text)),value={state:'available',source:'Karkonoski Park Narodowy',url:KPN_STATUS_URL,fetchedAt:new Date(now).toISOString(),coverage:'Warstwa zamknięć KPN; nie obejmuje wszystkich zarządców i całych Izerów.',closures};
   try{await cache?.put(key,new Response(JSON.stringify(value),{headers:{'Cache-Control':'public,max-age=300'}}));}catch{}
   return value;
  }finally{clearTimeout(timer);}
 };
 try{let work=inFlight.get(key.url);if(!work){work=read().finally(()=>inFlight.delete(key.url));inFlight.set(key.url,work);}return new Response(JSON.stringify(await work),{headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'public,max-age=120','X-Content-Type-Options':'nosniff'}});}
 catch{return new Response(JSON.stringify({state:'unavailable',source:'Karkonoski Park Narodowy',url:KPN_STATUS_URL,checkedAt:new Date(now).toISOString(),closures:[]}),{status:503,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'}});}
}
