import {freshRestrictions,validateRestrictionPayload} from './trailRestrictions.mjs';
import {getRegion} from './regionCatalog.mjs';
const cached=new Map<string,any>(),pending=new Map<string,Promise<any>>();
export function loadTrailRestrictions(regionId:string,force=false):Promise<any>{
 if(['swiss-engadin','swiss-alps','rudawy-janowickie','gory-sowie','gory-stolowe','masyw-snieznika','beskid-slaski','beskid-zywiecki'].includes(regionId))return Promise.resolve({regionId,state:'unavailable',records:[]});
 const value=cached.get(regionId);if(!force&&value&&Date.now()-value.readAt<120000&&freshRestrictions(value.data))return Promise.resolve(value.data);
 const previous=pending.get(regionId);if(previous)return previous;
 const task=(async()=>{const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),10000);try{
  const response=await fetch('/api/trail-restrictions?region='+encodeURIComponent(regionId),{signal:controller.signal,cache:'no-cache'});
  if(!response.ok)throw Error('Source unavailable');
  const text=await response.text();if(text.length>2000000)throw Error('Source too large');
  const data=validateRestrictionPayload(JSON.parse(text),regionId);cached.set(regionId,{readAt:Date.now(),data});return data;
 }catch{return {regionId,state:'unavailable',records:[]};}finally{clearTimeout(timer);}})().finally(()=>pending.delete(regionId));
 pending.set(regionId,task);return task;
}
const dogPending=new Map<string,Promise<any>>();
export function loadDogAccess(regionId:string):Promise<any>{
 if(['swiss-alps','swiss-engadin'].includes(regionId))return Promise.resolve(undefined);
 const previous=dogPending.get(regionId);if(previous)return previous;
 const region=getRegion(regionId);
 const task=(async()=>{const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),8000);try{
  const r=await fetch(region.dataPath+'dog-access.json',{signal:controller.signal});if(!r.ok)throw Error();const text=await r.text();if(text.length>2000000)throw Error();const value=JSON.parse(text);
  if(value.format!=='osm-dog-v1'||value.routingVersion!==region.routingVersion)throw Error();return validateRestrictionPayload(value,regionId);
 }catch{dogPending.delete(regionId);return undefined;}finally{clearTimeout(timer);}})();dogPending.set(regionId,task);return task;
}
