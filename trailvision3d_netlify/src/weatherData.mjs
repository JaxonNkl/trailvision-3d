export const WEATHER_PLACES=[
 {id:'karpacz',name:'Karpacz',station:'250150220',lat:50.7747,lon:15.7542,altitude:602},
 {id:'szklarska',name:'Szklarska Poręba',station:'250150150',lat:50.8268,lon:15.5221,altitude:660},
 {id:'swieradow',name:'Świeradów-Zdrój',station:'250150530',lat:50.9093,lon:15.3332,altitude:450},
 {id:'szrenica',name:'Szrenica',station:'250150550',lat:50.7925,lon:15.5131,altitude:1362},
 {id:'sniezka',name:'Śnieżka',station:'350150510',lat:50.7364,lon:15.7397,altitude:1603},
 {id:'stog',name:'Stóg Izerski',station:null,lat:50.8910,lon:15.3038,altitude:1107},
];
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
export function weatherTime(value){
 if(!Number.isFinite(Date.parse(value)))return '—';
 return new Intl.DateTimeFormat('pl-PL',{timeZone:'Europe/Warsaw',hour:'2-digit',minute:'2-digit'}).format(new Date(value));
}
