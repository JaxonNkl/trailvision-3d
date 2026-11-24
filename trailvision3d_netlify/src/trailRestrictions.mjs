import {matchingClosures,normaliseClosures,KPN_LAYER,KPN_STATUS_URL} from './trailStatus.mjs';
export const RESTRICTION_SOURCES={
 'gory-stolowe':{name:'PNGS',url:'https://pngs.gov.pl/komunikat-turystyczny',coverage:'Brak automatycznej warstwy zamknięć dla Gór Stołowych. Sprawdź komunikat PNGS oraz zasady wejścia z psem; ostrzeżenia IMGW obejmują tylko polski powiat kłodzki.'},
 'masyw-snieznika':{name:'OpenStreetMap',url:'https://www.openstreetmap.org/copyright',coverage:'Brak automatycznej warstwy zamknięć dla Masywu Śnieżnika. Dostępność szlaków pozostaje niepotwierdzona; ostrzeżenia IMGW obejmują tylko polski powiat kłodzki.'},
 'gory-sowie':{name:'OpenStreetMap',url:'https://www.openstreetmap.org/copyright',coverage:'Brak automatycznej warstwy zamknięć dla Gór Sowich. Dostępność szlaków pozostaje niepotwierdzona.'},
 'rudawy-janowickie':{name:'OpenStreetMap',url:'https://www.openstreetmap.org/copyright',coverage:'Brak automatycznej warstwy zamknięć dla Rudaw. Dostępność szlaków pozostaje niepotwierdzona.'},
 'karkonosze-izery':{name:'Karkonoski Park Narodowy',url:KPN_STATUS_URL,layer:KPN_LAYER,coverage:'Warstwa KPN. Poza jej zakresem: pozostali zarządcy, całe Izery i czeskie komunikaty lokalne.'},
 tatry:{name:'Tatrzański Park Narodowy · Geoportal TATRY',url:'https://geoportaltatry.pl/',layer:'https://gis.tpn.pl/server/rest/services/INFORMACJA_TURYSTYCZNA/Zamkni%C4%99cia_i_utrudnienia__end2/MapServer/7/query',coverage:'Warstwa zamknięć i utrudnień TPN. Nie obejmuje słowackiego TANAP ani wszystkich ograniczeń sezonowych i nocnych.'},
 'beskid-slaski':{name:'OpenStreetMap',url:'https://www.openstreetmap.org/copyright',coverage:'Brak automatycznej warstwy zamknięć dla Beskidu Śląskiego. Dostępność szlaków pozostaje niepotwierdzona; ostrzeżenia IMGW obejmują powiaty bielski i cieszyński oraz Bielsko-Białą, bez strony czeskiej.'},
 'beskid-zywiecki':{name:'Babiogórski Park Narodowy',url:'https://www.bgpn.pl/',coverage:'Brak automatycznej warstwy zamknięć Babiogórskiego Parku Narodowego. Sprawdź komunikaty parku; ostrzeżenia IMGW obejmują powiaty żywiecki i suski, bez strony słowackiej.'},
 bieszczady:{name:'Bieszczadzki Park Narodowy',url:'https://bdpn.gov.pl/komunikat-turystyczny',coverage:'Brak automatycznej warstwy zamknięć BdPN. Dostępność niepotwierdzona.'}
};
export function restrictionQuery(region){
 return new URLSearchParams(region==='karkonosze-izery'?{f:'json',where:'zamkniety=1',outFields:'objectid,nazwa,zamkniety,zamkniety_od,zamkniety_do,kraj',outSR:'4326',returnGeometry:'true',resultRecordCount:'2000'}:{f:'json',where:'1=1',outFields:'OBJECTID,ODCINEK,ZAMK_UTRUD,POWOD,OPIS,OD_KIEDY,DO_KIEDY,PON,WTO,SRO,CZW,PIA,SOB,NIE,OST_ZAMK,OD_KIEDY_Z,DO_KIEDY_Z,L_DNI_OTW_ZAMK',outSR:'4326',returnGeometry:'true',resultRecordCount:'2000'});
}
// Plausible area for restriction geometry per graph (its bbox with a margin); Sudety fall back to the shared box.
const RESTRICTION_BOXES={tatry:[19.4,48.9,20.6,49.5],bieszczady:[22,49,23,49.7],'beskid-slaski':[18.6,49.4,19.3,49.9],'beskid-zywiecki':[19,49.3,19.9,49.8]};
const clean=(text,limit=400)=>String(text??'').replace(/<[^>]*>/g,'').replace(/[\u0000-\u001f]/g,' ').slice(0,limit);
function pathsValid(paths,region){
 const box=RESTRICTION_BOXES[region]||[14,49,17,52];
 return Array.isArray(paths)&&paths.length>0&&paths.every(path=>Array.isArray(path)&&path.length>=2&&path.every(p=>Array.isArray(p)&&p.length>=2&&p.slice(0,2).every(Number.isFinite)&&p[0]>=box[0]&&p[0]<=box[2]&&p[1]>=box[1]&&p[1]<=box[3]));
}
export function normaliseRestrictions(body,region){
 if(region==='karkonosze-izery')return normaliseClosures(body).map(row=>({...row,kind:'closed',reason:'Zamknięcie zgłoszone przez KPN',scheduleKnown:true}));
 if(region!=='tatry'||body?.error||body.exceededTransferLimit||!Array.isArray(body?.features)||body.features.length>2000||body.geometryType!=='esriGeometryPolyline'||body.spatialReference?.wkid!==4326)throw Error('Niepełne dane ograniczeń');
 let vertices=0;
 return body.features.flatMap(f=>{
  const a=f.attributes,paths=f.geometry?.paths;if(!a||!pathsValid(paths,region))throw Error('Nieprawidłowa geometria ograniczeń');
  vertices+=paths.reduce((s,p)=>s+p.length,0);if(vertices>50000)throw Error('Za duża warstwa ograniczeń');
  if(a.ZAMK_UTRUD==='4')return [];
  if(!['1','2','3'].includes(a.ZAMK_UTRUD))throw Error('Nieznany status TPN');
  const recurring=['PON','WTO','SRO','CZW','PIA','SOB','NIE'].some(k=>a[k]==='1')||[a.OST_ZAMK,a.OD_KIEDY_Z,a.DO_KIEDY_Z,a.L_DNI_OTW_ZAMK].some(v=>v!==null&&v!==undefined);
  return [{id:String(a.OBJECTID),name:clean(a.ODCINEK,200),kind:a.ZAMK_UTRUD==='3'?'obstacle':'closed',reason:clean(a.POWOD||a.OPIS),from:Number.isFinite(a.OD_KIEDY)?a.OD_KIEDY:null,to:Number.isFinite(a.DO_KIEDY)?a.DO_KIEDY:null,country:'PL',paths,scheduleKnown:!recurring,planned:a.ZAMK_UTRUD==='2'}];
 });
}
export function freshRestrictions(data,now=Date.now()){
 const fetched=Date.parse(data?.fetchedAt);
 return data?.state==='available'&&Number.isFinite(fetched)&&fetched<=now+60000&&now-fetched<600000;
}
export function warsawDay(time=Date.now()){
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Warsaw',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(time);
 const get=k=>parts.find(p=>p.type===k).value;return `${get('year')}-${get('month')}-${get('day')}`;
}
export function validDay(day){return typeof day==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(day)&&Number.isFinite(Date.parse(day))&&new Date(day).toISOString().slice(0,10)===day;}
export function restrictionActive(row,day){
 if(!validDay(day))throw Error('Nieprawidłowa data sprawdzenia');
 if(row.scheduleKnown===false)return 'unknown';
 if(row.from!==null&&row.from!==undefined&&day<warsawDay(row.from))return false;
 if(row.to!==null&&row.to!==undefined&&day>warsawDay(row.to))return false;
 // A planned closure without its start date cannot be applied automatically.
 if(row.planned&&!Number.isFinite(row.from))return 'unknown';
 return true;
}
export function assessRestrictions(points,data,day=warsawDay(),now=Date.now()){
 const fresh=freshRestrictions(data,now),sameDay=day===warsawDay(now);
 const rows=fresh?data.records.filter(row=>restrictionActive(row,day)!==false):[];
 const hits=matchingClosures(points,rows).map(row=>({...row,active:restrictionActive(row,day)}));
 return {state:fresh?'partial':'unknown',future:!sameDay,hits,checkedAt:data?.fetchedAt||null};
}
export function validateRestrictionPayload(data,region){
 if(data?.regionId!==region||!Array.isArray(data.records)||data.records.length>2000)throw Error('Nieprawidłowa warstwa ograniczeń');
 let vertices=0;
 for(const r of data.records){
  if(!['closed','obstacle'].includes(r.kind)||!pathsValid(r.paths,region)||typeof r.name!=='string'||r.name.length>200||typeof r.reason!=='string'||r.reason.length>400||![r.from,r.to].every(v=>v===null||Number.isFinite(v)))throw Error('Nieprawidłowe ograniczenie');
  vertices+=r.paths.reduce((s,p)=>s+p.length,0);if(vertices>50000)throw Error('Za duża warstwa ograniczeń');
 }
 return data;
}
