// Search data is independent of Cesium entities: an unrendered place remains searchable.
export const MOUNTAIN_HUT=tags=>['alpine_hut','wilderness_hut'].includes(tags.tourism)||tags.amenity==='shelter';
export function planningPlaces(catalog){
 const out=[],seen=new Set();
 for(const [kind,features] of Object.entries(catalog))for(const feature of features||[]){
  const tags=feature.tags||{},name=String(tags['name:pl']||tags.name||tags['name:cs']||'').trim();
  const lon=feature.lon??feature.center?.lon,lat=feature.lat??feature.center?.lat;
  if(!name||!Number.isFinite(lon)||!Number.isFinite(lat))continue;
  const category=kind==='huts'?(tags.aerialway?'Wyciąg / kolej':'Nocleg / schronisko'):tags.natural==='peak'?'Szczyt':kind==='towns'?'Miejscowość':kind==='rocks'?'Skała / formacja':tags.mountain_pass?'Przełęcz':tags.public_transport?'Stacja / przystanek':tags.waterway==='waterfall'?'Wodospad':tags.tourism==='viewpoint'?'Punkt widokowy':'Przyroda / atrakcja';
  const key=JSON.stringify([name,category,lon,lat]);if(seen.has(key))continue;seen.add(key);
  const elevation=tags.ele!==undefined&&String(tags.ele).trim()!==''?Number(tags.ele):NaN;
  // Hotels and guest houses share the lodging category; only real huts count as "schronisko" along a route.
  const mountainHut=kind==='huts'&&!tags.aerialway?MOUNTAIN_HUT(tags):undefined;
  out.push({name,lon,lat,category,...(Number.isFinite(elevation)?{elevation}:{}),...(mountainHut===undefined?{}:{mountainHut})});
 }
 return out;
}
export function readPlanningCatalog(data){
 if(data?.version!==1||!Array.isArray(data.places)||data.places.length>100000)throw Error('Invalid planning catalogue');
 if(!data.places.every(p=>typeof p.name==='string'&&p.name.length>0&&Number.isFinite(p.lon)&&Math.abs(p.lon)<=180&&Number.isFinite(p.lat)&&Math.abs(p.lat)<=90&&typeof p.category==='string'&&(p.elevation===undefined||Number.isFinite(p.elevation))))throw Error('Invalid planning place');
 return data.places;
}
