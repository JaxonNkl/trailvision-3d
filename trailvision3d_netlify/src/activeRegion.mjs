import {getRegion,DEFAULT_REGION_ID,REGIONS} from './regionCatalog.mjs';
export function regionFromSearch(search=''){
 const id=new URLSearchParams(search).get('region');
 return REGIONS.find(region=>region.id===id)||getRegion(DEFAULT_REGION_ID);
}
export function regionUrl(id){getRegion(id);return '/mapa/?region='+encodeURIComponent(id);}
export const ACTIVE_REGION=regionFromSearch(typeof location==='undefined'?'':location.search);
