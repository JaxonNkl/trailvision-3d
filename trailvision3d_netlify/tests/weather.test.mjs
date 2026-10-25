import test from 'node:test';
import assert from 'node:assert/strict';
import {WEATHER_PLACES,weatherPlaces,weatherPlacesIfAvailable,observation,forecast,weatherTime} from '../src/weatherData.mjs';
import {cachedWeather,weatherResponse} from '../server/weatherService.mjs';
const now=Date.parse('2026-10-18T10:00:00Z');
const place=WEATHER_PLACES.find(x=>x.id==='sniezka');
test('Karkonosze and Izery receive separate forecast subsets from the shared Sudety weather response',()=>{
 assert.deepEqual(weatherPlaces('karkonosze-izery','karkonosze').map(p=>p.id),['karpacz','szklarska','szrenica','sniezka']);
 assert.deepEqual(weatherPlaces('karkonosze-izery','izery').map(p=>p.id),['swieradow','stog']);
 assert.equal(weatherPlaces('karkonosze-izery','izery').find(p=>p.id==='stog').station,null);
 assert.equal(weatherPlaces('tatry','tatry').length,6);
});
test('unsupported regions have no optional weather places without throwing during map startup',()=>{
 assert.deepEqual(weatherPlacesIfAvailable('swiss-alps','swiss-alps'),[]);
 assert.deepEqual(weatherPlacesIfAvailable('swiss-alps').map(p=>p.id),[]);
 assert.throws(()=>weatherPlaces('swiss-alps','swiss-alps'),/Nieznany region pogody/);
});
const row={kod_stacji:place.station,nazwa_stacji:'ŚNIEŻKA',temperatura_powietrza:'0',temperatura_powietrza_data:'2026-10-18 09:10:00',wiatr_srednia_predkosc:'10',wiatr_srednia_predkosc_data:'2026-10-18 09:30:00',wiatr_poryw_10min:'23',wiatr_poryw_10min_data:'2026-10-15 00:00:00'};
const met={properties:{meta:{updated_at:'2026-10-18T08:00:00Z'},timeseries:[{time:'2026-10-18T10:00:00Z',data:{instant:{details:{air_temperature:3,wind_speed:4}}}}]}};
function memoryCache(){const map=new Map();return {async match(key){return map.get(key.url)?.clone();},async put(key,response){map.set(key.url,response.clone());}};}
test('six requested places have fixed station identity; no town is replaced by a distant station',()=>{
 assert.deepEqual(WEATHER_PLACES.map(p=>p.name),['Karpacz','Szklarska Poręba','Świeradów-Zdrój','Szrenica','Śnieżka','Stóg Izerski']);
 assert.equal(WEATHER_PLACES.find(p=>p.id==='stog').station,null);
 assert.equal(observation(WEATHER_PLACES[0],[row],now),null);
});
test('IMGW keeps zero temperature, converts wind, preserves separate times and drops stale gusts',()=>{
 const result=observation(place,[row],now);assert.equal(result.kind,'observation');assert.equal(result.temperature.value,0);assert.equal(result.wind.value,36);assert.equal(result.gust,null);
 assert.equal(result.temperature.time,'2026-10-18T09:10:00.000Z');assert.equal(result.wind.time,'2026-10-18T09:30:00.000Z');
 assert.equal(observation(place,[row],now+3*3600000),null);
 assert.equal(observation(place,[{...row,temperatura_powietrza:null,wiatr_srednia_predkosc:''}],now),null);
 assert.equal(weatherTime('2026-10-18T09:10:00Z'),'11:10');assert.equal(weatherTime('2026-12-18T09:10:00Z'),'10:10');
});
test('forecast is labelled separately and rejects old models or distant forecast hours',()=>{
 const result=forecast(place,met,now);assert.equal(result.kind,'forecast');assert.equal(result.source,'MET Norway');assert.equal(result.wind.value,14.4);assert.equal(result.gust,null);
 assert.equal(forecast(place,met,now+4*3600000),null);assert.equal(forecast(place,met,now+48*3600000),null);
 assert.equal(forecast(place,{},now),null);
});
test('provider cache respects Expires, identifies application and revalidates with Last-Modified',async()=>{
 const cache=memoryCache(),calls=[];
 const fetcher=async(url,options)=>{calls.push(options);return calls.length===1?new Response(JSON.stringify(met),{headers:{Expires:'Sun, 18 Oct 2026 10:20:00 GMT','Last-Modified':'Sun, 18 Oct 2026 08:00:00 GMT'}}):new Response(null,{status:304,headers:{Expires:'Sun, 18 Oct 2026 11:00:00 GMT'}});};
 const opts={id:'met-test',url:'https://api.met.no/example',fetcher,cache,origin:'https://test.invalid',now};
 assert.deepEqual(await cachedWeather(opts),met);await cachedWeather({...opts,now:now+60000});assert.equal(calls.length,1);
 await cachedWeather({...opts,now:now+21*60000});assert.equal(calls.length,2);
 assert.match(calls[0].headers['User-Agent'],/TRAILVISION/);assert.equal(calls[1].headers['If-Modified-Since'],'Sun, 18 Oct 2026 08:00:00 GMT');
});
test('API prioritises current IMGW observations and uses explicit forecasts only for two missing peaks',async()=>{
 const calls=[];
 const response=await weatherResponse(new Request('https://test.invalid/api/weather'),{now,cache:memoryCache(),fetcher:async url=>{calls.push(url);return new Response(JSON.stringify(url.includes('imgw')?[row]:met));}});
 const result=await response.json();assert.equal(result.places.length,6);
 assert.equal(result.places.find(x=>x.id==='sniezka').kind,'observation');assert.equal(result.places.find(x=>x.id==='karpacz').kind,'unavailable');
 assert.equal(result.places.find(x=>x.id==='szrenica').kind,'forecast');assert.equal(result.places.find(x=>x.id==='stog').kind,'forecast');assert.equal(calls.length,3);
});
test('provider failure leaves weather unavailable without breaking the response or retrying in a loop',async()=>{
 const cache=memoryCache();let calls=0;const fetcher=async()=>{calls++;throw Error('offline');};
 const response=await weatherResponse(new Request('https://offline.invalid/api/weather'),{now,cache,fetcher});
 const result=await response.json();assert.equal(response.status,200);assert.ok(result.places.every(x=>x.kind==='unavailable'));assert.equal(calls,3);
 await weatherResponse(new Request('https://offline.invalid/api/weather'),{now:now+60000,cache,fetcher});assert.equal(calls,3);
 const denied=await weatherResponse(new Request('https://test.invalid/api/weather',{method:'POST'}));assert.equal(denied.status,405);
});
test('only explicit weather and restriction APIs invoke Pages Functions; map assets remain static',async()=>{
 const {readFile}=await import('node:fs/promises');const routes=JSON.parse(await readFile(new URL('../public/_routes.json',import.meta.url),'utf8'));
 assert.deepEqual(routes.include,['/api/weather','/api/trail-status','/api/trail-restrictions','/api/visits','/api/kpn-weather','/api/weather-warnings']);assert.deepEqual(routes.exclude,[]);
});

test('regional weather uses only its own stations and labels missing observations as model forecasts',async()=>{
 for(const regionId of ['tatry','bieszczady']){
  const selected=weatherPlaces(regionId),calls=[],rows=selected.filter(p=>p.station).map(p=>({...row,kod_stacji:p.station,nazwa_stacji:p.name}));
  const response=await weatherResponse(new Request('https://regional.invalid/api/weather?region='+regionId),{now,cache:memoryCache(),fetcher:async url=>{calls.push(url);return new Response(JSON.stringify(url.includes('imgw')?rows:met));}});
  const result=await response.json();assert.equal(result.regionId,regionId);assert.deepEqual(result.places.map(p=>p.id),selected.map(p=>p.id));
  for(const p of selected)assert.equal(result.places.find(r=>r.id===p.id).kind,p.station?'observation':'forecast');
  assert.equal(calls.length,1+selected.filter(p=>!p.station).length);
  assert.ok(calls.filter(url=>!url.includes('imgw')).every(url=>selected.some(p=>url.includes('lat='+p.lat+'&lon='+p.lon))));
 }
 let reads=0;const bad=await weatherResponse(new Request('https://test.invalid/api/weather?region=unknown'),{fetcher:async()=>{reads++;throw Error();}});assert.equal(bad.status,400);assert.equal(reads,0);
});
test('new region missing or stale station readings can fall back without pretending to be measurements',async()=>{
 const selected=weatherPlaces('tatry'),response=await weatherResponse(new Request('https://fallback.invalid/api/weather?region=tatry'),{now,cache:memoryCache(),fetcher:async url=>new Response(JSON.stringify(url.includes('imgw')?[]:met))});
 const result=await response.json();assert.equal(result.places.length,6);assert.ok(result.places.every(p=>p.kind==='forecast'&&p.source==='MET Norway'&&!p.station));
 assert.equal(new Set([...WEATHER_PLACES,...weatherPlaces('tatry'),...weatherPlaces('bieszczady')].map(p=>p.id)).size,18);
 assert.equal(selected.find(p=>p.id==='hala-gasienicowa').station,'349200628');
});
