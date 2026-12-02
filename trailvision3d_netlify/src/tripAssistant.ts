import {isSwissRegion} from './swissRegions.mjs';
import {ACTIVE_REGION} from './activeRegion.mjs';
import {walkingEstimate,WALKING_PACES,WALKING_TIME_NOTE} from './walkingTime.mjs';
import * as Cesium from 'cesium';
import {getTripCatalog,tripCandidates} from './tripCatalog.mjs';
import {selectTrips,FITNESS} from './tripChoices.mjs';
import {elevationIndices,applyElevations,analyseRoute,formatDuration} from './routeProfile.mjs';
import {matchingClosures} from './trailStatus.mjs';
import {withTimeout} from './terrainLoading.mjs';
import {loadTripConditions} from './tripConditions';
import {ROUTE_COPY} from '../pilot-szwajcaria/route-copy.mjs';
import {currentLanguage,currentLocale} from './i18n/runtime.mjs';
import {formatKm} from './routeFacts.mjs';
type Options={mount:HTMLElement;viewer:()=>Cesium.Viewer;terrain:()=>boolean;preview:(points:any[],category?:string)=>Promise<any>;open:(points:any[],schedule:any)=>Promise<boolean>};
export function installTripAssistant(options:Options){
 const TRIP_BASES=getTripCatalog(ACTIVE_REGION.id).bases;
 const root=options.mount;root.className='trip-assistant';
 const swiss=isSwissRegion(ACTIVE_REGION.id),copy=ROUTE_COPY[currentLanguage() as keyof typeof ROUTE_COPY]||ROUTE_COPY.pl;
 root.innerHTML=`<div class="assistant-heading"><span class="eyebrow">POMYSŁ NA DZISIAJ</span><h2>Znajdź wycieczkę dla mnie</h2><p>Wybierz bazę, czas i kondycję. Porównamy propozycje po lokalnej sieci szlaków.</p></div><form class="assistant-form"><div><label for="trip-base">Miejscowość</label><select id="trip-base" name="base">${TRIP_BASES.map(b=>`<option value="${b.id}">${b.name}</option>`).join('')}</select></div>${swiss?`<div><label for="trip-swiss-category">${copy.category}</label><select id="trip-swiss-category" name="swissCategory"><option value="mountain">${copy.mountain}</option><option value="hiking">${copy.hiking}</option></select></div>`:''}<div><label for="trip-hours">Ile masz czasu? </label><select id="trip-hours" name="hours"><option value="2">2 godziny</option><option value="4">4 godziny</option><option value="6" selected>6 godzin</option><option value="8">8 godzin</option><option value="10">10 godzin</option><option value="12">12 godzin</option><option value="14">14 godzin</option><option value="16">16 godzin</option><option value="20">20 godzin · bardzo długa wyprawa</option></select></div><div><label for="assistant-walking-pace">Tempo marszu</label><select id="assistant-walking-pace" name="pace">${Object.entries(WALKING_PACES).map(([id,p])=>`<option value="${id}" ${id==='normal'?'selected':''}>${p.name}</option>`).join('')}</select></div><div><label for="trip-fitness">Kondycja</label><select id="trip-fitness" name="fitness">${Object.entries(FITNESS).map(([id,x])=>`<option value="${id}" ${id==='regular'?'selected':''}>${x.name}</option>`).join('')}</select></div><div><label for="assistant-breaks">Przerwy łącznie</label><select id="assistant-breaks" name="breaks"><option value="0">Bez doliczania</option><option value="30" selected>30 minut</option><option value="60">60 minut</option></select></div><div><label for="trip-type">Typ trasy</label><select id="trip-type" name="type"><option value="any">Powrót lub trasa A → B</option><option value="return">Tylko powrót do startu</option><option value="oneway">Tylko trasy A → B (od 10 h)</option></select></div><div><label for="trip-departure-choice">Wyjście dzisiaj</label><input id="trip-departure-choice" name="departure" type="time" required aria-label="Godzina wyjścia dzisiaj"></div></form><p class="assistant-note">Od 10 godzin uwzględniamy również długie przejścia między miejscowościami i szczytami. Transport, dojście do startu i zejście z mety nie są wliczone, jeżeli nie są częścią przebiegu. ${WALKING_TIME_NOTE} Kondycja ogranicza długość i podejścia; nie oznacza oceny trudności technicznej. ${swiss?'Propozycje wyznaczamy z sieci szlaków swisstopo; dostępność i trudność terenowa pozostają niepotwierdzone.':'To propozycje z danych OSM, bez audytu terenowego.'}</p><div class="assistant-actions"><button type="button" data-find>Znajdź propozycje</button><button type="button" data-cancel hidden>Anuluj</button></div><p data-status role="status"></p><div data-results></div>`;
 const get=<T extends HTMLElement>(selector:string)=>root.querySelector<T>(selector)!;
 const find=get<HTMLButtonElement>('[data-find]'),cancel=get<HTMLButtonElement>('[data-cancel]'),status=get('[data-status]'),results=get('[data-results]');
 get<HTMLInputElement>('[name=departure]').value=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Warsaw',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date());
 let generation=0,busy=false;
 function controls(on:boolean){busy=on;find.disabled=on;cancel.hidden=!on;root.querySelectorAll<HTMLSelectElement|HTMLInputElement>('select,input').forEach(x=>x.disabled=on);}
 cancel.onclick=()=>{++generation;controls(false);status.textContent='Przygotowanie propozycji anulowane. Twój plan pozostaje dostępny.';};
 root.querySelectorAll('select,input').forEach(input=>input.addEventListener('change',()=>{++generation;results.replaceChildren();status.textContent='Ustawienia zmienione. Wyszukaj propozycje ponownie.';}));
 get('form').addEventListener('submit',event=>{event.preventDefault();void search();});find.onclick=()=>void search();
 async function search(){
  if(busy)return;
  const ticket=++generation,current=()=>ticket===generation;
  const base=get<HTMLSelectElement>('[name=base]').value,hours=Number(get<HTMLSelectElement>('[name=hours]').value),fitness=get<HTMLSelectElement>('[name=fitness]').value,breakMinutes=Number(get<HTMLSelectElement>('[name=breaks]').value),pace=get<HTMLSelectElement>('[name=pace]').value,type=get<HTMLSelectElement>('[name=type]').value,departure=get<HTMLInputElement>('[name=departure]').value,category=swiss?get<HTMLSelectElement>('[name=swissCategory]').value:undefined;
  if(!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(departure)){status.textContent='Podaj godzinę wyjścia.';return;}
  results.replaceChildren();controls(true);status.textContent='Przygotowujemy warianty i sprawdzamy wysokości…';
  try{
   const conditionsPromise=ACTIVE_REGION.id==='karkonosze-izery'?loadTripConditions():Promise.resolve({status:null});const candidates:any[]=[];let failed=0,closed=0;
   const conditions=await conditionsPromise;if(!current())return;
   for(const trip of tripCandidates(base,hours,type,ACTIVE_REGION.id,category)){
    if(!current())return;status.textContent=`Sprawdzanie: ${trip.title}…`;
    try{
     const route=await options.preview(trip.points,category);if(!current())return;
     if((walkingEstimate({distance:route.distance},pace)?.minutes??Infinity)+breakMinutes>hours*60||route.distance>(FITNESS as any)[fitness].distance)continue;
     if(!route.hasElevation){
     if(!options.terrain())throw Error('Wysokości niedostępne');
     const indices=elevationIndices(route);
     const heights=await withTimeout(()=>Cesium.sampleTerrainMostDetailed(options.viewer().terrainProvider,indices.map((i:number)=>Cesium.Cartographic.fromDegrees(route.points[i][0],route.points[i][1]))),20000);
     if(!current())return;
     route.points=applyElevations(route,indices,heights.map((p:Cesium.Cartographic)=>p.height));route.hasElevation=true;
     }
     const analysis=analyseRoute(route,{smooth:Boolean(route.elevationSource)});
     const matches=conditions.status?.state==='available'?matchingClosures(route.points,conditions.status.closures):[];
     if(matches.length){closed++;continue;}
     candidates.push({...trip,distance:route.distance,up:analysis.up,down:analysis.down});
    }catch{if(!current())return;failed++;}
   }
   const choices=selectTrips(candidates,{hours,fitness,breakMinutes,pace});
   status.textContent=(choices.length?`Znaleziono ${choices.length} ${choices.length===1?'propozycję':'propozycje'} w Twoim limicie.`:'Nie znaleziono wariantu mieszczącego się w wybranym czasie i kondycji. Zwiększ czas lub zmień bazę.')+(failed?` ${failed} wariantów nie udało się obliczyć. Możesz ponowić.`:'')+(closed?` Pominięto ${closed} wariantów blisko zamknięć z warstwy KPN.`:'');
   if(ACTIVE_REGION.id!=='karkonosze-izery'){const note=document.createElement('p');note.className='assistant-note';note.textContent='Dostępność szlaków nie jest potwierdzona automatycznie. Sprawdź komunikaty parków, ograniczenia sezonowe i trudność odcinków przed wyjściem.';results.append(note);for(const link of ACTIVE_REGION.links||[]){const a=document.createElement('a');a.href=link.url;a.textContent=link.name+' ↗';a.target='_blank';a.rel='noopener noreferrer';a.className='assistant-park-link';results.append(a);}}
   else if(!conditions.status){const note=document.createElement('p');note.className='assistant-note';note.textContent='Nie udało się sprawdzić zamknięć KPN. Dostępność propozycji nie jest potwierdzona; sprawdź oficjalne komunikaty przed wyjściem.';results.append(note);}
   else{const note=document.createElement('p');note.className='assistant-note';note.textContent='Sprawdzono warstwę zamknięć KPN. Nie obejmuje wszystkich zarządców, całych Izerów ani oceny warunków na szlaku.';results.append(note);}
   for(const trip of choices){
    const card=document.createElement('article');card.className='trip-choice';
    const badges=document.createElement('p');badges.className='trip-badges';badges.textContent=[trip.oneWay?'Trasa A → B':'Powrót do startu',...trip.badges].join(' · ');
    const title=document.createElement('h3');title.textContent=trip.title;
    const metrics=document.createElement('p');metrics.className='trip-choice-metrics';metrics.textContent=`${formatKm(trip.distance/1000,currentLocale())} · ↑ ${Math.round(trip.up)} m · ok. ${formatDuration(trip.minutes)} z przerwami`;
    const description=document.createElement('p');description.textContent=trip.description;
    const start=document.createElement('small');start.textContent=(trip.oneWay?'Trasa A → B · start: '+trip.points[0].name+' · meta: '+trip.points.at(-1).name+'. Transport powrotny nie jest wliczony.':'Start i powrót: '+trip.points[0].name+'. Dojazd nie jest wliczony.');
    const button=document.createElement('button');button.type='button';button.textContent='Otwórz w planerze';button.setAttribute('aria-label',`Otwórz w planerze: ${trip.title}`);
    button.onclick=async()=>{if(busy)return;const openTicket=++generation;controls(true);button.disabled=true;status.textContent='Otwieranie wybranego wariantu…';try{const ok=await options.open(trip.points,{departure,breakMinutes,pace,...(category?{swissCategory:category}:{})});if(openTicket!==generation)return;if(ok){root.hidden=true;document.getElementById('trip-assistant-toggle')?.setAttribute('aria-expanded','false');}status.textContent=ok?'Wariant otwarty. Możesz zmieniać punkty, zapisać GPX i sprawdzić odprawę.':'Otwarcie anulowane, ponieważ plan został zmieniony.';}catch{if(openTicket===generation)status.textContent='Nie udało się otworzyć wariantu. Spróbuj ponownie.';}finally{if(openTicket===generation)controls(false);button.disabled=false;}};
    card.append(badges,title,metrics,description,start,button);results.append(card);
   }
   if(choices.length>1){
    const wrap=document.createElement('div');wrap.className='trip-comparison';wrap.tabIndex=0;wrap.setAttribute('role','region');wrap.setAttribute('aria-label','Porównanie wariantów');
    const table=document.createElement('table'),caption=document.createElement('caption');caption.textContent='Porównaj warianty';table.append(caption);
    const head=document.createElement('tr');for(const label of ['Wariant','Zakończenie','Dystans','Podejścia','Czas z przerwami']){const th=document.createElement('th');th.scope='col';th.textContent=label;head.append(th);}table.append(head);
    for(const trip of choices){const row=document.createElement('tr');for(const text of [trip.title,trip.oneWay?trip.points.at(-1).name:'Powrót do startu',(trip.distance/1000).toFixed(1)+' km',Math.round(trip.up)+' m',formatDuration(trip.minutes)]){const cell=document.createElement('td');cell.textContent=text;row.append(cell);}table.append(row);}wrap.append(table);results.append(wrap);
   }
  }catch{if(current())status.textContent='Nie udało się przygotować propozycji. Sprawdź połączenie i spróbuj ponownie.';}finally{if(current())controls(false);}
 }
 return {cancel:()=>{++generation;controls(false);},open:()=>{root.hidden=!root.hidden;}};
}
