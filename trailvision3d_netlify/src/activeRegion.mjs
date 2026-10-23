import {getRegion,DEFAULT_REGION_ID,REGIONS} from './regionCatalog.mjs';
import {MOUNTAIN_CHOICES} from './mapEntry.mjs';
import {t} from './i18n/runtime.mjs';
export function regionFromSearch(search=''){
 const id=new URLSearchParams(search).get('region');
 return REGIONS.find(region=>region.id===id)||getRegion(DEFAULT_REGION_ID);
}
export function activeMountainId(search=''){
 const region=regionFromSearch(search),params=new URLSearchParams(search),requested=params.get('pasmo');
 if(region.id===DEFAULT_REGION_ID)return requested==='izery'?'izery':'karkonosze';
 return region.id;
}
export function activeMountainName(search=''){
 const id=activeMountainId(search),choice=MOUNTAIN_CHOICES.find(item=>item.id===id);
 return t(choice?.name||regionFromSearch(search).name);
}
export function regionUrl(id){
 getRegion(id);const params=new URLSearchParams({region:id});
 const language=typeof location==='undefined'?null:new URLSearchParams(location.search).get('lang');
 if(['pl','en','de'].includes(language))params.set('lang',language);
 return '/mapa/?'+params.toString();
}
const currentSearch=typeof location==='undefined'?'':location.search;
export const ACTIVE_REGION=regionFromSearch(currentSearch);
export const ACTIVE_MOUNTAIN_ID=activeMountainId(currentSearch);
