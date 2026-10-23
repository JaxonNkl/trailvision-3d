import {ACTIVE_REGION} from './activeRegion.mjs';
import {weatherPlacesIfAvailable} from './weatherData.mjs';
export type Conditions={weather:any|null;status:any|null;checkedAt:number};
let cached:Conditions|undefined,pending:Promise<Conditions>|undefined;
export function loadTripConditions(force=false):Promise<Conditions>{
 if(!force&&cached&&Date.now()-cached.checkedAt<120000)return Promise.resolve(cached);
 if(pending)return pending;
 pending=(async()=>{
  const read=async(url:string)=>{const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),20000);try{const r=await fetch(url,{signal:controller.signal});if(!r.ok)return null;return await r.json();}catch{return null;}finally{clearTimeout(timer);}};
  const hasWeather=weatherPlacesIfAvailable(ACTIVE_REGION.id).length>0;
  const [weather,status]=await Promise.all([hasWeather?read('/api/weather?region='+encodeURIComponent(ACTIVE_REGION.id)):Promise.resolve(null),ACTIVE_REGION.id==='karkonosze-izery'?read('/api/trail-status'):Promise.resolve(null)]);
  const freshStatus=status?.state==='available'&&Array.isArray(status.closures)&&Number.isFinite(Date.parse(status.fetchedAt))&&Date.now()-Date.parse(status.fetchedAt)<10*60000&&Date.parse(status.fetchedAt)<=Date.now()+60000?status:null;
  cached={weather,status:freshStatus,checkedAt:Date.now()};return cached;
 })().finally(()=>{pending=undefined;});return pending;
}
