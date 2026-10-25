import {IMGW_WARNINGS_URL,IMGW_WARNING_COUNTY,normaliseImgwWarnings} from '../src/imgwWarnings.mjs';
import {boundedText} from './kpnWeatherService.mjs';
const pending=new Map();
export async function imgwWarningsResponse(request,{fetcher=fetch,cache,now=Date.now()}={}){
 if(request.method!=='GET')return new Response('Method not allowed',{status:405,headers:{Allow:'GET'}});
 const key=new Request(new URL('/__imgw-warnings/karkonoski/v1',request.url));
 async function read(){
  try{const hit=await cache?.match(key);if(hit){const body=await hit.json(),age=now-Date.parse(body.checkedAt);if(age>=0&&age<(body.state==='available'?300000:60000))return body;}}catch{}
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),10000);
  const base={source:'IMGW-PIB',url:IMGW_WARNINGS_URL,county:IMGW_WARNING_COUNTY,checkedAt:new Date(now).toISOString()};let value;
  try{
   const response=await fetcher(IMGW_WARNINGS_URL,{signal:controller.signal,headers:{Accept:'application/json','User-Agent':'TRAILVISION (https://trailvision.pl/; trailvision3d@gmail.com)'}});
   if(!response.ok)throw Error('IMGW unavailable');
   value={...base,state:'available',warnings:normaliseImgwWarnings(JSON.parse(await boundedText(response,1024*1024)))};
  }catch{value={...base,state:'unavailable',warnings:[]};}finally{clearTimeout(timeout);}
  try{await cache?.put(key,new Response(JSON.stringify(value),{headers:{'Cache-Control':'public,max-age='+(value.state==='available'?300:60)}}));}catch{}
  return value;
 }
 let work=pending.get(key.url);if(!work){work=read().finally(()=>pending.delete(key.url));pending.set(key.url,work);}const value=await work;
 return new Response(JSON.stringify(value),{status:value.state==='available'?200:503,headers:{'Content-Type':'application/json; charset=utf-8','X-Content-Type-Options':'nosniff','Cache-Control':value.state==='available'?'public,max-age=60':'no-store'}});
}
