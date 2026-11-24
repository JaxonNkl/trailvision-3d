// Administrative coverage, not mountain/route polygons. County identifiers:
// https://www.gov.pl/attachment/cbf2fec2-9697-4c15-89ea-77b9cdbd081e
export const IMGW_COUNTIES=Object.freeze({'0202':'dzierżoniowski','0208':'kłodzki','0219':'świdnicki','0221':'wałbrzyski','0224':'ząbkowicki','0206':'karkonoski','0207':'kamiennogórski','0210':'lubański','0212':'lwówecki','1217':'tatrzański','1801':'bieszczadzki','1817':'sanocki','1821':'leski','2402':'bielski','2403':'cieszyński','2461':'Bielsko-Biała','2417':'żywiecki','1215':'suski'});
const areas=[
 {id:'gory-stolowe',region:'gory-stolowe',mountain:'gory-stolowe',counties:['0208']},
 {id:'masyw-snieznika',region:'masyw-snieznika',mountain:'masyw-snieznika',counties:['0208']},
 {id:'gory-sowie',region:'gory-sowie',mountain:'gory-sowie',counties:['0202','0208','0219','0221','0224']},
 {id:'rudawy-janowickie',region:'rudawy-janowickie',mountain:'rudawy-janowickie',counties:['0206','0207']},
 {id:'karkonosze',region:'karkonosze-izery',mountain:'karkonosze',counties:['0206','0207']},
 {id:'izery',region:'karkonosze-izery',mountain:'izery',counties:['0206','0210','0212']},
 {id:'tatry',region:'tatry',mountain:'tatry',counties:['1217']},
 {id:'beskid-slaski',region:'beskid-slaski',mountain:'beskid-slaski',counties:['2402','2403','2461']},
 {id:'beskid-zywiecki',region:'beskid-zywiecki',mountain:'beskid-zywiecki',counties:['2417','1215']},
 {id:'bieszczady',region:'bieszczady',mountain:'bieszczady',counties:['1801','1817','1821']},
].map(area=>Object.freeze({...area,counties:Object.freeze(area.counties)}));
export function imgwCoverage(region,mountain){return areas.find(area=>area.region===region&&area.mountain===mountain);}
export function imgwWarningsEnabled(region,mountain){return !!imgwCoverage(region,mountain);}
export const IMGW_ALL_COUNTIES=Object.freeze(Object.keys(IMGW_COUNTIES));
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
export function normaliseImgwWarnings(rows,counties=[IMGW_WARNING_COUNTY]){
 if(!Array.isArray(rows)||rows.length>5000)throw Error('Invalid IMGW list');
 const result=[];
 for(const row of rows){
  if(!row||!Array.isArray(row.teryt)||row.teryt.some(code=>!/^\d{4}$/.test(String(code))))throw Error('Missing IMGW coverage');
  const matched=counties.filter(code=>row.teryt.map(String).includes(code));if(!matched.length)continue;
  const from=warningTime(row.obowiazuje_od),to=warningTime(row.obowiazuje_do),published=warningTime(row.opublikowano),level=Number(row.stopien);
  if(!from||!to||Date.parse(to)<=Date.parse(from)||!published||![1,2,3].includes(level)||typeof row.id!=='string'||!row.id||typeof row.nazwa_zdarzenia!=='string'||!row.nazwa_zdarzenia.trim()||row.nazwa_zdarzenia.length>300||typeof row.tresc!=='string'||row.tresc.length>8000)throw Error('Invalid IMGW warning');
  const warning={counties:matched,id:row.id,title:row.nazwa_zdarzenia.trim(),level,from,to,published,text:row.tresc,comment:typeof row.komentarz==='string'&&row.komentarz!=='Brak.'?row.komentarz.slice(0,2000):''};
  const previous=result.findIndex(item=>item.id===warning.id);if(previous>=0)result[previous]=warning;else result.push(warning);
 }
 return result;
}
export function imgwWarningsView(value,now=Date.now(),coverage){
 const age=now-Date.parse(value?.checkedAt);
 const scopeMatches=coverage?value?.version===2&&value.coverageId===coverage.id&&value.regionId===coverage.region&&Array.isArray(value.counties)&&value.counties.length===coverage.counties.length&&coverage.counties.every(code=>value.counties.includes(code)):value?.county===IMGW_WARNING_COUNTY;
 if(value?.state!=='available'||!scopeMatches||!Number.isFinite(age)||age< -60000||age>360000||!Array.isArray(value.warnings)||value.warnings.length>100)return {state:'unavailable',warnings:[],level:0};
 if(value.warnings.some(item=>!item||(coverage&&(!Array.isArray(item.counties)||!item.counties.length||item.counties.some(code=>!coverage.counties.includes(code))))||typeof item.title!=='string'||typeof item.text!=='string'||![1,2,3].includes(item.level)||!Number.isFinite(Date.parse(item.from))||!Number.isFinite(Date.parse(item.to))||Date.parse(item.to)<=Date.parse(item.from)))return {state:'unavailable',warnings:[],level:0};
 const valid=value.warnings.filter(item=>Date.parse(item.to)>now);
 const active=valid.filter(item=>Date.parse(item.from)<=now),future=valid.filter(item=>Date.parse(item.from)>now);
 // Keep the newest bulletin for the same currently active hazard. Future
 // replacements do not prematurely remove a warning that still applies now.
 const unique=(items,upcoming=false)=>items.flatMap(item=>{
  const counties=(item.counties||[IMGW_WARNING_COUNTY]).filter(code=>!items.some(other=>other!==item&&other.title===item.title&&(!upcoming||(Date.parse(other.from)<=Date.parse(item.from)&&Date.parse(other.to)>=Date.parse(item.to)))&&Date.parse(other.published)>Date.parse(item.published)&&(other.counties||[IMGW_WARNING_COUNTY]).includes(code)&&Math.max(Date.parse(other.from),Date.parse(item.from))<Math.min(Date.parse(other.to),Date.parse(item.to))));
  return counties.length?[{...item,counties}]:[];
 });
 const current=unique(active),warnings=[...current,...unique(future,true)].sort((a,b)=>b.level-a.level||Date.parse(a.from)-Date.parse(b.from));
 return {state:current.length?'active':warnings.length?'upcoming':'none',warnings,level:Math.max(0,...warnings.map(item=>item.level)),checkedAt:value.checkedAt};
}
