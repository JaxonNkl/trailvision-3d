import {routeViewport,routeCameraFrame} from './routeFraming.mjs';
import {isSwissRegion,swissPlaces,swissQuickIds} from './swissRegions.mjs';
import {routeWaypointSummary} from './routeSummary.mjs';
import {MAP_LABEL_FONT,MAP_LABEL_SMALL_FONT} from './mapPresentation.mjs';
import {insideSwissPilot,swissUx} from './swissUx.mjs';
import {swissGpx} from '../pilot-szwajcaria/routing.mjs';
import {ROUTE_COPY} from '../pilot-szwajcaria/route-copy.mjs';
import {currentLanguage,currentLocale,t} from './i18n/runtime.mjs';
import {installRestrictions} from './restrictionsUi';
import {loadTrailRestrictions,loadDogAccess} from './trailRestrictionsClient';
import {validDay} from './trailRestrictions.mjs';
import {ACTIVE_REGION,activeMountainName,regionUrl} from "./activeRegion.mjs";
import {DEFAULT_REGION_ID,assertPlanRegion} from './regionCatalog.mjs';
import { WALKING_PACES, walkingEstimate, missingHeightNote } from './walkingTime.mjs';
import { normaliseSchedule } from './savedRoutes.mjs';
import { tripTiming, arrivalLabel } from './tripTiming.mjs';
import { createPointQueue } from "./pointQueue.mjs";
import { wirePlaceSelection } from "./placeSelection.mjs";
import { installRouteProfile } from "./routeProfileUi";
import { installRouteFacts, type FactsPlace } from "./routeFactsUi";
import { kilometreMarks, formatKm } from "./routeFacts.mjs";
import { rollText } from "./motion.mjs";
import { showToast } from "./toast";
import { createRouteDrag, nearestSegment, legOfSegment, insertWaypointAt } from "./routeDrag.mjs";
import { analyseRoute, elevationIndices, applyElevations, formatDuration } from "./routeProfile.mjs";
import { withTimeout } from "./terrainLoading.mjs";
import { installSavedRoutes } from "./savedRoutesUi";
import * as Cesium from "cesium";
import { icon } from "./icons";
import { insertWaypoint, moveWaypoint } from "./waypoints.mjs";
import { createPlanHistory, replaceWaypoint, removeWaypoint } from "./planHistory.mjs";
import { wireWaypointDrag } from "./waypointDrag.mjs";
import { toGpx } from "./routing.mjs";
import { createMapSelection } from "./mapSelection.mjs";
import { createRoutingClient } from "./routingClient";
type Waypoint = { id: number; point: number[]; name: string; distance: number };
type Options = {
  pitch?:()=>number;
  places?:()=>FactsPlace[];
  expedition?:(record:any)=>Promise<boolean>;
  openGpx?:(record:any)=>void;
  searchReady?:()=>boolean;
  changed?:()=>void;
  viewer: () => Cesium.Viewer | undefined;
  terrain: () => boolean;
  fitSpace?: () => void;
  activate: (points: number[][], hasElevation: boolean) => void;
  pause: () => void;
  search: (query:string,near?:number[])=>{name:string;point:number[];detail?:string}[];
};
export function createPlanner(options: Options) {
  const shell = document.createElement("section");
  shell.className = "panel-section planner-shell";
  shell.setAttribute("aria-label","Planowanie trasy");
  shell.innerHTML = `<h2 class="sr-only">Planowanie trasy</h2><div class="planner-body">
 <div class="planner-scroll"><div class="view-heading"><span class="eyebrow">TWÓJ SZLAK. TWOJE TEMPO.</span><h1>Zaplanuj trasę</h1><p id="plan-region-caption" translate="no">${activeMountainName()} · ${t(ACTIVE_REGION.countries||"PL · CZ")}.</p></div>
<p class="plan-intro">Wpisz start i cel lub wskaż je na mapie.</p>
 <button id="trip-assistant-toggle" class="trip-assistant-entry" type="button" aria-expanded="false">Znajdź wycieczkę dla mnie <span>Czas, kondycja i porównanie wariantów</span></button><section id="trip-assistant-mount" aria-label="Propozycje wycieczek" hidden></section><div id="my-routes-mount"></div>
 <div class="route-fields"><div class="route-field"><span class="field-dot start-dot"></span><div><label for="plan-start-input">START</label><input id="plan-start-input" type="search" placeholder="Skąd wyruszasz?" autocomplete="off" role="combobox" aria-autocomplete="list" aria-controls="plan-start-results" aria-expanded="false"></div><button id="pick-start" class="icon-button" aria-label="Wybierz start na mapie" title="Wybierz na mapie">${icon('pin')}</button><div id="plan-start-results" class="place-results" role="listbox" aria-label="Wyniki wyszukiwania startu" hidden></div></div>
 <button id="plan-reverse" class="swap-button icon-button" aria-label="Zamień start i cel" title="Zamień start i cel">${icon('swap')}</button>
 <div class="route-field"><span class="field-dot end-dot"></span><div><label for="plan-end-input">CEL</label><input id="plan-end-input" type="search" placeholder="Dokąd chcesz dotrzeć?" autocomplete="off" role="combobox" aria-autocomplete="list" aria-controls="plan-end-results" aria-expanded="false"></div><button id="pick-end" class="icon-button" aria-label="Wybierz cel na mapie" title="Wybierz na mapie">${icon('pin')}</button><div id="plan-end-results" class="place-results" role="listbox" aria-label="Wyniki wyszukiwania celu" hidden></div></div></div>
<p id="plan-pending" class="plan-pending" role="status" hidden></p>
 <p id="plan-feedback" class="plan-feedback" role="status"></p>
 <button id="plan-retry" class="secondary-button" hidden>Ponów wyznaczanie trasy</button>
 <div class="plan-add-actions"><button id="plan-map-pick" class="text-button">${icon('pin')} Wybierz na mapie</button><button id="plan-via-toggle" class="text-button">${icon('plus')} Dodaj przystanek</button></div>
 <div id="plan-via-field" class="via-field" hidden><label for="plan-via-input">PRZYSTANEK</label><div class="via-input-row"><input id="plan-via-input" type="search" placeholder="Schronisko, szczyt, miejscowość…" autocomplete="off" role="combobox" aria-autocomplete="list" aria-controls="plan-via-results" aria-expanded="false"><button id="pick-via" class="icon-button" aria-label="Wybierz przystanek na mapie">${icon('pin')}</button></div><div id="plan-via-results" class="place-results" role="listbox" aria-label="Wyniki wyszukiwania przystanku" hidden></div></div>
 <div id="plan-edit-field" class="via-field waypoint-editor" hidden><label id="plan-edit-label" for="plan-edit-input">ZMIEŃ MIEJSCE</label><div class="via-input-row"><input id="plan-edit-input" type="search" placeholder="Wyszukaj nowe miejsce…" autocomplete="off" role="combobox" aria-autocomplete="list" aria-controls="plan-edit-results" aria-expanded="false"><button id="pick-edit" class="icon-button" aria-label="Wskaż nowe miejsce na mapie">${icon('pin')}</button></div><div id="plan-edit-results" class="place-results" role="listbox" aria-label="Nowe miejsce punktu trasy" hidden></div><button id="plan-edit-cancel" class="text-button">Anuluj zmianę</button></div>
 <div id="plan-empty" class="planner-empty">${icon('route')}<strong>Każda wyprawa zaczyna się od punktu.</strong><p>Wyszukaj miejsce lub wybierz je na mapie.</p></div>
 <p id="plan-order-hint" class="waypoint-order-hint" hidden>Zmień miejsce, klikając nazwę. Przeciągnij uchwyt z numerem lub użyj strzałek. W gotowej trasie pierwszy punkt to start, ostatni to cel.</p><ol id="plan-points" class="waypoint-list"></ol>
 <div class="route-tools"><button id="plan-undo" class="text-button">${icon('undo')} Cofnij</button><button id="plan-redo" class="text-button">${icon('arrow')} Ponów</button><button id="plan-loop" class="text-button">${icon('loop')} Zamknij pętlę</button><button id="plan-clear" class="icon-button" aria-label="Wyczyść plan" title="Wyczyść plan">${icon('trash')}</button></div>
 <section id="plan-trip" class="trip-card" aria-label="Podsumowanie wyprawy" hidden><div class="trip-card-heading"><span class="eyebrow">TWOJA WYPRAWA</span><strong id="trip-endpoints"></strong></div><div class="trip-highlights"><span>Czas z przerwami<strong id="trip-duration">—</strong></span><span>Dotarcie około<strong id="trip-arrival">—</strong></span></div><p id="trip-note"></p><details class="trip-settings"><summary>Tempo, wyjście i przerwy</summary><div class="trip-inputs"><label for="trip-pace">Tempo marszu<select id="trip-pace">${Object.entries(WALKING_PACES).map(([id,p])=>`<option value="${id}" ${id==='normal'?'selected':''}>${p.name}</option>`).join('')}</select></label><label for="trip-departure">Wyjście<input id="trip-departure" type="time" value="08:00" required></label><label for="trip-breaks">Przerwy łącznie (min)<input id="trip-breaks" type="number" min="0" max="1440" step="1" inputmode="numeric" value="0" required></label></div><p>Godziny lokalne. Przerwy doliczamy do całej wyprawy, bez przypisywania do etapów.</p></details><p id="trip-validation" role="status"></p></section>
 <section id="plan-restrictions-mount" aria-label="Ograniczenia na trasie"></section>
 <div id="plan-profile-mount"></div><section id="trip-brief-mount" aria-label="Odprawa przed wyjściem" hidden></section>
 <details class="planner-more"><summary>Więcej opcji ${icon('chevron')}</summary><label class="poi-toggle"><input id="plan-enabled" type="checkbox"> Dodawaj kolejne punkty na mapie</label><button id="plan-restore" class="text-button">${icon('file')} Przywróć ostatni szkic</button><p>Punkty przyciągamy do sieci w promieniu 250 m. Bieżący szkic zapisujemy automatycznie. Nazwane plany znajdziesz w „Moje trasy”.</p></details></div>
 <footer id="plan-summary" class="plan-summary"><div class="plan-summary-top"><span class="eyebrow">TWOJA TRASA</span><span id="plan-point-count">0 punktów</span></div><div class="plan-stats"><span>Dystans<strong id="plan-distance">—</strong></span><span>Podejścia<strong id="plan-up">—</strong></span><span>Zejścia<strong id="plan-down">—</strong></span></div><p id="plan-time"></p><p id="plan-status" role="status">Wybierz start i cel, a my połączymy je szlakami.</p><div class="plan-primary-actions"><button id="plan-use" class="primary-button" disabled>${icon('play')} Zobacz trasę w 3D</button><button id="plan-save" class="secondary-button" disabled>Zapisz trasę</button><button id="plan-share" class="secondary-button" disabled>Udostępnij trasę</button><button id="plan-export" class="secondary-button" disabled aria-label="Pobierz trasę jako GPX">${icon('download')} GPX</button></div><small class="route-disclaimer">Dane OSM · sprawdź aktualną dostępność szlaków.</small></footer></div>`;
  document.querySelector(".stats")!.before(shell);
  const banner = document.createElement("div");
  banner.id = "planning-banner";
  banner.hidden = true;
  banner.innerHTML =
    '<span>Kliknij na mapie, aby dodać punkt trasy.</span><button id="plan-done">Zakończ wybieranie</button>';
  document.querySelector("#app")!.append(banner);
  const el = (id: string) => document.getElementById(id)!;
  const PLACES=swissPlaces(ACTIVE_REGION.id);
  const isSwiss=isSwissRegion(ACTIVE_REGION.id);
  const category=document.createElement('select');category.id='swiss-route-category';
  for(const value of ['mountain','hiking']){const option=document.createElement('option');option.value=value;category.append(option);}
  const swissQuick=document.createElement('section'),quickHeading=document.createElement('strong');
  const swissCopy=()=>swissUx(ACTIVE_REGION.id,currentLanguage());
  let coverage:Cesium.Entity|undefined;let updateSwissLabels=()=>{};
  function showCoverage(focus=false){
    const viewer=options.viewer();if(!isSwiss||!viewer)return;
    const [w,s,e,n]=ACTIVE_REGION.bbox;
    if(!coverage)coverage=viewer.entities.add({name:swissCopy().boundary,polyline:{positions:Cesium.Cartesian3.fromDegreesArray([w,s,e,s,e,n,w,n,w,s]),width:2,clampToGround:true,material:Cesium.Color.fromCssColorString('#e9c47c').withAlpha(0.85)}});
    if(focus){options.pause();viewer.camera.flyTo({destination:Cesium.Rectangle.fromDegrees(w,s,e,n),duration:0.7});}
    viewer.scene.requestRender();
  }
  if(isSwiss){
   const mount=el('plan-restrictions-mount'),label=document.createElement('label'),caption=document.createElement('span'),note=document.createElement('p'),link=document.createElement('a'),description=document.createElement('p'),details=document.createElement('details'),summary=document.createElement('summary'),scope=document.createElement('div'),scopeText=document.createElement('strong'),coverageButton=document.createElement('button'),unknown=document.createElement('p');
   mount.className='swiss-planning-intro';mount.setAttribute('translate','no');
   label.className='select-label';label.append(caption,category);description.id='swiss-category-help';description.className='swiss-category-help';category.setAttribute('aria-describedby',description.id);
   note.className='swiss-routing-note';link.href='https://map.geo.admin.ch/#/map?lang=en&center=2642000,1162000&z=8&topic=ech&layers=ch.swisstopo.swisstlm3d-wanderwege;ch.astra.wanderland-sperrungen_umleitungen';if(ACTIVE_REGION.id==='swiss-engadin')link.href='https://map.geo.admin.ch/';link.target='_blank';link.rel='noopener noreferrer';
   coverageButton.type='button';coverageButton.id='swiss-coverage';coverageButton.onclick=()=>showCoverage(true);scope.className='swiss-coverage-row';scope.append(scopeText,coverageButton);unknown.className='swiss-access-note';
   details.append(summary,note,link);mount.append(scope,label,description,unknown,details);
   const fields=el('plan-start-input').closest('.route-fields')!;fields.before(mount,swissQuick);swissQuick.className='swiss-quick-start';swissQuick.setAttribute('translate','no');swissQuick.append(quickHeading);
   const choices=document.createElement('div');choices.className='swiss-quick-choices';swissQuick.append(choices);
   for(const place of PLACES.filter(p=>swissQuickIds(ACTIVE_REGION.id).includes(p.id))){const button=document.createElement('button');button.type='button';button.dataset.swissPlace=place.id;button.textContent=place.id==='grindelwald'?'Grindelwald':place.name;button.onclick=async()=>{mapSelection.stop();await add(place.point,button.textContent!,points.length?'end':'start');};choices.append(button);}
   const labels=()=>{const copy=ROUTE_COPY[currentLanguage() as keyof typeof ROUTE_COPY]||ROUTE_COPY.pl,ux=swissCopy();scopeText.textContent=ux.scope;coverageButton.textContent=ux.coverage;caption.textContent=copy.mode;for(const option of category.options)option.textContent=copy[option.value as 'hiking'|'mountain'];description.textContent=ux[category.value as 'hiking'|'mountain'];unknown.textContent=ux.unknown;summary.textContent=ux.details;note.textContent=(ACTIVE_REGION.id==='swiss-engadin'?ux.scope:copy.scope)+' '+copy.unknown;link.textContent=currentLanguage()==='de'?'Offizielle Karte':currentLanguage()==='en'?'Official map':'Oficjalna mapa';updateSwissQuick();};
   updateSwissLabels=labels;category.addEventListener('change',labels);document.addEventListener('trailvision:language',labels);
   // Run once state has been initialized below; no network request or camera change.
   queueMicrotask(labels);document.addEventListener('atlas:places-ready',()=>{showCoverage();refreshFacts();});
   document.querySelector('.route-disclaimer')!.textContent='©swisstopo · dostępność szlaków niepotwierdzona.';
  }
  function updateSwissQuick(){if(!isSwiss)return;swissQuick.hidden=points.length>=2;quickHeading.textContent=points.length?swissCopy().end:swissCopy().start;for(const button of swissQuick.querySelectorAll<HTMLButtonElement>('button')){const place=PLACES.find(p=>p.id===button.dataset.swissPlace)!;button.disabled=Boolean(pointQueue.pending)||points.some(p=>Math.hypot(p.point[0]-place.point[0],p.point[1]-place.point[1])<0.0001);}}
  const selectedRoutingOptions=()=>isSwiss&&category.value==='hiking'?{routingOptions:{swissCategory:'hiking'}}:{};
  function restoreCategory(record:any){if(isSwiss){category.value=record.routingOptions?.swissCategory||'mountain';graph?.setCategory?.(category.value);updateSwissLabels();}}
  category.onchange=()=>{pointQueue.cancel();pendingLabels.clear();++operation;graph?.setCategory?.(category.value);void calculate();};
  const enabled = el("plan-enabled") as HTMLInputElement;
  let graph: any;
  let graphRequest: Promise<any> | undefined;
  let points: Waypoint[] = [];
  let destinationSet = false;
  let pendingEnd:Waypoint|undefined;
  const history=createPlanHistory({points,destinationSet,pendingEnd,schedule:currentSchedule()});
  let editingIndex:number|undefined;
  let operation=0;
  const pendingLabels=new Map<string,{id:number;name:string;point:number[]}>();let choice=0;
  const pointQueue=createPointQueue((count:number)=>{
    updateSwissQuick();
    el('plan-pending').hidden=!count;
    refreshPreviewAction();publishPlanState();
    (el('plan-export') as HTMLButtonElement).disabled=!result||Boolean(count);
    (el('plan-save') as HTMLButtonElement).disabled=!result||Boolean(count);
    renderTiming();options.changed?.();
    savedRoutesUi?.refresh();
    (el('plan-retry') as HTMLButtonElement).disabled=Boolean(count);
    el('plan-pending').textContent=count?`Dodawanie ${count>1?'wybranych miejsc':'wybranego miejsca'}… Możesz już wybrać kolejny punkt.`:'';
    (el('plan-clear') as HTMLButtonElement).disabled=!points.length&&!pendingEnd&&!count;
  });
  let cancelDrag=()=>{};
  let savedRoutesUi:ReturnType<typeof installSavedRoutes>|undefined;

  let calculationFailed=false;
  let calculating=false;
  let result: any;
  let profileAnalysis:any;
  let profileUi:ReturnType<typeof installRouteProfile>|undefined;
  let routeFactsUi:ReturnType<typeof installRouteFacts>|undefined;
  let profileMarker:Cesium.Entity|undefined;
  let elevationGeneration=0;
  let elevationPending=false;
  let revision = 0;
  let restrictionUi:ReturnType<typeof installRestrictions>|undefined;
  let fitAfterRevision:number|undefined;
  let entities: Cesium.Entity[] = [];
  let drawingVisible = true;
  const key = ACTIVE_REGION.id===DEFAULT_REGION_ID?"trailvision-plan-v5":"trailvision-plan-v5-"+ACTIVE_REGION.id;
  function currentSchedule(){const value=(el('trip-breaks') as HTMLInputElement).value;return {departure:(el('trip-departure') as HTMLInputElement).value,breakMinutes:value.trim()===''?NaN:Number(value),pace:(el('trip-pace') as HTMLSelectElement).value||'normal'};}
  function setSchedule(value:any){const schedule=value??normaliseSchedule(undefined);(el('trip-pace') as HTMLSelectElement).value=schedule.pace||'normal';(el('trip-departure') as HTMLInputElement).value=schedule.departure;(el('trip-breaks') as HTMLInputElement).value=Number.isFinite(schedule.breakMinutes)?String(schedule.breakMinutes):'';}
  let lastValidSchedule=currentSchedule();
  let presentedTrip:any;
  function renderTiming(){
    const timing=tripTiming(result,(el('trip-departure') as HTMLInputElement).value,(el('trip-breaks') as HTMLInputElement).value,currentSchedule().pace);
    if(timing?.validDeparture&&timing?.validBreaks)lastValidSchedule=currentSchedule();
    el('plan-trip').hidden=!result||Boolean(pointQueue.pending);
    el('trip-endpoints').textContent=result?routeWaypointSummary(points):'';
    el('trip-duration').textContent=timing&&timing.total!==null?formatDuration(timing.total):'—';
    el('trip-arrival').textContent=arrivalLabel(timing);
    el('trip-note').textContent=timing?`Marsz: ok. ${formatDuration(timing.walking)}${timing.breaks!==null?` · przerwy: ${formatDuration(timing.breaks)}`:''}. ${timing.elevated?'Czas przybliżony; nie uwzględnia warunków na szlaku.':missingHeightNote(timing)}`:'';
    el('plan-time').textContent=timing?`Marsz: ok. ${formatDuration(timing.walking)} · bez przerw${timing.elevated?'':' · '+missingHeightNote(timing)}`:'';
    if(!result)presentedTrip=undefined;
    if(result&&!el('plan-trip').hidden&&presentedTrip!==result){presentedTrip=result;if(!matchMedia('(max-width:700px)').matches)el('plan-trip').scrollIntoView({block:'start',behavior:'auto'});}
    (el('plan-save') as HTMLButtonElement).disabled=!result||Boolean(pointQueue.pending)||!timing?.validDeparture||!timing?.validBreaks;
    (el('plan-share') as HTMLButtonElement).disabled=!result||calculating||Boolean(pointQueue.pending)||!timing?.validDeparture||!timing?.validBreaks;
    el('trip-validation').textContent=!timing?'':!timing.validBreaks?'Podaj pełną liczbę minut przerw od 0 do 1440.':!timing.validDeparture?'Podaj godzinę wyjścia, aby zobaczyć orientacyjną godzinę dotarcia.':'';
  }
  function refreshPreviewAction(){
    const button=el('plan-use') as HTMLButtonElement,pending=Boolean(pointQueue.pending);
    button.disabled=!result||pending;
    (el('plan-share') as HTMLButtonElement).disabled=!result||pending||calculating;
    button.setAttribute('aria-busy',String(pending||calculating));
    const label=pending?'Dodawanie punktów…':calculating?'Wyznaczanie trasy…':'Zobacz trasę w 3D';
    if(button.dataset.stateLabel!==label){button.innerHTML=icon('play')+' '+label;button.dataset.stateLabel=label;}
  }
  function publishPlanState(){document.dispatchEvent(new CustomEvent('atlas:plan-state',{detail:{ready:Boolean(result)&&!pointQueue.pending&&!calculating,failed:calculationFailed,revision,summary:routeWaypointSummary(points,true)}}));}
  function status(text: string) {
    el("plan-status").textContent = text;
    el("plan-feedback").textContent = text;
    if(pointQueue.pending)el('plan-pending').textContent=text;
    if(enabled.checked)banner.querySelector("span")!.textContent=text;
  }
  function setPicking(on: boolean) {
    enabled.checked = on;
    banner.hidden = !on;
    document.dispatchEvent(new CustomEvent("atlas:picking",{detail:on}));
    if (on) {
      options.pause();

    }
  }
  function reveal() {
    shell.setAttribute("aria-label","Planowanie trasy");
    document.dispatchEvent(new CustomEvent("atlas:reveal-plan"));
    document.querySelector(".panel")!.classList.remove("collapsed");
    el("panel-toggle").textContent = "Zobacz mapę";
    el("panel-toggle").setAttribute("aria-expanded", "true");
  }
  async function loadGraph() {
    if(graph?.isAvailable&&!graph.isAvailable()){graph=undefined;graphRequest=undefined;}
    if (graph) return graph;
    if (!graphRequest) {
      status("Przygotowujemy szlaki do planowania. Pierwsze wczytanie może potrwać chwilę.");
      graphRequest = createRoutingClient(ACTIVE_REGION.id)
        .then(client=>{graph=client;if(isSwiss)graph.setCategory(category.value);return graph;})
        .catch((error) => {
          graphRequest = undefined;
          throw error;
        });
    }
    return graphRequest;
  }
  const mapSelection=createMapSelection({
    prepare:loadGraph,
    locate:(position:Cesium.Cartesian2)=>{
      const viewer=options.viewer();if(!viewer)return;
      const ray=viewer.camera.getPickRay(position);
      let picked=ray&&viewer.scene.globe.pick(ray,viewer.scene);
      if(!picked&&viewer.scene.pickPositionSupported){try{picked=viewer.scene.pickPosition(position);}catch{}}
      if(!picked)return;
      const c=Cesium.Cartographic.fromCartesian(picked);
      return [Cesium.Math.toDegrees(c.longitude),Cesium.Math.toDegrees(c.latitude)];
    },
    add:(point:number[],role:any,current:()=>boolean)=>add(point,"Punkt na mapie",role,false,current),
    notify:status,changed:setPicking,completed:reveal,
  });
  function closeEditor(){
    editingIndex=undefined;el('plan-edit-field').hidden=true;el('plan-edit-results').hidden=true;
    el('plan-edit-input').setAttribute('aria-expanded','false');
  }
  function syncFields(){
    updateSwissQuick();
    const start=el('plan-start-input') as HTMLInputElement,end=el('plan-end-input') as HTMLInputElement;
    if(document.activeElement!==start)start.value=pendingLabels.get('start')?.name||points[0]?.name||'';
    if(document.activeElement!==end)end.value=pendingLabels.get('end')?.name||pendingEnd?.name||(destinationSet?points.at(-1)?.name||'':'');
  }
  function applyPlan(next:any,keepPicking=false,keepQueue=false){
    if(!keepQueue){pointQueue.cancel();pendingLabels.clear();}
    ++operation;cancelDrag();closeEditor();
    if(!keepPicking)mapSelection.stop();
    points=next.points;destinationSet=next.destinationSet;pendingEnd=next.pendingEnd;setSchedule(next.schedule);
    options.pause();syncFields();void calculate();
  }
  function commitPlan(next:any,keepPicking=false,keepQueue=false){
    if(!history.commit({...next,schedule:next.schedule??currentSchedule()}))return false;
    applyPlan(history.read(),keepPicking,keepQueue);return true;
  }
  function beginEdit(index:number){
    pointQueue.cancel();pendingLabels.clear();++operation;mapSelection.stop();closeEditor();el('plan-via-field').hidden=true;
    const point=(pendingEnd?[...points,pendingEnd]:points)[index];if(!point)return;
    editingIndex=index;
    el('plan-edit-field').hidden=false;
    el('plan-edit-label').textContent=`ZMIEŃ ${pendingEnd===point?'CEL':index===0?'START':destinationSet&&index===points.length-1?'CEL':`PUNKT ${index+1}`}: ${point.name}`;
    const input=el('plan-edit-input') as HTMLInputElement;input.value=point.name;input.focus();input.select();
    el('plan-edit-field').scrollIntoView({block:'nearest',behavior:'smooth'});
    status('Wybierz nowe miejsce z wyszukiwarki lub wskaż je na mapie. Kolejność pozostałych punktów zostanie zachowana.');
  }
  function movePoint(from:number,to:number){
    const changed=commitPlan(moveWaypoint({points,destinationSet,pendingEnd},from,to));
    if(changed)(el('plan-points').children[to]?.querySelector('.waypoint-marker') as HTMLButtonElement)?.focus();
  }
  function clearDrawing() {
    const viewer = options.viewer();
    if (viewer) entities.forEach((e) => viewer.entities.remove(e));
    entities = [];
  }

  // Drag the planned line on the map to send it another way: the release point
  // becomes a new stop inside the grabbed leg (see routeDrag.mjs). Undo works as usual.
  let routeWorldCache:{route:any;terrain:boolean;world:Cesium.Cartesian3[]}|undefined;
  let dragPreview:Cesium.Entity[]=[],dragTarget:Cesium.Cartesian3|undefined,suppressClick=false;
  function routeWorld(viewer:Cesium.Viewer):Cesium.Cartesian3[]{
    // The line is clamped to the ground: until 3D terrain is in (the flat map opens
    // without it) that ground is the ellipsoid, so the hit test must use height 0 too.
    const terrain=options.terrain();
    if(routeWorldCache&&routeWorldCache.route===result&&routeWorldCache.terrain===terrain)return routeWorldCache.world;
    const globe=viewer.scene.globe;
    const world:Cesium.Cartesian3[]=result.points.map((p:number[])=>Cesium.Cartesian3.fromDegrees(p[0],p[1],
      !terrain?0:Number.isFinite(p[2])?p[2]+(p[3]||0):(globe.getHeight(Cesium.Cartographic.fromDegrees(p[0],p[1]))??0)));
    routeWorldCache={route:result,terrain,world};
    return world;
  }
  function groundAt(viewer:Cesium.Viewer,x:number,y:number){
    const position=new Cesium.Cartesian2(x,y),ray=viewer.camera.getPickRay(position);
    return (ray&&viewer.scene.globe.pick(ray,viewer.scene))||viewer.camera.pickEllipsoid(position);
  }
  function clearDragPreview(){
    const viewer=options.viewer();if(viewer)dragPreview.forEach(e=>viewer.entities.remove(e));
    dragPreview=[];dragTarget=undefined;viewer?.scene.requestRender();
  }
  function restoreCamera(){const viewer=options.viewer();if(viewer)viewer.scene.screenSpaceCameraController.enableInputs=true;viewer?.canvas.style.removeProperty('cursor');}
  async function addAlongRoute(point:number[],leg:number){
    if(isSwiss&&!insideSwissPilot(point,ACTIVE_REGION.id)){status(swissCopy().outside);return;}
    ++operation;status('Przeliczamy trasę przez nowy punkt…');
    await pointQueue.run('via',async(valid:()=>boolean)=>{
      try{
        const network=await loadGraph();if(!valid())return false;
        const snapped=await network.nearest(point);if(!valid())return false;
        const updated=insertWaypointAt({points,destinationSet,pendingEnd},{...snapped,name:'Punkt na trasie'},leg+1);
        if(!commitPlan(updated,enabled.checked,true))status('To miejsce jest już na trasie.');
        return true;
      }catch(error){if(valid())status(error instanceof Error?error.message:String(error));return false;}
    });
  }
  function hitRoute(x:number,y:number,type:string){
    const viewer=options.viewer();
    if(!viewer||!result?.legs?.length||!drawingVisible||!destinationSet||calculating||pointQueue.pending||document.body.dataset.picking==='true')return;
    if(points.length+(pendingEnd?1:0)>=12)return;
    const screen=routeWorld(viewer).map((w:Cesium.Cartesian3)=>{const c=Cesium.SceneTransforms.worldToWindowCoordinates(viewer.scene,w);return c?[c.x,c.y]:undefined;});
    const near=nearestSegment(screen,x,y);if(!near||near.distance>(type==='touch'?18:10))return;
    const leg=legOfSegment(result.legs,near.segment);return leg<0?undefined:{leg};
  }
  const routeDrag=createRouteDrag({
    hit:hitRoute,
    begin:()=>{const viewer=options.viewer();if(viewer){viewer.scene.screenSpaceCameraController.enableInputs=false;viewer.canvas.style.cursor='grabbing';}},
    move:(x:number,y:number,{leg}:{leg:number})=>{
      const viewer=options.viewer();if(!viewer)return;
      const ground=groundAt(viewer,x,y);if(!ground)return;dragTarget=ground;
      if(!dragPreview.length){
        const ends=[points[leg],points[leg+1]].map(p=>Cesium.Cartesian3.fromDegrees(p.point[0],p.point[1],viewer.scene.globe.getHeight(Cesium.Cartographic.fromDegrees(p.point[0],p.point[1]))??0));
        const color=Cesium.Color.fromCssColorString('#f3e1b6');
        dragPreview.push(viewer.entities.add({name:'Nowy przebieg trasy',polyline:{positions:new Cesium.CallbackProperty(()=>dragTarget?[ends[0],dragTarget,ends[1]]:ends,false) as any,width:3,
          material:new Cesium.PolylineDashMaterialProperty({color,dashLength:14}),depthFailMaterial:new Cesium.PolylineDashMaterialProperty({color,dashLength:14})}}));
        dragPreview.push(viewer.entities.add({name:'Nowy punkt trasy',position:new Cesium.CallbackProperty(()=>dragTarget,false) as any,
          point:{pixelSize:14,color,outlineColor:Cesium.Color.fromCssColorString('#311b42'),outlineWidth:3,disableDepthTestDistance:Infinity}}));
      }
      viewer.scene.requestRender();
    },
    end:(x:number,y:number,{leg}:{leg:number})=>{
      const viewer=options.viewer();restoreCamera();suppressClick=true;
      const ground=viewer&&groundAt(viewer,x,y);clearDragPreview();
      if(!ground){status('Nie odczytano powierzchni mapy. Upuść punkt w innym miejscu.');return;}
      const c=Cesium.Cartographic.fromCartesian(ground);
      void addAlongRoute([Cesium.Math.toDegrees(c.longitude),Cesium.Math.toDegrees(c.latitude)],leg);
    },
    cancel:()=>{restoreCamera();clearDragPreview();},
  });
  {
    const map=document.getElementById('map')!;let hoverFrame=0;
    const local=(event:PointerEvent)=>{const box=(options.viewer()?.canvas??map).getBoundingClientRect();return {x:event.clientX-box.left,y:event.clientY-box.top,button:event.button,pointerId:event.pointerId,isPrimary:event.isPrimary,pointerType:event.pointerType};};
    map.addEventListener('pointerdown',event=>{if(routeDrag.down(local(event))){event.stopPropagation();map.setPointerCapture?.(event.pointerId);}},{capture:true});
    map.addEventListener('pointermove',event=>{
      if(routeDrag.pressed){routeDrag.move(local(event));event.stopPropagation();return;}
      // A grab cursor over the line tells mouse users it can be dragged (checked once per frame).
      if(event.pointerType!=='mouse'||event.buttons!==0||hoverFrame)return;
      const p=local(event);
      hoverFrame=requestAnimationFrame(()=>{hoverFrame=0;const viewer=options.viewer();if(!viewer||routeDrag.pressed)return;
        if(hitRoute(p.x,p.y,'mouse'))viewer.canvas.style.cursor='grab';else viewer.canvas.style.removeProperty('cursor');});
    },{capture:true});
    const finish=(event:PointerEvent)=>{if(routeDrag.pressed){routeDrag.up(local(event));event.stopPropagation();}};
    map.addEventListener('pointerup',finish,{capture:true});
    map.addEventListener('pointercancel',()=>routeDrag.cancel(),{capture:true});
    map.addEventListener('click',event=>{if(suppressClick){suppressClick=false;event.stopPropagation();event.preventDefault();}},{capture:true});
  }
  function draw() {
    const viewer = options.viewer();
    clearDrawing();
    if (!viewer || !drawingVisible) return;
    if (result)
      entities.push(
        viewer.entities.add({
          name: "Zaplanowana trasa",
          polyline: {
            positions: result.points.map((p: number[]) =>
              Cesium.Cartesian3.fromDegrees(p[0], p[1]),
            ),
            width: 9,
            zIndex: 30,
            material: new Cesium.PolylineOutlineMaterialProperty({
              color: Cesium.Color.fromCssColorString("#c3a5ed"),
              outlineColor: Cesium.Color.fromCssColorString("#311b42"),
              outlineWidth: 2,
            }),
            clampToGround: true,
          },
        }),
      );
    // Kilometre marks along the planned line (every 1, 5 or 10 km by length).
    if (result)
      for (const mark of kilometreMarks(result.points))
        entities.push(viewer.entities.add({
          name: `Kilometr ${mark.km}`,
          position: Cesium.Cartesian3.fromDegrees(mark.point[0], mark.point[1]),
          point: {pixelSize: 7, color: Cesium.Color.WHITE, outlineColor: Cesium.Color.fromCssColorString("#311b42"), outlineWidth: 2,
            heightReference: Cesium.HeightReference.CLAMP_TO_GROUND, disableDepthTestDistance: Infinity},
          label: {text: `${mark.km} km`, font: MAP_LABEL_SMALL_FONT, fillColor: Cesium.Color.WHITE, showBackground: true,
            backgroundColor: Cesium.Color.fromCssColorString("#311b42e6"), backgroundPadding: new Cesium.Cartesian2(5, 3),
            pixelOffset: new Cesium.Cartesian2(0, -15), heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
            disableDepthTestDistance: Infinity, distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 60000)},
        }));
    const displayPoints=pendingEnd?[...points,pendingEnd]:points;
    displayPoints.forEach((p, i) =>
      entities.push(
        viewer.entities.add({
          name: `Punkt planu ${i + 1}: ${p.name}`,
          position: Cesium.Cartesian3.fromDegrees(p.point[0], p.point[1]),
          point: {
            pixelSize: 15,
            color:
              i === 0&&!pendingEnd
                ? Cesium.Color.LIME
                : i === points.length - 1
                  ? Cesium.Color.ORANGERED
                  : Cesium.Color.fromCssColorString("#df77ff"),
            outlineColor: Cesium.Color.WHITE,
            outlineWidth: 3,
            heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
            disableDepthTestDistance: Infinity,
          },
          label: {
            text: pendingEnd===p?"B":String(i + 1),
            font: MAP_LABEL_FONT,
            pixelOffset: new Cesium.Cartesian2(0, -24),
            heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
            showBackground: true,
            backgroundColor: Cesium.Color.fromCssColorString("#162b37"),
            disableDepthTestDistance: Infinity,
          },
        }),
      ),
    );
  }
  function save() {
    const schedule=currentSchedule(),timing=tripTiming({distance:0},schedule.departure,schedule.breakMinutes,schedule.pace);
    if(timing?.validDeparture&&timing?.validBreaks)lastValidSchedule=schedule;
    try {
      localStorage.setItem(
        key,
        JSON.stringify({
          version: graph?.version,
          regionId:graph?.regionId??ACTIVE_REGION.id,...selectedRoutingOptions(),
          schedule:lastValidSchedule,
          destinationSet,
          pendingEnd:pendingEnd?{point:pendingEnd.point,name:pendingEnd.name}:undefined,
          points: points.map((p) => ({ point: p.point, name: p.name })),
        }),
      );
    } catch {}
  }
  function render() {
    el('plan-retry').hidden=!calculationFailed||points.length<2||!destinationSet;
    (el('plan-retry') as HTMLButtonElement).disabled=Boolean(pointQueue.pending);
    el("plan-summary").dataset.empty=String(!points.length&&!pendingEnd);
    el("plan-summary").dataset.ready=String(Boolean(result));
    const list = el("plan-points");
    cancelDrag();list.replaceChildren();
    el('plan-empty').hidden=points.length>0||Boolean(pendingEnd);
    const count=points.length+(pendingEnd?1:0);el('plan-point-count').textContent=`${count} ${count===1?'punkt':count>=2&&count<=4?'punkty':'punktów'}`;
    (el('plan-via-toggle') as HTMLButtonElement).disabled=!points.length;
    const start=el('plan-start-input') as HTMLInputElement,end=el('plan-end-input') as HTMLInputElement;
    if(document.activeElement!==start)start.value=pendingLabels.get('start')?.name||points[0]?.name||'';
    if(document.activeElement!==end)end.value=pendingLabels.get('end')?.name||pendingEnd?.name||(destinationSet?points.at(-1)?.name||'':'');
    el("plan-order-hint").hidden=points.length<2;
    const displayPoints=pendingEnd?[...points,pendingEnd]:points;
    displayPoints.forEach((p, i) => {
      const li = document.createElement("li");li.dataset.waypointIndex=String(i);
      const text = document.createElement("button");text.type='button';text.className='waypoint-name';
      text.setAttribute('translate','no');text.setAttribute('aria-label',`Zmień miejsce punktu ${i+1}: ${p.name}`);text.title='Zmień miejsce';
      text.onclick=()=>beginEdit(i);
      text.textContent = `${pendingEnd===p?"Cel":i === 0 ? "Start" : destinationSet && i === points.length - 1 ? "Cel" : "Przez"}: ${p.name}`;
      const note = document.createElement("small");
      note.textContent = p.distance>5?`Punkt na szlaku · ${Math.round(p.distance)} m od wskazanego miejsca`:"Punkt na szlaku";
      const button = document.createElement("button");
      button.innerHTML = icon("close");
      button.className="icon-button";
      button.setAttribute("aria-label", `Usuń punkt ${i + 1}`);
      button.onclick = () => {commitPlan(removeWaypoint({points,destinationSet,pendingEnd},i));};
      const marker=document.createElement('button');marker.type='button';marker.className='waypoint-marker';marker.innerHTML=`<span>${i+1}</span>${icon('grip')}`;
      marker.title='Przeciągnij, aby zmienić kolejność';marker.setAttribute('aria-label',`Przeciągnij punkt ${i+1}: ${p.name}. Możesz też użyć strzałek obok.`);
      marker.disabled=pendingEnd===p||points.length<2;
      wireWaypointDrag({handle:marker,list,index:i,count:points.length,onMove:movePoint,onStart:(cancel:()=>void)=>{cancelDrag();cancelDrag=cancel;}});
      const copy=document.createElement('div');copy.className='waypoint-copy';copy.append(text,note);
      const order=document.createElement('div');order.className='waypoint-order';
      for(const [offset,label,arrow] of [[-1,'Przesuń wcześniej','↑'],[1,'Przesuń później','↓']] as const){
        const move=document.createElement('button');move.type='button';move.className='icon-button';move.textContent=arrow;
        move.setAttribute('aria-label',`${label}: ${p.name}`);move.title=label;
        move.dataset.move=String(offset);
        move.disabled=pendingEnd===p||i+offset<0||i+offset>=points.length;
        move.onclick=()=>{
          const target=i+offset;
          movePoint(i,target);
          const row=list.children[target];
          const preferred=row?.querySelector<HTMLButtonElement>(`button[data-move="${offset}"]`);
          (preferred&&!preferred.disabled?preferred:row?.querySelector<HTMLButtonElement>('button[data-move]:not(:disabled)'))?.focus();
        };
        order.append(move);
      }
      li.append(marker,copy,order,button);
      list.append(li);
    });
    (el("plan-undo") as HTMLButtonElement).disabled = !history.canUndo();
    (el("plan-redo") as HTMLButtonElement).disabled = !history.canRedo();
    (el("plan-reverse") as HTMLButtonElement).disabled =
      points.length < 2 || !destinationSet;
    (el("plan-loop") as HTMLButtonElement).disabled =
      points.length < 2 || !destinationSet;
    (el("plan-clear") as HTMLButtonElement).disabled = !points.length&&!pendingEnd&&!pointQueue.pending;
    refreshPreviewAction();
    (el("plan-export") as HTMLButtonElement).disabled = !result||Boolean(pointQueue.pending);
    // Totals roll like an odometer when the route changes (motion.mjs).
    rollText(el("plan-distance"), result ? formatKm(result.distance / 1000, currentLocale()) : "—");
    rollText(el("plan-up"), result?.up !== undefined ? `${Math.round(result.up)} m` : "—");
    rollText(el("plan-down"), result?.down !== undefined ? `${Math.round(result.down)} m` : "—");
    (el('plan-save') as HTMLButtonElement).disabled=!result||Boolean(pointQueue.pending);
    renderTiming();restrictionUi?.update();
    draw();savedRoutesUi?.refresh();updateProfile();refreshFacts();options.changed?.();publishPlanState();
  }
  function refreshFacts(){routeFactsUi?.update(result,points.map(p=>p.name),options.places?.()??[]);}
  function updateProfile(){const stats=profileAnalysis?{...profileAnalysis,legs:profileAnalysis.legs.map((leg:any)=>({...leg,minutes:walkingEstimate(leg,currentSchedule().pace)?.minutes}))}:undefined;profileUi?.update(result,stats,points.map(p=>p.name));}
  async function calculate() {
    const current = ++revision;
    calculationFailed=false;calculating=points.length>=2&&destinationSet;
    ++elevationGeneration;elevationPending=false;clearProfileMarker();
    result = undefined;profileAnalysis=undefined;
    render();
    save();
    if (points.length < 2 || !destinationSet) {
      status(
        pendingEnd?'Wybierz start, aby połączyć go z wybranym celem.':points.length
          ? "Wybierz cel lub dodaj kolejny punkt."
          : "Wybierz start i cel na mapie albo w karcie obiektu.",
      );
      return;
    }
    try {
      status("Wyznaczanie trasy po sieci szlaków…");
      const [network,accessData] = await Promise.all([loadGraph(),loadTrailRestrictions(ACTIVE_REGION.id)]);
      if (current !== revision) return;
      restrictionUi?.setData(accessData);
      const access=restrictionUi?.settings();
      if(access&&!validDay(access.day))throw Error('Wybierz prawidłową datę sprawdzenia ograniczeń.');
      const dogData=access?.dog?await loadDogAccess(ACTIVE_REGION.id):undefined;
      if(current!==revision)return;
      restrictionUi?.setDogData(dogData);
      const planned = await network.plan(points.map((p) => p.id),access?{data:access.avoid?accessData:undefined,day:access.day,dogData}:undefined);
      if(current!==revision)return;
      calculating=false;result=planned;profileAnalysis=analyseRoute(result,{smooth:Boolean(result.elevationSource)});
      if(result.hasElevation){result.up=profileAnalysis.up;result.down=profileAnalysis.down;}
      render();
      if(fitAfterRevision===current){fitAfterRevision=undefined;fit();}
      status("Plan gotowy. Fioletowa linia pokazuje przebieg po sieci.");
      if(result.hasElevation)status(isSwiss?'Plan gotowy. Profil: swissTLM3D · LN02 · wartości przybliżone.':'Plan gotowy. Profil: Copernicus GLO-30 (DSM) · wartości przybliżone.');
      else if (options.terrain() && options.viewer())void fetchElevations(result,current);
      else status('Plan gotowy. Bez terenu 3D wysokości i przewyższenia są niedostępne.');
    } catch (error) {
      if (current === revision) {
        result = undefined;profileAnalysis=undefined;calculationFailed=true;calculating=false;
        render();
        status(error instanceof Error ? error.message : String(error));
      }
    }
  }
  function clearProfileMarker(){
    const viewer=options.viewer();if(profileMarker&&viewer)viewer.entities.remove(profileMarker);profileMarker=undefined;
  }
  async function fetchElevations(route:any,current=revision){
    if(route.hasElevation||!options.terrain()||!options.viewer()||elevationPending||route!==result)return;
    const generation=++elevationGeneration;elevationPending=true;route.elevationState='loading';render();
    status('Plan gotowy. Pobieranie wysokości terenu…');
    try{
      const indices=elevationIndices(route);
      const heights=await withTimeout(()=>Cesium.sampleTerrainMostDetailed(options.viewer()!.terrainProvider,indices.map((i:number)=>Cesium.Cartographic.fromDegrees(route.points[i][0],route.points[i][1]))),25000);
      if(current!==revision||generation!==elevationGeneration||route!==result)return;
      route.points=applyElevations(route,indices,heights.map((p:any)=>p.height));route.hasElevation=true;route.elevationState='ready';route.elevationSource=undefined;route.elevationDatum=undefined;
      profileAnalysis=analyseRoute(route);route.up=profileAnalysis.up;route.down=profileAnalysis.down;
      status('Plan gotowy. Profil i przewyższenia są przybliżeniem z modelu terenu.');
    }catch{
      if(current===revision&&generation===elevationGeneration){route.elevationState='unavailable';status('Plan gotowy. Wysokości niedostępne; możesz ponowić pobieranie w profilu.');}
    }finally{if(current===revision&&generation===elevationGeneration){elevationPending=false;render();}}
  }
  async function add(
    point: number[],
    name = "Punkt na mapie",
    role: "start" | "via" | "end" | "append" | "edit" = "append",
    show = true,
    current:()=>boolean = ()=>true,
  ) {
    if(isSwiss&&!insideSwissPilot(point,ACTIVE_REGION.id)){status(swissCopy().outside);return false;}
    const target=editingIndex,id=++choice;
    if(role==='edit'&&target===undefined){status('Wybierz punkt, który chcesz zmienić.');return false;}
    if(!options.viewer()){status('Poczekaj na uruchomienie mapy.');return false;}
    ++operation;
    if(role==='start'||role==='end')pendingLabels.set(role,{id,name,point:[...point]});
    if(show){document.dispatchEvent(new Event('atlas:plan-edit'));reveal();}syncFields();
    try{
      return await pointQueue.run(role,async(valid:()=>boolean)=>{
        try{
          const network=await loadGraph();if(!valid())return false;
          const snapped=await network.nearest(point);if(!valid())return false;
          const p={...snapped,name:name.slice(0,100)};
          const updated=role==='edit'?replaceWaypoint({points,destinationSet,pendingEnd},target,p):insertWaypoint({points,destinationSet,pendingEnd},p,role);
          if(!commitPlan(updated,!show||enabled.checked,true)){
            closeEditor();syncFields();
            if(calculationFailed&&points.length>=2&&destinationSet)void calculate();
            else status('To miejsce jest już wybrane.');
          }
          return true;
        }catch(error){if(valid())status(error instanceof Error?error.message:String(error));return false;}
      },{replace:role==='start'||role==='end'||role==='edit',current});
    }finally{
      if(pendingLabels.get(role)?.id===id)pendingLabels.delete(role);
      syncFields();
    }
  }
  enabled.onchange = () => {if(enabled.checked)void pick("append");else{++operation;mapSelection.stop();}};
  el("plan-done").onclick = () => mapSelection.stop();
  el("plan-undo").onclick = () => {
    pointQueue.cancel();pendingLabels.clear();++operation;mapSelection.stop();closeEditor();const previous=history.undo();if(previous)applyPlan(previous);
  };
  el("plan-redo").onclick = () => {
    pointQueue.cancel();pendingLabels.clear();++operation;mapSelection.stop();closeEditor();const next=history.redo();if(next)applyPlan(next);
  };
  el("plan-clear").onclick = () => {
    pointQueue.cancel();pendingLabels.clear();++operation;mapSelection.stop();closeEditor();syncFields();commitPlan({points:[],destinationSet:false,pendingEnd:undefined});status("Plan wyczyszczony. Wybierz nowy start i cel.");
  };
  el("plan-reverse").onclick = () => {commitPlan({points:[...points].reverse(),destinationSet,pendingEnd});};
  el("plan-loop").onclick = () => {
    if(points[0]?.id===points.at(-1)?.id)return;
    if (points.length >= 12) {status("Maksymalnie 12 punktów planu.");return;}
    commitPlan({points:[...points,{...points[0],point:[...points[0].point],distance:0}],destinationSet:true,pendingEnd});
  };
  el('plan-edit-cancel').onclick=()=>{++operation;mapSelection.stop();closeEditor();status('Zmiana miejsca anulowana.');};
  function play() {
    if (!result || !options.viewer() || pointQueue.pending) {status("Poczekaj na gotowy plan albo wybierz start i cel.");return false;}
    ++operation;closeEditor();mapSelection.stop();
    options.activate(
      result.points.map((p: number[]) => [p[0], p[1], p[2] ?? 0, p[3] ?? 0]),
      Boolean(result.hasElevation),
    );
    clearDrawing();clearProfileMarker();
    status(
      "Plan przeniesiony do symulacji. Możesz odtwarzać trasę." +
        (result.hasElevation
          ? " Profil wysokości jest dostępny."
          : " Profil wymaga danych terenu 3D."),
    );
    return true;
  }
  el("plan-use").onclick = play;
  el('plan-retry').onclick=()=>{if(!pointQueue.pending)void calculate();};

  function timingChanged(){++operation;history.setSchedule(currentSchedule());renderTiming();updateProfile();savedRoutesUi?.refresh();save();options.changed?.();}
  el('trip-pace').addEventListener('change',timingChanged);
  el('trip-departure').addEventListener('input',timingChanged);
  el('trip-breaks').addEventListener('input',timingChanged);
  el('plan-share').onclick=()=>{const draft=savedDraft();if(!draft.ready)return;void import('./routeShareUi').then(({showRouteShare})=>showRouteShare(draft,new URLSearchParams(location.search).get('pasmo')||ACTIVE_REGION.id.replace('karkonosze-izery','karkonosze'))).catch(error=>status(error instanceof Error?error.message:String(error)));};
  el('plan-save').onclick=()=>{if(result&&!pointQueue.pending)savedRoutesUi?.beginSave();};

  el("plan-export").onclick = () => {
    if (!result||pointQueue.pending) return;
    const blob = new Blob([isSwiss?swissGpx(result):toGpx(result.points)], {
      type: "application/gpx+xml",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "TRAILVISION-plan.gpx";
    anchor.click();
    showToast("Plik GPX pobrany.");
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  el("plan-restore").onclick = async () => {
    pointQueue.cancel();pendingLabels.clear();++operation;mapSelection.stop();closeEditor();const ticket=operation;reveal();
    try {
      const stored = JSON.parse(localStorage.getItem(key) || "null");
      if (!stored?.points?.length&&!stored?.pendingEnd) {
        status("Brak zapisanego planu.");
        return;
      }
      assertPlanRegion(stored,ACTIVE_REGION.id);
      restoreCategory(stored);
      const schedule=normaliseSchedule(stored.schedule);
      const network = await loadGraph();
      const restored: Waypoint[] = [];
      for (const p of stored.points.slice(0, 12)) {
        if (
          !Array.isArray(p.point) ||
          p.point.length !== 2 ||
          !p.point.every(Number.isFinite)
        )
          throw Error("Nieprawidłowy zapis planu.");
        restored.push({
          ...await network.nearest(p.point),
          name: String(p.name || "Zapisany punkt").slice(0, 100),
        });
      }
      let restoredEnd:Waypoint|undefined;
      if(stored.pendingEnd){const p=stored.pendingEnd;if(!Array.isArray(p.point)||p.point.length!==2||!p.point.every(Number.isFinite))throw Error('Nieprawidłowy zapis celu.');restoredEnd={...await network.nearest(p.point),name:String(p.name||'Cel').slice(0,100)};}
      if(ticket!==operation)return;
      commitPlan({points:restored,pendingEnd:restoredEnd,destinationSet:restored.length>=2,schedule});
    } catch (error) {
      if(ticket===operation)status(String(error));
    }
  };
  async function pick(role:"start"|"end"|"via"|"append"|"edit"){
    ++operation;if(role!=='edit')closeEditor();
    if(role==='edit'&&editingIndex===undefined)return;
    await mapSelection.start(role);
  }
  for(const role of ['start','end','via','edit'] as const){
    const input=el(`plan-${role}-input`) as HTMLInputElement,results=el(`plan-${role}-results`);
    input.addEventListener('input',()=>{
      ++operation;mapSelection.stop();if(role!=='edit')closeEditor();
      results.replaceChildren();const query=input.value.trim();const matches=query.length>=2?options.search(query,isSwiss?(pendingLabels.get('start')?.point??points.at(-1)?.point):undefined):[];
      results.hidden=query.length<2;input.setAttribute('aria-expanded',String(!results.hidden));
      if(query.length>=2&&!matches.length){const message=document.createElement('p');message.textContent=options.searchReady?.()===false?'Lista miejsc jeszcze się wczytuje. Wyniki pojawią się tutaj automatycznie.':'Brak wyniku. Spróbuj innej nazwy lub wskaż miejsce na mapie.';results.append(message);}
      matches.forEach((place,index)=>{const item=document.createElement('button');item.type='button';item.setAttribute('role','option');item.textContent=place.name;if(place.detail){const detail=document.createElement('small');detail.textContent=place.detail;item.append(detail);}wirePlaceSelection(item,async()=>{
        input.value=place.name;
        results.hidden=true;input.setAttribute('aria-expanded','false');
        // iOS only opens the next keyboard inside the original user gesture.
        // Do this before awaiting graph loading or snapping.
        const endInput=el('plan-end-input') as HTMLInputElement;
        const next=role==='start'&&!endInput.value.trim()?endInput:undefined;
        if(next)next.focus({preventScroll:true});else input.blur();
        const accepted=await add(place.point,place.name,role);
        if(accepted&&role==='via'){input.value='';el('plan-via-field').hidden=true;}
      });results.append(item);});
    });
    input.addEventListener('keydown',event=>{if(event.key==='Escape'){results.hidden=true;input.setAttribute('aria-expanded','false');}if(event.key==='Enter'&&!results.hidden){event.preventDefault();results.querySelector('button')?.click();}if(event.key==='ArrowDown'){event.preventDefault();(results.querySelector('button') as HTMLButtonElement)?.focus();}});
    results.addEventListener('keydown',event=>{const buttons=[...results.querySelectorAll('button')];const index=buttons.indexOf(document.activeElement as HTMLButtonElement);if(event.key==='ArrowDown'||event.key==='ArrowUp'){event.preventDefault();buttons[(index+(event.key==='ArrowDown'?1:-1)+buttons.length)%buttons.length]?.focus();}if(event.key==='Escape'){results.hidden=true;input.setAttribute('aria-expanded','false');input.focus();}});
    el(`pick-${role}`).onclick=()=>void pick(role);
  }
  document.addEventListener('atlas:places-ready',()=>{for(const role of ['start','end','via','edit']){const input=el(`plan-${role}-input`) as HTMLInputElement;if(document.activeElement===input&&input.value.trim().length>=2)input.dispatchEvent(new Event('input'));}});
  document.addEventListener('pointerdown',event=>{for(const role of ['start','end','via','edit']){const input=el(`plan-${role}-input`);const results=el(`plan-${role}-results`);if(event.target!==input&&!results.contains(event.target as Node)){results.hidden=true;input.setAttribute('aria-expanded','false');}}});
  el('plan-via-toggle').onclick=()=>{++operation;mapSelection.stop();closeEditor();el('plan-via-field').hidden=!el('plan-via-field').hidden;if(!el('plan-via-field').hidden)el('plan-via-input').focus();};
  el('plan-map-pick').onclick=()=>void pick('append');
  function showRoutePoint(point:number[],distance:number,focus=true){
      const viewer=options.viewer();if(!viewer||!drawingVisible)return;
      const position=Cesium.Cartesian3.fromDegrees(point[0],point[1]);
      if(!profileMarker)profileMarker=viewer.entities.add({name:'Punkt profilu planowanej trasy',position,
        point:{pixelSize:13,color:Cesium.Color.fromCssColorString('#91e0ca'),outlineColor:Cesium.Color.WHITE,outlineWidth:3,heightReference:Cesium.HeightReference.CLAMP_TO_GROUND,disableDepthTestDistance:Infinity},
        label:{text:'',font:MAP_LABEL_SMALL_FONT,showBackground:true,pixelOffset:new Cesium.Cartesian2(0,-26),heightReference:Cesium.HeightReference.CLAMP_TO_GROUND,disableDepthTestDistance:Infinity}});
      profileMarker.position=position as any;
      profileMarker.label!.text=`${formatKm(distance/1000,currentLocale(),2)}${Number.isFinite(point[2])?` · ${Math.round(point[2])} m`:''}` as any;
      if(focus){options.pause();viewer.camera.flyToBoundingSphere(new Cesium.BoundingSphere(Cesium.Cartesian3.fromDegrees(point[0],point[1],point[2]+(point[3]||0)),50),{duration:.6,offset:new Cesium.HeadingPitchRange(0,options.pitch?options.pitch():Cesium.Math.toRadians(-55),1800)});}
  }
  function fit(){
    const viewer=options.viewer(),coords=result?.points||(pendingEnd?[...points,pendingEnd]:points).map(p=>p.point);
    if(!viewer||!coords.length)return;
    options.pause();viewer.camera.cancelFlight();viewer.camera.lookAtTransform(Cesium.Matrix4.IDENTITY);
    const canvas=viewer.canvas.getBoundingClientRect(),mobile=matchMedia('(max-width:700px)').matches;
    const frame=()=>{
      const panel=document.querySelector('.panel')?.getBoundingClientRect();
      return routeViewport({width:canvas.width,height:canvas.height,mobile,
        panel:panel&&panel.width&&panel.height?{top:panel.top-canvas.top,bottom:panel.bottom-canvas.top,right:panel.right-canvas.left}:undefined,
        toolsBottom:(document.querySelector('.map-tools')?.getBoundingClientRect().bottom??0)-canvas.top,
        headerBottom:Math.max(document.querySelector('.atlas-header')?.getBoundingClientRect().bottom??0,document.querySelector('.mobile-atlas-header')?.getBoundingClientRect().bottom??0)-canvas.top});
    };
    let available=frame();
    // A short landscape screen cannot show a route behind an expanded sheet.
    if(mobile&&available.bottom-available.top<120){options.fitSpace?.();available=frame();}
    const positions=coords.map((p:number[])=>{
      const height=options.terrain()?(result?.hasElevation&&Number.isFinite(p[2])?p[2]:viewer.scene.globe.getHeight(Cesium.Cartographic.fromDegrees(p[0],p[1]))??p[2]??0):0;
      return Cesium.Cartesian3.fromDegrees(p[0],p[1],height);
    });
    const camera=routeCameraFrame(positions,available,{fovy:(viewer.camera.frustum as Cesium.PerspectiveFrustum).fovy??Math.PI/3,minRange:options.terrain()?1200:650,...(options.pitch?{pitch:options.pitch()}:{})});
    viewer.camera.flyToBoundingSphere(camera.sphere,{duration:document.getElementById('map')?.classList.contains('map-preparing')?0:1,offset:camera.offset});
  }

  profileUi=installRouteProfile({mount:el('plan-profile-mount'),terrain:options.terrain,retry:()=>{if(result)void fetchElevations(result);},clear:clearProfileMarker,
    select:showRoutePoint,
  });
  routeFactsUi=installRouteFacts({parent:document.querySelector<HTMLElement>('#app')!,inlineBefore:el('plan-profile-mount'),select:(point,distance)=>showRoutePoint(point,distance,true)});
  const savedDraft=()=>({regionId:graph?.regionId??ACTIVE_REGION.id,...selectedRoutingOptions(),points:points.map(p=>({name:p.name,point:[...p.point]})),schedule:currentSchedule(),ready:Boolean(result)&&destinationSet&&!pendingEnd&&!pointQueue.pending&&Boolean(tripTiming(result,currentSchedule().departure,currentSchedule().breakMinutes,currentSchedule().pace)?.arrival),networkVersion:graph?.version,stats:result?{distance:result.distance,up:result.up,down:result.down}:undefined});
  savedRoutesUi=installSavedRoutes({
    mount:el('my-routes-mount'),
    expedition:options.expedition,
    draft:savedDraft,
    open:async(record:any)=>{
      if(record.kind==='gpx'){if(!options.openGpx)throw Error('Podgląd GPX jest niedostępny.');options.openGpx(record);return true;}
      if((record.regionId??DEFAULT_REGION_ID)!==ACTIVE_REGION.id){location.assign(regionUrl(record.regionId??DEFAULT_REGION_ID)+"&saved="+encodeURIComponent(record.id));return false;}
      assertPlanRegion(record,ACTIVE_REGION.id);
      pointQueue.cancel();pendingLabels.clear();const ticket=++operation;mapSelection.stop();closeEditor();reveal();
      try{
        restoreCategory(record);
        const schedule=normaliseSchedule(record.schedule);
        const network=await loadGraph();if(ticket!==operation)return false;
        const restored:Waypoint[]=[];
        for(const point of record.points){
          const snapped=await network.nearest(point.point);if(ticket!==operation)return false;
          restored.push({...snapped,name:point.name});
        }
        if(ticket!==operation)return false;
        if(!commitPlan({points:restored,destinationSet:true,pendingEnd:undefined,schedule}))void calculate();
        fitAfterRevision=revision;
        return true;
      }catch(error){if(ticket===operation)status(error instanceof Error?error.message:String(error));throw error;}
    },
  });
  let lastAccess={day:"",avoid:true,dog:false};
  if(!isSwiss)restrictionUi=installRestrictions(el('plan-restrictions-mount'),{points:()=>result?.points,viewer:options.viewer,changed:(next,force)=>{if(force||next.day!==lastAccess.day||next.avoid!==lastAccess.avoid||next.dog!==lastAccess.dog){lastAccess={day:next.day,avoid:next.avoid,dog:next.dog};void calculate();}}});
  if(restrictionUi)lastAccess=restrictionUi.settings();
  render();
  async function previewTrip(waypoints:{point:number[];name:string}[],swissCategory?:string){
    if(isSwiss&&swissCategory&&['hiking','mountain'].includes(swissCategory)){category.value=swissCategory;graph?.setCategory?.(swissCategory);updateSwissLabels();}
    const network=await loadGraph();if(isSwiss&&swissCategory)network.setCategory?.(swissCategory);const snapped=[];
    for(const waypoint of waypoints)snapped.push(await network.nearest(waypoint.point));
    const accessData=await loadTrailRestrictions(ACTIVE_REGION.id),access=restrictionUi?.settings();
    const dogData=access?.dog?await loadDogAccess(ACTIVE_REGION.id):undefined;
    return network.plan(snapped.map(p=>p.id),access?{data:access.avoid?accessData:undefined,day:access.day,dogData}:undefined);
  }
  async function prepareExpeditionTrip(waypoints:{point:number[];name:string}[],swissCategory?:string){
    const beforeRevision=revision,beforeCategory=category.value,beforeStatus=el('plan-status').textContent,beforeFeedback=el('plan-feedback').textContent;
    try{return await previewTrip(waypoints,swissCategory);}
    finally{if(revision===beforeRevision){
      category.value=beforeCategory;if(isSwiss){graph?.setCategory?.(beforeCategory);updateSwissLabels();}
      el('plan-status').textContent=beforeStatus;el('plan-feedback').textContent=beforeFeedback;
    }}
  }
  async function openTrip(waypoints:{point:number[];name:string}[],schedule:any){
    if(pointQueue.pending)return false;
    if(isSwiss&&['hiking','mountain'].includes(schedule?.swissCategory)){category.value=schedule.swissCategory;graph?.setCategory?.(schedule.swissCategory);updateSwissLabels();}
    const ticket=++operation,network=await loadGraph(),snapped:Waypoint[]=[];
    if(isSwiss&&schedule?.swissCategory)network.setCategory?.(schedule.swissCategory);
    for(const waypoint of waypoints){const p=await network.nearest(waypoint.point);if(ticket!==operation)return false;snapped.push({...p,name:waypoint.name});}
    if(ticket!==operation)return false;
    reveal();if(!commitPlan({points:snapped,destinationSet:true,pendingEnd:undefined,schedule:normaliseSchedule(schedule)}))void calculate();
    fitAfterRevision=revision;return true;
  }
  return {
    previewTrip,prepareExpeditionTrip,openTrip,savedDraft,
    snapshot:()=>({route:result,points:points.map(p=>({point:p.point,name:p.name})),schedule:currentSchedule(),pending:Boolean(pointQueue.pending)}),
    add,
    fit,
    play,
    hasPoints:()=>points.length>0||Boolean(pendingEnd)||pointQueue.pending>0,
    hide:()=>{drawingVisible=false;clearDrawing();clearProfileMarker();},
    pausePicking:()=>{closeEditor();mapSelection.stop();},
    stopPicking:()=>{pointQueue.cancel();pendingLabels.clear();++operation;closeEditor();mapSelection.stop();},
    refresh:()=>{drawingVisible=true;draw();profileUi?.restore();},
    terrainChanged:()=>{if(result&&!result.hasElevation)void fetchElevations(result);},
    handleClick:mapSelection.handle,
  };
}

