import {getRegion,DEFAULT_REGION_ID,REGIONS} from './regionCatalog.mjs';
export function regionFromSearch(search=''){
 const id=new URLSearchParams(search).get('region');
 return REGIONS.find(region=>region.id===id)||getRegion(DEFAULT_REGION_ID);
}
export function regionUrl(id){
 getRegion(id);const params=new URLSearchParams({region:id});
 const language=typeof location==='undefined'?null:new URLSearchParams(location.search).get('lang');
 if(['pl','en','de'].includes(language))params.set('lang',language);
 return '/mapa/?'+params.toString();
}
export const ACTIVE_REGION=regionFromSearch(typeof location==='undefined'?'':location.search);
