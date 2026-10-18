import {TRIP_CATALOG,REGIONAL_TRIPS} from './tripCatalog.mjs';
export function resolveTripEntry(search){
 const id=new URLSearchParams(search).get('trasa');
 const trip=[...TRIP_CATALOG,...REGIONAL_TRIPS].find(item=>item.id===id);
 return trip?{...trip,points:trip.points.map(p=>({name:p.name,point:[...p.point]}))}:undefined;
}
