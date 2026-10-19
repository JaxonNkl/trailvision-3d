import {metres} from './geoDistance.mjs';
export const KPN_STATUS_URL='https://kpn.gov.pl/komunikat-turystyczny';
export const KPN_LAYER='https://arcgis.kpnmab.pl/arcgis/rest/services/Turystyka/Szlaki_zamkni%C4%99te_i_obej%C5%9Bcia/FeatureServer/0/query';
export function normaliseClosures(body){
 if(body?.error||!Array.isArray(body?.features)||body.exceededTransferLimit||body.features.length>2000||body.geometryType!=='esriGeometryPolyline'||body.spatialReference?.wkid!==4326)throw Error('Niepełne dane KPN');
 let vertices=0;
 return body.features.map(f=>{const a=f.attributes,paths=f.geometry?.paths;if(!a||a.zamkniety!==1||!Array.isArray(paths)||!paths.length)throw Error('Nieprawidłowa warstwa KPN');
  for(const path of paths){if(!Array.isArray(path)||path.length<2)throw Error('Brak geometrii');vertices+=path.length;if(vertices>50000||path.some(p=>!Array.isArray(p)||p.length<2||!p.slice(0,2).every(Number.isFinite)||p[0]<14||p[0]>17||p[1]<49||p[1]>52))throw Error('Nieprawidłowa geometria');}
  return {id:String(a.objectid),name:String(a.nazwa||'Odcinek zamknięty').replace(/<[^>]*>/g,'').slice(0,150),from:Number.isFinite(a.zamkniety_od)?a.zamkniety_od:null,to:Number.isFinite(a.zamkniety_do)?a.zamkniety_do:null,country:a.kraj===1?'CZ':'PL',paths};
 });
}
// Approximate proximity (80 m), not a declaration that any other trail is open.
export function matchingClosures(points,closures){
 if(!points?.length||!closures?.length)return [];
 const lat=points[0][1],cos=Math.cos(lat*Math.PI/180),xy=p=>[p[0]*111320*cos,p[1]*111320],grid=new Map(),size=200;
 for(const closure of closures)for(const path of closure.paths)for(let i=1;i<path.length;i++){
  const a=xy(path[i-1]),b=xy(path[i]),steps=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/100)||1;
  for(let s=0;s<=steps;s++){const x=Math.floor((a[0]+(b[0]-a[0])*s/steps)/size),y=Math.floor((a[1]+(b[1]-a[1])*s/steps)/size),key=x+','+y;let list=grid.get(key);if(!list)grid.set(key,list=[]);list.push({a,b,closure});}
 }
 const hits=new Set();let traversed=0;
 for(let i=1;i<points.length;i++){
  const distance=metres(points[i-1],points[i]),steps=Math.max(1,Math.ceil(distance/40));
  for(let s=0;s<=steps;s++){
   if(++traversed>25000)throw Error('Trasa zbyt długa do sprawdzenia zamknięć');
   const p=xy([points[i-1][0]+(points[i][0]-points[i-1][0])*s/steps,points[i-1][1]+(points[i][1]-points[i-1][1])*s/steps]),x=Math.floor(p[0]/size),y=Math.floor(p[1]/size);
   for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)for(const item of grid.get((x+dx)+','+(y+dy))||[]){if(hits.has(item.closure))continue;const {a,b}=item,vx=b[0]-a[0],vy=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*vx+(p[1]-a[1])*vy)/(vx*vx+vy*vy||1)));if(Math.hypot(p[0]-a[0]-vx*t,p[1]-a[1]-vy*t)<=80)hits.add(item.closure);}
  }
 }
 return [...hits];
}
