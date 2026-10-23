import {routingOptions} from './swissOptions.mjs';
import {savedRegionId,DEFAULT_REGION_ID} from './regionCatalog.mjs';
import {WALKING_PACES} from './walkingTime.mjs';
export const ROUTE_LIBRARY_KEY='trailvision-my-routes-v1';
export const ROUTE_LIBRARY_LIMIT=50;
const fail=()=>{throw Error('Nieprawidłowa kopia zapisanych tras.');};
function points(value){
 if(!Array.isArray(value)||value.length<2||value.length>12)fail();
 return value.map(p=>{if(!p||typeof p.name!=='string'||p.name.length>100||!Array.isArray(p.point)||p.point.length!==2||!p.point.every(Number.isFinite)||Math.abs(p.point[0])>180||Math.abs(p.point[1])>90)fail();return {name:p.name,point:[...p.point]};});
}
export const ROUTE_LIBRARY_BACKUP_LIMIT=16*1024*1024;
function routeContent(value){
 if(value.kind!==undefined&&!['plan','gpx'].includes(value.kind))fail();
 if(value.kind!=='gpx')return {};
 const track=value.track;
 if(!track||!Array.isArray(track.points)||track.points.length<2||track.points.length>12000||typeof track.hasElevation!=='boolean'||typeof track.summary!=='string'||track.summary.length>300)fail();
 const positions=track.points.map(p=>{if(!Array.isArray(p)||p.length!==3||!p.every(Number.isFinite)||Math.abs(p[0])>180||Math.abs(p[1])>90)fail();return [...p];});
 if(positions.every(p=>p[0]===positions[0][0]&&p[1]===positions[0][1]))fail();
 return {kind:'gpx',track:{points:positions,hasElevation:track.hasElevation,summary:track.summary}};
}
function title(value){const name=String(value||'').trim();if(!name||name.length>80)throw Error('Podaj nazwę trasy: od 1 do 80 znaków.');return name;}
function stats(value){const result={};for(const key of ['distance','up','down'])if(Number.isFinite(value?.[key])&&value[key]>=0)result[key]=value[key];return result;}
export function normaliseSchedule(value){
 if(value===undefined)return {departure:'08:00',breakMinutes:0};
 if(!value||typeof value.departure!=='string'||!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value.departure)||!Number.isInteger(value.breakMinutes)||value.breakMinutes<0||value.breakMinutes>1440)fail();
 const pace=value.pace??'normal';if(!Object.hasOwn(WALKING_PACES,pace))fail();
 return {departure:value.departure,breakMinutes:value.breakMinutes,...(pace==='normal'?{}:{pace})};
}
function record(value){
 if(!value||typeof value.name!=='string'||typeof value.id!=='string'||!value.id||value.id.length>100||!Number.isInteger(value.revision)||value.revision<1||![value.createdAt,value.updatedAt].every(v=>typeof v==='string'&&Number.isFinite(Date.parse(v))))fail();
 return {id:value.id,revision:value.revision,name:title(value.name),createdAt:value.createdAt,updatedAt:value.updatedAt,networkVersion:typeof value.networkVersion==='string'?value.networkVersion.slice(0,100):'',points:points(value.points),stats:stats(value.stats),schedule:normaliseSchedule(value.schedule),...(value.kind==='gpx'?{}:{regionId:savedRegionId(value.regionId)}),...routeContent(value),...(value.kind==='gpx'?{}:routingOptions(value.routingOptions,savedRegionId(value.regionId)))};
}
export function parseRouteLibrary(text){
 if(typeof text!=='string'||text.length>ROUTE_LIBRARY_BACKUP_LIMIT)fail();
 let data;try{data=JSON.parse(text);}catch{fail();}
 if(![1,2,3].includes(data?.version)||!Array.isArray(data.routes)||data.routes.length>ROUTE_LIBRARY_LIMIT)fail();
 const routes=data.routes.map(record);if(new Set(routes.map(r=>r.id)).size!==routes.length)fail();return routes;
}
export function routeFingerprint(draft){if(draft.kind==='gpx')return JSON.stringify({kind:'gpx',points:draft.track?.points,hasElevation:draft.track?.hasElevation});return JSON.stringify({...(savedRegionId(draft.regionId)===DEFAULT_REGION_ID?{}:{regionId:draft.regionId}),...routingOptions(draft.routingOptions,savedRegionId(draft.regionId)),points:draft.points.map(p=>({name:p.name,point:p.point})),schedule:{departure:draft.schedule?.departure??'08:00',breakMinutes:draft.schedule?.breakMinutes??0,...(draft.schedule?.pace&&draft.schedule.pace!=='normal'?{pace:draft.schedule.pace}:{})}});}
export function createSavedRoutes({storage,key=ROUTE_LIBRARY_KEY,id=()=>crypto.randomUUID(),now=()=>new Date().toISOString()}){
 function read(){try{const text=storage.getItem(key);return text===null?[]:parseRouteLibrary(text);}catch(error){if(error?.message?.startsWith('Nieprawidłowa'))throw Error('Nie można odczytać zapisanych tras. Dane zachowano; nie zapisuj ich ponownie przed odzyskaniem kopii.');throw Error('Przeglądarka nie udostępnia pamięci na zapisane trasy.');}}
 function write(routes){try{storage.setItem(key,JSON.stringify({version:3,routes}));}catch{throw Error('Nie zapisano zmian. Pamięć przeglądarki jest pełna lub niedostępna. Pobierz GPX bieżącej trasy.');}}
 function fresh(name,draft){const time=now();return record({id:id(),revision:1,name:title(name),createdAt:time,updatedAt:time,networkVersion:draft.networkVersion||'',regionId:draft.regionId,routingOptions:draft.routingOptions,points:draft.points,stats:draft.stats,schedule:draft.schedule,...routeContent(draft)});}
 function expected(routes,target){const index=routes.findIndex(r=>r.id===target.id);if(index<0)throw Error('Ta trasa została usunięta. Możesz zapisać bieżący plan jako nową trasę.');if(routes[index].revision!==target.revision)throw Error('Trasa została zmieniona w innej karcie. Otwórz ją ponownie lub zapisz bieżący plan jako nową trasę.');return index;}
 return {
  list:()=>read().sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt)),
  save(name,draft){const routes=read(),validatedName=title(name),validatedPoints=points(draft.points),fingerprint=routeFingerprint({regionId:draft.regionId,routingOptions:draft.routingOptions,points:validatedPoints,schedule:normaliseSchedule(draft.schedule),...routeContent(draft)});const existing=routes.find(r=>r.name===validatedName&&routeFingerprint(r)===fingerprint);if(existing)return existing;if(routes.length>=ROUTE_LIBRARY_LIMIT)throw Error('Możesz zapisać do 50 tras. Usuń jedną lub pobierz kopię.');const item=fresh(name,draft);routes.push(item);write(routes);return item;},
  update(target,name,draft){const routes=read(),index=expected(routes,target),old=routes[index];const item=record({...old,name:title(name),points:draft.points,stats:draft.stats,schedule:draft.schedule,networkVersion:draft.networkVersion,regionId:draft.regionId,routingOptions:draft.routingOptions,...routeContent(draft),kind:draft.kind==='gpx'?'gpx':undefined,track:draft.kind==='gpx'?draft.track:undefined,updatedAt:now(),revision:old.revision+1});routes[index]=item;write(routes);return item;},
  duplicate(target){const routes=read(),index=expected(routes,target);if(routes.length>=ROUTE_LIBRARY_LIMIT)throw Error('Możesz zapisać do 50 tras. Usuń jedną lub pobierz kopię.');const source=routes[index];let suffix=1,name;do{const ending=` — kopia${suffix===1?'':' '+suffix}`;name=source.name.slice(0,80-ending.length)+ending;suffix++;}while(routes.some(r=>r.name===name));const item=fresh(name,source);routes.push(item);write(routes);return item;},
  remove(target){const routes=read(),index=expected(routes,target);routes.splice(index,1);write(routes);},
  export(){return JSON.stringify({version:3,routes:read()},null,2);},
  import(text){const imported=parseRouteLibrary(text),routes=read();if(routes.length+imported.length>ROUTE_LIBRARY_LIMIT)throw Error('Po wczytaniu byłoby więcej niż 50 tras. Najpierw zwolnij miejsce.');const copies=imported.map(r=>fresh(r.name,r));write([...routes,...copies]);return copies.length;},
 };
}
