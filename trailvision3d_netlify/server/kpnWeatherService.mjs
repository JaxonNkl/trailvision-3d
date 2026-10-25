import {KPN_WEATHER_URL,parseKpnWeather} from '../src/kpnWeather.mjs';
const pending=new Map(),LIMIT=4*1024*1024;
export async function boundedText(response,limit=LIMIT){
 if(Number(response.headers.get('Content-Length'))>limit)throw Error('KPN response too large');
 const reader=response.body?.getReader();if(!reader)throw Error('Missing KPN body');
 const decoder=new TextDecoder();let size=0,result='';
 try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>limit)throw Error('KPN response too large');result+=decoder.decode(value,{stream:true});}return result+decoder.decode();}
 finally{await reader.cancel().catch(()=>{});reader.releaseLock();}
}
export async function kpnWeatherResponse(request,{fetcher=fetch,cache,now=Date.now()}={}){
 const headers={'Content-Type':'application/json; charset=utf-8','X-Content-Type-Options':'nosniff'};
 if(request.method!=='GET')return new Response('Method not allowed',{status:405,headers:{Allow:'GET'}});
 const key=new Request(new URL('/__kpn-weather/v1',request.url));
 async function read(){
  try{const found=await cache?.match(key);if(found){const data=await found.json(),age=now-Date.parse(data.checkedAt);if(age>=0&&age<(data.state==='available'?300000:60000))return data;}}catch{}
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),10000);
  let result,stage='fetch',upstreamStatus=null;
  try{
   const response=await fetcher(KPN_WEATHER_URL,{signal:controller.signal,headers:{Accept:'text/html','Accept-Language':'pl-PL,pl;q=0.9','User-Agent':'TRAILVISION (https://trailvision.pl/; trailvision3d@gmail.com)'}});
   upstreamStatus=response.status;stage='http';if(!response.ok)throw Error('KPN unavailable');
   stage='type';if(!response.headers.get('Content-Type')?.includes('text/html'))throw Error('KPN response type');
   stage='body';const html=await boundedText(response);stage='parse';
   result={state:'available',source:'Karkonoski Park Narodowy',url:KPN_WEATHER_URL,checkedAt:new Date(now).toISOString(),notices:parseKpnWeather(html)};
  }catch{result={state:'unavailable',source:'Karkonoski Park Narodowy',url:KPN_WEATHER_URL,checkedAt:new Date(now).toISOString(),notices:[],failure:{stage,status:upstreamStatus}};}
  finally{clearTimeout(timeout);}
  try{await cache?.put(key,new Response(JSON.stringify(result),{headers:{'Cache-Control':'public,max-age='+(result.state==='available'?300:60)}}));}catch{}
  return result;
 }
 let task=pending.get(key.url);if(!task){task=read().finally(()=>pending.delete(key.url));pending.set(key.url,task);}
 const result=await task;
 return new Response(JSON.stringify(result),{status:result.state==='available'?200:503,headers:{...headers,'Cache-Control':result.state==='available'?'public,max-age=60':'no-store'}});
}
