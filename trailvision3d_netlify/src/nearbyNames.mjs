// Catalog de-duplication: "same name close by" without scanning every earlier
// entry. Names are bucketed exactly as given; callers choose the normalisation.
export function foldName(name){
 return String(name).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
}

export function createNearbyNames({latDelta,lonDelta,sameKind=false}){
 const buckets=new Map();
 return {
  has(name,lat,lon,kind){
   const list=buckets.get(name);
   return !!list&&list.some(p=>(!sameKind||p.kind===kind)&&Math.abs(p.lat-lat)<latDelta&&Math.abs(p.lon-lon)<lonDelta);
  },
  add(name,lat,lon,kind){
   let list=buckets.get(name);
   if(!list)buckets.set(name,list=[]);
   list.push({lat,lon,kind});
  },
 };
}
