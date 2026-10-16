export function normalizeSearch(value){return String(value).toLocaleLowerCase('pl').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ł/g,'l').trim();}
export function searchPlaces(places,query,limit=6){
 const term=normalizeSearch(query);if(term.length<2)return [];
 const seen=new Set();return places.map(place=>{const name=normalizeSearch(place.name);return {place,rank:name===term?0:name.startsWith(term)?1:name.includes(term)?2:3};}).filter(item=>item.rank<3).sort((a,b)=>a.rank-b.rank||a.place.name.localeCompare(b.place.name,'pl')).filter(({place})=>{const key=`${normalizeSearch(place.name)}:${Number(place.lon).toFixed(4)}:${Number(place.lat).toFixed(4)}`;if(seen.has(key))return false;seen.add(key);return true;}).slice(0,limit).map(item=>item.place);
}
