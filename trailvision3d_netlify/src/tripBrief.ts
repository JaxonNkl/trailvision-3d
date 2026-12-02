import {ACTIVE_REGION,ACTIVE_MOUNTAIN_ID} from './activeRegion.mjs';
import {weatherPlacesIfAvailable,weatherTime} from './weatherData.mjs';
import {metres} from './routing.mjs';
import {tripTiming,arrivalLabel} from './tripTiming.mjs';
import {formatDuration,analyseRoute} from './routeProfile.mjs';
import {sunsetMinutes,clockLabel,daylightAdvice} from './tripChoices.mjs';
import {matchingClosures,KPN_STATUS_URL} from './trailStatus.mjs';
import {loadTripConditions,type Conditions} from './tripConditions';
import {currentLocale} from './i18n/runtime.mjs';
import {formatKm} from './routeFacts.mjs';
export function installTripBrief(mount:HTMLElement,snapshot:()=>any){
 const WEATHER_PLACES=weatherPlacesIfAvailable(ACTIVE_REGION.id,ACTIVE_MOUNTAIN_ID);
 const details=document.createElement('details');details.className='trip-brief';details.innerHTML='<summary>Odprawa przed wyjściem <span>Warunki, dostępność i powrót</span></summary><div data-brief-body></div><button type="button" data-refresh>Odśwież warunki</button><p data-status role="status"></p>';
 mount.append(details);const body=details.querySelector<HTMLElement>('[data-brief-body]')!,status=details.querySelector<HTMLElement>('[data-status]')!,refresh=details.querySelector<HTMLButtonElement>('[data-refresh]')!;
 let data:Conditions|undefined,busy=false;
 const paragraph=(text:string)=>{const p=document.createElement('p');p.textContent=text;body.append(p);};
 const heading=(text:string)=>{const h=document.createElement('h3');h.textContent=text;body.append(h);};
 const link=(text:string,url:string)=>{const a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.textContent=text;body.append(a);};
 function render(){
  const {route,schedule,pending}=snapshot();mount.hidden=!route||pending;if(!route||pending)return;
  body.replaceChildren();const timing=tripTiming(route,schedule.departure,schedule.breakMinutes,schedule.pace),analysis=analyseRoute(route),point=route.points[Math.floor(route.points.length/2)];
  heading('Plan na dziś');paragraph(new Intl.DateTimeFormat(currentLocale(),{timeZone:'Europe/Warsaw',dateStyle:'full'}).format(new Date()));
  paragraph(`${formatKm(route.distance/1000,currentLocale())} · podejścia ${Number.isFinite(route.up)?Math.round(route.up)+' m':'nieznane'} · czas z przerwami ok. ${formatDuration(timing?.total)}`);
  const nowClock=new Intl.DateTimeFormat(currentLocale(),{timeZone:'Europe/Warsaw',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date());
  if(timing?.validDeparture&&schedule.departure<nowClock)paragraph('Podana godzina wyjścia na dziś już minęła. Ustaw właściwą godzinę przed oceną powrotu i zapasu światła.');
  paragraph(`Wyjście ${schedule.departure} · powrót około ${arrivalLabel(timing)}. Szacunek nie uwzględnia pogody, oblodzenia ani utrudnień.`);
  const sunset=sunsetMinutes(new Date(),point[0],point[1]);paragraph('Zachód słońca: '+(sunset===null?'brak danych':clockLabel(sunset)+' (orientacyjnie)'));paragraph(daylightAdvice(timing,sunset));
  heading('Przebieg i wysiłek');
  if(analysis.elevated){let steep=0;for(let i=1;i<route.points.length;i++){const d=metres(route.points[i-1],route.points[i]);if(d>=10)steep=Math.max(steep,Math.abs(route.points[i][2]-route.points[i-1][2])/d*100);}paragraph(`Wysokości od ok. ${Math.round(analysis.min!)} do ${Math.round(analysis.max!)} m n.p.m. ${steep>=20?'Model terenu wskazuje miejscami strome odcinki.':'Wysiłek oceń na podstawie długości, podejść i profilu.'}`);}else paragraph('Brak danych wysokości — podejścia i ocena nachylenia są nieznane.');
  paragraph('Profil terenu nie określa trudności technicznej ani stanu nawierzchni. Sprawdź opis odcinków i komunikaty zarządców.');
  heading('Pogoda na teraz w okolicy trasy');
  if(!WEATHER_PLACES.length)paragraph('Brak zintegrowanych danych pogodowych dla Alp Szwajcarskich. Sprawdź oficjalną prognozę przed wyjściem.');
  else if(!data)paragraph('Rozwiń odprawę, aby pobrać aktualne dane.');
  else if(!Array.isArray(data.weather?.places))paragraph('Pogoda chwilowo niedostępna. Nie potwierdzono warunków.');
  else{
   const nearby=WEATHER_PLACES.map(place=>({...place,distance:Math.min(...route.points.filter((_:any,i:number)=>i%Math.max(1,Math.floor(route.points.length/500))===0).map((p:number[])=>metres(p,[place.lon,place.lat])))})).filter(p=>p.distance<=8000).sort((a,b)=>a.distance-b.distance).slice(0,6);
   if(!nearby.length)paragraph('Brak punktu pogodowego blisko tej trasy.');
   for(const place of nearby){const row=data.weather.places.find((r:any)=>r.id===place.id);if(!row||row.kind==='unavailable'){paragraph(place.name+': brak aktualnych danych.');continue;}
    const metric=(m:any,unit:string)=>m&&Number.isFinite(m.value)&&Number.isFinite(Date.parse(m.time))&&Math.abs(Date.now()-Date.parse(m.time))<=2*3600000?`${Math.round(m.value)}${unit} · ${weatherTime(m.time,currentLocale())}`:'brak danych';
    paragraph(`${place.name} · ${Math.round(place.distance/100)/10} km od trasy · ${row.kind==='observation'?'pomiar IMGW-PIB':'prognoza modelowa MET Norway'}. Temperatura ${metric(row.temperature,'°C')}; wiatr ${metric(row.wind,' km/h')}${row.gust?'; porywy '+metric(row.gust,' km/h'):''}.`);
   }
  }
  if(WEATHER_PLACES.length){
   paragraph('Dane dotyczą wskazanych punktów i obecnego terminu, nie całej trasy ani godziny przyszłego wyjścia.');
   link('Źródło: IMGW-PIB','https://danepubliczne.imgw.pl/');link('MET Norway · CC BY 4.0','https://api.met.no/doc/License');
   paragraph('Źródłem pochodzenia danych jest Instytut Meteorologii i Gospodarki Wodnej – Państwowy Instytut Badawczy. Dane zostały przetworzone.');
  }
  heading('Zamknięcia i komunikaty');
  if(ACTIVE_REGION.id==='karkonosze-izery'){
  const fresh=data?.status?.state==='available'&&Number.isFinite(Date.parse(data.status.fetchedAt))&&Date.now()-Date.parse(data.status.fetchedAt)<10*60000&&Date.parse(data.status.fetchedAt)<=Date.now()+60000;
  if(fresh){try{
   const hits=matchingClosures(route.points,data!.status.closures);
   paragraph('Warstwa KPN sprawdzona: '+new Intl.DateTimeFormat(currentLocale(),{timeZone:'Europe/Warsaw',dateStyle:'short',timeStyle:'short'}).format(new Date(data!.status.fetchedAt))+'.');
   if(hits.length){paragraph('Uwaga: plan przebiega blisko zgłoszonego zamknięcia. Zmień przebieg i sprawdź dokładne oznaczenia na mapie KPN.');for(const hit of hits)paragraph(hit.name+(hit.to?' · w źródle do '+new Date(hit.to).toLocaleDateString(currentLocale()): ' · do odwołania / bez daty końca'));}
   else paragraph('W warstwie KPN nie znaleziono zamknięcia w pobliżu przebiegu. To nie potwierdza, że cała trasa jest otwarta.');
  }catch{paragraph('Nie udało się porównać przebiegu z warstwą KPN. Dostępność niepotwierdzona.');}}
  else paragraph(data?'Nie udało się potwierdzić aktualnych zamknięć KPN. Sprawdź komunikat źródłowy.':'Aktualne zamknięcia zostaną sprawdzone po rozwinięciu odprawy.');
  paragraph('Dopasowanie orientacyjne w promieniu 80 m. Warstwa KPN nie obejmuje wszystkich zarządców i całych Izerów. Informacje nie służą do automatycznego omijania zamknięć.');
  link('Komunikat i mapa zamknięć KPN',KPN_STATUS_URL);link('Ograniczenia po stronie czeskiej · KRNAP','https://www.krnap.cz/aktuality/aktualni-omezeni-na-cestach/');link('Komunikaty Nadleśnictwa Świeradów','https://swieradow.wroclaw.lasy.gov.pl/aktualnosci');link('Ostrzeżenia IMGW','https://meteo.imgw.pl/');
  }else{paragraph('Nie potwierdzono automatycznie dostępności szlaków. Sprawdź zamknięcia sezonowe, ograniczenia nocne i trudność techniczną.');for(const source of ACTIVE_REGION.links||[])link(source.name,source.url);link('Ostrzeżenia IMGW','https://meteo.imgw.pl/');}

 }
 async function load(force=false){if(busy||mount.hidden||!details.getClientRects().length)return;busy=true;refresh.disabled=true;status.textContent='Sprawdzanie pogody i zamknięć…';try{data=await loadTripConditions(force);render();status.textContent='Sprawdzono '+weatherTime(new Date(data.checkedAt).toISOString(),currentLocale())+'. Brakujące dane oznaczono w odprawie.';}finally{busy=false;refresh.disabled=false;}}
 details.addEventListener('toggle',()=>{if(details.open)void load();});refresh.onclick=()=>void load(true);
 const timer=setInterval(()=>{if(details.open&&!document.hidden&&!mount.hidden)void load(true);},300000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&details.open)void load();});
 document.addEventListener('trailvision:language',render);
 render();return {update:render,destroy:()=>{clearInterval(timer);document.removeEventListener('trailvision:language',render);}};
}
