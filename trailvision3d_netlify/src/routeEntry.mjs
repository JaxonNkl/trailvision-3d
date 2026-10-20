import {getTripCatalog} from './tripCatalog.mjs';
export function resolveTripEntry(search){
 const params=new URLSearchParams(search),id=params.get('trasa');
 let catalog;try{catalog=getTripCatalog(params.get('region')||'karkonosze-izery');}catch{return undefined;}
 const trip=[...catalog.local,...catalog.regional].find(item=>item.id===id);
 return trip?{...trip,points:trip.points.map(p=>({name:p.name,point:[...p.point]}))}:undefined;
}
