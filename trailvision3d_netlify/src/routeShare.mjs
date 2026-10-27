import {getRegion} from './regionCatalog.mjs';
import {MOUNTAIN_CHOICES} from './mapEntry.mjs';
import {normaliseSchedule} from './savedRoutes.mjs';
import {routingOptions} from './swissOptions.mjs';

const invalid=()=>{throw Error('Link trasy jest nieprawidłowy lub pochodzi z nowszej wersji aplikacji.');};
export const SHARE_LIMIT=6000;
function validate(value){
 if(!value||value.v!==1)invalid();
 const mountain=MOUNTAIN_CHOICES.find(item=>item.id===value.m);if(!mountain)invalid();
 const region=getRegion(mountain.regionId),[west,south,east,north]=region.bbox;
 if(!Array.isArray(value.p)||value.p.length<2||value.p.length>12)invalid();
 const points=value.p.map(p=>{
  if(!Array.isArray(p)||p.length!==3||!Number.isFinite(p[0])||!Number.isFinite(p[1])||p[0]<west||p[0]>east||p[1]<south||p[1]>north||typeof p[2]!=='string'||p[2].length>100)invalid();
  return {point:[p[0],p[1]],name:p[2]};
 });
 if(points.every(p=>p.point[0]===points[0].point[0]&&p.point[1]===points[0].point[1]))invalid();
 const schedule=normaliseSchedule(value.s),category=routingOptions(value.o,region.id);
 return {regionId:region.id,mountainId:mountain.id,points,schedule,...category};
}
export function createRouteShare(draft,{mountainId='',language='pl',origin='https://trailvision.pl'}={}){
 if(draft.kind==='gpx'||!draft.ready)throw Error('Najpierw wyznacz trasę w planerze.');
 const choice=MOUNTAIN_CHOICES.find(item=>item.id===mountainId&&item.regionId===draft.regionId);if(!choice)invalid();
 const value={v:1,m:choice.id,p:draft.points.map(p=>[...p.point,p.name]),s:draft.schedule,...(draft.routingOptions?{o:draft.routingOptions}:{})};
 validate(value);
 const encoded=btoa(Array.from(new TextEncoder().encode(JSON.stringify(value)),byte=>String.fromCharCode(byte)).join('')).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
 const url=new URL('/mapa/',origin);url.search=new URLSearchParams({region:choice.regionId,pasmo:choice.id,lang:['pl','en','de'].includes(language)?language:'pl'}).toString();url.hash='plan='+encoded;
 if(url.href.length>SHARE_LIMIT)throw Error('Plan jest zbyt długi do udostępnienia linkiem. Pobierz GPX.');
 return url.href;
}
export function readRouteShare(hash,search){
 if(!hash.startsWith('#plan='))return undefined;
 if(hash.length>SHARE_LIMIT)invalid();
 const encoded=hash.slice(6);if(!/^[A-Za-z0-9_-]+$/.test(encoded))invalid();
 let value;try{value=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(atob(encoded.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0))));}catch{invalid();}
 const plan=validate(value),params=new URLSearchParams(search);
 if(params.get('region')!==plan.regionId||params.get('pasmo')!==plan.mountainId)invalid();
 return plan;
}
