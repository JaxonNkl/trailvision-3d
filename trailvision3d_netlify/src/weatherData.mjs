export const WEATHER_PLACES=[
 {id:'karpacz',name:'Karpacz',station:'250150220',lat:50.7747,lon:15.7542,altitude:602},
 {id:'szklarska',name:'Szklarska Poręba',station:'250150150',lat:50.8268,lon:15.5221,altitude:660},
 {id:'swieradow',name:'Świeradów-Zdrój',station:'250150530',lat:50.9093,lon:15.3332,altitude:450},
 {id:'szrenica',name:'Szrenica',station:'250150550',lat:50.7925,lon:15.5131,altitude:1362},
 {id:'sniezka',name:'Śnieżka',station:'350150510',lat:50.7364,lon:15.7397,altitude:1603},
 {id:'stog',name:'Stóg Izerski',station:null,lat:50.8910,lon:15.3038,altitude:1107},
];
export const REGIONAL_WEATHER={
 'karkonosze-izery':WEATHER_PLACES,
 'rudawy-janowickie':[
  {id:'janowice',name:'Janowice Wielkie',station:null,lat:50.87828,lon:15.9208773,altitude:400},
  {id:'skalnik',name:'Skalnik',station:null,lat:50.8084793,lon:15.9000581,altitude:945},
  {id:'sokolik',name:'Sokolik',station:null,lat:50.8697854,lon:15.8698772,altitude:642},
 ],
 'gory-stolowe':[
  {id:'karlow',name:'Karłów',station:null,lat:50.4755803,lon:16.3388069,altitude:750},
  {id:'szczeliniec',name:'Szczeliniec Wielki',station:null,lat:50.4848143,lon:16.3410065,altitude:919},
  {id:'pasterka',name:'Pasterka',station:null,lat:50.494834,lon:16.3254863,altitude:700},
 ],
 'beskid-slaski':[
  {id:'szczyrk',name:'Szczyrk',station:null,lat:49.7165976,lon:19.0254613,altitude:515},
  {id:'skrzyczne',name:'Skrzyczne',station:null,lat:49.6845736,lon:19.0302741,altitude:1257},
  {id:'barania-gora',name:'Barania Góra',station:null,lat:49.6114783,lon:19.0105355,altitude:1220},
 ],
 'beskid-zywiecki':[
  {id:'krowiarki',name:'Przełęcz Krowiarki',station:null,lat:49.5881498,lon:19.5826943,altitude:1010},
  {id:'babia-gora',name:'Babia Góra',station:null,lat:49.5730231,lon:19.5293303,altitude:1723},
  {id:'pilsko',name:'Pilsko',station:null,lat:49.5279702,lon:19.3167987,altitude:1557},
 ],
 'masyw-snieznika':[
  {id:'miedzygorze',name:'Międzygórze',station:null,lat:50.2279399,lon:16.7668681,altitude:580},
  {id:'snieznik',name:'Śnieżnik',station:null,lat:50.207,lon:16.848,altitude:1425},
  {id:'czarna-gora',name:'Czarna Góra',station:null,lat:50.2518594,lon:16.8049354,altitude:1205},
 ],
 'gory-sowie':[
  {id:'sowie-sokolec',name:'Sokolec',station:null,lat:50.6543708,lon:16.4731325,altitude:623},
  {id:'wielka-sowa',name:'Wielka Sowa',station:null,lat:50.6802778,lon:16.4855556,altitude:1015},
  {id:'kalenica',name:'Kalenica',station:null,lat:50.6427778,lon:16.5463889,altitude:964},
 ],
 tatry:[
  {id:'zakopane',name:'Zakopane',station:'349190625',lat:49.2969,lon:19.9505,altitude:840},
  {id:'kasprowy',name:'Kasprowy Wierch',station:'349190650',lat:49.2318,lon:19.9816,altitude:1987},
  {id:'morskie-oko',name:'Morskie Oko',station:'249200910',lat:49.2014,lon:20.0709,altitude:1395},
  {id:'piec-stawow',name:'Dolina Pięciu Stawów',station:'249200550',lat:49.2136,lon:20.0487,altitude:1670},
  {id:'hala-gasienicowa',name:'Hala Gąsienicowa',station:'349200628',lat:49.2434,lon:20.0072,altitude:1500},
  {id:'giewont',name:'Giewont',station:null,lat:49.2510,lon:19.9341,altitude:1894},
 ],
 bieszczady:[
  {id:'ustrzyki-gorne',name:'Ustrzyki Górne',station:null,lat:49.1052,lon:22.6492,altitude:650},
  {id:'wetlina',name:'Wetlina',station:'249220310',lat:49.1552,lon:22.4690,altitude:650},
  {id:'cisna',name:'Cisna',station:'249220250',lat:49.2132,lon:22.3283,altitude:550},
  {id:'tarnica',name:'Tarnica',station:null,lat:49.0748,lon:22.7263,altitude:1346},
  {id:'polonina-wetlinska',name:'Połonina Wetlińska',station:'249220320',lat:49.1580,lon:22.5512,altitude:1228},
  {id:'wielka-rawka',name:'Wielka Rawka',station:null,lat:49.1000,lon:22.5758,altitude:1304},
 ],
};
const RANGE_WEATHER_IDS=Object.freeze({
 karkonosze:Object.freeze(['karpacz','szklarska','szrenica','sniezka']),
 izery:Object.freeze(['swieradow','stog']),
});
/** @returns {typeof WEATHER_PLACES} */
export function weatherPlaces(regionId='karkonosze-izery',mountainId=regionId){
 if(!Object.hasOwn(REGIONAL_WEATHER,regionId))throw Error('Nieznany region pogody.');
 const places=REGIONAL_WEATHER[regionId],rangeIds=regionId==='karkonosze-izery'?RANGE_WEATHER_IDS[mountainId]:undefined;
 return rangeIds?places.filter(place=>rangeIds.includes(place.id)):places;
}
/** Return no places for regions without configured weather coverage. */
export function weatherPlacesIfAvailable(regionId='karkonosze-izery',mountainId=regionId){
 return Object.hasOwn(REGIONAL_WEATHER,regionId)?weatherPlaces(regionId,mountainId):[];
}
export function forecastAllowed(regionId,place){return regionId!=='karkonosze-izery'||['szrenica','stog'].includes(place.id);}
export function finiteWeather(value,min,max){
 if(value===null||value===undefined||String(value).trim()==='')return null;
 const number=Number(value);return Number.isFinite(number)&&number>=min&&number<=max?number:null;
}
export function imgwTime(value){
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(value))return null;
 const time=Date.parse(value.replace(' ','T')+'Z');return Number.isFinite(time)?new Date(time).toISOString():null;
}
export function observation(place,rows,now=Date.now()){
 const row=rows.find(row=>String(row.kod_stacji)===place.station);
 const metric=(key,min,max,multiplier=1)=>{
  const time=imgwTime(row?.[key+'_data']),value=finiteWeather(row?.[key],min,max);
  if(!time||value===null||now-Date.parse(time)>2*3600000||Date.parse(time)-now>600000)return null;
  return {value:value*multiplier,time};
 };
 const temperature=metric('temperatura_powietrza',-70,60),wind=metric('wiatr_srednia_predkosc',0,150,3.6),gust=metric('wiatr_poryw_10min',0,150,3.6);
 if(!temperature&&!wind)return null;
 return {id:place.id,name:place.name,kind:'observation',source:'IMGW-PIB',station:row.nazwa_stacji,temperature,wind,gust,
  validAt:[temperature?.time,wind?.time].filter(Boolean).sort().at(-1)};
}
export function forecast(place,body,now=Date.now()){
 const updatedAt=body?.properties?.meta?.updated_at;
 if(!Number.isFinite(Date.parse(updatedAt))||now-Date.parse(updatedAt)>24*3600000||Date.parse(updatedAt)-now>600000)return null;
 const series=body?.properties?.timeseries;
 if(!Array.isArray(series))return null;
 const entry=series.filter(x=>Number.isFinite(Date.parse(x.time))&&Math.abs(Date.parse(x.time)-now)<=90*60000).sort((a,b)=>Math.abs(Date.parse(a.time)-now)-Math.abs(Date.parse(b.time)-now))[0];
 if(!entry)return null;
 const details=entry.data?.instant?.details||{};
 const metric=(key,min,max,multiplier=1)=>{const value=finiteWeather(details[key],min,max);return value===null?null:{value:value*multiplier,time:entry.time};};
 const temperature=metric('air_temperature',-70,60),wind=metric('wind_speed',0,150,3.6),gust=metric('wind_speed_of_gust',0,150,3.6);
 if(!temperature&&!wind)return null;
 return {id:place.id,name:place.name,kind:'forecast',source:'MET Norway',temperature,wind,gust,validAt:entry.time,updatedAt};
}
export function weatherTime(value,locale='pl-PL'){
 if(!Number.isFinite(Date.parse(value)))return '—';
 return new Intl.DateTimeFormat(locale,{timeZone:'Europe/Warsaw',hour:'2-digit',minute:'2-digit'}).format(new Date(value));
}
