export function imgwWarningsEnabled(region,mountain){return region==='karkonosze-izery'&&mountain==='karkonosze';}
export const IMGW_WARNINGS_URL='https://danepubliczne.imgw.pl/api/data/warningsmeteo';
export const IMGW_WARNING_COUNTY='0206'; // Powiat karkonoski: Dz.U. 2020 poz. 2260.
const formatter=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Warsaw',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
export function warningTime(value){
 if(typeof value!=='string')return null;
 if(/^20\d\d-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/.test(value)){const time=Date.parse(value),day=Date.parse(value.slice(0,10)+'T12:00:00Z');return Number.isFinite(time)&&Number.isFinite(day)&&new Date(day).toISOString().slice(0,10)===value.slice(0,10)?new Date(time).toISOString():null;}
 const m=value.match(/^(20\d\d)-(\d\d)-(\d\d) (\d\d):(\d\d):(\d\d)$/);if(!m)return null;
 const local=Date.UTC(...[Number(m[1]),Number(m[2])-1,...m.slice(3).map(Number)]),matches=[];
 for(const offset of [1,2]){
  const candidate=local-offset*3600000,p=formatter.formatToParts(candidate),part=key=>p.find(row=>row.type===key)?.value;
  if(`${part('year')}-${part('month')}-${part('day')} ${part('hour')}:${part('minute')}:${part('second')}`===value)matches.push(candidate);
 }
 // Nonexistent/ambiguous DST hours are unknown, never silently shifted.
 return matches.length===1?new Date(matches[0]).toISOString():null;
}
export function normaliseImgwWarnings(rows){
 if(!Array.isArray(rows)||rows.length>5000)throw Error('Invalid IMGW list');
 const result=[];
 for(const row of rows){
  if(!row||!Array.isArray(row.teryt)||row.teryt.some(code=>!/^\d{4}$/.test(String(code))))throw Error('Missing IMGW coverage');
  if(!row.teryt.map(String).includes(IMGW_WARNING_COUNTY))continue;
  const from=warningTime(row.obowiazuje_od),to=warningTime(row.obowiazuje_do),published=warningTime(row.opublikowano),level=Number(row.stopien);
  if(!from||!to||Date.parse(to)<=Date.parse(from)||!published||![1,2,3].includes(level)||typeof row.id!=='string'||!row.id||typeof row.nazwa_zdarzenia!=='string'||!row.nazwa_zdarzenia.trim()||row.nazwa_zdarzenia.length>300||typeof row.tresc!=='string'||row.tresc.length>8000)throw Error('Invalid IMGW warning');
  const warning={id:row.id,title:row.nazwa_zdarzenia.trim(),level,from,to,published,text:row.tresc,comment:typeof row.komentarz==='string'&&row.komentarz!=='Brak.'?row.komentarz.slice(0,2000):''};
  const previous=result.findIndex(item=>item.id===warning.id);if(previous>=0)result[previous]=warning;else result.push(warning);
 }
 return result;
}
export function imgwWarningsView(value,now=Date.now()){
 const age=now-Date.parse(value?.checkedAt);
 if(value?.state!=='available'||value.county!==IMGW_WARNING_COUNTY||!Number.isFinite(age)||age< -60000||age>360000||!Array.isArray(value.warnings)||value.warnings.length>100)return {state:'unavailable',warnings:[],level:0};
 if(value.warnings.some(item=>!item||typeof item.title!=='string'||typeof item.text!=='string'||![1,2,3].includes(item.level)||!Number.isFinite(Date.parse(item.from))||!Number.isFinite(Date.parse(item.to))||Date.parse(item.to)<=Date.parse(item.from)))return {state:'unavailable',warnings:[],level:0};
 const valid=value.warnings.filter(item=>Date.parse(item.to)>now);
 const active=valid.filter(item=>Date.parse(item.from)<=now),future=valid.filter(item=>Date.parse(item.from)>now);
 // Keep the newest bulletin for the same currently active hazard. Future
 // replacements do not prematurely remove a warning that still applies now.
 const unique=items=>items.filter(item=>!items.some(other=>other!==item&&other.title===item.title&&Date.parse(other.published)>Date.parse(item.published)&&Math.max(Date.parse(other.from),Date.parse(item.from))<Math.min(Date.parse(other.to),Date.parse(item.to))));
 const current=unique(active),warnings=[...current,...unique(future)].sort((a,b)=>b.level-a.level||Date.parse(a.from)-Date.parse(b.from));
 return {state:current.length?'active':warnings.length?'upcoming':'none',warnings,level:Math.max(0,...warnings.map(item=>item.level)),checkedAt:value.checkedAt};
}
