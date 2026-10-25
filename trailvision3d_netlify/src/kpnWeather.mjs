export const KPN_WEATHER_URL='https://kpn.gov.pl/komunikat-turystyczny';
export const KPN_WEATHER_MAX_AGE=6*60000;
export function kpnWeatherEnabled(region,mountain){return region==='karkonosze-izery'&&mountain==='karkonosze';}
const entities={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' ',oacute:'ó',Oacute:'Ó',ndash:'–',mdash:'—',hellip:'…'};
function text(html){
 return html.replace(/<!--[^]*?-->|<(script|style|svg)\b[^]*?<\/\1\s*>/gi,' ').replace(/<[^>]*>/g,' ').replace(/&(#x[\da-f]+|#\d+|\w+);/gi,(whole,key)=>{
  if(key[0]!=='#')return entities[key]??whole;
  const number=key[1].toLowerCase()==='x'?parseInt(key.slice(2),16):Number(key.slice(1));
  return number>=32&&number<=0x10ffff&&!(number>=0xd800&&number<=0xdfff)?String.fromCodePoint(number):' ';
 }).replace(/\s+/g,' ').trim();
}
const months=['stycznia','lutego','marca','kwietnia','maja','czerwca','lipca','sierpnia','września','października','listopada','grudnia'];
// Only an explicit "only on this day" statement can expire automatically. Never guess the
// date of "today", a Sunday or an open-ended warning from its fetch timestamp.
function explicitDay(title){
 const match=title.match(/\b(?:tylko|wyłącznie)\s+w dniu\s+(\d{1,2})\s+(\p{L}+)\s+(20\d{2})\b/iu);if(!match)return null;
 const month=months.indexOf(match[2].toLowerCase())+1;if(!month)return null;
 const day=`${match[3]}-${String(month).padStart(2,'0')}-${match[1].padStart(2,'0')}`;
 return new Date(day+'T12:00:00Z').toISOString().slice(0,10)===day?day:null;
}
export function parseKpnWeather(html){
 if(typeof html!=='string'||html.length>4*1024*1024)throw Error('Invalid KPN response');
 const heading=[...html.matchAll(/<h2\b[^>]*>([^]*?)<\/h2\s*>/gi)].find(match=>text(match[1])==='Ostrzeżenia');
 if(!heading)throw Error('KPN warning section missing');
 const start=heading.index+heading[0].length,end=html.indexOf('</section>',start);
 if(end<0||end-start>200000)throw Error('Incomplete KPN section');
 const section=html.slice(start,end);
 const titles=[...section.matchAll(/<h4\b[^>]*\bclass\s*=\s*["'][^"']*\binformation__text\b[^"']*["'][^>]*>([^]*?)<\/h4\s*>/gi)].map(match=>text(match[1]));
 if(!titles.length&&!/Brak komunikatów/i.test(text(section)))throw Error('Unrecognised KPN warning layout');
 if(titles.length>30||titles.some(title=>!title||title.length>800))throw Error('Invalid KPN headings');
 const weather=/wiatr|burz|śnie[gż]|śnieży|oblodz|gołoled|pogod|opad|deszcz|mroz|mróz|upał|lawin|zamie|mg[łl]/iu;
 return [...new Set(titles)].filter(title=>weather.test(title)&&!/^Brak (?:aktualnych )?(?:ostrzeżeń|komunikatów)(?: pogodowych| meteorologicznych)?[.!]?$/iu.test(title)).map(title=>({title,day:explicitDay(title)}));
}
function today(now){const p=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Warsaw',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);return ['year','month','day'].map(key=>p.find(part=>part.type===key).value).join('-');}
export function kpnWeatherView(value,now=Date.now()){
 const age=now-Date.parse(value?.checkedAt);
 if(value?.state!=='available'||!Number.isFinite(age)||age< -60000||age>KPN_WEATHER_MAX_AGE||!Array.isArray(value.notices)||value.notices.length>30)return {state:'unavailable',notices:[]};
 if(value.notices.some(item=>typeof item?.title!=='string'||!item.title||item.title.length>800||(item.day!==null&&!/^20\d\d-\d\d-\d\d$/.test(item.day))))return {state:'unavailable',notices:[]};
 const day=today(now),notices=value.notices.filter(item=>!item.day||item.day>=day);
 return {state:notices.length?'notice':'not-listed',notices,checkedAt:value.checkedAt,expired:value.notices.length-notices.length};
}
