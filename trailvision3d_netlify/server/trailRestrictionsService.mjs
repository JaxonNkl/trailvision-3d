import {RESTRICTION_SOURCES,restrictionQuery,normaliseRestrictions} from '../src/trailRestrictions.mjs';
const pending=new Map();
export async function trailRestrictionsResponse(request,{fetcher=fetch,cache,now=Date.now()}={}){
 const region=new URL(request.url).searchParams.get('region')||'karkonosze-izery',source=Object.hasOwn(RESTRICTION_SOURCES,region)?RESTRICTION_SOURCES[region]:null;
 const headers={'Content-Type':'application/json; charset=utf-8','X-Content-Type-Options':'nosniff'};
 if(!source)return new Response(JSON.stringify({error:'Unknown region'}),{status:400,headers});
 const base={regionId:region,source:source.name,url:source.url,coverage:source.coverage,records:[]};
 if(!source.layer)return new Response(JSON.stringify({...base,state:'unavailable',checkedAt:new Date(now).toISOString()}),{headers:{...headers,'Cache-Control':'no-store'}});
 const key=new Request(new URL('/__trail-restrictions/v1/'+region,request.url));
 async function read(){
  try{const cached=await cache?.match(key);if(cached){const value=await cached.json(),age=now-Date.parse(value.fetchedAt);if(age>=0&&age<120000)return value;}}catch{}
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),8000);
  try{
   const response=await fetcher(source.layer+'?'+restrictionQuery(region),{signal:controller.signal,headers:{Accept:'application/json'}});
   if(!response.ok||Number(response.headers?.get('content-length')||0)>2000000)throw Error('Source unavailable');
   const text=await response.text();if(text.length>2000000)throw Error('Source too large');
   const records=normaliseRestrictions(JSON.parse(text),region),value={...base,state:'available',fetchedAt:new Date(now).toISOString(),records};
   try{await cache?.put(key,new Response(JSON.stringify(value),{headers:{'Cache-Control':'public,max-age=120'}}));}catch{}
   return value;
  }finally{clearTimeout(timer);}
 }
 try{let work=pending.get(key.url);if(!work){work=read().finally(()=>pending.delete(key.url));pending.set(key.url,work);}return new Response(JSON.stringify(await work),{headers:{...headers,'Cache-Control':'public,max-age=60'}});}
 catch{return new Response(JSON.stringify({...base,state:'unavailable',checkedAt:new Date(now).toISOString()}),{status:503,headers:{...headers,'Cache-Control':'no-store'}});}
}
