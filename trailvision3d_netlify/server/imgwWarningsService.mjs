import {IMGW_WARNINGS_URL,IMGW_WARNING_COUNTY,IMGW_ALL_COUNTIES,imgwCoverage,normaliseImgwWarnings} from '../src/imgwWarnings.mjs';
import {boundedText} from './boundedText.mjs';
const pending=new Map();
export async function imgwWarningsResponse(request,{fetcher=fetch,cache,now=Date.now()}={}){
 if(request.method!=='GET')return new Response('Method not allowed',{status:405,headers:{Allow:'GET'}});
 const url=new URL(request.url),params=url.searchParams,legacy=!params.has('region')&&!params.has('pasmo');
 const coverage=legacy?undefined:imgwCoverage(params.get('region'),params.get('pasmo'));
 if(!legacy&&(!coverage||params.getAll('region').length!==1||params.getAll('pasmo').length!==1))return new Response('Unsupported warning coverage',{status:400,headers:{'Cache-Control':'no-store'}});
 const counties=coverage?.counties||[IMGW_WARNING_COUNTY];
 // One upstream snapshot per origin/cache location serves all prepared regions.
 const key=new Request(new URL('/__imgw-warnings/v2/all/'+IMGW_ALL_COUNTIES.join('-'),request.url));
 async function read(){
  try{const hit=await cache?.match(key);if(hit){const body=await hit.json(),age=now-Date.parse(body.checkedAt);if(age>=0&&age<(body.state==='available'?300000:60000))return body;}}catch{}
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),10000);
  const base={source:'IMGW-PIB',url:IMGW_WARNINGS_URL,checkedAt:new Date(now).toISOString()};let value;
  try{
   const response=await fetcher(IMGW_WARNINGS_URL,{signal:controller.signal,headers:{Accept:'application/json','User-Agent':'TRAILVISION (https://trailvision.pl/; trailvision3d@gmail.com)'}});
   if(!response.ok)throw Error('IMGW unavailable');
   value={...base,state:'available',warnings:normaliseImgwWarnings(JSON.parse(await boundedText(response,1024*1024)),IMGW_ALL_COUNTIES)};
  }catch{value={...base,state:'unavailable',warnings:[]};}finally{clearTimeout(timeout);}
  try{await cache?.put(key,new Response(JSON.stringify(value),{headers:{'Cache-Control':'public,max-age='+(value.state==='available'?300:60)}}));}catch{}
  return value;
 }
 let work=pending.get(key.url);if(!work){work=read().finally(()=>pending.delete(key.url));pending.set(key.url,work);}const data=await work;
 const warnings=data.warnings.flatMap(item=>{const matched=item.counties.filter(code=>counties.includes(code));return matched.length?[{...item,counties:matched}]:[];});
 const value={...data,...(legacy?{county:IMGW_WARNING_COUNTY}:{version:2,coverageId:coverage.id,regionId:coverage.region,counties}),warnings};
 return new Response(JSON.stringify(value),{status:value.state==='available'?200:503,headers:{'Content-Type':'application/json; charset=utf-8','X-Content-Type-Options':'nosniff','Cache-Control':value.state==='available'?'public,max-age=60':'no-store'}});
}
