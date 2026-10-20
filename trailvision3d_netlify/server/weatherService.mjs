import {weatherPlaces,forecastAllowed,observation,forecast} from '../src/weatherData.mjs';
const inFlight=new Map();
const IMGW='https://danepubliczne.imgw.pl/api/data/meteo';
const MET='https://api.met.no/weatherapi/locationforecast/2.0/compact';
// This cache is shared within each Cloudflare location, not per visitor. Keep
// expired data briefly for conditional revalidation; never relabel it as fresh.
export async function cachedWeather({id,url,fetcher,cache,origin,now=Date.now()}){
 const key=new Request(origin+'/__weather-cache/v1/'+id);
 const lock=key.url;
 if(inFlight.has(lock))return inFlight.get(lock);
 const work=(async()=>{
  let previous;
  try{const response=await cache?.match(key);if(response)previous=await response.json();}catch{}
  if(previous?.nextFetchAt>now)return previous.body;
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),7000);
  try{
   const headers={'User-Agent':'TRAILVISION (https://trailvision.pl/; trailvision3d@gmail.com)','Accept':'application/json'};
   if(previous?.lastModified)headers['If-Modified-Since']=previous.lastModified;
   const response=await fetcher(url,{headers,signal:controller.signal});
   if(!response.ok&&response.status!==304)throw Error('Weather provider unavailable');
   const body=response.status===304?previous?.body:await response.json();
   if(!body)throw Error('Missing weather body');
   const expires=Date.parse(response.headers.get('Expires'));
   const nextFetchAt=Number.isFinite(expires)&&expires>now?expires:now+10*60000;
   const entry={body,nextFetchAt,lastModified:response.headers.get('Last-Modified')||previous?.lastModified||null};
   try{await cache?.put(key,new Response(JSON.stringify(entry),{headers:{'Content-Type':'application/json','Cache-Control':'public,max-age=86400'}}));}catch{}
   return body;
  }catch{
   if(previous){
    try{await cache?.put(key,new Response(JSON.stringify({...previous,nextFetchAt:now+120000}),{headers:{'Cache-Control':'public,max-age=86400'}}));}catch{}
    return previous.body;
   }
   try{await cache?.put(key,new Response(JSON.stringify({body:null,nextFetchAt:now+120000}),{headers:{'Cache-Control':'public,max-age=120'}}));}catch{}
   return null;
  }finally{clearTimeout(timer);}
 })();
 inFlight.set(lock,work);
 try{return await work;}finally{if(inFlight.get(lock)===work)inFlight.delete(lock);}
}
export async function weatherResponse(request,{fetcher=fetch,cache,now=Date.now()}={}){
 if(request.method!=='GET')return new Response('Method not allowed',{status:405,headers:{Allow:'GET'}});
 const urlInfo=new URL(request.url),origin=urlInfo.origin,regionId=urlInfo.searchParams.get('region')||'karkonosze-izery';
 let selected;try{selected=weatherPlaces(regionId);}catch{return new Response('Unknown region',{status:400});}
 const read=(id,url)=>cachedWeather({id,url,fetcher,cache,origin,now});
 const raw=await read('imgw-meteo',IMGW);
 const rows=Array.isArray(raw)?raw:[];
 // Missing observations use an explicitly labelled model according to regional
 // policy. Never substitute a distant station for a selected place.
 const places=await Promise.all(selected.map(async place=>{
  const observed=observation(place,rows,now);if(observed)return observed;
  if(!forecastAllowed(regionId,place))return {id:place.id,name:place.name,kind:'unavailable'};
  const url=MET+`?lat=${place.lat}&lon=${place.lon}&altitude=${place.altitude}`;
  const data=await read('met-'+place.id,url);
  return forecast(place,data,now)||{id:place.id,name:place.name,kind:'unavailable'};
 }));
 return new Response(JSON.stringify({regionId,places,fetchedAt:new Date(now).toISOString()}),{headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'public,max-age=120','X-Content-Type-Options':'nosniff'}});
}
