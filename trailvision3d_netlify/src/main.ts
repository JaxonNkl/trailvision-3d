import {mobileZoomStep,mobileLocationHeight} from './mobileAtlasState.mjs';
import {createPreviewLaunch,trackingFlight} from './previewLaunch.mjs';
import {createRouteOpening} from './routeOpening.mjs';
import {swissLabelFits} from './swissPoiLayout.mjs';
import {bindMapTouchLifecycle} from './mapTouchLifecycle.mjs';
import {isSwissRegion} from './swissRegions.mjs';
import {installCrispMapLabels} from './crispMapLabels';
import {MAP_LABEL_FONT,MAP_LABEL_SMALL_FONT,MAP_LABEL_EMPHASIS_FONT,DESKTOP_PIXEL_BUDGET,MAP_PIXEL_BUDGET,mapResolution,createLabelMeasure} from './mapPresentation.mjs';
import {globeScreenSpaceError} from './mapDetail.mjs';
import {mapyKey,mapyTiles,effectiveBase,mapyUnavailable,MAPY_LOGO,MAPY_HOME,MAPY_COPYRIGHT} from './mapyTiles.mjs';
import {installRestrictions} from './restrictionsUi';
import {PLAYBACK_BASE_SECONDS,PLAYBACK_DEFAULT_SPEED,PLAYBACK_SPEEDS,playbackRate,playbackTimeLabel} from './playbackTiming.mjs';

import type { createTrailRenderer } from "./trailRenderer";
import type { createSurfaceRenderer } from "./surfaceRenderer";
import {ACTIVE_REGION,ACTIVE_MOUNTAIN_ID,regionUrl} from "./activeRegion.mjs";
import {t,currentLocale} from './i18n/runtime.mjs';
import {formatKm} from './routeFacts.mjs';
import {weatherPlacesIfAvailable} from './weatherData.mjs';
import {DEFAULT_REGION_ID} from "./regionCatalog.mjs";
import {loadRegionAssets} from "./regionAssets";
const isSwiss=isSwissRegion(ACTIVE_REGION.id);
let regionalAssets:any,swissTrailLayer:Cesium.ImageryLayer|undefined;
let routeHeightsEllipsoidal=true;
let trailDisplayManifest:any,surfaceDisplayManifest:any;
let loadSatellite:(()=>Promise<unknown>)|undefined;
// Flat top-down map by default; "3D" tilts the view around the point in the middle of the map.
const FLAT_PITCH=-90,TILTED_PITCH=-40;
let mapTilted=false,tiltGesture=false;
import * as Cesium from "cesium";

Cesium.Ion.defaultAccessToken = import.meta.env.VITE_CESIUM_TOKEN || "";
// Mapy.com tourist map and aerial photos; without a key the map stays on OSM.
const MAPY_KEY=mapyKey(import.meta.env.VITE_MAPY_KEY);

import "cesium/Build/Cesium/Widgets/widgets.css";
import route from "./route.json";
import "./style.css";
import { createPlanner } from "./planner";
import { initAtlasUi } from "./atlasUi";
let orientationPlaces:any[]=[];
import { orientationTowns, selectTownLabels } from "./townLabels.mjs";
import { REGION_BBOX } from "./region";
import { loadTerrain, withTimeout } from "./terrainLoading.mjs";
import { openingView, openingScreenPoint } from "./terrainView.mjs";
import { playbackViewport, cameraPlaneOffset, PLAYBACK_INK } from "./playbackView.mjs";
import {entryOpening} from './mapEntry.mjs';
import { poiPolicy, swissPoiPolicy } from "./poiPolicy.mjs";
import { createMapStartup,createStartupRenderPulse } from "./mapStartup.mjs";
import {createDeferredLabels} from './deferredLabels.mjs';
import {createCameraRelease,cameraReturnVisible} from './cameraRelease.mjs';
import {createNearbyNames,foldName} from './nearbyNames.mjs';
import {deferSkyBox} from './deferredSkyBox.mjs';
import { installPlaybackSave } from "./playbackSave";
import { createGpxPreviewDraft } from "./playbackSaveState.mjs";
import { searchPlaces, describePlace } from "./placeSearch.mjs";
import { planningPlaces, readPlanningCatalog, MOUNTAIN_HUT } from "./planningCatalog.mjs";
import {createPlaybackProfile} from "./playbackProfile.mjs";
import {APP_VERSION} from "./appVersion.mjs";
import {advanceCameraHeading,cameraLookAhead,cameraGroundHeight} from './cameraMotion.mjs';
import {tuneCameraControls,createCameraViewBlend,stepCameraViewBlend} from './cameraControls.mjs';

type Pt = [number, number, number, number?];
let pts: Pt[] = ACTIVE_REGION.id===DEFAULT_REGION_ID ? route as Pt[] : [];
let routeElevationAvailable = true;
let workspaceMode="plan";
let activeRoute: "demo" | "gpx" | "plan" | null = ACTIVE_REGION.id===DEFAULT_REGION_ID ? "demo" : null;
let importedGpx: { points: Pt[]; elevation: boolean; name: string; summary: string } | undefined;
let importRevision = 0;
const app = document.querySelector<HTMLDivElement>("#app")!;
app.dataset.engineReadyMs=String(Math.round(performance.now()));
app.innerHTML = `<div id="map" class="map-preparing"></div><div id="map-loading" role="status">Przygotowujemy widok gór…</div><button id="panel-toggle" type="button" aria-expanded="true">Ukryj panel</button><div class="top"><div class="logo">▲ TRAILVISION <span>3D</span></div><div class="sub">KARKONOSZE · RELEASE ${APP_VERSION}</div></div><section class="panel"><div class="eyebrow" id="route-kind">TRASA DEMONSTRACYJNA</div><h1 id="route-name">Grzbiet Główny Karkonoszy</h1><p id="route-summary">Ślad GPX · profil wysokości · symulacja 3D</p><div class="stats"><div><strong id="km">0.00</strong><small>km / <span id="total">—</span></small></div><div><strong id="alt">—</strong><small>m n.p.m.</small></div><div><strong id="pct">0%</strong><small>postęp</small></div></div><div class="route-controls"><label for="gpxfile">Własna trasa GPX</label><input id="gpxfile" type="file" hidden accept=".gpx,application/gpx+xml,application/xml,text/xml"/><button id="gpx-choose" type="button">Wybierz plik GPX</button><span id="gpx-filename" role="status">Nie wybrano pliku</span><div class="route-source-actions"><button id="use-plan" type="button">Odtwórz plan z mapy</button><button id="use-gpx" type="button" disabled>Odtwórz wgrany GPX</button><button id="remove-gpx" type="button" disabled>Usuń GPX</button></div><label class="poi-toggle"><input id="showslope" type="checkbox"/> Kolory nachylenia trasy</label><span class="poi-note">Zielony: łagodnie · żółty: umiarkowanie · czerwony: stromo. Dane wysokości GPX mogą być niedokładne.</span></div><div class="profile-heading"><span>PROFIL WYSOKOŚCI · kliknij, aby przejść do miejsca</span><span id="profilepoint">—</span></div><canvas id="profile" height="110" title="Kliknij punkt profilu, aby przesunąć turystę"></canvas><input type="range" id="seek" min="0" max="1000" value="0" aria-label="Postęp trasy"/><div class="actions"><button id="play">▶ Odtwórz</button><button id="reset">↺ Reset</button><button id="drone" class="active">Dron</button><button id="hiker">Turysta</button><button id="overview">Cała trasa</button><button id="freecam">🖱 Wolna kamera</button><button id="follow">◎ Śledź turystę</button></div><div class="layer-controls"><label for="layer">Podkład mapy</label><select id="layer"><option value="hybrid">🛰 Hybryda OSM + Satelita</option><option value="satellite">🛰 Satelita</option><option value="map" selected>🗺 Mapa OSM</option><option value="outdoor">🥾 Mapa turystyczna Mapy.com</option></select></div><div class="terrain-connection"><strong>TEREN 3D</strong><p id="terrain-connection-status" role="status">Przygotowywanie terenu…</p><button id="terrain-retry" type="button" disabled>Ponów wczytywanie terenu</button><small>Rzeczywista rzeźba gór · skala wysokości 1:1</small></div><div class="terrain-controls"><label>Warstwy terenowe · niezależne</label><label class="poi-toggle"><input id="terrain-slope" type="checkbox"/> 🌡 Nachylenie zboczy</label><label class="poi-toggle"><input id="terrain-contours" type="checkbox"/> ≋ Poziomice (20 m)</label><label class="poi-toggle"><input id="terrain-aspect" type="checkbox"/> 🧭 Ekspozycja zboczy</label><label class="poi-toggle"><input id="osm-surface" type="checkbox"/> 🪨 Typ nawierzchni</label><span class="poi-note">Tylko nawierzchnie opisane w OSM. Niebieski: utwardzona · żółty: żwirowa · brązowy: naturalna · szary: inne. Z daleka widok jest uproszczony.</span><label class="poi-toggle"><input id="osm-trails" type="checkbox" checked/> 🥾 Oznaczenia szlaków</label><label class="poi-toggle"><input id="osm-viewpoints" type="checkbox"/> 👁 Punkty widokowe</label><span class="poi-note" id="terrain-status">Nachylenie i ekspozycja wymagają normalnych terenu. Kolory szlaków według OSM.</span></div><div class="poi-controls"><label>Oznaczenia 3D</label><label class="poi-toggle"><input id="showpeaks" type="checkbox" checked/> ⛰ Szczyty</label><label class="poi-toggle"><input id="showhuts" type="checkbox" checked/> ⌂ Schroniska i budowle</label><label class="poi-toggle"><input id="showlifts" type="checkbox" checked/> 🚡 Wyciągi i koleje</label><label class="poi-toggle"><input id="osm-rocks" type="checkbox" checked/> 🪨 Skały i formacje</label><label class="poi-toggle"><input id="osm-towns" type="checkbox" checked/> 🏘 Miejscowości</label><label class="poi-toggle"><input id="osm-nature" type="checkbox" checked/> 🌲 Przyroda i obiekty szlakowe</label><label class="poi-toggle"><input id="smartlabels" type="checkbox" checked/> ✨ Inteligentne etykiety</label><div class="poi-note" id="osm-poi-status" role="status">Lokalny katalog OSM: wczytywanie…</div><button id="osm-retry" type="button" style="width:100%;margin-top:6px">↻ Ponów odczyt lokalnego katalogu</button><span class="poi-note">Model 3D: obserwatorium na Śnieżce. Schroniska i pozostałe obiekty są oznaczone punktami i nazwami.</span></div><div class="cinematic-controls"><label for="cinematic">Kamera 2.0</label><select id="cinematic"><option value="cinematic">🎬 Filmowa (płynna)</option><option value="direct">⚡ Bezpośrednia</option></select><label for="smooth">Płynność</label><input id="smooth" type="range" min="1" max="10" value="7" aria-label="Płynność kamery"/><span id="smoothvalue">7/10</span></div><div class="speed-controls"><label for="speed">Prędkość animacji</label><select id="speed" aria-label="Prędkość animacji">${PLAYBACK_SPEEDS.map(speed=>`<option value="${speed}" ${speed===PLAYBACK_DEFAULT_SPEED?'selected':''}>${speed===PLAYBACK_DEFAULT_SPEED?t('×{{0}} — domyślnie').replace('{{0}}',String(speed)):'×'+speed}</option>`).join('')}</select><span id="remaining">Cała trasa: 2 min 30 s</span><small>Prędkość podglądu jest niezależna od tempa marszu.</small></div><div id="terrain-health" class="health" role="status">Sprawdzanie terenu…</div><div class="hint" role="status" id="message">Wczytywanie terenu…</div></section><div class="credit">Cesium · <span id="base-credit">zdjęcia: Cesium World Imagery</span> · teren: Cesium ion · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors · ODbL</a> · <a href="${['rudawy-janowickie','gory-sowie','gory-stolowe','masyw-snieznika','beskid-slaski','beskid-zywiecki'].includes(ACTIVE_REGION.id)?ACTIVE_REGION.dataPath+'NOTICE.txt':'/data/elevation-license.txt'}" target="_blank" rel="noopener">Wysokości tras: Copernicus GLO-30 DSM</a> · wymagany internet dla podkładów <span data-visit-count aria-live="polite" class="map-visit-count"></span></div>`;
const el = (id: string) => document.getElementById(id)!;
function section(title: string, selectors: string[], open = false) {
  const details = document.createElement("details");
  details.className = "panel-section";
  details.dataset.section = selectors.includes(".layer-controls") ? "layers" : "camera";
  details.open = open;
  const summary = document.createElement("summary");
  summary.textContent = title;
  details.append(summary);
  const nodes = selectors.map((selector) => document.querySelector(selector)!);
  nodes[0].before(details);
  nodes.forEach((node) => details.append(node));
}
section("Mapa i warstwy", [
  ".layer-controls",
  ".terrain-controls",
  ".poi-controls",
]);
section("Kamera i tempo", [".cinematic-controls", ".speed-controls"]);
const legend = document.createElement("div");
legend.className = "map-legend";
legend.setAttribute("aria-label", "Legenda szlaków");
legend.innerHTML =
  '<span class="legend-gpx">━━ Trasa GPX</span><span class="legend-plan">━━ Plan</span><span>Szlaki OSM:</span><i style="--trail:#e53935">czerwony</i><i style="--trail:#1976d2">niebieski</i><i style="--trail:#27994a">zielony</i><i style="--trail:#f4d03f">żółty</i><i style="--trail:#151515">czarny</i>';
document.querySelector(".layer-controls")!.after(legend);
const card = document.createElement("aside");
card.id = "poi-card";
card.hidden = true;
card.setAttribute("aria-label", "Szczegóły obiektu");
card.innerHTML =
  '<button id="poi-close" aria-label="Zamknij szczegóły obiektu">×</button><span class="eyebrow" id="poi-category"></span><h2 id="poi-name"></h2><p id="poi-elevation"></p><p id="poi-source"></p><p id="poi-hut-status" hidden></p><button id="poi-focus">Pokaż z bliska</button><div class="plan-object-actions"><button id="poi-plan-start">Ustaw start</button><button id="poi-plan-via">Dodaj punkt pośredni</button><button id="poi-plan-end">Ustaw cel</button></div><div id="model-adjust" hidden><details><summary>Dopasowanie modelu</summary><label for="model-heading">Obrót <output id="heading-value"></output></label><input id="model-heading" type="range" min="-180" max="180" step="1"><label for="model-height">Wysokość nad terenem <output id="height-value"></output></label><input id="model-height" type="range" min="-10" max="15" step="0.1"><label for="model-scale">Skala <output id="scale-value"></output></label><input id="model-scale" type="range" min="0.5" max="1.5" step="0.01"><button id="model-defaults">Przywróć ustawienia</button><small>Ustawienia zapisują się w tej przeglądarce. Wysokość i obrót wymagają wizualnego dopasowania do terenu.</small></details></div>';
app.append(card);
const search = document.createElement("div");
search.className = "object-search";
search.innerHTML =
  '<label for="object-search">Znajdź obiekt</label><input id="object-search" type="search" placeholder="Skała, schronisko, miejscowość…" autocomplete="off"><div id="object-results" aria-live="polite"></div>';
document.querySelector(".actions")!.after(search);
el("object-search").addEventListener("input", () => {
  const query = (el("object-search") as HTMLInputElement).value
    .trim()
    .toLocaleLowerCase();
  const results = el("object-results");
  results.replaceChildren();
  if (query.length < 2) return;
  const matches = searchPlaces([...new Set(objectInfo.values())],query);
  if (!matches.length) {
    results.textContent = "Brak obiektów w lokalnym katalogu.";
    return;
  }
  for (const info of matches) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = info.name;
    const detail=document.createElement("small");detail.textContent=describePlace(info,orientationPlaces,t);button.append(detail);
    button.onclick = () => {
      openObject(info);
      focusObject();
    };
    results.append(button);
  }
});
const shortcut = document.createElement("button");
shortcut.id = "observatory-shortcut";
shortcut.textContent = "⌂ Obserwatorium na Śnieżce";
document.querySelector(".poi-controls")!.append(shortcut);
shortcut.onclick = () => {
  const item = poiEntities.find(
    (x) => x.place.name === "Obserwatorium na Śnieżce",
  );
  if (item) {
    const info = objectInfo.get(item.entity);
    if (info) {
      openObject(info);
      focusObject();
    }
  }
};
const R = 6371000,
  rad = Math.PI / 180;
let distances: number[] = [];
let total = 0;
function recomputeDistances() {
  distances = [0];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1],
      b = pts[i];
    const dlat = (b[1] - a[1]) * rad,
      dlon = (b[0] - a[0]) * rad;
    const h =
      Math.sin(dlat / 2) ** 2 +
      Math.cos(a[1] * rad) * Math.cos(b[1] * rad) * Math.sin(dlon / 2) ** 2;
    distances.push(distances[i - 1] + 2 * R * Math.asin(Math.sqrt(h)));
  }
  total = distances.at(-1) || 1;
  el("total").textContent = (total / 1000).toFixed(2);
}
recomputeDistances();
let viewer: Cesium.Viewer;
let fraction = 0,
  playing = false,
  mode: "drone" | "hiker" | "overview" = "drone",
  last = 0;
let freeCamera = false;
let satelliteLayer: Cesium.ImageryLayer;
let osmLayer: Cesium.ImageryLayer;
let mapyLayer: Cesium.ImageryLayer|undefined;
let terrainReady = false;
let terrainRequest: Promise<void> | undefined;
let terrainErrorRemove: (()=>void) | undefined;
let cinematic = true,
  smoothness = 7;
let cameraTarget: Cesium.Cartesian3 | undefined,
  cameraHeading: number | undefined,
  cameraPitch: number | undefined,
  cameraRange: number | undefined,
  cameraGround: number | undefined;
let cameraHeadingVelocity=0;
let cameraViewBlend:ReturnType<typeof createCameraViewBlend>|undefined;
let cameraTargetHeight=35;
const previewLaunch=createPreviewLaunch();
const openingParams=new URLSearchParams(location.search);
const openingRoute=createRouteOpening({pending:Boolean(openingParams.get('trasa'))&&!openingParams.has('saved')&&!openingParams.has('expedition')&&!location.hash.startsWith('#plan='),now:()=>performance.now()});
if(openingRoute.pending)el('map-loading').textContent=t('Przygotowujemy trasę i widok 3D…');
document.addEventListener('atlas:plan-state',event=>{const state=(event as CustomEvent).detail;if(openingRoute.pending&&(state?.ready||state?.failed)){openingRoute.settle();if(state.ready)el('plan-feedback').textContent='Propozycja otwarta. Dopasuj godzinę wyjścia i punkty do siebie.';else el('plan-feedback').textContent='Nie udało się otworzyć propozycji. Możesz wskazać punkty w planerze.';viewer?.scene.requestRender();}});
function clearCameraSmoothing() {
  cameraViewBlend=undefined;
  cameraTarget = undefined;
  cameraHeading = undefined;
  cameraPitch = undefined;
  cameraRange = undefined;
  cameraGround = undefined;
  cameraHeadingVelocity=0;
}
function releaseCamera() {
  document.dispatchEvent(new Event("atlas:camera-moved"));
  viewer.camera.cancelFlight();
  freeCamera = true;
  clearCameraSmoothing();
  viewer.camera.lookAtTransform(Cesium.Matrix4.IDENTITY);
  refreshCameraButtons();
}
(el("cinematic") as HTMLSelectElement).onchange = (e) => {
  cinematic = (e.target as HTMLSelectElement).value === "cinematic";
  clearCameraSmoothing();
};
(el("smooth") as HTMLInputElement).oninput = (e) => {
  smoothness = Number((e.target as HTMLInputElement).value);
  el("smoothvalue").textContent = `${smoothness}/10`;
};
// Faster preview; hiking time is calculated independently in walkingTime.mjs.
const BASE_DURATION_SECONDS = PLAYBACK_BASE_SECONDS;
let playbackSpeed = PLAYBACK_DEFAULT_SPEED;
function updateRemaining() {
  el("remaining").textContent = playbackTimeLabel(fraction,playbackSpeed);
}
(el("speed") as HTMLSelectElement).onchange = (e) => {
  playbackSpeed = playbackRate((e.target as HTMLSelectElement).value);
  updateRemaining();
};
function sample(f: number): Pt {
  if(pts.length < 2) return [0,0,0];
  const d = Math.max(0, Math.min(1, f)) * total;
  let lo = 0,
    hi = distances.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (distances[mid] < d) lo = mid + 1;
    else hi = mid;
  }
  const i = Math.max(1, lo),
    a = pts[i - 1],
    b = pts[i],
    t = Math.max(
      0,
      Math.min(
        1,
        (d - distances[i - 1]) / (distances[i] - distances[i - 1] || 1),
      ),
    );
  return [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
    (a[3] || 0) + ((b[3] || 0) - (a[3] || 0)) * t,
  ];
}
const playbackProfile=createPlaybackProfile(el('profile'));
function profile() {
  playbackProfile.render({points:pts,distances,total,fraction,active:Boolean(activeRoute),elevated:routeElevationAvailable,point:sample(fraction)});
}
let playbackViewportCache:ReturnType<typeof playbackViewport>|undefined;
function playbackScreen(){
  if(!viewer)return playbackViewport({width:1,height:1});
  if(!playbackViewportCache){
    const panel=document.querySelector('.panel') as HTMLElement|null;
    const tools=document.querySelector('.map-tools');
    playbackViewportCache=playbackViewport({width:viewer.canvas.clientWidth,height:viewer.canvas.clientHeight,
      mobile:matchMedia('(max-width:700px)').matches,
      panelRight:panel&&!panel.classList.contains('collapsed')?panel.getBoundingClientRect().right:0,
      toolsBottom:Math.max(tools?.getBoundingClientRect().bottom||0,document.querySelector('.mobile-atlas-header')?.getBoundingClientRect().bottom||0,84),
      bottomInset:document.querySelector('.mobile-bottom-nav')?.getBoundingClientRect().height?document.querySelector('.mobile-bottom-nav')!.getBoundingClientRect().height+156:160});
  }
  return playbackViewportCache;
}
function framePlaybackPoint(range:number){
  if(!viewer)return;
  const offset=cameraPlaneOffset(playbackScreen(),range,(viewer.camera.frustum as Cesium.PerspectiveFrustum).fovy??Math.PI/3);
  viewer.camera.moveRight(offset.right);viewer.camera.moveUp(offset.up);
}
function focusOnWalker(dt = 1 / 60) {
  if (!viewer || !activeRoute || mode === "overview" || freeCamera) return;
  const p = sample(fraction);
  // Kierunek patrzenia obliczamy z dalszego odcinka trasy, co wygładza ostre
  // zakręty i eliminuje gwałtowne ruchy przy gęstych punktach GPX.
  const aheadMeters = cameraLookAhead(mode,playing?total*playbackSpeed/BASE_DURATION_SECONDS:0);
  const fAhead = Math.min(1, fraction + aheadMeters / total);
  const behind = sample(
    Math.max(0, fraction - (mode === "hiker" ? 8 : 25) / total),
  );
  const next = sample(fAhead);
  const lat = p[1] * rad;
  const east = (next[0] - behind[0]) * Math.cos(lat),
    north = next[1] - behind[1];
  const desiredHeading =
    Math.hypot(east, north) > 1e-10
      ? Math.atan2(east, north)
      : (cameraHeading ?? 0);
  const cartographic = Cesium.Cartographic.fromDegrees(p[0], p[1]);
  const terrainHeight = viewer.scene.globe.getHeight(cartographic);
  // Missing tiles must not freeze tracking at the previous location. Keep a
  // wide, elevated view until terrain arrives; route elevation stays unknown.
  const waitingForTerrain = terrainReady && (!routeElevationAvailable||!routeHeightsEllipsoidal) && terrainHeight === undefined;
  const rawGround = terrainReady ? (terrainHeight ?? (routeElevationAvailable ? p[2]+(p[3]||0) : cameraGround ?? 0)) : 0;
  const ground=cinematic&&mode==="drone"&&cameraGround!==undefined&&!waitingForTerrain
    ? cameraGroundHeight(cameraGround,rawGround,dt) : rawGround;
  cameraGround = ground;
  const desiredPitch = Cesium.Math.toRadians(waitingForTerrain ? -45 : mode === "hiker" ? -8 : -32);
  const desiredRange = waitingForTerrain ? 8000 : mode === "hiker" ? 32 : 430;
  let targetHeight=mode === "hiker" ? 2.3 : 35;
  let viewBlend:ReturnType<typeof stepCameraViewBlend>|undefined;
  if(cameraViewBlend&&!waitingForTerrain){
    viewBlend=stepCameraViewBlend(cameraViewBlend,dt,desiredPitch,desiredRange,targetHeight);
    targetHeight=viewBlend.height;if(viewBlend.done)cameraViewBlend=undefined;
  }else if(waitingForTerrain)cameraViewBlend=undefined;
  cameraTargetHeight=targetHeight;
  const desiredTarget = Cesium.Cartesian3.fromDegrees(p[0],p[1],ground+targetHeight);
  // Regulacja 1..10: wyższa wartość oznacza spokojniejsze przejścia.
  // Filtr zależy od dt, więc działa podobnie na ekranach 30/60/120 Hz.
  const response = cinematic ? 3.5 - (smoothness - 1) * 0.32 : 100;
  const alpha = cinematic ? 1 - Math.exp(-response * Math.min(Math.max(dt, 0), 0.1)) : 1;
  if (
    !cameraTarget ||
    cameraHeading === undefined ||
    cameraPitch === undefined ||
    cameraRange === undefined
  ) {
    cameraTarget = Cesium.Cartesian3.clone(desiredTarget);
    cameraHeading = desiredHeading;
    cameraHeadingVelocity=0;
    cameraPitch = desiredPitch;
    cameraRange = desiredRange;
  } else {
    // Anchor to the current point every frame. Translational easing creates
    // kilometre-scale lag on long routes at ×16 and lets the marker leave view.
    cameraTarget = Cesium.Cartesian3.clone(desiredTarget, cameraTarget);
    if(waitingForTerrain){cameraRange=desiredRange;cameraPitch=desiredPitch;}
    if(cinematic){
      const heading=advanceCameraHeading(cameraHeading,cameraHeadingVelocity,desiredHeading,dt,smoothness);
      cameraHeading=heading.angle;cameraHeadingVelocity=heading.velocity;
    }else{cameraHeading=desiredHeading;cameraHeadingVelocity=0;}
    cameraPitch = viewBlend?viewBlend.pitch:cameraPitch+(desiredPitch-cameraPitch)*alpha;
    cameraRange = viewBlend?viewBlend.range:cameraRange+(desiredRange-cameraRange)*alpha;
  }
  viewer.camera.lookAt(
    cameraTarget,
    new Cesium.HeadingPitchRange(cameraHeading, cameraPitch, cameraRange),
  );
  framePlaybackPoint(cameraRange??desiredRange);
}
function update() {
  viewer?.scene.requestRender();
  if (!activeRoute) {
    for (const id of ["km", "alt", "total", "profilepoint"]) el(id).textContent="—";
    el("pct").textContent="0%";el("remaining").textContent="Wybierz trasę do odtwarzania";
    (el("seek") as HTMLInputElement).value="0";profile();return;
  }
  const p = sample(fraction);
  el("km").textContent = ((fraction * total) / 1000).toFixed(2);
  el("alt").textContent = routeElevationAvailable
    ? Math.round(p[2]).toString()
    : "—";
  el("pct").textContent = Math.round(fraction * 100) + "%";
  el("profilepoint").textContent =
    `${formatKm((fraction * total) / 1000, currentLocale())} · ${routeElevationAvailable ? Math.round(p[2]) + " m" : "brak wysokości"}`;
  (el("seek") as HTMLInputElement).value = String(Math.round(fraction * 1000));
  profile();
  updateRemaining();
  if (!viewer || !walker) return;
  setEntityPosition(walker,Cesium.Cartesian3.fromDegrees(p[0], p[1]));
  if (!playing) focusOnWalker();
}
// Mountain Explorer 3.1: geographically anchored labels, with terrain clamping.
type Poi = {
  name: string;
  type: "peak" | "hut" | "landmark";
  lat: number;
  lon: number;
  height: number;
};
const places: Poi[] = [
  {
    name: "Śnieżka",
    type: "peak",
    lat: 50.735998,
    lon: 15.739546,
    height: 1603,
  },
  {
    name: "Szrenica",
    type: "peak",
    lat: 50.791479,
    lon: 15.514064,
    height: 1362,
  },
  {
    name: "Śnieżne Kotły",
    type: "peak",
    lat: 50.77908,
    lon: 15.557242,
    height: 1490,
  },
  {
    name: "Wielki Szyszak",
    type: "peak",
    lat: 50.77705,
    lon: 15.568858,
    height: 1509,
  },
  {
    name: "Obserwatorium na Śnieżce",
    type: "landmark",
    lat: 50.7363626,
    lon: 15.7397073,
    height: 1603,
  },
  {
    name: "Stacja nad Śnieżnymi Kotłami",
    type: "landmark",
    lat: 50.77908,
    lon: 15.557242,
    height: 1490,
  },
  {
    name: "Dom Śląski",
    type: "hut",
    lat: 50.7395833,
    lon: 15.7289722,
    height: 1400,
  },
  {
    name: "Samotnia",
    type: "hut",
    lat: 50.749056,
    lon: 15.702583,
    height: 1195,
  },
  {
    name: "Strzecha Akademicka",
    type: "hut",
    lat: 50.7508,
    lon: 15.70836,
    height: 1258,
  },
  {
    name: "Schronisko na Szrenicy",
    type: "hut",
    lat: 50.792111,
    lon: 15.514306,
    height: 1362,
  },
  {
    name: "Hala Szrenicka",
    type: "hut",
    lat: 50.7939806,
    lon: 15.5010056,
    height: 1195,
  },
  {
    name: "Pod Łabskim Szczytem",
    type: "hut",
    lat: 50.788343,
    lon: 15.536461,
    height: 1168,
  },
  {
    name: "Luční bouda",
    type: "hut",
    lat: 50.7345,
    lon: 15.6966,
    height: 1420,
  },
  {
    name: "Labská bouda",
    type: "hut",
    lat: 50.7702,
    lon: 15.5462,
    height: 1320,
  },
  { name: "Jelenka", type: "hut", lat: 50.7419, lon: 15.7778, height: 0 },
  { name: "Vosecká bouda", type: "hut", lat: 50.783, lon: 15.511, height: 0 },
  { name: "Výrovka", type: "hut", lat: 50.7154, lon: 15.6803, height: 0 },
  { name: "Dvoračky", type: "hut", lat: 50.7474, lon: 15.5122, height: 0 },
  {
    name: "Bouda Bílé Labe",
    type: "hut",
    lat: 50.741,
    lon: 15.6475,
    height: 0,
  },
  {
    name: "Chalupa Na Rozcestí",
    type: "hut",
    lat: 50.7057,
    lon: 15.6749,
    height: 0,
  },
  {
    name: "Brádlerovy boudy",
    type: "hut",
    lat: 50.7677,
    lon: 15.5851,
    height: 0,
  },
  { name: "Medvědí bouda", type: "hut", lat: 50.7606, lon: 15.5873, height: 0 },
  {
    name: "Richtrovy Boudy",
    type: "hut",
    lat: 50.7097,
    lon: 15.6994,
    height: 0,
  },
  {
    name: "Bouda Růžohorky",
    type: "hut",
    lat: 50.7104,
    lon: 15.7501,
    height: 0,
  },
  { name: "Nová Klínovka", type: "hut", lat: 50.7085, lon: 15.6584, height: 0 },
  { name: "Lesní bouda", type: "hut", lat: 50.6771, lon: 15.7092, height: 0 },
  {
    name: "Lyžařská bouda",
    type: "hut",
    lat: 50.6839,
    lon: 15.7009,
    height: 0,
  },
  {
    name: "Bouda Na Lučinách",
    type: "hut",
    lat: 50.6714,
    lon: 15.7284,
    height: 1100,
  },
  {
    name: "Patejdlova bouda",
    type: "hut",
    lat: 50.7543,
    lon: 15.5915,
    height: 0,
  },
  { name: "Sedmidolí", type: "hut", lat: 50.7612, lon: 15.6011, height: 0 },
  { name: "Chata na Pláni", type: "hut", lat: 50.703, lon: 15.625, height: 0 },
  {
    name: "Novomísečná bouda",
    type: "hut",
    lat: 50.7363,
    lon: 15.5709,
    height: 0,
  },
];
type PoiDisplay = { place: Poi; entity: Cesium.Entity; model?: Cesium.Entity };
const poiEntities: PoiDisplay[] = [];
const osmPoiEntities: Cesium.Entity[] = [];
const measureMapLabel=createLabelMeasure(document.createElement("canvas").getContext("2d"));
let crispLabels:ReturnType<typeof installCrispMapLabels>|undefined;
const poiLabels=createDeferredLabels({present:(entity:Cesium.Entity,options:Cesium.LabelGraphics|Cesium.LabelGraphics.ConstructorOptions,visible:boolean)=>{
 if(entity.label)setGraphicVisibility(entity.label,false);
 crispLabels?.set(entity,options,visible);
},setVisible:(label:Cesium.LabelGraphics,visible:boolean)=>setGraphicVisibility(label,visible)});
function addCatalogEntity(options:Cesium.Entity.ConstructorOptions){
  const {label,...graphics}=options;
  const entity=viewer.entities.add(graphics);
  if(label)poiLabels.register(entity,label);
  return entity;
}
let osmPoiLoaded = false;
let osmPoiLoading = false;
// Dodatkowe obiekty z OSM: schroniska, hotele górskie i koleje linowe.
// Nie przypisujemy niezweryfikowanych współrzędnych ręcznie.
async function loadOsmPoiLabels() {
  if (osmPoiLoaded || osmPoiLoading) return;
  osmPoiLoading = true;

  try {
    const data = { elements: await loadLocalOsm("huts") };
    const seen = new Set<string>();
    // Hand-placed hut labels, indexed once instead of re-normalised per comparison.
    const placedHuts=createNearbyNames({latDelta:0.004,lonDelta:0.004});
    for(const p of places)if(p.type!=="peak")placedHuts.add(foldName(p.name),p.lat,p.lon);
    let batch=0;
    for (const f of data.elements || []) {
      if(++batch % 40 === 0)await new Promise(resolve=>setTimeout(resolve,0));
      const t = f.tags || {};
      const name = String(t["name:pl"] || t.name || t["name:cs"] || "").trim();
      if (!name) continue;
      const lon = f.lon ?? f.center?.lon,
        lat = f.lat ?? f.center?.lat;
      if (!Number.isFinite(lon) || !Number.isFinite(lat)) continue;
      const lift = Boolean(t.aerialway);
      const folded=foldName(name);
      const key = `${folded}:${Math.round(lat * 1000)}:${Math.round(lon * 1000)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      // Nie dubluj ręcznie umieszczonych etykiet schronisk.
      if (!lift && placedHuts.has(folded, lat, lon)) continue;
      const e = addCatalogEntity({
        name: (lift ? "Wyciąg / kolej: " : "Schronisko / obiekt: ") + name,
        show: false,
        position: Cesium.Cartesian3.fromDegrees(lon, lat),
        point: {
          pixelSize: 6,
          color: Cesium.Color.fromCssColorString(lift ? "#79c8ff" : "#69e4bd"),
          outlineColor: Cesium.Color.BLACK,
          outlineWidth: 1,
          heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
        },
        label: {
          show: false,
          text: (lift ? "🚡 " : "⌂ ") + name,
          font: MAP_LABEL_FONT,
          fillColor: Cesium.Color.WHITE,
          showBackground: true,
          backgroundColor: Cesium.Color.fromBytes(12, 25, 36, 210),
          backgroundPadding: new Cesium.Cartesian2(7, 5),
          pixelOffset: new Cesium.Cartesian2(0, -22),
          verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
          heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
          disableDepthTestDistance: 3000,
        },
      });
      (e as any)._trailvisionLift = lift;
      osmPoiEntities.push(e);
      registerObject({
        name,
        category: lift ? "Wyciąg / kolej" : "Nocleg / schronisko",
        hut: isSwiss && !lift,
        mountainHut: lift ? undefined : isSwiss || MOUNTAIN_HUT(t),
        lat,
        lon,
        elevation:
          t.ele && Number.isFinite(Number(t.ele)) ? Number(t.ele) : undefined,
        source: isSwiss?"swisstopo · lokalny katalog nazw":"OpenStreetMap · lokalny katalog",
        entity: e,
      });
    }
    osmPoiLoaded = true;
    refreshPlaces();
  } catch (err) {
    console.warn("Etykiety OSM: brak połączenia", err);
  } finally {
    osmPoiLoading = false;
  }
}

// Dodatkowe POI są oznaczeniami, a nie modelami skał czy zabudowy.
// Współrzędne i nazwy pochodzą z OSM, bez zgadywania położenia.
type ExtendedPoiCategory = "rocks" | "towns" | "nature" | "peaks";
const extendedPoiEntities: {
  entity: Cesium.Entity;
  category: ExtendedPoiCategory;
}[] = [];
let extendedPoiLoading = false;
const extendedPoiReady = new Set<ExtendedPoiCategory>();
const localOsmRequests = new Map<string, Promise<any[]>>();
function loadLocalOsm(category: string): Promise<any[]> {
  if(isSwiss)return Promise.resolve(regionalAssets?.catalog?.[category]||[]);
  let pending = localOsmRequests.get(category);
  if (!pending) {
    pending = fetch(ACTIVE_REGION.dataPath+category+".json")
      .then(async (response) => {
        if (!response.ok)
          throw Error(`Brak lokalnych danych ${category}: ${response.status}`);
        const data = await response.json();
        if (!Array.isArray(data.elements))
          throw Error("Nieprawidłowy katalog OSM");
        if(data.files){
          const parts=[];
          for(const name of data.files){
            if(!/^surface-elements-[0-9]+\.json$/.test(name))throw Error("Niepoprawny katalog części OSM");
            const part=await fetch(ACTIVE_REGION.dataPath+name);if(!part.ok)throw Error("Brak części katalogu OSM");parts.push(...await part.json());
          }
          return parts;
        }
        return data.elements;
      })
      .catch((error) => {
        localOsmRequests.delete(category);
        throw error;
      });
    localOsmRequests.set(category, pending);
  }
  return pending;
}
{
  const select=el("layer") as HTMLSelectElement,outdoor=select.querySelector<HTMLOptionElement>('option[value="outdoor"]')!;
  if(MAPY_KEY){select.value="outdoor";(el("osm-trails") as HTMLInputElement).checked=false;}else outdoor.remove();
}
const mapyLogo=document.createElement("a");mapyLogo.className="mapy-logo";mapyLogo.href=MAPY_HOME;mapyLogo.target="_blank";mapyLogo.rel="noopener";mapyLogo.hidden=true;
mapyLogo.innerHTML=`<img src="${MAPY_LOGO}" alt="Mapy.com" height="30" decoding="async">`;app.append(mapyLogo);
// Which base map is drawn now: the choice, with the tourist map turning into photos in 3D.
function currentBase(){return effectiveBase((el("layer") as HTMLSelectElement).value,{view3d:mapTilted||workspaceMode==="playback"});}
function refreshBaseCredit(){
  const base=currentBase(),mapy=Boolean(MAPY_KEY)&&(base==="outdoor"||(base!=="map"&&!isSwiss));
  mapyLogo.hidden=!mapy;
  const credit=document.getElementById("base-credit");if(!credit)return;
  credit.innerHTML=mapy?`mapa i zdjęcia: <a href="${MAPY_COPYRIGHT}" target="_blank" rel="noopener">© Seznam.cz a.s. a další</a>`:base==="map"?"mapa: OSM":isSwiss?"":"zdjęcia: Cesium World Imagery";
}
function applyBaseLayers(){
  const base=currentBase();
  if(base!=="map"&&base!=="outdoor"&&!satelliteLayer)void loadSatellite?.();
  if(osmLayer)osmLayer.show=base==="map";
  if(mapyLayer)mapyLayer.show=base==="outdoor";
  if(satelliteLayer)satelliteLayer.show=base==="satellite"||base==="hybrid";
  refreshBaseCredit();if(viewer)refreshPlaces();viewer?.scene.requestRender();
}
function overlaysEnabled() {
  return currentBase() !== "satellite";
}
const orientationEntities: {entity:Cesium.Entity;name:string;id:number;kind:string;lon:number;lat:number}[]=[];
const orientationIds=new Set<number>();
function addOrientationTowns(){
  for(const town of orientationTowns(orientationPlaces)){
    orientationIds.add(town.id);
    const entity=viewer.entities.add({name:town.name,position:Cesium.Cartesian3.fromDegrees(town.lon,town.lat),show:false,label:{
      show:false,text:town.name,font:town.kind==="village"?MAP_LABEL_SMALL_FONT:MAP_LABEL_EMPHASIS_FONT,fillColor:Cesium.Color.fromCssColorString("#f3f0e8"),
      style:Cesium.LabelStyle.FILL,
      showBackground:true,backgroundColor:Cesium.Color.fromBytes(20,28,32,205),backgroundPadding:new Cesium.Cartesian2(5,3),
      heightReference:Cesium.HeightReference.CLAMP_TO_GROUND,disableDepthTestDistance:Number.POSITIVE_INFINITY,
    }});
    orientationEntities.push({...town,entity});
    registerObject({name:town.name,category:"Miejscowość",lat:town.lat,lon:town.lon,source:isSwiss?"swisstopo · lokalny katalog nazw":"OpenStreetMap · lokalny katalog",entity});
  }
}
function refreshOrientationTowns(){
  // The tourist map prints town names itself; ours would only duplicate them.
  const enabled=(el("osm-towns") as HTMLInputElement).checked&&currentBase()!=="outdoor";
  const panel=document.querySelector(".panel") as HTMLElement;
  const mobile=matchMedia("(max-width:700px)").matches;
  const rect=panel.getBoundingClientRect();
  const candidates=orientationEntities.flatMap(town=>{
    const world=Cesium.Cartesian3.fromDegrees(town.lon,town.lat,terrainReady?(viewer.scene.globe.getHeight(Cesium.Cartographic.fromDegrees(town.lon,town.lat))??0):0);
    const screen=Cesium.SceneTransforms.worldToWindowCoordinates(viewer.scene,world);
    return screen?[{...town,labelWidth:measureMapLabel(town.name,town.kind==="village"?MAP_LABEL_SMALL_FONT:MAP_LABEL_EMPHASIS_FONT)+10,x:screen.x,y:screen.y,distance:Cesium.Cartesian3.distance(viewer.camera.positionWC,world)}]:[];
  });
  const toolbar=document.querySelector('.map-tools')?.getBoundingClientRect();
  const top=isSwiss?Math.max(mobile?125:100,(toolbar?.bottom??0)-viewer.canvas.getBoundingClientRect().top+8):(mobile?125:100);
  const selected=new Set(enabled?selectTownLabels(candidates,{width:viewer.canvas.clientWidth,height:viewer.canvas.clientHeight,
    close:viewer.camera.positionCartographic.height<22000,
    excludeLeft:!mobile&&!panel.classList.contains("collapsed")?Math.max(0,rect.right):0,
    excludeBottom:mobile?Math.max(0,window.innerHeight-rect.top):0,excludeTop:top}):[]);
  for(const town of orientationEntities){town.entity.show=selected.has(town.id);crispLabels?.set(town.entity,town.entity.label!,town.entity.show);}
}
function showOpeningView(){
  if(!viewer)return;
  const mobile=matchMedia("(max-width:700px)").matches;
  const entry=entryOpening(location.search)||ACTIVE_REGION.opening;
  const scenic=entry?{...entry,range:entry.range*(mobile?1.2:1)}:openingView(mobile);
  // The map opens flat, looking straight down (north up); the 3D button tilts it.
  const view=mapTilted?scenic:{...scenic,heading:0,pitch:FLAT_PITCH,range:scenic.range*1.15};
  viewer.camera.lookAt(Cesium.Cartesian3.fromDegrees(view.longitude,view.latitude,view.height),
    new Cesium.HeadingPitchRange(Cesium.Math.toRadians(view.heading),Cesium.Math.toRadians(view.pitch),view.range));
  // Leave normal map navigation free; loading terrain must not reset this camera.
  viewer.camera.lookAtTransform(Cesium.Matrix4.IDENTITY);
  const panel=document.querySelector('.panel') as HTMLElement;
  const rect=panel.getBoundingClientRect(),hidden=panel.classList.contains('collapsed');
  const width=viewer.canvas.clientWidth,height=viewer.canvas.clientHeight;
  const screen=openingScreenPoint({width,height,mobile,panelRight:hidden?0:rect.right,panelTop:hidden?height:rect.top});
  // Translate once in the camera plane, preserving the oblique orientation and
  // normal perspective/navigation. No persistent frustum offset or later reset.
  const frustum=viewer.camera.frustum as Cesium.PerspectiveFrustum;
  const metresPerPixel=2*view.range*Math.tan((frustum.fovy??Cesium.Math.toRadians(60))/2)/Math.max(1,height);
  viewer.camera.moveRight(-(screen.x-width/2)*metresPerPixel);
  viewer.camera.moveUp((screen.y-height/2)*metresPerPixel);
  viewer.scene.requestRender();
}
function mapCenterOnGround(){
  const middle=new Cesium.Cartesian2(viewer.canvas.clientWidth/2,viewer.canvas.clientHeight/2);
  const ray=viewer.camera.getPickRay(middle);
  return (ray&&viewer.scene.globe.pick(ray,viewer.scene))||viewer.camera.pickEllipsoid(middle);
}
function applyMapDetail(){
  applyBaseLayers();
  if(viewer)viewer.scene.globe.maximumScreenSpaceError=globeScreenSpaceError({tilted:mapTilted||workspaceMode==="playback",mobile:matchMedia("(max-width:700px)").matches});
}
function refreshTiltButtons(){
  applyMapDetail();
  document.body.dataset.mapView=mapTilted?"3d":"flat";
  for(const id of ["map-tilt","mobile-tilt"]){const button=document.getElementById(id);if(!button)continue;button.setAttribute("aria-pressed",String(mapTilted));button.setAttribute("aria-label",t(mapTilted?"Widok z góry":"Widok 3D"));}
}
function setMapTilt(tilted:boolean){
  mapTilted=tilted;refreshTiltButtons();
  if(tilted)void ensureTerrain();
  if(!viewer||(workspaceMode==="playback"&&!freeCamera&&playing))return;
  const target=mapCenterOnGround();if(!target)return;
  const range=Cesium.Cartesian3.distance(viewer.camera.positionWC,target);
  releaseCamera();
  viewer.camera.flyToBoundingSphere(new Cesium.BoundingSphere(target,0),{duration:matchMedia("(prefers-reduced-motion:reduce)").matches?0:.7,
    offset:new Cesium.HeadingPitchRange(tilted?viewer.camera.heading:0,Cesium.Math.toRadians(tilted?TILTED_PITCH:FLAT_PITCH),range)});
}
document.addEventListener("click",event=>{if((event.target as Element|null)?.closest?.("#map-tilt,#mobile-tilt"))setMapTilt(!mapTilted);});
// "Panorama" brings back the opening view people saw when the map appeared.
function returnToOpeningView(){
  if(!viewer)return;playing=false;el("play").textContent="▶ Odtwórz";releaseCamera();viewer.camera.cancelFlight();
  showOpeningView();refreshPlaces();
}
// One OSM object can sit in two catalogs (a named stone in "rocks" and "nature"):
// remember it across categories so the map shows one label, from the first catalog.
const extendedPoiSeen = new Set<string>();
async function addExtendedPoi(category: ExtendedPoiCategory, features: any[]) {
  const seen = extendedPoiSeen;
  // Same name within ~200 m: one bucket lookup per feature, not a scan of all earlier ones.
  const namedLocations=createNearbyNames({latDelta:0.0018,lonDelta:0.0028,sameKind:isSwiss});
  let batch=0;
  for (const feature of features) {
    if(++batch % 60 === 0) await new Promise(resolve=>setTimeout(resolve,0));
    if(category==="towns" && feature.type==="node" && orientationIds.has(feature.id))continue;
    const t = feature.tags || {};
    const name = String(t["name:pl"] || t.name || t["name:cs"] || "").trim();
    if(category==="towns" && orientationEntities.some(town=>town.name===name))continue;
    const lat = feature.lat ?? feature.center?.lat,
      lon = feature.lon ?? feature.center?.lon;
    if (!name || !Number.isFinite(lat) || !Number.isFinite(lon)) continue;
    const featureKind=t.natural==='peak'?'peak':t.mountain_pass?'pass':t.public_transport?'station':t.tourism==='viewpoint'?'viewpoint':'other';
    const key = `${feature.type}:${feature.id}`;
    const lowerName=name.toLocaleLowerCase();
    if (seen.has(key) || namedLocations.has(lowerName, lat, lon, featureKind)) continue;
    seen.add(key);
    namedLocations.add(lowerName, lat, lon, featureKind);
    const peak=ACTIVE_REGION.id!==DEFAULT_REGION_ID && t.natural==="peak";
    const displayCategory:ExtendedPoiCategory=peak?"peaks":category;
    const symbol =
      peak?"▲":category === "rocks" ? "◆" : category === "towns" ? "⌂" : "✦";
    const color =
      category === "rocks"
        ? "#d2cbbc"
        : category === "towns"
          ? "#f9f9ff"
          : "#d5ddd7";
    const entity = addCatalogEntity({
      name,
      show: false,
      position: Cesium.Cartesian3.fromDegrees(lon, lat),
      point: {
        pixelSize: 5,
        color: Cesium.Color.fromCssColorString(color),
        outlineColor: Cesium.Color.BLACK,
        outlineWidth: 1,
        heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
      },
      label: {
        show: false,
        text: symbol + " " + name + (peak && t.ele?` · ${t.ele} m`:""),
        font: MAP_LABEL_SMALL_FONT,
        fillColor: Cesium.Color.fromCssColorString(color),
        showBackground: true,
        backgroundColor: Cesium.Color.fromBytes(12, 25, 36, 200),
        backgroundPadding: new Cesium.Cartesian2(6, 4),
        pixelOffset: new Cesium.Cartesian2(0, -19),
        verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
        heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
        disableDepthTestDistance: 3000,
      },
    });
    extendedPoiEntities.push({ entity, category:displayCategory });
    registerObject({
      name,
      category:
        peak?"Szczyt":category === "rocks"
          ? "Skała / formacja"
          : category === "towns"
            ? "Miejscowość"
            : t.mountain_pass ? "Przełęcz" : t.public_transport ? "Stacja / przystanek" : t.waterway==="waterfall" ? "Wodospad" : t.tourism==="viewpoint"?"Punkt widokowy":"Przyroda / atrakcja",
      lat,
      lon,
      elevation:
        t.ele && Number.isFinite(Number(t.ele)) ? Number(t.ele) : undefined,
      source: isSwiss?"swisstopo · lokalny katalog nazw":"OpenStreetMap · lokalny katalog",
      entity,
    });
  }
}
async function loadExtendedPoi() {
  if (extendedPoiLoading) return;
  extendedPoiLoading = true;
  const status = el("osm-poi-status");
  const failed: ExtendedPoiCategory[] = [];
  const labels: Record<ExtendedPoiCategory, string> = {
    rocks: "skały",
    towns: "miejscowości",
    nature: "przyroda i atrakcje",
    peaks: "szczyty",
  };
  const label=(category:ExtendedPoiCategory)=>t(labels[category]);
  try {
    const categories=["rocks","towns","nature"] as ExtendedPoiCategory[];
    // Download all catalogs together; they are still added in the same order below.
    for(const category of categories)if(!extendedPoiReady.has(category))loadLocalOsm(category).catch(()=>{});
    for (const category of categories) {
      if (extendedPoiReady.has(category)) continue;
      status.textContent = t("OSM: pobieranie — {{0}}…").replace("{{0}}",label(category));
      let features: any[];
      try {
        features = await loadLocalOsm(category);
      } catch (err) {
        console.warn("Nie odczytano", category, err);
        failed.push(category);
        continue;
      }
      await addExtendedPoi(category, features);
      extendedPoiReady.add(category);
      refreshPlaces();
    }
    const counts = (["rocks", "towns", "nature"] as ExtendedPoiCategory[])
      .map(
        (c) =>
          `${label(c)}: ${extendedPoiEntities.filter((x) => x.category === c).length}`,
      )
      .join(" · ");
    status.textContent = failed.length
      ? t("OSM: {{0}}. Nie pobrano: {{1}}. Kliknij „Ponów”.").replace("{{0}}",counts).replace("{{1}}",failed.map(label).join(", "))
      : t("Lokalny OSM · {{0}}").replace("{{0}}",counts);
  } finally {
    extendedPoiLoading = false;
  }
}
el("osm-retry").addEventListener("click", () => {
  void loadExtendedPoi();
});

type ObjectInfo = {
  name: string;
  category: string;
  lat: number;
  lon: number;
  elevation?: number;
  source: string;
  entity: Cesium.Entity;
  model?: Cesium.Entity;
  hut?: boolean;
  mountainHut?: boolean;
};
const objectInfo = new Map<Cesium.Entity, ObjectInfo>();
let searchCatalogReady=false;
let planningSearch:ReturnType<typeof planningPlaces>=[];
let planningSearchRequest:Promise<void>|undefined;
function loadPlanningSearch(){
 if(!regionalAssets||planningSearchRequest)return planningSearchRequest;
 app.dataset.searchStartMs=String(Math.round(performance.now()));
 planningSearchRequest=(async()=>{
  if(isSwiss)planningSearch=planningPlaces(regionalAssets.catalog||{});
  else{
   const response=await fetch(ACTIVE_REGION.dataPath+'planning-places.json');
   if(!response.ok)throw Error('Planning search unavailable');
   const data=await response.json();
   if(data.regionId!==ACTIVE_REGION.id)throw Error('Planning search region mismatch');
   planningSearch=readPlanningCatalog(data);
  }
  searchCatalogReady=true;app.dataset.searchReadyMs=String(Math.round(performance.now()));
  document.dispatchEvent(new Event('atlas:places-ready'));
 })().catch(()=>{
  // The existing entity catalogue still supplies names if this small index fails.
  planningSearchRequest=undefined;
 });
 return planningSearchRequest;
}
let searchRefreshTimer:ReturnType<typeof setTimeout>|undefined;
let selectedObject: ObjectInfo | undefined;
const modelDefaults = { heading: 0, height: 0, scale: 1 };
let modelPlacement = { ...modelDefaults };
try {
  const stored = JSON.parse(
    localStorage.getItem("trailvision-observatory-placement-v1") || "null",
  );
  if (
    stored &&
    Number.isFinite(stored.heading) &&
    Number.isFinite(stored.height) &&
    Number.isFinite(stored.scale)
  )
    modelPlacement = {
      heading: Math.max(-180, Math.min(180, stored.heading)),
      height: Math.max(-10, Math.min(15, stored.height)),
      scale: Math.max(0.5, Math.min(1.5, stored.scale)),
    };
} catch {}
function registerObject(info: ObjectInfo) {
  objectInfo.set(info.entity, info);
  if (info.model) objectInfo.set(info.model, info);
  if(!searchRefreshTimer)searchRefreshTimer=setTimeout(()=>{searchRefreshTimer=undefined;document.dispatchEvent(new Event('atlas:places-ready'));},200);
}
function renderObjectFacts(info:ObjectInfo){
  el("poi-name").textContent=info.name;
  el("poi-category").textContent=t(info.category);
  el("poi-elevation").textContent=Number.isFinite(info.elevation)?t("{{0}} m n.p.m.").replace("{{0}}",String(info.elevation)):t("Brak wysokości w katalogu");
  el("poi-source").textContent=t(info.source);
  el("poi-hut-status").hidden=!info.hut;
  el("poi-hut-status").textContent=info.hut?t("Otwarcie i noclegi: brak potwierdzonych danych."):"";
}
document.addEventListener('trailvision:language',()=>{if(selectedObject&&!el("poi-card").hidden)renderObjectFacts(selectedObject);});
function openObject(info: ObjectInfo) {
  if (matchMedia("(max-width:700px)").matches) {
    document.querySelector(".panel")!.classList.add("collapsed");
    el("panel-toggle").textContent = "Pokaż panel";
    el("panel-toggle").setAttribute("aria-expanded", "false");
  }
  selectedObject = info;
  renderObjectFacts(info);
  el("poi-card").hidden = false;
  el("model-adjust").hidden = info.name !== "Obserwatorium na Śnieżce";
  if (info.name === "Obserwatorium na Śnieżce") syncModelControls();
}
function focusObject() {
  if (!viewer || !selectedObject) return;
  playing = false;
  el("play").textContent = "▶ Odtwórz";
  releaseCamera();
  const info = selectedObject;
  const ground = terrainReady
    ? (viewer.scene.globe.getHeight(
        Cesium.Cartographic.fromDegrees(info.lon, info.lat),
      ) ??
      info.elevation ??
      0)
    : 0;
  viewer.camera.flyToBoundingSphere(
    new Cesium.BoundingSphere(
      Cesium.Cartesian3.fromDegrees(
        info.lon,
        info.lat,
        ground + (info.model ? 9 : 2),
      ),
      info.model ? 35 : 20,
    ),
    {
      duration: 1.1,
      offset: new Cesium.HeadingPitchRange(
        Cesium.Math.toRadians(220),
        Cesium.Math.toRadians(-25),
        info.model ? 115 : 230,
      ),
    },
  );
}
function syncModelControls() {
  for (const key of ["heading", "height", "scale"] as const) {
    (el("model-" + key) as HTMLInputElement).value = String(
      modelPlacement[key],
    );
    el(
      key === "heading"
        ? "heading-value"
        : key === "height"
          ? "height-value"
          : "scale-value",
    ).textContent =
      key === "heading"
        ? `${modelPlacement[key]}°`
        : key === "height"
          ? `${modelPlacement[key].toFixed(1)} m`
          : `${modelPlacement[key].toFixed(2)}×`;
  }
}
function applyModelPlacement() {
  const item = poiEntities.find(
    (item) => item.place.name === "Obserwatorium na Śnieżce",
  );
  if (!item?.model) return;
  const p = item.place;
  item.model.position = new Cesium.ConstantPositionProperty(
    Cesium.Cartesian3.fromDegrees(p.lon, p.lat, modelPlacement.height),
  );
  item.model.orientation = new Cesium.ConstantProperty(
    Cesium.Transforms.headingPitchRollQuaternion(
      Cesium.Cartesian3.fromDegrees(p.lon, p.lat),
      new Cesium.HeadingPitchRoll(
        Cesium.Math.toRadians(modelPlacement.heading),
        0,
        0,
      ),
    ),
  );
  if (item.model.model) {
    item.model.model.heightReference = new Cesium.ConstantProperty(
      Cesium.HeightReference.RELATIVE_TO_GROUND,
    );
    item.model.model.scale = new Cesium.ConstantProperty(modelPlacement.scale);
  }
  syncModelControls();
  try {
    localStorage.setItem(
      "trailvision-observatory-placement-v1",
      JSON.stringify(modelPlacement),
    );
  } catch {}
}
for (const key of ["heading", "height", "scale"] as const)
  el("model-" + key).addEventListener("input", () => {
    modelPlacement[key] = Number(
      (el("model-" + key) as HTMLInputElement).value,
    );
    applyModelPlacement();
  });
el("model-defaults").onclick = () => {
  modelPlacement = { ...modelDefaults };
  applyModelPlacement();
};
el("poi-close").onclick = () => {
  el("poi-card").hidden = true;
  selectedObject = undefined;
};
el("poi-focus").onclick = focusObject;
function addPlaces() {
  for (const place of places) {
    const peak = place.type === "peak";
    const entity = viewer.entities.add({
      name: place.name,
      show: false,
      position: Cesium.Cartesian3.fromDegrees(place.lon, place.lat),
      point: {
        pixelSize: peak ? 10 : 6,
        color: peak
          ? Cesium.Color.fromCssColorString("#ffc36b")
          : Cesium.Color.fromCssColorString("#69e4bd"),
        outlineColor: Cesium.Color.fromCssColorString("#12222c"),
        outlineWidth: 2,
        heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
        disableDepthTestDistance: 3000,
      },
      label: {
        text: `${peak ? "▲" : "⌂"} ${place.name} · ${place.height ? place.height + " m" : "Karkonosze"}`,
        font: MAP_LABEL_EMPHASIS_FONT,
        fillColor: Cesium.Color.WHITE,
        showBackground: true,
        backgroundColor: Cesium.Color.fromBytes(12, 25, 36, 205),
        backgroundPadding: new Cesium.Cartesian2(9, 6),
        style: Cesium.LabelStyle.FILL,
        pixelOffset: new Cesium.Cartesian2(0, -28),
        verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
        heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
        disableDepthTestDistance: 3000,
      },
    });
    let model: Cesium.Entity | undefined;
    if (place.name === "Obserwatorium na Śnieżce") {
      model = viewer.entities.add({
        name: place.name,
        show:false,
        position: Cesium.Cartesian3.fromDegrees(place.lon, place.lat),
        // Nowa rekonstrukcja obserwatorium: standardowy glTF Y-up, skala w metrach.
        // Korekta azymutu w stopniach, gdy porównamy obrys z satelitą.
        orientation: Cesium.Transforms.headingPitchRollQuaternion(
          Cesium.Cartesian3.fromDegrees(place.lon, place.lat),
          new Cesium.HeadingPitchRoll(0, 0, 0),
        ),
        model: {
          uri: "/models/sniezka-obserwatorium.glb",
          scale: 1,
          minimumPixelSize: 0,
          maximumScale: 5,
          heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
          shadows: Cesium.ShadowMode.ENABLED,
        },
      });
    }
    poiEntities.push({ place, entity, model });
    registerObject({
      name: place.name,
      category: peak
        ? "Szczyt"
        : place.type === "landmark"
          ? (model ? "Obiekt 3D" : "Obiekt")
          : "Schronisko",
      lat: place.lat,
      lon: place.lon,
      elevation: place.height || undefined,
      source:
        place.name === "Obserwatorium na Śnieżce"
          ? "Położenie: obrys OSM 367760210 · model poglądowy"
          : "Katalog projektu",
      entity,
      model,
    });
  }
  const handler = new Cesium.ScreenSpaceEventHandler(viewer.scene.canvas);
  handler.setInputAction((event: { position: Cesium.Cartesian2 }) => {
    if (planner.handleClick(event.position)) return;
    const picked = viewer.scene.pick(event.position);
    const found = objectInfo.get(picked?.id);
    if (found) openObject(found);
  }, Cesium.ScreenSpaceEventType.LEFT_CLICK);
  // Cesium moves existing labels every frame. Re-select only after the camera
  // rests, instead of swapping the collision winners every 500 ms during a drag.
  let labelsChangedAt = performance.now();
  let labelRefreshTimer:ReturnType<typeof setTimeout>|undefined;
  const scheduleLabelRefresh=()=>{
    clearTimeout(labelRefreshTimer);
    labelRefreshTimer=setTimeout(()=>{labelsDirty=true;labelsChangedAt=performance.now()-220;viewer.scene.requestRender();},220);
  };
  window.addEventListener('pagehide',()=>clearTimeout(labelRefreshTimer),{once:true});
  let labelsDirty = true;
  let lastLabelSelection = 0;
  let labelCamera: Cesium.Cartesian3 | undefined;
  let labelDirection: Cesium.Cartesian3 | undefined;
  let labelUp: Cesium.Cartesian3 | undefined;
  viewer.scene.preRender.addEventListener(() => {
    const now = performance.now();
    if(!labelCamera || !labelDirection || !labelUp ||
      !Cesium.Cartesian3.equalsEpsilon(labelCamera,viewer.camera.positionWC,0,0.05) ||
      !Cesium.Cartesian3.equalsEpsilon(labelDirection,viewer.camera.directionWC,0,0.00001) ||
      !Cesium.Cartesian3.equalsEpsilon(labelUp,viewer.camera.upWC,0,0.00001)) {
      labelCamera=Cesium.Cartesian3.clone(viewer.camera.positionWC);
      labelDirection=Cesium.Cartesian3.clone(viewer.camera.directionWC);
      labelUp=Cesium.Cartesian3.clone(viewer.camera.upWC);
      labelsChangedAt=now;labelsDirty=true;scheduleLabelRefresh();
    }
    const following=workspaceMode==="playback" && playing && !freeCamera;
    if(!labelsDirty || (now-labelsChangedAt<200 && (!following || now-lastLabelSelection<1000)))return;
    labelsDirty=false;lastLabelSelection=now;
    refreshPlaces();
  });
  viewer.scene.globe.tileLoadProgressEvent.addEventListener((count:number)=>{
    if(count===0){labelsDirty=true;labelsChangedAt=performance.now();scheduleLabelRefresh();}
  });
  applyModelPlacement();
  refreshPlaces();
}
function placeWorld(place: Poi) {
  const height = terrainReady
    ? (viewer.scene.globe.getHeight(
        Cesium.Cartographic.fromDegrees(place.lon, place.lat),
      ) ??
      place.height ??
      0)
    : 0;
  return Cesium.Cartesian3.fromDegrees(place.lon, place.lat, height);
}
function refreshPlaces() {
  if (!viewer) return;
  viewer.scene.requestRender();
  refreshOrientationTowns();
  const labelVisibility=new Map<Cesium.Entity,boolean>();
  const selectLabel=(entity:Cesium.Entity,visible:boolean)=>labelVisibility.set(entity,visible);
  const peaksOn = (el("showpeaks") as HTMLInputElement).checked;
  const hutsOn = (el("showhuts") as HTMLInputElement).checked;
  const smart = (el("smartlabels") as HTMLInputElement).checked;
  const camera = viewer.camera.positionWC;
  const cameraHeight=viewer.camera.positionCartographic.height;
  const canvasBounds=isSwiss?viewer.canvas.getBoundingClientRect():{left:0,top:0};
  const swissExclusions=isSwiss?[...document.querySelectorAll<HTMLElement>('.map-tools,.panel:not(.collapsed),#poi-card:not([hidden]),.atlas-header,#panel-toggle,.mobile-atlas-header,.mobile-bottom-nav,.mobile-weather-chip,.mobile-map-tools,#mobile-menu:not([hidden]),#mobile-weather:not([hidden])')].filter(element=>element.getClientRects().length).map(element=>{const r=element.getBoundingClientRect();return {left:r.left-canvasBounds.left,right:r.right-canvasBounds.left,top:r.top-canvasBounds.top,bottom:r.bottom-canvasBounds.top};}):[];
  const inMapView=(position:Cesium.Cartesian3|undefined,elevation?:number)=>{
    if(!position)return false;const cartographic=Cesium.Cartographic.fromCartesian(position);
    const height=viewer.scene.globe.getHeight(cartographic)??elevation??0;
    const world=Cesium.Cartesian3.fromRadians(cartographic.longitude,cartographic.latitude,height);
    const screen=Cesium.SceneTransforms.worldToWindowCoordinates(viewer.scene,world);
    return Boolean(screen&&screen.x>=0&&screen.y>=0&&screen.x<=viewer.canvas.clientWidth&&screen.y<=viewer.canvas.clientHeight&&!swissExclusions.some(r=>screen.x>=r.left&&screen.x<=r.right&&screen.y>=r.top&&screen.y<=r.bottom));
  };
  const hutPolicy=(isSwiss?swissPoiPolicy:poiPolicy)("huts",cameraHeight,smart);
  const active = poiEntities.filter((x) =>
    x.place.type === "peak" ? peaksOn : hutsOn,
  );
  const scored = active
    .map((x) => {
      const p = x.place;
      const world = placeWorld(p);
      const distance = Cesium.Cartesian3.distance(camera, world);
      // Szczyty widoczne nieco dalej; schroniska priorytetowo bliżej kamery.
      const maxDistance =
        p.type === "peak" ? 16000 : p.type === "landmark" ? 14000 : 11000;
      return { item: x, distance, eligible: distance < maxDistance };
    })
    .filter((x) => x.eligible)
    .sort((a, b) => Number(b.item.place.name==='Śnieżka')-Number(a.item.place.name==='Śnieżka') || a.distance-b.distance);
  const chosen = new Set(
    (smart ? scored.slice(0, 4) : scored).map((x) => x.item),
  );
  const additional = osmPoiEntities
    .map((e) => {
      const position = e.position?.getValue(viewer.clock.currentTime);
      return {
        e,
        inView:!isSwiss||inMapView(position,objectInfo.get(e)?.elevation),
        distance: position
          ? Cesium.Cartesian3.distance(camera, position)
          : Infinity,
      };
    })
    .filter((x) => x.inView && x.distance < hutPolicy.distance)
    .sort((a, b) => a.distance - b.distance);
  const chosenAdditional = new Set(
    additional.slice(0, hutPolicy.limit).map((x) => x.e),
  );
  for (const e of osmPoiEntities) {
    const enabled = (
      el(
        (e as any)._trailvisionLift ? "showlifts" : "showhuts",
      ) as HTMLInputElement
    ).checked;
    const visible = enabled && chosenAdditional.has(e);
    e.show = visible;
    if (poiLabels.supports(e)) selectLabel(e,visible);
    if (e.point) setGraphicVisibility(e.point,visible);
  }
  // Inteligentne etykiety: najbliższe obiekty każdej włączonej kategorii.
  const poiControls: Record<ExtendedPoiCategory, string> = {
    rocks: "osm-rocks",
    towns: "osm-towns",
    nature: "osm-nature",
    peaks: "showpeaks",
  };
  for (const category of [
    "rocks",
    "towns",
    "nature",
    "peaks",
  ] as ExtendedPoiCategory[]) {
    const enabled = (el(poiControls[category]) as HTMLInputElement).checked;
    const policy=(isSwiss?swissPoiPolicy:poiPolicy)(category,cameraHeight,smart);
    const ranked = extendedPoiEntities
      .filter((x) => x.category === category)
      .map((x) => {
        const position = x.entity.position?.getValue(viewer.clock.currentTime);
        return {
          entity: x.entity,
          inView:!isSwiss||inMapView(position,objectInfo.get(x.entity)?.elevation),
          distance: position
            ? Cesium.Cartesian3.distance(camera, position)
            : Infinity,
        };
      })
      .filter((x) => x.inView && x.distance < policy.distance)
      .sort((a, b) => a.distance - b.distance);
    const chosenExtended = new Set(
      ranked.slice(0,policy.limit).map((x)=>x.entity),
    );
    for (const x of extendedPoiEntities.filter(
      (x) => x.category === category,
    )) {
      const visible = enabled && chosenExtended.has(x.entity);
      x.entity.show = visible;
      if (poiLabels.supports(x.entity))
        selectLabel(x.entity,visible);
    }
  }
  if (!overlaysEnabled()) {
    for (const entity of osmPoiEntities) entity.show = false;
    for (const item of extendedPoiEntities) item.entity.show = false;
  }

  for (const item of poiEntities) {
    const policy=poiPolicy(item.place.type==="peak"?"peaks":"huts",cameraHeight,smart);
    const enabled = (item.place.type === "peak" ? peaksOn : hutsOn) && policy.limit>0;
    const visible=enabled && Cesium.Cartesian3.distance(camera,placeWorld(item.place))<policy.distance;
    item.entity.show = visible;
    if (item.entity.label)
      selectLabel(item.entity,visible && (!smart || chosen.has(item)));
    if (item.entity.point)
      setGraphicVisibility(item.entity.point,visible && (item.place.type === "peak" || !item.model));
    if (item.model) {
      const distance = Cesium.Cartesian3.distance(
        camera,
        placeWorld(item.place),
      );
      item.model.show = enabled && distance < 1600;
    }
  }
  for (const entity of osmGroups.viewpoints) {
    if (entity.label)
      selectLabel(entity,entity.show);
  }
  if (smart) {
    const candidates = [
      ...poiEntities.map((x) => x.entity),
      ...osmPoiEntities,
      ...extendedPoiEntities.map((x) => x.entity),
      ...osmGroups.viewpoints,
    ];
    const occupied: { x: number; y: number; w: number; h: number }[] = [];
    if(isSwiss)for(const town of orientationEntities){
      if(!town.entity.show)continue;
      const height=viewer.scene.globe.getHeight(Cesium.Cartographic.fromDegrees(town.lon,town.lat))??0;
      const screen=Cesium.SceneTransforms.worldToWindowCoordinates(viewer.scene,Cesium.Cartesian3.fromDegrees(town.lon,town.lat,height));
      if(screen)occupied.push({x:screen.x,y:screen.y,w:measureMapLabel(town.name,town.kind==='village'?MAP_LABEL_SMALL_FONT:MAP_LABEL_EMPHASIS_FONT)+18,h:32});
    }
    for (const entity of candidates) {
      if (
        !entity.show ||
        !poiLabels.supports(entity) ||
        !labelVisibility.get(entity)
      )
        continue;
      const position = entity.position?.getValue(viewer.clock.currentTime);
      if (!position) continue;
      const cartographic = Cesium.Cartographic.fromCartesian(position);
      const height = terrainReady
        ? (viewer.scene.globe.getHeight(cartographic) ??
          objectInfo.get(entity)?.elevation ??
          0)
        : 0;
      const screen = Cesium.SceneTransforms.worldToWindowCoordinates(
        viewer.scene,
        Cesium.Cartesian3.fromRadians(
          cartographic.longitude,
          cartographic.latitude,
          height,
        ),
      );
      if (!screen) continue;
      const text = poiLabels.text(entity,viewer.clock.currentTime);
      const w = Math.max(70,measureMapLabel(text,poiLabels.font(entity,viewer.clock.currentTime))+18),
        h = 32;
      if (
        (isSwiss&&!swissLabelFits({x:screen.x,y:screen.y,w,h},{width:viewer.canvas.clientWidth,height:viewer.canvas.clientHeight,exclusions:swissExclusions})) ||
        screen.x < 0 ||
        screen.y < 0 ||
        screen.x > viewer.canvas.clientWidth ||
        screen.y > viewer.canvas.clientHeight ||
        occupied.some(
          (r) =>
            Math.abs(r.x - screen.x) < (r.w + w) / 2 &&
            Math.abs(r.y - screen.y) < (r.h + h) / 2,
        )
      ) {
        selectLabel(entity,false);
        continue;
      }
      occupied.push({ x: screen.x, y: screen.y, w, h });
    }
  }
  for(const [entity,visible] of labelVisibility)poiLabels.set(entity,visible && entity.show);
}
for (const id of [
  "showpeaks",
  "showhuts",
  "showlifts",
  "osm-rocks",
  "osm-towns",
  "osm-nature",
  "smartlabels",
])
  el(id).addEventListener("change", refreshPlaces);

let walker: Cesium.Entity;
let routeSegments: Cesium.Entity[] = [];
let startMarker: Cesium.Entity, finishMarker: Cesium.Entity;
function drawRoute() {
  if (!viewer) return;
  routeSegments.forEach((e) => viewer.entities.remove(e));
  routeSegments = [];
  if (!activeRoute || workspaceMode!=="playback") return;
  const slope = (el("showslope") as HTMLInputElement).checked;
  if (!slope || !routeElevationAvailable) {
    routeSegments.push(
      viewer.entities.add({
        name: "Trasa GPX",
        show:workspaceMode==="playback" && activeRoute!==null,
        polyline: {
          positions: pts.map((p) => Cesium.Cartesian3.fromDegrees(p[0], p[1])),
          width: PLAYBACK_INK.width,
          material: new Cesium.PolylineOutlineMaterialProperty({
            color: Cesium.Color.fromCssColorString(PLAYBACK_INK.line),
            outlineColor: Cesium.Color.fromCssColorString(PLAYBACK_INK.outline),
            outlineWidth: PLAYBACK_INK.outlineWidth,
          }),
          zIndex: 20,
          clampToGround: true,
        },
      }),
    );
    return;
  }
  // Uśredniamy nachylenie na ok. 150-metrowych odcinkach, aby nie wzmacniać szumu GPS.
  let begin = 0;
  while (begin < pts.length - 1) {
    let end = begin + 1;
    while (end < pts.length - 1 && distances[end] - distances[begin] < 150)
      end++;
    const grade =
      Math.abs(pts[end][2] - pts[begin][2]) /
      Math.max(1, distances[end] - distances[begin]);
    const color =
      grade >= 0.16 ? "#f25b50" : grade >= 0.07 ? "#ffcf57" : "#55d69e";
    routeSegments.push(
      viewer.entities.add({
        name: `Nachylenie ${(grade * 100).toFixed(1)}%`,
        show:workspaceMode==="playback" && activeRoute!==null,
        polyline: {
          positions: pts
            .slice(begin, end + 1)
            .map((p) => Cesium.Cartesian3.fromDegrees(p[0], p[1])),
          width: PLAYBACK_INK.width,
          material: new Cesium.PolylineOutlineMaterialProperty({
            color: Cesium.Color.fromCssColorString(color),
            outlineColor: Cesium.Color.fromCssColorString(PLAYBACK_INK.outline),
            outlineWidth: PLAYBACK_INK.outlineWidth,
          }),
          zIndex: 20,
          clampToGround: true,
        },
      }),
    );
    begin = end;
  }
}
el("showslope").addEventListener("change", drawRoute);
(el("gpxfile") as HTMLInputElement).addEventListener("change", async (e) => {
  const file = (e.target as HTMLInputElement).files?.[0];
  if (!file) return;
  const currentImport = ++importRevision;
  try {
    if (file.size > 12_000_000)
      throw Error("Plik GPX jest za duży (maksymalnie 12 MB).");
    const text = await file.text();
    if (currentImport !== importRevision) return;
    const xml = new DOMParser().parseFromString(
      text,
      "application/xml",
    );
    if (xml.querySelector("parsererror"))
      throw Error("Niepoprawny format XML.");
    const nodes = [...xml.getElementsByTagName("trkpt")];
    const source = nodes.length
      ? nodes
      : [...xml.getElementsByTagName("rtept")];
    const next: Pt[] = source
      .map((n) => {
        const lonText = n.getAttribute("lon")?.trim(),
          latText = n.getAttribute("lat")?.trim();
        const lon = lonText ? Number(lonText) : NaN,
          lat = latText ? Number(latText) : NaN;
        const ele = n.getElementsByTagName("ele")[0]?.textContent?.trim();
        return [lon, lat, ele ? Number(ele) : NaN] as Pt;
      })
      .filter(
        (p) =>
          Number.isFinite(p[0]) &&
          Number.isFinite(p[1]) &&
          Math.abs(p[1]) <= 90 &&
          Math.abs(p[0]) <= 180,
      );
    if (next.length < 2)
      throw Error("Nie znaleziono poprawnych punktów trasy.");
    if (next.every((p) => p[0] === next[0][0] && p[1] === next[0][1]))
      throw Error("Trasa musi zawierać różne pozycje.");
    if (next.length > 12000)
      throw Error("Zbyt wiele punktów GPX (maksymalnie 12 000).");
    // Brak wysokości: próbujemy użyć przybliżenia; dane wysokościowe są niezbędne dla profilu.
    const missingElevations = next.filter((p) => !Number.isFinite(p[2])).length;
    let lastHeight = next.find((p) => Number.isFinite(p[2]))?.[2] ?? 0;
    for (const p of next) {
      if (!Number.isFinite(p[2])) p[2] = lastHeight;
      else lastHeight = p[2];
    }
    const summary = missingElevations === next.length
      ? "GPX nie zawiera wysokości — profil niedostępny."
      : missingElevations ? `Brak wysokości dla ${missingElevations} punktów — profil zawiera przybliżenia.`
      : "Wysokości ze śladu GPX";
    importedGpx = {points:next, elevation:missingElevations < next.length, name:file.name.replace(/\.gpx$/i,""), summary};
    el("gpx-filename").setAttribute("translate","no");el("gpx-filename").textContent=file.name;
    (el("use-gpx") as HTMLButtonElement).disabled=false;
    (el("remove-gpx") as HTMLButtonElement).disabled=false;
    selectPlaybackRoute(next, importedGpx.elevation, "gpx", importedGpx.name, summary, false);
    update();
    el("message").textContent =
      `Wczytano ${file.name}: ${next.length} punktów, ${formatKm(total / 1000, currentLocale())}.` +
      (next.some(
        (p) => p[0] < REGION_BBOX[0] || p[0] > REGION_BBOX[2] || p[1] < REGION_BBOX[1] || p[1] > REGION_BBOX[3],
      )
        ? ` Część trasy jest poza lokalnym katalogiem: ${ACTIVE_REGION.name}.`
        : "");
  } catch (err) {
    if(currentImport === importRevision) el("message").textContent = "Błąd importu GPX: " + String(err);
  } finally {
    if(currentImport === importRevision) (el("gpxfile") as HTMLInputElement).value="";
  }
});
function showOverview(duration = 1.5) {
  if (!viewer || !activeRoute) return;
  clearCameraSmoothing();
  viewer.camera.lookAtTransform(Cesium.Matrix4.IDENTITY);
  const sphere = Cesium.BoundingSphere.fromPoints(
    pts.map((p) =>
      Cesium.Cartesian3.fromDegrees(
        p[0],
        p[1],
        terrainReady
          ? routeElevationAvailable
            ? p[2]
            : (viewer.scene.globe.getHeight(
                Cesium.Cartographic.fromDegrees(p[0], p[1]),
              ) ?? 0)
          : 0,
      ),
    ),
  );
  const range = Math.max(
    terrainReady && !routeElevationAvailable ? 6000 : 500,
    sphere.radius * 2.8,
  );
  const screen=playbackScreen(),fitRange=range*screen.fit,pitch=Cesium.Math.toRadians(-65);
  const shift=cameraPlaneOffset(screen,fitRange,(viewer.camera.frustum as Cesium.PerspectiveFrustum).fovy??Math.PI/3);
  const localShift=new Cesium.Cartesian3(shift.right,-Math.sin(pitch)*shift.up,Math.cos(pitch)*shift.up);
  const worldShift=Cesium.Matrix4.multiplyByPointAsVector(Cesium.Transforms.eastNorthUpToFixedFrame(sphere.center),localShift,new Cesium.Cartesian3());
  const framedSphere=new Cesium.BoundingSphere(Cesium.Cartesian3.add(sphere.center,worldShift,new Cesium.Cartesian3()),sphere.radius);
  viewer.camera.flyToBoundingSphere(framedSphere, {duration,offset:new Cesium.HeadingPitchRange(0,pitch,fitRange)});
}
function selectOverviewCamera(duration = 1.1) {
  if (!viewer || !activeRoute) return;
  viewer.camera.cancelFlight();
  mode = "overview";
  freeCamera = false;
  for (const n of ["drone", "hiker", "overview"])
    el(n).classList.toggle("active", n === "overview");
  clearCameraSmoothing();
  refreshCameraButtons();
  showOverview(duration);
}
// Warstwy terenu Cesium oraz otwarte dane OSM. Bez przypisywania nieznanych nawierzchni.
let terrainMode: "slope" | "aspect" | null = null;
let contoursEnabled = false;
const osmGroups: { [key: string]: Cesium.Entity[] } = {
  trails: [],
  viewpoints: [],
};
let osmFetched = false;
const selectedTrailColors=()=>[...document.querySelectorAll<HTMLInputElement>('[data-trail-color]:checked')].map(input=>input.dataset.trailColor!);
document.addEventListener('trail-colors-change',()=>trailRenderer?.setColors(selectedTrailColors()));
let trailRenderer: ReturnType<typeof createTrailRenderer> | undefined;
let trailRendererLoading:Promise<void>|undefined;
let surfaceRenderer:ReturnType<typeof createSurfaceRenderer>|undefined;
let surfaceRendererLoading:Promise<void>|undefined;
function gradientTexture(stops: [number, string][]): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 1;
  const context = canvas.getContext("2d")!;
  const gradient = context.createLinearGradient(0, 0, 256, 0);
  for (const [at, color] of stops) gradient.addColorStop(at, color);
  context.fillStyle = gradient;
  context.fillRect(0, 0, 256, 1);
  return canvas;
}
function updateTerrainMaterial() {
  if (!viewer) return;
  // Cesium supports one globe material. Compose contours over slope/aspect using
  // a custom material only when both are enabled; otherwise use built-in shaders.
  viewer.scene.requestRender();
  const globe = viewer.scene.globe;
  if (terrainMode) {
    const material = Cesium.Material.fromType(
      terrainMode === "slope" ? "SlopeRamp" : "AspectRamp",
    );
    material.uniforms.image = gradientTexture(
      terrainMode === "slope"
        ? [
            [0, "#3baf72"],
            [0.18, "#f7d65b"],
            [0.42, "#e55c43"],
            [1, "#9b253c"],
          ]
        : [
            [0, "#eb6c3d"],
            [0.25, "#eec34a"],
            [0.5, "#67bd9e"],
            [0.75, "#5b8ac8"],
            [1, "#eb6c3d"],
          ],
    );
    globe.material = material;
  } else if (contoursEnabled) {
    const material = Cesium.Material.fromType("ElevationContour");
    material.uniforms.width = 1.5;
    material.uniforms.spacing = 20;
    material.uniforms.color = Cesium.Color.fromCssColorString("#292a31");
    globe.material = material;
  } else globe.material = undefined;
  // Cesium globe supports only one material at a time. Contours are rendered
  // with a second primitive only in future releases; never silently overwrite.
  const note = el("terrain-status");
  if (terrainMode && contoursEnabled)
    note.textContent =
      "Uwaga: Cesium renderuje nachylenie/ekspozycję zamiast poziomic. Wyłącz kolorowanie, aby zobaczyć poziomice. Warstwy OSM działają niezależnie.";
  else
    note.textContent =
      "Warstwy OSM zależą od kompletności mapowania; kolory zboczy to wizualizacja DEM.";
}
for (const id of ["terrain-slope", "terrain-aspect", "terrain-contours"]) {
  el(id).addEventListener("change", () => {
    const checked = (el(id) as HTMLInputElement).checked;
    if (id === "terrain-slope" && checked) {
      (el("terrain-aspect") as HTMLInputElement).checked = false;
      terrainMode = "slope";
    } else if (id === "terrain-aspect" && checked) {
      (el("terrain-slope") as HTMLInputElement).checked = false;
      terrainMode = "aspect";
    } else if (id === "terrain-contours") contoursEnabled = checked;
    else
      terrainMode = (el("terrain-slope") as HTMLInputElement).checked
        ? "slope"
        : (el("terrain-aspect") as HTMLInputElement).checked
          ? "aspect"
          : null;
    updateTerrainMaterial();
  });
}
function showOsmGroup(group: string, show: boolean) {
  if(group==='surface'){
    if(!show||!overlaysEnabled()){surfaceRenderer?.setEnabled(false);return;}
    if(surfaceRenderer){surfaceRenderer.setEnabled(true);return;}
    if(viewer&&!surfaceRendererLoading){
      el('terrain-status').textContent='Przygotowywanie warstwy nawierzchni…';
      surfaceRendererLoading=import('./surfaceRenderer').then(({createSurfaceRenderer})=>{
        if(!viewer)return;
        surfaceRenderer=createSurfaceRenderer(viewer,text=>{el('terrain-status').textContent=text;},{manifest:surfaceDisplayManifest,dataPath:ACTIVE_REGION.dataPath});
        surfaceRenderer.setEnabled((el('osm-surface') as HTMLInputElement).checked&&overlaysEnabled());
      }).catch(()=>{el('terrain-status').textContent='Nie udało się wczytać nawierzchni. Wyłącz i włącz ją ponownie.';}).finally(()=>{surfaceRendererLoading=undefined;});
    }
    return;
  }
  if(group==='trails'&&isSwiss){
    if(swissTrailLayer&&viewer){viewer.imageryLayers.remove(swissTrailLayer,true);swissTrailLayer=undefined;}
    if(show&&overlaysEnabled()&&viewer){const provider=new Cesium.UrlTemplateImageryProvider({url:regionalAssets.swiss.tileUrl(regionalAssets.swiss.TRAIL_LAYER),tilingScheme:new Cesium.WebMercatorTilingScheme(),rectangle:Cesium.Rectangle.fromDegrees(...regionalAssets.swiss.SWISS_BOUNDS as [number,number,number,number]),maximumLevel:18,credit:'©swisstopo · FEDRO / Schweizer Wanderwege / SchweizMobil / Kantone'});swissTrailLayer=viewer.imageryLayers.addImageryProvider(provider);provider.errorEvent.addEventListener(()=>{el('terrain-status').textContent='Część szwajcarskich szlaków jest niedostępna.';});}
    viewer?.scene.requestRender();return;
  }
  if(group==='trails'){
    if(!show||!overlaysEnabled()){trailRenderer?.setEnabled(false);return;}
    if(trailRenderer){trailRenderer.setEnabled(true);return;}
    if(viewer&&!trailRendererLoading){
      el('terrain-status').textContent='Przygotowywanie warstwy szlaków…';
      trailRendererLoading=import('./trailRenderer').then(({createTrailRenderer})=>{
        if(!viewer)return;
        trailRenderer=createTrailRenderer(viewer,text=>{el('terrain-status').textContent=text;},{manifest:trailDisplayManifest,dataPath:ACTIVE_REGION.dataPath});
        trailRenderer.setColors(selectedTrailColors());
        trailRenderer.setEnabled((el('osm-trails') as HTMLInputElement).checked&&overlaysEnabled());
      }).catch(()=>{el('terrain-status').textContent='Nie udało się wczytać warstwy szlaków. Wyłącz i włącz ją ponownie.';}).finally(()=>{trailRendererLoading=undefined;});
    }
    return;
  }
  for (const entity of osmGroups[group])
    entity.show = show && overlaysEnabled();
}
const osmTags = ["surface", "trails", "viewpoints"] as const;
for (const group of osmTags) {
  el("osm-" + group).addEventListener("change", async () => {
    if (!viewer) return;
    const checked=(el("osm-"+group) as HTMLInputElement).checked;
    if(group==='trails'||group==='surface'){showOsmGroup(group,checked);return;}
    if(!checked){showOsmGroup(group,false);return;}
    if (!osmFetched) {
      await fetchOsmFeatures();
    }
    showOsmGroup(group, (el("osm-" + group) as HTMLInputElement).checked);
  });
}
let featureRequest: Promise<void> | undefined;
function fetchOsmFeatures() {
  if (!featureRequest) featureRequest=buildOsmFeatures().finally(()=>{featureRequest=undefined;});
  return featureRequest;
}
async function buildOsmFeatures() {
  if (osmFetched) return;
  osmFetched = true;
  const status = el("terrain-status");
  status.textContent = "Odczyt lokalnych punktów widokowych…";
  try {
    const response=await fetch(ACTIVE_REGION.dataPath+trailDisplayManifest.viewpoints.file);
    if(!response.ok)throw Error('Brak katalogu punktów widokowych');
    const data = await response.json();
    let batch=0;
    for (const original of data.elements || []) {
      if(++batch % 24===0) await new Promise(resolve=>setTimeout(resolve,0));
      const features =
        original.type === "relation"
          ? (original.members || [])
              .filter((m: any) => m.type === "way" && Array.isArray(m.geometry))
              .map((m: any) => ({
                ...m,
                type: "relation",
                tags: { ...original.tags, ...m.tags },
              }))
          : [original];
      for (const feature of features) {
        const tags = feature.tags || {};
        if (
          feature.type === "node" &&
          tags.tourism === "viewpoint" &&
          Number.isFinite(feature.lon) &&
          Number.isFinite(feature.lat)
        ) {
          const viewpoint = viewer.entities.add({
            name: tags.name || "Punkt widokowy (OSM)",
            position: Cesium.Cartesian3.fromDegrees(feature.lon, feature.lat),
            billboard: undefined,
            point: {
              pixelSize: 9,
              distanceDisplayCondition: new Cesium.DistanceDisplayCondition(
                0,
                12000,
              ),
              color: Cesium.Color.GOLD,
              outlineColor: Cesium.Color.BLACK,
              outlineWidth: 2,
              heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
            },
            label: {
              text: "👁 " + (tags.name || "Punkt widokowy"),
              font: MAP_LABEL_FONT,
              style: Cesium.LabelStyle.FILL_AND_OUTLINE,
              fillColor: Cesium.Color.WHITE,
              outlineColor: Cesium.Color.BLACK,
              outlineWidth: 2,
              distanceDisplayCondition: new Cesium.DistanceDisplayCondition(
                0,
                12000,
              ),
              pixelOffset: new Cesium.Cartesian2(0, -22),
              heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
              disableDepthTestDistance: Number.POSITIVE_INFINITY,
            },
            show: false,
          });
          osmGroups.viewpoints.push(viewpoint);
          registerObject({
            name: tags.name || "Punkt widokowy",
            category: "Punkt widokowy",
            lat: feature.lat,
            lon: feature.lon,
            elevation:
              tags.ele && Number.isFinite(Number(tags.ele))
                ? Number(tags.ele)
                : undefined,
            source: isSwiss?"swisstopo · lokalny katalog nazw":"OpenStreetMap · lokalny katalog",
            entity: viewpoint,
          });
        }
      }
    }
    showOsmGroup('viewpoints',(el('osm-viewpoints') as HTMLInputElement).checked);
    status.textContent = t("Lokalny OSM: {{0}} punktów widokowych. Szlaki i nawierzchnie wczytywane niezależnie.").replace("{{0}}",String(osmGroups.viewpoints.length));
  } catch (error) {
    osmFetched = false;
    status.textContent =
      "Nie odczytano punktów widokowych. Ponów ich przełącznikiem.";
  }
}
function setTerrainStatus(message:string,ready=false,retry=false){
  el("terrain-retry").hidden=!retry;
  el("terrain-health").textContent=message;
  el("terrain-connection-status").textContent=message;
  el("terrain-health").classList.toggle("limited",!ready);
}
async function activateTerrain(){
  if(!viewer || terrainRequest)return terrainRequest;
  terrainRequest=(async()=>{
    const token=Cesium.Ion.defaultAccessToken;
    (el("terrain-retry") as HTMLButtonElement).disabled=true;
    setTerrainStatus("Wczytywanie rzeźby terenu 3D…");
    const result=await loadTerrain({token,publicService:isSwiss,create:()=>isSwiss?Cesium.CesiumTerrainProvider.fromUrl(regionalAssets.swiss.TERRAIN_URL,{requestVertexNormals:true,credit:"©swisstopo · swissALTI3D / swissALTIRegio"}):Cesium.createWorldTerrainAsync({requestVertexNormals:true}),validate:async(provider:Cesium.TerrainProvider)=>{
      const samples=await Cesium.sampleTerrainMostDetailed(provider,[
        Cesium.Cartographic.fromDegrees(ACTIVE_REGION.id==='swiss-engadin'?9.835:isSwiss?8.035:15.7397073,ACTIVE_REGION.id==='swiss-engadin'?46.489:isSwiss?46.624:50.7363626),
        Cesium.Cartographic.fromDegrees(ACTIVE_REGION.id==='swiss-engadin'?9.795:isSwiss?7.947:15.3038222,ACTIVE_REGION.id==='swiss-engadin'?46.459:isSwiss?46.578:50.8910033),
      ]);
      if(!samples.every(p=>Number.isFinite(p.height)&&p.height>(isSwiss?100:600)&&p.height<(isSwiss?5000:2000)))throw Error("Brak wysokości terenu dla regionu");
    }});
    if(result.state!=="ready"){
      // A retry failure must not discard a previously working terrain provider.
      setTerrainStatus(result.message,terrainReady,true);
      el("message").textContent=result.message+(result.state==="missing"?" Właściciel strony musi skonfigurować usługę terenu.":" Mapa pozostaje dostępna.");
      (el("terrain-retry") as HTMLButtonElement).disabled=!isSwiss&&!token;
      return;
    }
    terrainErrorRemove?.();
    viewer.terrainProvider=result.provider;
    terrainReady=true;
    const globe=viewer.scene.globe;
    globe.enableLighting=!isSwiss;globe.dynamicAtmosphereLighting=false;
    applyMapDetail();
    const local=Cesium.Transforms.eastNorthUpToFixedFrame(Cesium.Cartesian3.fromDegrees(15.45,50.8));
    const direction=Cesium.Matrix4.multiplyByPointAsVector(local,new Cesium.Cartesian3(-.4,.5,-.8),new Cesium.Cartesian3());
    Cesium.Cartesian3.normalize(direction,direction);
    viewer.scene.light=new Cesium.DirectionalLight({direction,intensity:1.4});
    // Keep real elevations, including model and route heights.
    viewer.scene.verticalExaggeration=1;
    for(const id of ["terrain-slope","terrain-aspect","terrain-contours"]){
      const control=el(id) as HTMLInputElement;control.disabled=false;control.closest("label")!.removeAttribute("title");
    }
    setTerrainStatus(result.message,true);
    el("message").textContent="Teren 3D aktywny. Przybliż mapę, aby zobaczyć szczegóły zboczy.";
    terrainErrorRemove=result.provider.errorEvent?.addEventListener(()=>{
      setTerrainStatus("Nie pobrano części terenu 3D. Sprawdź połączenie i ponów próbę.",true,true);
    });
    applyModelPlacement();refreshPlaces();planner.terrainChanged();clearCameraSmoothing();
    viewer.scene.requestRender();
  })().finally(()=>{terrainRequest=undefined;(el("terrain-retry") as HTMLButtonElement).disabled=!isSwiss&&!Cesium.Ion.defaultAccessToken;});
  return terrainRequest;
}
async function ensureTerrain(){
 if(!viewer||terrainReady)return;
 await activateTerrain();
 if(terrainReady)app.dataset.terrainReadyMs=String(Math.round(performance.now()));
}
el("terrain-retry").onclick=()=>void activateTerrain();
async function start() {
  try {
    const assets=await loadRegionAssets(ACTIVE_REGION.id);regionalAssets=assets;
    void loadPlanningSearch();
    trailDisplayManifest=assets.trail;surfaceDisplayManifest=assets.surface;orientationPlaces=assets.orientation;
    if(ACTIVE_REGION.id!==DEFAULT_REGION_ID)places.length=0;
    const terrain = new Cesium.EllipsoidTerrainProvider();
    terrainReady = false;
    viewer = new Cesium.Viewer("map", {
      terrainProvider: terrain,
      requestRenderMode:true,
      maximumRenderTimeChange:Infinity,
      sceneMode: Cesium.SceneMode.SCENE3D,
      baseLayerPicker: false,
      animation: false,
      timeline: false,
      fullscreenButton: false,
      geocoder: false,
      homeButton: false,
      sceneModePicker: false,
      navigationHelpButton: false,
      infoBox: false,
      selectionIndicator: false,
      baseLayer: false,
    });
    // Stars wait until start-up is done (deferredSkyBox.mjs); sun, moon and atmosphere are unchanged.
    const stars=deferSkyBox(viewer.scene);
    const removeStarsWatch=viewer.camera.changed.addEventListener(()=>{if(stars.restoreAbove(viewer.camera.positionCartographic.height))removeStarsWatch();});
    crispLabels=installCrispMapLabels(viewer,(entity,event)=>{
      const rect=viewer.canvas.getBoundingClientRect();
      if(event.detail!==0&&planner.handleClick(new Cesium.Cartesian2(event.clientX-rect.left,event.clientY-rect.top)))return;
      const found=objectInfo.get(entity);if(found)openObject(found);
    });
    window.addEventListener("pagehide",event=>{if(!event.persisted)crispLabels?.dispose();},{once:true});
    const imageryStatus=document.createElement("p");imageryStatus.id="imagery-status";imageryStatus.className="poi-note";imageryStatus.setAttribute("role","status");document.querySelector(".layer-controls")!.append(imageryStatus);
    osmLayer=new Cesium.ImageryLayer(new Cesium.OpenStreetMapImageryProvider({url:"https://tile.openstreetmap.org/"}));
    viewer.imageryLayers.add(osmLayer);osmLayer.show=(el("layer") as HTMLSelectElement).value==="map";
    if(MAPY_KEY){
      const tiles:{url:string;tileSize:number;maximumLevel:number}=mapyTiles("outdoor",MAPY_KEY,{dpr:window.devicePixelRatio});
      const provider=new Cesium.UrlTemplateImageryProvider({url:tiles.url,tilingScheme:new Cesium.WebMercatorTilingScheme(),tileWidth:tiles.tileSize,tileHeight:tiles.tileSize,maximumLevel:tiles.maximumLevel});
      mapyLayer=new Cesium.ImageryLayer(provider);viewer.imageryLayers.add(mapyLayer);
      provider.errorEvent.addEventListener((error:Cesium.TileProviderError)=>{
        const code=(error.error as {statusCode?:number}|undefined)?.statusCode;
        if(!mapyUnavailable(code))return;
        error.retry=false;
        // Key refused or credits used up: keep a working map with our own trail layer.
        if(mapyLayer){viewer.imageryLayers.remove(mapyLayer,true);mapyLayer=undefined;}
        const select=el("layer") as HTMLSelectElement;select.querySelector('option[value="outdoor"]')?.remove();
        (el("osm-trails") as HTMLInputElement).checked=true;
        imageryStatus.textContent="Mapa turystyczna Mapy.com jest teraz niedostępna. Wyświetlamy mapę OSM ze szlakami.";
        select.value="map";select.dispatchEvent(new Event("change"));
      });
    }
    imageryStatus.textContent="Przygotowywanie zdjęć Cesium World Imagery…";
    if(isSwiss)imageryStatus.textContent="Przygotowywanie zdjęć SWISSIMAGE…";
    const useOsm=()=>{const select=el("layer") as HTMLSelectElement;select.value="map";select.dispatchEvent(new Event("change"));};
    // Loading imagery must not delay the map, planner or independent terrain startup.
    // Satellite imagery is fetched only when a satellite or hybrid view is chosen.
    let satelliteRequest:Promise<unknown>|undefined;
    const aerialTiles:{url:string;tileSize:number;maximumLevel:number}|undefined=MAPY_KEY?mapyTiles("aerial",MAPY_KEY):undefined;
    loadSatellite=()=>satelliteRequest??=withTimeout(()=>isSwiss?Promise.resolve(new Cesium.UrlTemplateImageryProvider({url:regionalAssets.swiss.tileUrl(regionalAssets.swiss.IMAGE_LAYER),tilingScheme:new Cesium.WebMercatorTilingScheme(),rectangle:Cesium.Rectangle.fromDegrees(...regionalAssets.swiss.SWISS_BOUNDS as [number,number,number,number]),maximumLevel:20,credit:"©swisstopo · SWISSIMAGE"})):aerialTiles?Promise.resolve(new Cesium.UrlTemplateImageryProvider({url:aerialTiles.url,tilingScheme:new Cesium.WebMercatorTilingScheme(),tileWidth:aerialTiles.tileSize,tileHeight:aerialTiles.tileSize,maximumLevel:aerialTiles.maximumLevel})):Cesium.createWorldImageryAsync({style:Cesium.IonWorldImageryStyle.AERIAL}),10000).then(provider=>{
      satelliteLayer=new Cesium.ImageryLayer(provider);viewer.imageryLayers.add(satelliteLayer,0);
      applyBaseLayers();
      imageryStatus.textContent=isSwiss?"SWISSIMAGE · teren 3D: swisstopo":MAPY_KEY?"Zdjęcia Mapy.com · teren 3D: Cesium World Terrain":"Cesium World Imagery · teren 3D: Cesium World Terrain";
      provider.errorEvent.addEventListener((error:Cesium.TileProviderError)=>{error.retry=false;imageryStatus.textContent="Nie pobrano części zdjęć Cesium. Sprawdź połączenie lub wybierz OSM.";const code=(error.error as {statusCode?:number}|undefined)?.statusCode;if(isSwiss)imageryStatus.textContent="Część zdjęć SWISSIMAGE jest niedostępna.";if(code===401||code===403)useOsm();});
    }).catch(()=>{imageryStatus.textContent="Zdjęcia Cesium są niedostępne. Wyświetlamy OSM; sprawdź dostęp do World Imagery na koncie Cesium ion.";if(isSwiss)imageryStatus.textContent="Zdjęcia SWISSIMAGE niedostępne. Wyświetlamy OSM.";useOsm();});
    const startBase=currentBase();
    if(startBase==="map")imageryStatus.textContent=isSwiss?"Mapa OSM · teren 3D: swisstopo":"Mapa OSM · teren 3D: Cesium World Terrain";
    if(startBase==="outdoor")imageryStatus.textContent=isSwiss?"Mapa turystyczna Mapy.com · teren 3D: swisstopo":"Mapa turystyczna Mapy.com · teren 3D: Cesium World Terrain";
    const imageryStartup=startBase==="map"||startBase==="outdoor"?Promise.resolve():loadSatellite();
    applyBaseLayers();
    // Retina-aware rendering with bounded supersampling; never reduce below CSS resolution.
    viewer.useBrowserRecommendedResolution=false;
    const updateResolution=()=>{
      const desktop=matchMedia('(pointer:fine) and (min-width:701px)').matches;
      const {scale}=mapResolution(viewer.canvas.clientWidth,viewer.canvas.clientHeight,window.devicePixelRatio,desktop?DESKTOP_PIXEL_BUDGET:MAP_PIXEL_BUDGET);
      viewer.resolutionScale=scale;viewer.scene.requestRender();
    };
    let densityQuery:MediaQueryList;
    const densityChanged=()=>{updateResolution();watchDensity();};
    const watchDensity=()=>{densityQuery?.removeEventListener('change',densityChanged);densityQuery=matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);densityQuery.addEventListener('change',densityChanged,{once:true});};
    updateResolution();watchDensity();
    const resolutionObserver=new ResizeObserver(updateResolution);resolutionObserver.observe(viewer.canvas);
    window.addEventListener('resize',updateResolution);
    window.addEventListener('pagehide',()=>{resolutionObserver.disconnect();densityQuery.removeEventListener('change',densityChanged);window.removeEventListener('resize',updateResolution);},{once:true});
    viewer.scene.globe.preloadSiblings=false;
    // Coarser parent tiles (whole countries) are only a fallback while zooming out. At
    // start they queued behind the visible tiles and held the reveal by seconds: load
    // them only once the map is shown.
    viewer.scene.globe.preloadAncestors=false;
    // Keep the 3D button honest when the map is tilted or flattened by hand. Only a
    // gesture on the map counts; programmatic framing never changes the chosen mode.
    viewer.camera.moveEnd.addEventListener(()=>{
      if(!tiltGesture)return;tiltGesture=false;
      if(workspaceMode==="playback"&&!freeCamera)return;
      const tilted=Cesium.Math.toDegrees(viewer.camera.pitch)>-75;
      if(tilted!==mapTilted){mapTilted=tilted;refreshTiltButtons();if(tilted)void ensureTerrain();}
    });
    refreshTiltButtons();
    const ctrl = viewer.scene.screenSpaceCameraController;
    ctrl.enableRotate = true;
    ctrl.enableTilt = true;
    ctrl.enableZoom = true;
    ctrl.enableLook = true;
    ctrl.enableInputs = true;
    const cameraMobile=matchMedia('(max-width:700px), (pointer:coarse)'),cameraReduced=matchMedia('(prefers-reduced-motion:reduce)');
    const tuneControls=()=>tuneCameraControls(ctrl,{mobile:cameraMobile.matches,reducedMotion:cameraReduced.matches});
    tuneControls();cameraMobile.addEventListener('change',tuneControls);cameraReduced.addEventListener('change',tuneControls);
    window.addEventListener('pagehide',()=>{cameraMobile.removeEventListener('change',tuneControls);cameraReduced.removeEventListener('change',tuneControls);},{once:true});
    // Przeciągnięcie, drugi palec lub kółko przełącza na kamerę ręczną, aby animacja
    // nie resetowała kąta. Samo kliknięcie w mapę nie odłącza kamery od turysty.
    const canvas = viewer.scene.canvas;
    const unbindMapTouch=bindMapTouchLifecycle(canvas,{requestRender:()=>viewer.scene.requestRender()});
    window.addEventListener('pagehide',unbindMapTouch,{once:true});
    const cameraGesture=createCameraRelease({release:()=>{tiltGesture=true;if(!freeCamera)releaseCamera();else document.dispatchEvent(new Event("atlas:camera-moved"));}});
    canvas.addEventListener("pointerdown",event=>cameraGesture.down(event),{passive:true});
    canvas.addEventListener("pointermove",event=>cameraGesture.move(event),{passive:true});
    for(const type of ["pointerup","pointercancel"])canvas.addEventListener(type,event=>cameraGesture.up(event as PointerEvent),{passive:true});
    canvas.addEventListener("wheel",()=>cameraGesture.wheel(),{passive:true});
    viewer.scene.globe.depthTestAgainstTerrain = true;
    // A ground-clamped line follows the actual Cesium DEM; GPX elevation values
    // are not used to place the polyline, since GPS and terrain heights can differ.
    drawRoute();
    startMarker = viewer.entities.add({
      name: "Start",
      show:workspaceMode==="playback" && activeRoute!==null,
      label:{text:"A",font:MAP_LABEL_FONT,fillColor:Cesium.Color.WHITE,
        showBackground:true,backgroundColor:Cesium.Color.fromCssColorString('#10241fee'),
        backgroundPadding:new Cesium.Cartesian2(7,5),pixelOffset:new Cesium.Cartesian2(-24,-26),
        heightReference:Cesium.HeightReference.CLAMP_TO_GROUND,disableDepthTestDistance:Infinity},
      position: Cesium.Cartesian3.fromDegrees((pts[0]||route[0])[0], (pts[0]||route[0])[1]),
      point: {
        pixelSize: 14,
        color: Cesium.Color.LIME,
        outlineColor: Cesium.Color.WHITE,
        outlineWidth: 3,
        heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
      },
    });
    const finish = pts.at(-1)||route.at(-1)!;
    finishMarker = viewer.entities.add({
      name: "Meta",
      show:workspaceMode==="playback" && activeRoute!==null,
      label:{text:"B",font:MAP_LABEL_FONT,fillColor:Cesium.Color.WHITE,
        showBackground:true,backgroundColor:Cesium.Color.fromCssColorString('#10241fee'),
        backgroundPadding:new Cesium.Cartesian2(7,5),pixelOffset:new Cesium.Cartesian2(24,-26),
        heightReference:Cesium.HeightReference.CLAMP_TO_GROUND,disableDepthTestDistance:Infinity},
      position: Cesium.Cartesian3.fromDegrees(finish[0], finish[1]),
      point: {
        pixelSize: 14,
        color: Cesium.Color.ORANGERED,
        outlineColor: Cesium.Color.WHITE,
        outlineWidth: 3,
        heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
      },
    });
    showOpeningView();
    addOrientationTowns();
    addPlaces();
    const loadCatalog=()=>{app.dataset.catalogStartMs=String(Math.round(performance.now()));void Promise.allSettled([loadOsmPoiLabels(),loadExtendedPoi()]).then(()=>{
      if(isSwiss)el("osm-poi-status").textContent="swisstopo · lokalny katalog nazw";
      searchCatalogReady=true;app.dataset.catalogReadyMs=String(Math.round(performance.now()));
      if(stars.restore())removeStarsWatch();
      document.dispatchEvent(new Event('atlas:places-ready'));
    });};
    el("terrain-status").textContent="Szlaki i punkty widokowe wczytujemy po włączeniu warstwy.";
    walker = viewer.entities.add({
      name: "Turysta",
      show:workspaceMode==="playback" && activeRoute!==null,
      position: Cesium.Cartesian3.fromDegrees((pts[0]||route[0])[0], (pts[0]||route[0])[1]),
      point: {
        pixelSize: 22,
        color: Cesium.Color.WHITE,
        outlineColor: Cesium.Color.fromCssColorString(PLAYBACK_INK.outline),
        outlineWidth: 5,
        heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
      },
    });
    // Initially display the full route. Playback switches to the following camera.
    mode = "overview";
    for (const n of ["drone", "hiker", "overview"])
      el(n).classList.toggle("active", n === "overview");
    if(workspaceMode==="playback" && activeRoute!=="demo")showOverview(1.2);
    refreshCameraButtons();
    for (const id of ["terrain-slope", "terrain-aspect", "terrain-contours"]) {
      const control = el(id) as HTMLInputElement;
      control.disabled = !terrainReady;
      if (!terrainReady)
        control.closest("label")!.title = "Wymaga terenu 3D Cesium";
    }
    el("message").textContent = "Mapa gotowa. Przygotowywanie terenu 3D…";
    update();
    // The panel is usable immediately; reveal the map after its first settled frame.
    const startup=createMapStartup({now:()=>performance.now()});
    let resourcesSettled=false;
    // The map opens flat, seen from above, where 3D relief adds nothing to the first
    // picture: reveal it as soon as the map tiles are in and fetch the terrain right after.
    const flatStart=!mapTilted&&workspaceMode!=="playback";
    void Promise.allSettled([imageryStartup,flatStart?Promise.resolve():ensureTerrain()]).then(()=>{resourcesSettled=true;});
    if(flatStart)setTerrainStatus(t("Teren 3D wczytamy po wybraniu widoku 3D."));
    const startupPulse=createStartupRenderPulse({requestRender:()=>viewer.scene.requestRender()});
    const removeStartup=viewer.scene.postRender.addEventListener(()=>{
      if(!openingRoute.canReveal()||!startup.update({resourcesSettled,tilesLoaded:viewer.scene.globe.tilesLoaded})){startupPulse.schedule();return;}
      startupPulse.dispose();
      refreshPlaces();
      el("map").classList.remove("map-preparing");
      el("map-loading").hidden=true;
      app.dataset.mapReadyMs=String(Math.round(performance.now()));
      viewer.scene.globe.preloadAncestors=true;
      if((el("osm-trails") as HTMLInputElement).checked)showOsmGroup("trails",true);
      setTimeout(()=>{if('requestIdleCallback' in window)window.requestIdleCallback(loadCatalog,{timeout:1200});else loadCatalog();},250);
      removeStartup();
    });
    const removeWeatherPaint=viewer.scene.postRender.addEventListener(()=>{
      removeWeatherPaint();
      if(!isSwiss)setTimeout(()=>{void import("./weatherPanel").then(({installWeatherPanel})=>installWeatherPanel()).catch(()=>{});},1500);
    });
  } catch (err) {
    el("map").classList.remove("map-preparing");
    el("map-loading").textContent="Mapa nie została wczytana. Spróbuj odświeżyć stronę.";
    console.error("Uruchomienie mapy:", err);
    el("message").textContent =
      "Nie udało się uruchomić mapy. Sprawdź internet i obsługę WebGL w przeglądarce.";
    el("terrain-health").textContent = "Mapa niedostępna";
    el("terrain-health").classList.add("limited");
  }
}
const cameraReturn=document.createElement("button");
cameraReturn.type="button";cameraReturn.id="camera-return";cameraReturn.className="camera-return";cameraReturn.hidden=true;
cameraReturn.innerHTML='<span>Wolna kamera</span><strong>Wróć do turysty</strong>';
cameraReturn.onclick=()=>{cameraReturn.hidden=true;el("follow").click();};
el("map").after(cameraReturn);
function refreshCameraReturn(){
  cameraReturn.hidden=!cameraReturnVisible({freeCamera,workspaceMode,activeRoute,playing});
}
function refreshCameraButtons() {
  refreshCameraReturn();
  for (const m of ["drone", "hiker", "overview"])
    el(m).classList.toggle("active", !freeCamera && mode === m);
  el("freecam").classList.toggle("active", freeCamera);
  el("follow").classList.toggle("active", !freeCamera && mode !== "overview");
}
el("panel-toggle").onclick = () => {
  const hidden = document
    .querySelector(".panel")!
    .classList.toggle("collapsed");
  el("panel-toggle").textContent = hidden ? "Pokaż panel" : "Ukryj panel";
  el("panel-toggle").setAttribute("aria-expanded", String(!hidden));
};
(el("layer") as HTMLSelectElement).onchange = () => {
  applyBaseLayers();
  if (viewer) {
    refreshPlaces();
    for (const group of osmTags)
      showOsmGroup(group, (el("osm-" + group) as HTMLInputElement).checked);
  }
};
el("freecam").onclick = () => {
  if (!viewer) return;
  releaseCamera();
  el("message").textContent =
    "Kamera ręczna: lewy przycisk myszy — obrót, środkowy / Ctrl + przeciąganie — nachylenie, kółko — zoom.";
};
el("follow").onclick=()=>beginTrackingPreview(mode==='hiker'?'hiker':'drone',playing);
el("play").onclick = () => {
  if (!viewer || !activeRoute) return;
  if(previewLaunch.pending){viewer.camera.cancelFlight();previewLaunch.cancel();playing=false;el('play').textContent='▶ Odtwórz';return;}
  if(fraction>=1){fraction=0;clearCameraSmoothing();}
  if(!playing&&mode==='overview'&&!freeCamera){beginTrackingPreview('drone',true);return;}
  viewer.camera.cancelFlight();
  refreshCameraButtons();
  if (fraction >= 1) {
    fraction = 0;
    clearCameraSmoothing();
  }
  playing = !playing;
  schedulePlayback();
  el("play").textContent = playing ? "Ⅱ Pauza" : "▶ Odtwórz";
};
el("reset").onclick = () => {
  if (viewer) viewer.camera.cancelFlight();
  playing = false;
  fraction = 0;
  clearCameraSmoothing();
  el("play").textContent = "▶ Odtwórz";
  update();
  if (mode === "overview" && viewer) showOverview(0.8);
};
(el("profile") as HTMLCanvasElement).addEventListener("pointerdown", (e) => {
  if (viewer) viewer.camera.cancelFlight();
  if(!activeRoute)return;
  const canvas = el("profile") as HTMLCanvasElement;
  const r = canvas.getBoundingClientRect();
  fraction = Math.max(
    0,
    Math.min(1, (e.clientX - r.left - 8) / Math.max(1, r.width - 16)),
  );
  playing = false;
  el("play").textContent = "▶ Odtwórz";
  clearCameraSmoothing();
  if (mode === "overview") {
    mode = "drone";
    for (const n of ["drone", "hiker", "overview"])
      el(n).classList.toggle("active", n === "drone");
  }
  freeCamera = false;
  refreshCameraButtons();
  update();
  el("message").textContent =
    "Przeniesiono do wybranego miejsca na profilu wysokości.";
});
(el("seek") as HTMLInputElement).oninput = (e) => {
  if (viewer) viewer.camera.cancelFlight();
  fraction = Number((e.target as HTMLInputElement).value) / 1000;
  clearCameraSmoothing();
  playing = false;
  el("play").textContent = "▶ Odtwórz";
  update();
};
for (const m of ["drone", "hiker", "overview"] as const) {
  el(m).onclick = () => {
    if (!viewer) return;
    if (m === "overview") {
      selectOverviewCamera();
      return;
    }
    if(mode==='overview'||freeCamera){beginTrackingPreview(m,playing);return;}
    viewer.camera.cancelFlight();
    if(mode===m&&!freeCamera){refreshCameraButtons();return;}
    const blend=cinematic&&!freeCamera&&cameraPitch!==undefined&&cameraRange!==undefined
      &&!matchMedia('(prefers-reduced-motion:reduce)').matches
      ? createCameraViewBlend(cameraPitch,cameraRange,cameraTargetHeight) : undefined;
    mode = m;
    for (const n of ["drone", "hiker", "overview"])
      el(n).classList.toggle("active", n === m);
    freeCamera = false;
    if(blend)cameraViewBlend=blend;else clearCameraSmoothing();
    refreshCameraButtons();
    update();schedulePlayback();
  };
}
let lastUi = 0;
let playbackFrame:number|undefined;
function schedulePlayback(){
  if((!playing&&!cameraViewBlend)||playbackFrame!==undefined)return;
  last=performance.now();playbackFrame=requestAnimationFrame(frame);
}
function frame(now: number) {
  playbackFrame=undefined;
  const dt = Math.min(0.1, (now - last) / 1000 || 0);
  last = now;
  if (playing && activeRoute) {
    fraction = Math.min(
      1,
      fraction + (dt * playbackSpeed) / BASE_DURATION_SECONDS,
    );
    if (fraction >= 1) {
      playing = false;
      el("play").textContent = "▶ Odtwórz";
      refreshCameraReturn();
    }
    if (now - lastUi > 100 || !playing) {
      update();
      lastUi = now;
    }
    if (walker) {
      const p = sample(fraction);
      setEntityPosition(walker,Cesium.Cartesian3.fromDegrees(p[0], p[1]));
    }
    if (!freeCamera && mode !== "overview") focusOnWalker(dt);
    viewer?.scene.requestRender();
  }
  if(!playing&&activeRoute&&cameraViewBlend){focusOnWalker(dt);viewer?.scene.requestRender();}
  if((playing||cameraViewBlend)&&activeRoute)playbackFrame=requestAnimationFrame(frame);
}
window.addEventListener("resize", ()=>{playbackViewportCache=undefined;profile();if(viewer){refreshPlaces();if(activeRoute&&!freeCamera&&!previewLaunch.pending){if(mode==="overview")showOverview(0);else focusOnWalker();viewer.scene.requestRender();}}});
profile();
updateRemaining();
function beginTrackingPreview(targetMode:"drone"|"hiker",resume:boolean){
  if(!viewer||!activeRoute)return;
  document.dispatchEvent(new Event("atlas:camera-moved"));
  viewer.camera.cancelFlight();
  const ticket=previewLaunch.begin(),launchPoints=pts,p=sample(fraction),hiker=targetMode==='hiker';
  playing=false;freeCamera=false;mode='overview';clearCameraSmoothing();
  viewer.camera.lookAtTransform(Cesium.Matrix4.IDENTITY);
  const ahead=sample(Math.min(1,fraction+cameraLookAhead(targetMode,resume?total*playbackSpeed/BASE_DURATION_SECONDS:0)/Math.max(1,total)));
  const heading=Math.atan2((ahead[0]-p[0])*Math.cos(p[1]*rad),ahead[1]-p[1]);
  const terrainHeight=viewer.scene.globe.getHeight(Cesium.Cartographic.fromDegrees(p[0],p[1]));
  const waiting=terrainReady&&(!routeElevationAvailable||!routeHeightsEllipsoidal)&&terrainHeight===undefined;
  const ground=terrainReady?(terrainHeight??(routeElevationAvailable?p[2]+(p[3]||0):0)):0;
  const camera=trackingFlight([p[0],p[1],ground+(hiker?2.3:35)],heading,Cesium.Math.toRadians(waiting?-45:hiker?-8:-32),waiting?8000:hiker?32:430,playbackScreen(),(viewer.camera.frustum as Cesium.PerspectiveFrustum).fovy??Math.PI/3);
  el('play').textContent='Ⅱ Pauza';el('message').textContent='Przejście do punktu na trasie…';
  viewer.camera.flyToBoundingSphere(camera.sphere,{duration:cinematic&&!matchMedia('(prefers-reduced-motion:reduce)').matches ? .85 : 0,offset:camera.offset,
    complete:()=>{if(!previewLaunch.finish(ticket)||pts!==launchPoints||freeCamera)return;el('message').textContent='';mode=targetMode;playing=resume;clearCameraSmoothing();refreshCameraButtons();update();schedulePlayback();el('play').textContent=playing?'Ⅱ Pauza':'▶ Odtwórz';},
    cancel:()=>{previewLaunch.cancel(ticket);el('message').textContent='';el('play').textContent='▶ Odtwórz';}});
}
function selectPlaybackRoute(points: Pt[], elevation: boolean, source: "gpx"|"plan", name: string, summary: string, autoplay: boolean) {
  routeHeightsEllipsoidal=!(isSwiss&&source==="plan");
  activeRoute=source;pts=points;routeElevationAvailable=elevation;
  playbackRestrictionsMount.hidden=isSwiss||source!=="gpx";playbackRestrictions?.update();if(source==="gpx")void playbackRestrictions?.refresh();
  playbackSave.setDraft(source==="plan"?planner.savedDraft():createGpxPreviewDraft(points,elevation,name,summary));
  playing=false;fraction=0;mode="overview";freeCamera=false;
  if(viewer){viewer.camera.cancelFlight();viewer.camera.lookAtTransform(Cesium.Matrix4.IDENTITY);}
  el("route-name").setAttribute("translate","no");el("route-name").textContent=name;el("route-kind").textContent=source==="plan"?"TWÓJ PLAN Z MAPY":"TWOJA TRASA GPX";
  el("route-summary").textContent=summary;
  (el("showslope") as HTMLInputElement).disabled=!elevation;
  (el("showslope") as HTMLInputElement).checked=false;
  for(const id of ["play","reset","drone","hiker","overview","follow","seek"]) (el(id) as HTMLButtonElement).disabled=false;
  recomputeDistances();clearCameraSmoothing();
  atlasUi?.setMode("playback");
  if(viewer){
    drawRoute();
    if(startMarker)setEntityPosition(startMarker,Cesium.Cartesian3.fromDegrees(pts[0][0],pts[0][1]));
    const end=pts.at(-1)!;
    if(finishMarker)setEntityPosition(finishMarker,Cesium.Cartesian3.fromDegrees(end[0],end[1]));
    if(!autoplay)showOverview(1);
    if(autoplay)beginTrackingPreview('drone',true);
    schedulePlayback();
  }
  el("play").textContent=playing||previewLaunch.pending?"Ⅱ Pauza":"▶ Odtwórz";
  refreshCameraButtons();update();
  el("message").textContent=source==="plan"?"Odtwarzasz plan wybrany na mapie.":"Wybrano wgrany GPX.";
}
el("gpx-choose").onclick=()=> (el("gpxfile") as HTMLInputElement).click();
el("use-gpx").onclick=()=>{if(importedGpx)selectPlaybackRoute(importedGpx.points,importedGpx.elevation,"gpx",importedGpx.name,importedGpx.summary,true);};
el("use-plan").onclick=()=>{if(!planner.play()){atlasUi.setMode("plan");el("plan-status").textContent="Wybierz start i cel, a potem odtwórz plan.";}};
el("remove-gpx").onclick=()=>{
  ++importRevision;importedGpx=undefined;(el("gpxfile") as HTMLInputElement).value="";
  el("gpx-filename").removeAttribute("translate");el("gpx-filename").textContent="Nie wybrano pliku";
  (el("use-gpx") as HTMLButtonElement).disabled=true;(el("remove-gpx") as HTMLButtonElement).disabled=true;
  if(activeRoute==="gpx"){
    playbackRestrictionsMount.hidden=true;
    playbackSave.setDraft(undefined);
    playing=false;fraction=0;activeRoute=null;routeElevationAvailable=false;pts=[];distances=[];total=0;
    if(viewer){viewer.camera.cancelFlight();releaseCamera();drawRoute();for(const entity of [startMarker,finishMarker,walker])if(entity)entity.show=false;}
    el("route-name").removeAttribute("translate");el("route-name").textContent="Wybierz trasę";el("route-kind").textContent="BRAK AKTYWNEJ TRASY";
    el("route-summary").textContent="Wczytaj GPX lub odtwórz własny plan z mapy.";el("play").textContent="▶ Odtwórz";
    for(const id of ["play","reset","drone","hiker","overview","follow","seek","showslope"]) (el(id) as HTMLButtonElement).disabled=true;
    update();
  }
  el("message").textContent="Usunięto wgrany GPX. Plan z mapy pozostaje dostępny.";
};
function setEntityPosition(entity:Cesium.Entity,position:Cesium.Cartesian3){
 if(entity.position instanceof Cesium.ConstantPositionProperty)entity.position.setValue(position);
 else entity.position=new Cesium.ConstantPositionProperty(position);
}
function setGraphicVisibility(graphic:Cesium.LabelGraphics|Cesium.PointGraphics,visible:boolean){
 if(graphic.show instanceof Cesium.ConstantProperty)graphic.show.setValue(visible);
 else graphic.show=new Cesium.ConstantProperty(visible);
}
let activeExpedition:{dispose:()=>void}|undefined;
let expeditionRequest=0;
async function openSavedExpedition(record:any){
 if(record.kind!=='gpx'&&(record.regionId??DEFAULT_REGION_ID)!==ACTIVE_REGION.id){
  location.assign(regionUrl(record.regionId??DEFAULT_REGION_ID)+'&expedition='+encodeURIComponent(record.id));return false;
 }
 const ticket=++expeditionRequest;
 if(activeExpedition){activeExpedition.dispose();activeExpedition=undefined;}
 const route=record.kind==='gpx'?{points:record.track.points,hasElevation:record.track.hasElevation}:await planner.prepareExpeditionTrip(record.points,record.routingOptions?.swissCategory);
 const [{installExpedition},{expeditionMap}]=await Promise.all([import('./expeditionUi'),import('./expeditionMap')]);
 if(ticket!==expeditionRequest)return false;
 if(!viewer)throw Error('Mapa nie jest jeszcze gotowa.');
 const previousMode=workspaceMode as "plan"|"discover"|"playback";playing=false;planner.stopPicking();atlasUi.setMode('discover');
 const map=expeditionMap(viewer,route.points);
 document.body.dataset.expedition='true';
 try{
 const ui=installExpedition({route,name:record.name,pace:record.schedule?.pace||'normal',waypoints:record.kind==='gpx'?undefined:record.points,position:map.position,fit:map.fit,locate:map.locate,close:()=>{
  activeExpedition?.dispose();activeExpedition=undefined;atlasUi.setMode(previousMode);
 }});
 activeExpedition={dispose(){ui.dispose();map.dispose();delete document.body.dataset.expedition;}};
 map.fit();return true;
 }catch(error){map.dispose();delete document.body.dataset.expedition;atlasUi.setMode(previousMode);throw error;}
}
let atlasUi: ReturnType<typeof initAtlasUi>;
const planner = createPlanner({
  pitch:()=>Cesium.Math.toRadians(mapTilted?-60:FLAT_PITCH),
  places:()=>[...planningSearch,...new Set(objectInfo.values())].map(({name,lat,lon,category,mountainHut}:{name:string;lat:number;lon:number;category:string;mountainHut?:boolean})=>({name,lat,lon,category,mountainHut})),
  expedition:openSavedExpedition,
  openGpx:(record:any)=>{
    const points=record.track.points.map((p:number[])=>[...p]) as Pt[];
    ++importRevision;
    importedGpx={points,elevation:record.track.hasElevation,name:record.name,summary:record.track.summary};
    (el('gpxfile') as HTMLInputElement).value='';
    el('gpx-filename').setAttribute('translate','no');el('gpx-filename').textContent=record.name+' · zapisany GPX';
    for(const id of ['use-gpx','remove-gpx'])(el(id) as HTMLButtonElement).disabled=false;
    selectPlaybackRoute(points,importedGpx.elevation,'gpx',record.name,importedGpx.summary,false);
  },
  changed:()=>document.dispatchEvent(new Event("atlas:plan-changed")),
  searchReady:()=>searchCatalogReady,
  search:(query,near)=>searchPlaces([...planningSearch,...new Set(objectInfo.values())],query,6,{near}).map((info:ObjectInfo)=>({name:info.name,point:[info.lon,info.lat],detail:describePlace(info,orientationPlaces,t)})),
  viewer: () => viewer,
  fitSpace:()=>atlasUi?.fitSpace(),
  terrain: () => terrainReady,
  pause: () => {
    playing = false;
    el("play").textContent = "▶ Odtwórz";
    if (viewer) releaseCamera();
  },
  activate: (points, hasElevation) => selectPlaybackRoute(points as Pt[], hasElevation, "plan", "Zaplanowana trasa", hasElevation ? "Wysokości przybliżone z modelu terenu" : "Plan po lokalnej sieci OSM · bez danych wysokości", true),
});
if(isSwiss){
 document.querySelector(".credit")!.innerHTML='<span id="base-credit"></span> · ©swisstopo · SWISSIMAGE / Terrain 3D · GLAMOS SGI2023 · <a href="/data/swiss-pilot/sources.txt" target="_blank" rel="noopener">Źródła i warunki</a> · wymagany internet';refreshBaseCredit();
}
for (const [id, role] of [
  ["poi-plan-start", "start"],
  ["poi-plan-via", "append"],
  ["poi-plan-end", "end"],
] as const)
  el(id).onclick = () => {
    if (selectedObject) {
      void planner.add(
        [selectedObject.lon, selectedObject.lat],
        selectedObject.name,
        role,
      );
      el("poi-card").hidden = true;
    }
  };
atlasUi=initAtlasUi({region:()=>returnToOpeningView(),beforePlayback:()=>{if(workspaceMode==="plan" && planner.hasPoints()){if(!planner.play())atlasUi.setMode("plan");return true;}return false;},pause:()=>{playing=false;el("play").textContent="▶ Odtwórz";if(viewer)releaseCamera();},stopPicking:planner.pausePicking,fit:planner.fit,overview:selectOverviewCamera,zoom:direction=>{if(!viewer)return;releaseCamera();const p=viewer.camera.positionCartographic,ground=viewer.scene.globe.getHeight(p)??0;viewer.camera.zoomIn(mobileZoomStep(Math.max(0,p.height-ground),direction));viewer.scene.requestRender();},locate:()=>new Promise<void>((resolve,reject)=>{if(!viewer||!navigator.geolocation){reject(Error(t('Lokalizacja jest niedostępna.')));return;}navigator.geolocation.getCurrentPosition(position=>{if(!viewer){resolve();return;}releaseCamera();viewer.camera.flyTo({destination:Cesium.Cartesian3.fromDegrees(position.coords.longitude,position.coords.latitude,mobileLocationHeight(viewer.scene.globe.getHeight(Cesium.Cartographic.fromDegrees(position.coords.longitude,position.coords.latitude)),position.coords.accuracy)),duration:matchMedia('(prefers-reduced-motion:reduce)').matches?0:.7});resolve();},()=>reject(Error(t('Nie udało się ustalić lokalizacji. Sprawdź uprawnienia przeglądarki.'))),{enableHighAccuracy:false,maximumAge:60000,timeout:12000});}),onMode:next=>{workspaceMode=next;if(next==="playback")void ensureTerrain();refreshCameraReturn();applyMapDetail();if(next==="playback" && !routeSegments.length)drawRoute();for(const entity of [...routeSegments,startMarker,finishMarker,walker])if(entity)entity.show=next==="playback" && activeRoute!==null;if(next==="plan"||(next==="discover"&&matchMedia("(max-width:700px)").matches))planner.refresh();else planner.hide();}});
const playbackSave=installPlaybackSave(el('route-summary'));
const playbackRestrictionsMount=document.createElement('section');playbackRestrictionsMount.id='gpx-restrictions-mount';playbackRestrictionsMount.hidden=true;document.querySelector('.route-controls')!.append(playbackRestrictionsMount);
const playbackRestrictions=isSwiss?undefined:installRestrictions(playbackRestrictionsMount,{points:()=>activeRoute==='gpx'?pts.map(p=>[p[0],p[1]]):undefined,viewer:()=>viewer,gpx:true});
// Reserve the weather card before its deferred module arrives: no panel jump.
const weatherPlaceholder=document.createElement('div');weatherPlaceholder.id='weather-placeholder';weatherPlaceholder.className='weather-panel';
const weatherCount=weatherPlacesIfAvailable(ACTIVE_REGION.id,ACTIVE_MOUNTAIN_ID).length;
weatherPlaceholder.innerHTML='<div class="weather-placeholder-summary"><span>'+t('Pogoda w górach')+'<small>'+t('{{0}} miejsc · pomiary i prognozy').replace('{{0}}',String(weatherCount))+'</small></span></div>';
if(!isSwiss)document.querySelector('.planner-weather')!.append(weatherPlaceholder);
if(ACTIVE_REGION.id!==DEFAULT_REGION_ID){shortcut.hidden=true;el('route-name').textContent='Wybierz trasę';el('route-kind').textContent='BRAK AKTYWNEJ TRASY';el('route-summary').textContent='Wczytaj GPX lub odtwórz własny plan z mapy.';}

let tripAssistant:ReturnType<typeof import('./tripAssistant')['installTripAssistant']>|undefined;
let assistantLoading=false;
el('trip-assistant-toggle').onclick=async()=>{
 if(assistantLoading)return;
 const mount=el('trip-assistant-mount'),button=el('trip-assistant-toggle') as HTMLButtonElement;
 if(!tripAssistant){assistantLoading=true;button.disabled=true;try{const {installTripAssistant}=await import('./tripAssistant');tripAssistant=installTripAssistant({mount,viewer:()=>viewer,terrain:()=>terrainReady,preview:planner.previewTrip,open:planner.openTrip});}catch{el('plan-feedback').textContent='Nie udało się wczytać propozycji. Spróbuj ponownie.';return;}finally{assistantLoading=false;button.disabled=false;}}
 mount.hidden=!mount.hidden;button.setAttribute('aria-expanded',String(!mount.hidden));if(mount.hidden)tripAssistant.cancel();
};
let tripBrief:ReturnType<typeof import('./tripBrief')['installTripBrief']>|undefined,briefLoading=false;
document.addEventListener('atlas:plan-changed',async()=>{
 if(tripBrief){tripBrief.update();return;}
 if(briefLoading||!planner.snapshot().route)return;briefLoading=true;
 try{const {installTripBrief}=await import('./tripBrief');tripBrief=installTripBrief(el('trip-brief-mount'),planner.snapshot);}catch{el('plan-feedback').textContent='Odprawa chwilowo niedostępna. Plan pozostaje dostępny.';}finally{briefLoading=false;}
});
const performancePlaceholder=document.createElement('details');performancePlaceholder.className='performance-panel';
performancePlaceholder.innerHTML='<summary>Sprawdź płynność mapy</summary><p role="status">Wczytywanie narzędzia…</p>';
document.getElementById('map-settings')!.append(performancePlaceholder);
let performanceLoading=false;
performancePlaceholder.addEventListener('toggle',async()=>{
 if(!performancePlaceholder.open||performanceLoading)return;performanceLoading=true;
 try{const {installPerformancePanel}=await import('./performancePanel');const installed=installPerformancePanel({viewer:()=>viewer,context:()=>({
 layer:(el('layer') as HTMLSelectElement).value,terrain:terrainReady,
 layers:Object.fromEntries([...document.querySelectorAll<HTMLInputElement>('#map-settings input[type="checkbox"]')].map(input=>[input.id,input.checked])),
 width:viewer?.scene.canvas.width,height:viewer?.scene.canvas.height,pixelRatio:window.devicePixelRatio,
 trails:trailRenderer?.stats()||{enabled:false,vertices:0,pending:false},
 surfaces:surfaceRenderer?.stats()||{enabled:false,vertices:0,pending:false},
})});installed.open();performancePlaceholder.remove();}
 catch{performanceLoading=false;performancePlaceholder.querySelector('p')!.textContent='Nie udało się wczytać narzędzia. Zamknij i rozwiń tę sekcję ponownie.';}
});
void start().then(async()=>{
 const params=new URLSearchParams(location.search),saved=params.get('saved'),expedition=params.get('expedition');
 if(expedition){const button=[...document.querySelectorAll<HTMLButtonElement>('[data-expedition-id]')].find(button=>button.dataset.expeditionId===expedition);button?.click();return;}
 if(saved){const button=[...document.querySelectorAll<HTMLButtonElement>('[data-saved-id]')].find(button=>button.dataset.savedId===saved);button?.click();return;}
 if(location.hash.startsWith('#plan=')&&viewer){
  const before=JSON.stringify(planner.snapshot().points);
  try{
   const {readRouteShare}=await import('./routeShare.mjs');const shared=readRouteShare(location.hash,location.search);
   if(!shared)return;
   const {confirmSharedRoute}=await import('./routeShareUi');
   confirmSharedRoute(async()=>{
    if(JSON.stringify(planner.snapshot().points)!==before){el('plan-feedback').textContent='Plan został zmieniony. Otwórz link ponownie.';return;}
    try{const opened=await planner.openTrip(shared.points,{...shared.schedule,swissCategory:shared.routingOptions?.swissCategory||'mountain'});el('plan-feedback').textContent=opened?'Udostępniona trasa otwarta. Sprawdź przebieg i aktualne warunki.':'Otwarcie przerwano, ponieważ plan został zmieniony.';}
    catch{el('plan-feedback').textContent='Nie udało się otworzyć udostępnionej trasy. Spróbuj ponownie.';}
   });
  }catch{el('plan-feedback').textContent='Link trasy jest nieprawidłowy lub pochodzi z nowszej wersji aplikacji.';}
  return;
 }
 const id=params.get('trasa');if(!id||!viewer)return;
 const initialPoints=JSON.stringify(planner.snapshot().points);
 try{
  const {resolveTripEntry}=await import('./routeEntry.mjs');const trip=resolveTripEntry(location.search);if(!trip||JSON.stringify(planner.snapshot().points)!==initialPoints){openingRoute.settle();viewer?.scene.requestRender();return;}
  el('plan-feedback').textContent='Otwieranie propozycji: '+trip.title+'…';
  const opened=await planner.openTrip(trip.points,{departure:'08:00',breakMinutes:30});
  if(!opened){openingRoute.settle();el('plan-feedback').textContent='Otwarcie przerwano, ponieważ plan został zmieniony.';}else el('plan-feedback').textContent='Wyznaczanie trasy po sieci szlaków…';
 }catch{openingRoute.settle();viewer?.scene.requestRender();el('plan-feedback').textContent='Nie udało się otworzyć propozycji. Możesz wskazać punkty w planerze.';}
});


// Invalidate only when layout changes; tracking frames reuse the cached rectangle.
const playbackPanel=document.querySelector('.panel');
if(playbackPanel)new MutationObserver(()=>{playbackViewportCache=undefined;}).observe(playbackPanel,{attributes:true,attributeFilter:['class']});

