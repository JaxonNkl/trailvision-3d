import {installImgwWarnings} from './imgwWarningsUi';
import {installKpnWeather} from './kpnWeatherUi';
import {ACTIVE_REGION,ACTIVE_MOUNTAIN_ID} from './activeRegion.mjs';
import {weatherPlaces,weatherTime} from './weatherData.mjs';
import {t,currentLocale} from './i18n/runtime.mjs';
type Metric={value:number;time:string}|null;
type WeatherPlace={id:string;name:string;kind:'observation'|'forecast'|'unavailable';source?:string;station?:string;validAt?:string;updatedAt?:string;temperature?:Metric;wind?:Metric;gust?:Metric};
export function installWeatherPanel(){
 const WEATHER_PLACES=weatherPlaces(ACTIVE_REGION.id,ACTIVE_MOUNTAIN_ID);
 const host=document.querySelector('.planner-scroll .view-heading');if(!host)return;
 const panel=document.createElement('details');panel.className='weather-panel';
 panel.innerHTML='<summary><span>Pogoda w górach<small data-weather-preview>6 miejsc · pomiary i prognozy</small></span></summary><div class="weather-content"><p class="weather-explanation">Pomiary IMGW z przypisanych stacji oraz wyraźnie oznaczone prognozy modelowe. Dane dotyczą wskazanych miejsc, nie całego pasma.</p><div class="weather-grid"></div><div class="weather-actions"><span role="status" data-weather-status>Wczytywanie pogody…</span><button type="button" data-weather-refresh>Odśwież pogodę</button></div><details class="weather-sources"><summary>Źródła i godziny danych</summary><p>Godziny w czasie polskim. Temperatura i wiatr mogą pochodzić z różnych terminów pomiaru. „Prognoza na teraz” jest szacunkiem modelu, nie odczytem ze stacji.</p><p>Źródłem pochodzenia danych jest Instytut Meteorologii i Gospodarki Wodnej – Państwowy Instytut Badawczy. Dane Instytutu Meteorologii i Gospodarki Wodnej – Państwowego Instytutu Badawczego zostały przetworzone.</p><p><a href="https://danepubliczne.imgw.pl/" target="_blank" rel="noopener noreferrer">IMGW-PIB — dane źródłowe</a> · <a href="https://api.met.no/doc/License" target="_blank" rel="noopener noreferrer">MET Norway — CC BY 4.0</a>. Przeliczono wiatr na km/h i wybrano termin prognozy.</p><p>Przed wyjściem sprawdź także <a href="https://meteo.imgw.pl/" target="_blank" rel="noopener noreferrer">ostrzeżenia IMGW</a> i <a href="https://kpn.gov.pl/komunikat-turystyczny" target="_blank" rel="noopener noreferrer">komunikat KPN</a>.</p></details></div>';
 const placeholder=document.querySelector('#weather-placeholder');
 if(placeholder)placeholder.replaceWith(panel);else host.after(panel);
 const status=panel.querySelector<HTMLElement>('[data-weather-status]')!,preview=panel.querySelector<HTMLElement>('[data-weather-preview]')!,refresh=panel.querySelector<HTMLButtonElement>('[data-weather-refresh]')!;
 const formatTime=(value:string)=>weatherTime(value,currentLocale());
 preview.textContent=t('{{0}} miejsc · pomiary i prognozy').replace('{{0}}',String(WEATHER_PLACES.length));
 const grid=panel.querySelector<HTMLElement>('.weather-grid')!;
 let places:WeatherPlace[]=WEATHER_PLACES.map(({id,name})=>({id,name,kind:'unavailable'}));
 let fetchedAt=0,busy=false,error=false;
 function render(){
  grid.replaceChildren();
  for(const place of places){
   const card=document.createElement('article');card.className='weather-card';
   const title=document.createElement('strong');title.textContent=place.name;
   const source=document.createElement('small');source.className='weather-kind';source.textContent=place.kind==='observation'?'Pomiar · IMGW-PIB':place.kind==='forecast'?'Prognoza na teraz · MET Norway':'Brak aktualnych danych';
   const metrics=document.createElement('div');metrics.className='weather-metrics';
   const temperature=document.createElement('span');temperature.className='weather-temperature';temperature.textContent=place.temperature?place.temperature.value.toLocaleString(currentLocale(),{maximumFractionDigits:1})+'°C':'—';
   if(place.temperature)temperature.title='Temperatura: '+formatTime(place.temperature.time);
   const wind=document.createElement('span');wind.textContent=place.wind?'Wiatr '+Math.round(place.wind.value)+' km/h':'Wiatr —';
   if(place.wind)wind.title='Wiatr: '+formatTime(place.wind.time);
   metrics.append(temperature,wind);
   const time=document.createElement('small');time.className='weather-times';
   time.textContent=[place.temperature?'Temp. '+formatTime(place.temperature.time):'',place.wind?'wiatr '+formatTime(place.wind.time):''].filter(Boolean).join(' · ');
   card.append(title,source,metrics,time);
   if(place.gust){const gust=document.createElement('small');gust.textContent='Porywy '+Math.round(place.gust.value)+' km/h · '+formatTime(place.gust.time);card.append(gust);}
   if(place.station){const station=document.createElement('small');station.textContent='Stacja: '+place.station;card.append(station);}
   if(place.updatedAt){const model=document.createElement('small');model.textContent='Aktualizacja modelu: '+formatTime(place.updatedAt);card.append(model);}
   grid.append(card);
  }
  const peakId=ACTIVE_REGION.id==='tatry'?'kasprowy':ACTIVE_REGION.id==='bieszczady'?'tarnica':ACTIVE_MOUNTAIN_ID==='izery'?'stog':'sniezka';
  const peak=places.find(place=>place.id===peakId),count=String(WEATHER_PLACES.length);
  preview.textContent=peak?.temperature?peak.name+' '+peak.temperature.value.toLocaleString(currentLocale(),{maximumFractionDigits:1})+'°C · '+formatTime(peak.temperature.time)+' · '+t('{{0}} miejsc').replace('{{0}}',count):t('{{0}} miejsc · rozwiń, aby sprawdzić dane').replace('{{0}}',count);
 }
 async function load(){
  if(busy||document.hidden)return;
  if(fetchedAt&&Date.now()-fetchedAt<120000&&!error){status.textContent='Dane sprawdzono niedawno. Godziny pomiarów są podane przy wartościach.';return;}
  busy=true;refresh.disabled=true;status.textContent='Wczytywanie pogody…';
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),20000);
  try{
   const response=await fetch('/api/weather?region='+encodeURIComponent(ACTIVE_REGION.id),{signal:controller.signal});
   if(!response.ok)throw Error('Weather unavailable');
   const data=await response.json();
   if(data.regionId!==ACTIVE_REGION.id||!Array.isArray(data.places)||WEATHER_PLACES.some(place=>!data.places.some((row:WeatherPlace)=>row.id===place.id)))throw Error('Invalid weather');
   places=WEATHER_PLACES.map(place=>data.places.find((row:WeatherPlace)=>row.id===place.id)||{...place,kind:'unavailable'});
   fetchedAt=Date.now();error=false;render();
   status.textContent=places.some(place=>place.kind==='unavailable')?'Część miejsc nie ma aktualnego odczytu.':'Sprawdzono '+formatTime(new Date(fetchedAt).toISOString())+'.';
  }catch{
   error=true;preview.textContent='Pogoda chwilowo niedostępna';
   // Do not leave old observations looking current after a failed refresh.
   places=WEATHER_PLACES.map(({id,name})=>({id,name,kind:'unavailable'}));render();preview.textContent='Pogoda chwilowo niedostępna';
   status.textContent='Nie udało się pobrać pogody. Mapa pozostaje dostępna.';
  }finally{clearTimeout(timeout);busy=false;refresh.disabled=false;}
 }
 document.addEventListener('trailvision:language',render);
 refresh.onclick=()=>void load();panel.addEventListener('toggle',()=>{if(panel.open)void load();});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-fetchedAt>10*60000)void load();});
 setInterval(()=>{if(!document.hidden&&Date.now()-fetchedAt>10*60000)void load();},10*60000+Math.random()*30000);
 if(ACTIVE_REGION.links){const paragraph=document.createElement('p');paragraph.append('Komunikaty dla tego pasma: ');for(const link of ACTIVE_REGION.links){const a=document.createElement('a');a.href=link.url;a.textContent=link.name+' ';a.target='_blank';a.rel='noopener noreferrer';paragraph.append(a);}panel.querySelector('.weather-sources')!.lastElementChild!.replaceWith(paragraph);}
 installKpnWeather(panel,ACTIVE_REGION.id,ACTIVE_MOUNTAIN_ID);
 installImgwWarnings(panel,ACTIVE_REGION.id,ACTIVE_MOUNTAIN_ID);
 render();void load();
}
