import {ACTIVE_REGION} from './activeRegion.mjs';
import {assessRestrictions,freshRestrictions,restrictionActive,RESTRICTION_SOURCES,warsawDay,validDay} from './trailRestrictions.mjs';
import {loadTrailRestrictions,loadDogAccess} from './trailRestrictionsClient';
import {matchingClosures} from './trailStatus.mjs';
import {t,currentLocale} from './i18n/runtime.mjs';
type Settings={day:string;dog:boolean;avoid:boolean};
export function installRestrictions(mount:HTMLElement,options:{points:()=>number[][]|undefined;viewer?:()=>any;changed?:(settings:Settings,refresh?:boolean)=>void;gpx?:boolean}){
 mount.className='restrictions-card';
 mount.innerHTML=`<label class="poi-toggle"><input data-dog type="checkbox"> Idę z psem</label><details><summary>Ograniczenia na trasie <span data-summary>Sprawdź przed wyjściem</span></summary><div class="restriction-settings"><label>Data sprawdzenia<input data-day type="date" required></label>${options.gpx?'':'<label class="poi-toggle"><input data-avoid type="checkbox" checked> Omijaj dopasowane zamknięcia</label>'}</div><p data-validation role="status"></p><div data-results></div><label class="poi-toggle"><input data-overlay type="checkbox"> Pokaż ograniczenia na mapie</label><p data-overlay-status role="status"></p><button type="button" data-refresh>Odśwież ograniczenia</button><p data-status role="status"></p></details>`;
 const get=<T extends HTMLElement>(name:string)=>mount.querySelector<T>('[data-'+name+']')!;
 const dog=get<HTMLInputElement>('dog'),day=get<HTMLInputElement>('day'),avoid=get<HTMLInputElement>('avoid'),overlay=get<HTMLInputElement>('overlay'),results=get('results'),details=mount.querySelector('details')!,refresh=get<HTMLButtonElement>('refresh');
 day.value=warsawDay();let data:any,dogData:any,busy=false,generation=0,primitive:any,overlayGeneration=0;
 const source=RESTRICTION_SOURCES[ACTIVE_REGION.id as keyof typeof RESTRICTION_SOURCES];
 const settings=():Settings=>({day:day.value,dog:dog.checked,avoid:avoid?.checked??false});
 const paragraph=(text:string)=>{const p=document.createElement('p');p.textContent=text;results.append(p);};
 const link=(label:string,url:string)=>{const a=document.createElement('a');a.textContent=label;a.href=url;a.target='_blank';a.rel='noopener noreferrer';results.append(a);};
 const heading=(text:string)=>{const strong=document.createElement('strong');strong.textContent=text;results.append(strong);};
 function removeOverlay(){++overlayGeneration;const viewer=options.viewer?.();if(primitive&&viewer&&!viewer.isDestroyed())viewer.scene.groundPrimitives.remove(primitive);primitive=undefined;viewer?.scene.requestRender();}
 async function drawOverlay(){
  removeOverlay();get('overlay-status').textContent='';if(!overlay.checked)return;
  const viewer=options.viewer?.();if(!viewer){get('overlay-status').textContent='Mapa nie jest jeszcze gotowa.';overlay.checked=false;return;}
  if(!validDay(day.value)||!freshRestrictions(data)){get('overlay-status').textContent='Brak aktualnej warstwy ograniczeń.';overlay.checked=false;return;}
  const rows=[...data.records.filter((r:any)=>restrictionActive(r,day.value)!==false),...(dog.checked?dogData?.records||[]:[])],paths=rows.flatMap((r:any)=>r.paths);
  if(paths.length>500||paths.reduce((s:number,p:any[])=>s+p.length,0)>25000){get('overlay-status').textContent='Warstwa przekracza limit szczegółów. Sprawdź mapę źródłową.';overlay.checked=false;return;}
  const ticket=overlayGeneration;
  try{const {addRestrictionOverlay}=await import('./restrictionOverlay');if(ticket!==overlayGeneration||!overlay.checked)return;
   if(!paths.length){get('overlay-status').textContent='Brak geometrii w aktualnej warstwie. To nie potwierdza otwarcia wszystkich szlaków.';return;}
   primitive=addRestrictionOverlay(viewer,rows);viewer.scene.requestRender();
   get('overlay-status').textContent=dog.checked?'Łososiowy: zamknięcie lub OSM dog=no · bursztynowy: utrudnienie. Zasięg według źródła.':'Łososiowy: zamknięcie · bursztynowy: utrudnienie. Zasięg według źródła.';
  }catch{if(ticket===overlayGeneration){removeOverlay();overlay.checked=false;get('overlay-status').textContent='Nie udało się wyświetlić ograniczeń.';}}
 }
 function dogRules(){
  heading('Zasady wejścia z psem');
  paragraph('Nie potwierdzono zgody na przejście z psem po całej trasie. Planer omija dokładnie dopasowane odcinki OSM dog=no; brak oznaczenia nie oznacza zgody.');
  const points=options.points();
  if(points?.length&&dogData){
   const hits=matchingClosures(points,dogData.records);
   if(hits.length){heading('W pobliżu trasy: OSM dog=no');for(const hit of hits){const p=document.createElement('p');p.setAttribute('translate','no');p.textContent=hit.name;results.append(p);}}
   else paragraph('Brak trafienia w dostępnych oznaczeniach OSM dla psów. Zasady parku nadal obowiązują.');
   paragraph('Oznaczenia OSM pochodzą z lokalnej kopii danych, nie z bieżącego komunikatu parku.');
   const version=document.createElement('p');version.setAttribute('translate','no');version.textContent=dogData.routingVersion;results.append(version);
   link('© OpenStreetMap contributors · ODbL','https://www.openstreetmap.org/copyright');
  }else if(dog.checked&&points?.length)paragraph('Oznaczenia OSM dla psów są niedostępne. Nie potwierdzono przebiegu dozwolonego dla psa.');
  if(ACTIVE_REGION.id==='karkonosze-izery'){
   paragraph('KPN: pies na smyczy. Park wyłącza 10 odcinków; sprawdź ich przebieg na oficjalnej mapie. Zasady KPN nie obejmują całych Izerów ani czeskiej strony.');
   paragraph('Odcinki wyłączone: Polana–Słonecznik; Pielgrzymy–Odrodzenie; Ścieżka nad Reglami; Jaworowa Łąka–Koralowa Ścieżka; Petrówka; Wodospad Kamieńczyka; Kocioł Łomniczki; Michałowice–szlak ku Przełęczy pod Śmielcem; Betonowy Most–Nad Łomniczką; Skalny Stół–Przełęcz Okraj. Dokładne granice: mapa KPN.');
   link('Z psem · KPN','https://kpn.gov.pl/z-psem-na-szlak');
   link('Zasady po stronie czeskiej · KRNAP','https://www.krnap.cz/faq/');
   link('Czasowe zakazy wstępu do lasów','https://zakazywstepu.bdl.lasy.gov.pl/zakazy/');
  }else if(ACTIVE_REGION.id==='tatry'){
   paragraph('TPN: zwykłe psy nie mogą wchodzić na większość szlaków. Wyjątki na smyczy: droga dnem Doliny Chochołowskiej do schroniska i Droga pod Reglami. Wyjście dalej z doliny wymaga osobnego sprawdzenia.');
   link('Z psem · TPN','https://tpn.gov.pl/zakaz-wprowadzania-psow-do-tpn');
   paragraph('Słowacka część ma osobne zasady TANAP. Nie potwierdzono tutaj dopuszczenia psów.');
   link('Szlaki i ograniczenia · TANAP','https://www.tanap.sk/pesia-turistika/');
  }else{
   paragraph('BdPN dopuszcza zwykłe psy na wyznaczonych odcinkach: Przełęcz Wyżniańska–Pod Małą Rawką; Nasiczne lub Bereżki–Przysłup Caryński; Tarnawa Niżna–Dźwiniacz Górny. Pozostałe szlaki parku mają zakaz. Zasady nie oznaczają zakazu w całych Bieszczadach.');
   link('Z psem · BdPN','https://bdpn.gov.pl/pies-w-parku');
  }
  paragraph('Stan opisu zasad: 22.10.2026. Psy asystujące i ratownicze podlegają osobnym przepisom. Dopuszczenie psa nie oznacza, że szlak jest otwarty.');
 }
 function render(){
  results.replaceChildren();get('validation').textContent=validDay(day.value)?'':'Wybierz prawidłową datę.';
  const points=options.points();
  if(!points?.length)paragraph('Wybierz trasę, aby porównać cały jej przebieg z dostępną warstwą ograniczeń.');
  else if(validDay(day.value)){
   try{const assessment=assessRestrictions(points,data,day.value);
    get('summary').textContent=assessment.hits.length?'Uwaga na przebiegu trasy':'Dostępność niepotwierdzona';
    if(!data)paragraph('Rozwiń kartę, aby sprawdzić dostępne komunikaty.');
    else if(assessment.state==='unknown')paragraph('Nie udało się potwierdzić aktualnych ograniczeń. Sprawdź źródło parku.');
    else{
     paragraph('Odczyt źródła: '+new Intl.DateTimeFormat(currentLocale(),{timeZone:'Europe/Warsaw',dateStyle:'short',timeStyle:'short'}).format(new Date(data.fetchedAt)));
     if(!assessment.hits.length)paragraph('Nie znaleziono zgłoszenia blisko przebiegu. Nie jest to potwierdzenie otwarcia całej trasy.');
     for(const hit of assessment.hits){
      heading(hit.kind==='closed'?'Zgłoszone zamknięcie':'Zgłoszone utrudnienie');
      const row=document.createElement('p');row.setAttribute('translate','no');row.textContent=hit.name+(hit.reason?' · '+hit.reason:'');results.append(row);
      paragraph((hit.from?warsawDay(hit.from):t('Bez daty początku'))+' → '+(hit.to?warsawDay(hit.to):t('Do odwołania / brak daty końca')));
      if(hit.active==='unknown')paragraph('Nie rozpoznano pełnego harmonogramu. Sprawdź dni i godziny w źródle.');
     }
    }
    if(assessment.future)paragraph('Aktualny komunikat nie potwierdza przyszłej dostępności. Dla innego dnia pokazujemy znane terminy, bez automatycznych objazdów.');
   }catch{paragraph('Nie udało się porównać całego przebiegu. Dostępność niepotwierdzona.');}
  }
  paragraph(t(source.coverage));
  paragraph('Ostrzeżenia dotyczą sąsiedztwa do 80 m. Omijanie wymaga jednoznacznego dopasowania do sieci w granicach 6 m; część ograniczeń wymaga ręcznego sprawdzenia.');
  if(options.gpx)paragraph('To oryginalny ślad GPX. Sprawdzenie nie zmienia jego przebiegu.');
  link(t(source.name),source.url);for(const item of ACTIVE_REGION.links||[])link(t(item.name),item.url);
  if(dog.checked)dogRules();
 }
 async function load(force=false){
  if(busy)return;const ticket=++generation;busy=true;refresh.disabled=true;get('status').textContent='Sprawdzanie ograniczeń…';
  try{const [next,dogs]=await Promise.all([loadTrailRestrictions(ACTIVE_REGION.id,force),dog.checked?loadDogAccess(ACTIVE_REGION.id):Promise.resolve(undefined)]);if(ticket!==generation)return;const sourceChanged=data?.fetchedAt!==next.fetchedAt||data?.state!==next.state;data=next;dogData=dogs;render();if(overlay.checked)void drawOverlay();if(force||sourceChanged)options.changed?.(settings(),true);get('status').textContent=freshRestrictions(data)?'Odczytano dostępne dane. Zakres opisano powyżej.':'Dostępność niepotwierdzona.';}
  finally{if(ticket===generation){busy=false;refresh.disabled=false;}}
 }
 function changed(){render();if(overlay.checked)void drawOverlay();options.changed?.(settings());}
 dog.onchange=()=>{if(dog.checked){details.open=true;void load();}changed();};
 day.onchange=changed;
 if(avoid)avoid.onchange=changed;
 overlay.onchange=()=>{if(overlay.checked){if(busy){get('overlay-status').textContent='Sprawdzanie ograniczeń…';return;}void load().then(drawOverlay);}else removeOverlay();};
 refresh.onclick=()=>void load(true);
 details.addEventListener('toggle',()=>{if(details.open)void load();});
 const language=()=>render();document.addEventListener('trailvision:language',language);
 const stale=()=>{if(!freshRestrictions(data)){removeOverlay();overlay.checked=false;render();}};
 const timer=setInterval(stale,60000);document.addEventListener('visibilitychange',stale);
 render();return {settings,update:render,setData:(value:any)=>{data=value;render();if(overlay.checked)void drawOverlay();},setDogData:(value:any)=>{dogData=value;render();if(overlay.checked)void drawOverlay();},refresh:load,destroy:()=>{++generation;clearInterval(timer);removeOverlay();document.removeEventListener('trailvision:language',language);document.removeEventListener('visibilitychange',stale);}};
}
