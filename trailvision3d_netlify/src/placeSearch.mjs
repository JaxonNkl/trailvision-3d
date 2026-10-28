export function normalizeSearch(value){return String(value).toLocaleLowerCase('pl').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ł/g,'l').trim();}
export function searchPlaces(places,query,limit=6){
 const term=normalizeSearch(query);if(term.length<2)return [];
 const seen=new Set();return places.map(place=>{const name=normalizeSearch(place.name);return {place,rank:name===term?0:name.startsWith(term)?1:name.includes(term)?2:3};}).filter(item=>item.rank<3).sort((a,b)=>a.rank-b.rank||a.place.name.localeCompare(b.place.name,'pl')).filter(({place})=>{const key=`${normalizeSearch(place.name)}:${Number(place.lon).toFixed(4)}:${Number(place.lat).toFixed(4)}`;if(seen.has(key))return false;seen.add(key);return true;}).slice(0,limit).map(item=>item.place);
}
// Context distinguishes identically named places without guessing a municipality.
export function describePlace(place,towns=[],translate=value=>value){
 let nearest,distance=Infinity;const lon=Number(place.lon),lat=Number(place.lat);
 if(Number.isFinite(lon)&&Number.isFinite(lat))for(const town of towns){
  if(!['city','town'].includes(town.tags?.place))continue;
  const dx=(town.lon-lon)*Math.cos(lat*Math.PI/180),dy=town.lat-lat,d=dx*dx+dy*dy;
  if(d<distance){distance=d;nearest=town;}
 }
 return [place.category?translate(place.category):null,Number.isFinite(place.elevation)?`${Math.round(place.elevation)} m`:null,nearest&&distance<.16?translate('okolice: {{0}}').replace('{{0}}',nearest.tags.name):null].filter(Boolean).join(' · ');
}
