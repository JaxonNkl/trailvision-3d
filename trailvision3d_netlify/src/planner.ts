import * as Cesium from "cesium";
import { icon } from "./icons";
import { insertWaypoint, moveWaypoint } from "./waypoints.mjs";
import { toGpx } from "./routing.mjs";
import { createMapSelection } from "./mapSelection.mjs";
import { createRoutingClient } from "./routingClient";
type Waypoint = { id: number; point: number[]; name: string; distance: number };
type Options = {
  viewer: () => Cesium.Viewer | undefined;
  terrain: () => boolean;
  activate: (points: number[][], hasElevation: boolean) => void;
  pause: () => void;
  search: (query:string)=>{name:string;point:number[]}[];
};
export function createPlanner(options: Options) {
  const shell = document.createElement("section");
  shell.className = "panel-section planner-shell";
  shell.setAttribute("aria-label","Planowanie trasy");
  shell.innerHTML = `<h2 class="sr-only">Planowanie trasy</h2><div class="planner-body">
 <div class="planner-scroll"><div class="view-heading"><span class="eyebrow">TWÓJ SZLAK. TWOJE TEMPO.</span><h1>Zaplanuj trasę</h1><p>Karkonosze i Góry Izerskie · Polska i Czechy.</p></div>
 <div class="route-fields"><div class="route-field"><span class="field-dot start-dot"></span><div><label for="plan-start-input">START</label><input id="plan-start-input" type="search" placeholder="Skąd wyruszasz?" autocomplete="off" role="combobox" aria-autocomplete="list" aria-controls="plan-start-results" aria-expanded="false"></div><button id="pick-start" class="icon-button" aria-label="Wybierz start na mapie" title="Wybierz na mapie">${icon('pin')}</button><div id="plan-start-results" class="place-results" role="listbox" aria-label="Wyniki wyszukiwania startu" hidden></div></div>
 <button id="plan-reverse" class="swap-button icon-button" aria-label="Zamień start i cel" title="Zamień start i cel">${icon('swap')}</button>
 <div class="route-field"><span class="field-dot end-dot"></span><div><label for="plan-end-input">CEL</label><input id="plan-end-input" type="search" placeholder="Dokąd chcesz dotrzeć?" autocomplete="off" role="combobox" aria-autocomplete="list" aria-controls="plan-end-results" aria-expanded="false"></div><button id="pick-end" class="icon-button" aria-label="Wybierz cel na mapie" title="Wybierz na mapie">${icon('pin')}</button><div id="plan-end-results" class="place-results" role="listbox" aria-label="Wyniki wyszukiwania celu" hidden></div></div></div>
 <button id="plan-via-toggle" class="text-button">${icon('plus')} Dodaj przystanek</button>
 <div id="plan-via-field" class="via-field" hidden><label for="plan-via-input">PRZYSTANEK</label><div class="via-input-row"><input id="plan-via-input" type="search" placeholder="Schronisko, szczyt, miejscowość…" autocomplete="off" role="combobox" aria-autocomplete="list" aria-controls="plan-via-results" aria-expanded="false"><button id="pick-via" class="icon-button" aria-label="Wybierz przystanek na mapie">${icon('pin')}</button></div><div id="plan-via-results" class="place-results" role="listbox" aria-label="Wyniki wyszukiwania przystanku" hidden></div></div>
 <div id="plan-empty" class="planner-empty">${icon('route')}<strong>Każda wyprawa zaczyna się od punktu.</strong><p>Wyszukaj miejsce lub wybierz je na mapie.</p><button id="plan-map-pick" class="secondary-button">${icon('pin')} Wybierz na mapie</button></div>
 <p id="plan-order-hint" class="waypoint-order-hint" hidden>Zmień kolejność strzałkami. W gotowej trasie pierwszy punkt to start, ostatni to cel.</p><ol id="plan-points" class="waypoint-list"></ol>
 <div class="route-tools"><button id="plan-undo" class="text-button">${icon('undo')} Cofnij</button><button id="plan-loop" class="text-button">${icon('loop')} Zamknij pętlę</button><button id="plan-clear" class="icon-button" aria-label="Wyczyść plan" title="Wyczyść plan">${icon('trash')}</button></div>
 <details class="planner-more"><summary>Więcej opcji ${icon('chevron')}</summary><label class="poi-toggle"><input id="plan-enabled" type="checkbox"> Dodawaj kolejne punkty na mapie</label><button id="plan-restore" class="text-button">${icon('file')} Przywróć zapisany plan</button><p>Punkty przyciągamy do sieci w promieniu 250 m. Plan jest zapisany w tej przeglądarce.</p></details></div>
 <footer class="plan-summary"><div class="plan-summary-top"><span class="eyebrow">TWOJA TRASA</span><span id="plan-point-count">0 punktów</span></div><div class="plan-stats"><span>Dystans<strong id="plan-distance">—</strong></span><span>Podejścia<strong id="plan-up">—</strong></span><span>Zejścia<strong id="plan-down">—</strong></span></div><p id="plan-time"></p><p id="plan-status" role="status">Wybierz start i cel, a my połączymy je szlakami.</p><div class="plan-primary-actions"><button id="plan-use" class="primary-button" disabled>${icon('play')} Odtwórz trasę</button><button id="plan-export" class="secondary-button" disabled aria-label="Eksport GPX">${icon('download')} GPX</button></div><small class="route-disclaimer">Dane OSM · sprawdź aktualną dostępność szlaków.</small></footer></div>`;
  document.querySelector(".stats")!.before(shell);
  const banner = document.createElement("div");
  banner.id = "planning-banner";
  banner.hidden = true;
  banner.innerHTML =
    '<span>Kliknij na mapie, aby dodać punkt trasy.</span><button id="plan-done">Zakończ wybieranie</button>';
  document.querySelector("#app")!.append(banner);
  const el = (id: string) => document.getElementById(id)!;
  const enabled = el("plan-enabled") as HTMLInputElement;
  let graph: any;
  let graphRequest: Promise<any> | undefined;
  let points: Waypoint[] = [];
  let destinationSet = false;
  let pendingEnd:Waypoint|undefined;

  let result: any;
  let revision = 0;
  let entities: Cesium.Entity[] = [];
  let drawingVisible = true;
  const key = "trailvision-plan-v5";
  function status(text: string) {
    el("plan-status").textContent = text;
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
    el("panel-toggle").textContent = "Ukryj panel";
    el("panel-toggle").setAttribute("aria-expanded", "true");
  }
  async function loadGraph() {
    if (graph) return graph;
    if (!graphRequest) {
      status("Wczytywanie lokalnej sieci szlaków…");
      graphRequest = createRoutingClient()
        .then(client=>{graph=client;return graph;})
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
  function clearDrawing() {
    const viewer = options.viewer();
    if (viewer) entities.forEach((e) => viewer.entities.remove(e));
    entities = [];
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
            font: "bold 13px sans-serif",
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
    try {
      localStorage.setItem(
        key,
        JSON.stringify({
          version: graph?.version,
          destinationSet,
          pendingEnd:pendingEnd?{point:pendingEnd.point,name:pendingEnd.name}:undefined,
          points: points.map((p) => ({ point: p.point, name: p.name })),
        }),
      );
    } catch {}
  }
  function render() {
    const list = el("plan-points");
    list.replaceChildren();
    el('plan-empty').hidden=points.length>0||Boolean(pendingEnd);
    const count=points.length+(pendingEnd?1:0);el('plan-point-count').textContent=`${count} ${count===1?'punkt':count>=2&&count<=4?'punkty':'punktów'}`;
    (el('plan-via-toggle') as HTMLButtonElement).disabled=!points.length;
    const start=el('plan-start-input') as HTMLInputElement,end=el('plan-end-input') as HTMLInputElement;
    if(document.activeElement!==start)start.value=points[0]?.name||'';
    if(document.activeElement!==end)end.value=pendingEnd?.name||(destinationSet?points.at(-1)?.name||'':'');
    el("plan-order-hint").hidden=points.length<2;
    const displayPoints=pendingEnd?[...points,pendingEnd]:points;
    displayPoints.forEach((p, i) => {
      const li = document.createElement("li");
      const text = document.createElement("span");
      text.textContent = `${pendingEnd===p?"Cel":i === 0 ? "Start" : destinationSet && i === points.length - 1 ? "Cel" : "Przez"}: ${p.name}`;
      const note = document.createElement("small");
      note.textContent = `Przyciągnięcie do sieci: ${Math.round(p.distance)} m`;
      const button = document.createElement("button");
      button.innerHTML = icon("close");
      button.className="icon-button";
      button.setAttribute("aria-label", `Usuń punkt ${i + 1}`);
      button.onclick = () => {
        if (i === points.length - 1) destinationSet = false;
        if(pendingEnd===p)pendingEnd=undefined;else points.splice(i, 1);
        if (points.length < 2) destinationSet = false;
        void calculate();
      };
      const marker=document.createElement('span');marker.className='waypoint-marker';marker.textContent=String(i+1);
      const copy=document.createElement('div');copy.className='waypoint-copy';copy.append(text,note);
      const order=document.createElement('div');order.className='waypoint-order';
      for(const [offset,label,arrow] of [[-1,'Przesuń wcześniej','↑'],[1,'Przesuń później','↓']] as const){
        const move=document.createElement('button');move.type='button';move.className='icon-button';move.textContent=arrow;
        move.setAttribute('aria-label',`${label}: ${p.name}`);move.title=label;
        move.dataset.move=String(offset);
        move.disabled=pendingEnd===p||i+offset<0||i+offset>=points.length;
        move.onclick=()=>{
          mapSelection.stop();
          const target=i+offset;
          const updated=moveWaypoint({points,destinationSet,pendingEnd},i,target);
          points=updated.points;
          // Update endpoint fields even when their search input still has focus.
          start.value=points[0]?.name||'';
          end.value=pendingEnd?.name||(destinationSet?points.at(-1)?.name||'':'');
          void calculate();
          const row=list.children[target];
          const preferred=row?.querySelector<HTMLButtonElement>(`button[data-move="${offset}"]`);
          (preferred&&!preferred.disabled?preferred:row?.querySelector<HTMLButtonElement>('button[data-move]:not(:disabled)'))?.focus();
        };
        order.append(move);
      }
      li.append(marker,copy,order,button);
      list.append(li);
    });
    (el("plan-undo") as HTMLButtonElement).disabled = !points.length&&!pendingEnd;
    (el("plan-reverse") as HTMLButtonElement).disabled =
      points.length < 2 || !destinationSet;
    (el("plan-loop") as HTMLButtonElement).disabled =
      points.length < 2 || !destinationSet;
    (el("plan-clear") as HTMLButtonElement).disabled = !points.length&&!pendingEnd;
    (el("plan-use") as HTMLButtonElement).disabled = !result;
    (el("plan-export") as HTMLButtonElement).disabled = !result;
    el("plan-distance").textContent = result
      ? `${(result.distance / 1000).toFixed(2)} km`
      : "—";
    el("plan-up").textContent =
      result?.up !== undefined ? `${Math.round(result.up)} m` : "—";
    el("plan-down").textContent =
      result?.down !== undefined ? `${Math.round(result.down)} m` : "—";
    el("plan-time").textContent = result
      ? `Szacowany czas: ${Math.max(1, Math.round((result.distance / 4000 + (result.up || 0) / 600) * 60))} min (${result.up !== undefined ? "4 km/h + 1 h na 600 m podejścia" : "4 km/h, bez uwzględnienia podejść"}).`
      : "";
    draw();
  }
  async function calculate() {
    const current = ++revision;
    result = undefined;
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
      const network = await loadGraph();
      if (current !== revision) return;
      const planned = await network.plan(points.map((p) => p.id));
      if(current!==revision)return;
      result=planned;
      render();
      status("Plan gotowy. Fioletowa linia pokazuje przebieg po sieci.");
      if (options.terrain() && options.viewer()) {
        const route = result;
        status("Plan gotowy. Pobieranie wysokości terenu…");
        const step = Math.max(1, Math.ceil(route.points.length / 1200));
        const indices: number[] = [];
        for (let i = 0; i < route.points.length; i += step) indices.push(i);
        if (indices.at(-1) !== route.points.length - 1)
          indices.push(route.points.length - 1);
        try {
          const heights = await Cesium.sampleTerrainMostDetailed(
            options.viewer()!.terrainProvider,
            indices.map((i) =>
              Cesium.Cartographic.fromDegrees(
                route.points[i][0],
                route.points[i][1],
              ),
            ),
          );
          if (current !== revision) return;
          if (!heights.every((p) => Number.isFinite(p.height)))
            throw Error("Brak wysokości");
          let up = 0,
            down = 0;
          for (let i = 1; i < heights.length; i++) {
            const d = heights[i].height - heights[i - 1].height;
            if (d > 0) up += d;
            else down -= d;
          }
          for (let i = 1; i < indices.length; i++)
            for (let j = indices[i - 1]; j <= indices[i]; j++) {
              const f =
                (j - indices[i - 1]) / (indices[i] - indices[i - 1] || 1);
              route.points[j] = [
                route.points[j][0],
                route.points[j][1],
                heights[i - 1].height * (1 - f) + heights[i].height * f,
              ];
            }
          route.up = up;
          route.down = down;
          route.hasElevation = true;
          render();
          status(
            "Plan gotowy. Wysokości i przewyższenia są przybliżeniem z modelu terenu.",
          );
        } catch {
          if (current === revision)
            status(
              "Plan gotowy. Wysokości niedostępne; eksport nie będzie zawierał wysokości.",
            );
        }
      } else
        status(
          "Plan gotowy. Bez terenu 3D wysokości i przewyższenia są niedostępne.",
        );
    } catch (error) {
      if (current === revision) {
        result = undefined;
        render();
        status(error instanceof Error ? error.message : String(error));
      }
    }
  }
  async function add(
    point: number[],
    name = "Punkt na mapie",
    role: "start" | "via" | "end" | "append" = "append",
    show = true,
    current:()=>boolean = ()=>true,
  ) {
    if (!options.viewer()) {
      status("Poczekaj na uruchomienie mapy.");
      return false;
    }
    if (show) reveal();
    try {
      const network = await loadGraph();
      if(!current())return false;
      const snapped = await network.nearest(point);
      if(!current())return false;
      const p = { ...snapped, name: name.slice(0, 100) };
      const updated=insertWaypoint({points,destinationSet,pendingEnd},p,role);
      points=updated.points;destinationSet=updated.destinationSet;pendingEnd=updated.pendingEnd;
      void calculate();
      return true;
    } catch (error) {
      if(current())status(error instanceof Error ? error.message : String(error));
      return false;
    }
  }
  enabled.onchange = () => {if(enabled.checked)void mapSelection.start("append");else mapSelection.stop();};
  el("plan-done").onclick = () => mapSelection.stop();
  el("plan-undo").onclick = () => {
    if(pendingEnd)pendingEnd=undefined;else points.pop();
    destinationSet = points.length >= 2;
    void calculate();
  };
  el("plan-clear").onclick = () => {
    points = [];pendingEnd=undefined;
    destinationSet = false;
    mapSelection.stop();
    void calculate();
  };
  el("plan-reverse").onclick = () => {
    points.reverse();
    void calculate();
  };
  el("plan-loop").onclick = () => {
    if (points.length >= 12) {
      status("Maksymalnie 12 punktów planu.");
      return;
    }
    if (points[0]?.id !== points.at(-1)?.id)
      points.push({ ...points[0], distance: 0 });
    destinationSet = true;
    void calculate();
  };
  function play() {
    if (!result || !options.viewer()) {status("Poczekaj na gotowy plan albo wybierz start i cel.");return false;}
    mapSelection.stop();
    options.activate(
      result.points.map((p: number[]) => [p[0], p[1], p[2] ?? 0]),
      Boolean(result.hasElevation),
    );
    clearDrawing();
    status(
      "Plan przeniesiony do symulacji. Możesz odtwarzać trasę." +
        (result.hasElevation
          ? " Profil wysokości jest dostępny."
          : " Profil wymaga danych terenu 3D."),
    );
    return true;
  }
  el("plan-use").onclick = play;
  el("plan-export").onclick = () => {
    if (!result) return;
    const blob = new Blob([toGpx(result.points)], {
      type: "application/gpx+xml",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "TRAILVISION-plan.gpx";
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  el("plan-restore").onclick = async () => {
    reveal();
    try {
      const stored = JSON.parse(localStorage.getItem(key) || "null");
      if (!stored?.points?.length&&!stored?.pendingEnd) {
        status("Brak zapisanego planu.");
        return;
      }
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
      points = restored;pendingEnd=restoredEnd;
      destinationSet = stored.destinationSet !== false && points.length >= 2;
      await calculate();
    } catch (error) {
      status(String(error));
    }
  };
  async function pick(role:"start"|"end"|"via"|"append"){await mapSelection.start(role);}
  for(const role of ['start','end','via'] as const){
    const input=el(`plan-${role}-input`) as HTMLInputElement,results=el(`plan-${role}-results`);
    input.addEventListener('input',()=>{
      results.replaceChildren();const query=input.value.trim();const matches=query.length>=2?options.search(query):[];
      results.hidden=query.length<2;input.setAttribute('aria-expanded',String(!results.hidden));
      if(query.length>=2&&!matches.length){const message=document.createElement('p');message.textContent='Brak wyniku. Spróbuj innej nazwy lub wskaż miejsce na mapie.';results.append(message);}
      matches.forEach((place,index)=>{const item=document.createElement('button');item.type='button';item.setAttribute('role','option');item.textContent=place.name;item.onclick=async()=>{results.hidden=true;input.setAttribute('aria-expanded','false');input.blur();await add(place.point,place.name,role);if(role==='via'){input.value='';el('plan-via-field').hidden=true;}};results.append(item);});
    });
    input.addEventListener('keydown',event=>{if(event.key==='Escape'){results.hidden=true;input.setAttribute('aria-expanded','false');}if(event.key==='Enter'&&!results.hidden){event.preventDefault();results.querySelector('button')?.click();}if(event.key==='ArrowDown'){event.preventDefault();(results.querySelector('button') as HTMLButtonElement)?.focus();}});
    results.addEventListener('keydown',event=>{const buttons=[...results.querySelectorAll('button')];const index=buttons.indexOf(document.activeElement as HTMLButtonElement);if(event.key==='ArrowDown'||event.key==='ArrowUp'){event.preventDefault();buttons[(index+(event.key==='ArrowDown'?1:-1)+buttons.length)%buttons.length]?.focus();}if(event.key==='Escape'){results.hidden=true;input.setAttribute('aria-expanded','false');input.focus();}});
    el(`pick-${role}`).onclick=()=>void pick(role);
  }
  document.addEventListener('pointerdown',event=>{for(const role of ['start','end','via']){const input=el(`plan-${role}-input`);const results=el(`plan-${role}-results`);if(event.target!==input&&!results.contains(event.target as Node)){results.hidden=true;input.setAttribute('aria-expanded','false');}}});
  el('plan-via-toggle').onclick=()=>{el('plan-via-field').hidden=!el('plan-via-field').hidden;if(!el('plan-via-field').hidden)el('plan-via-input').focus();};
  el('plan-map-pick').onclick=()=>void pick('append');
  function fit(){const viewer=options.viewer();const coords=result?.points||(pendingEnd?[...points,pendingEnd]:points).map(p=>p.point);if(!viewer||!coords.length)return;options.pause();const positions=coords.map((p:number[])=>{const c=Cesium.Cartographic.fromDegrees(p[0],p[1]);return Cesium.Cartesian3.fromDegrees(p[0],p[1],options.terrain()?(viewer.scene.globe.getHeight(c)??p[2]??0):0);});const sphere=Cesium.BoundingSphere.fromPoints(positions);viewer.camera.flyToBoundingSphere(sphere,{duration:1,offset:new Cesium.HeadingPitchRange(0,Cesium.Math.toRadians(-60),Math.max(options.terrain()?2500:650,sphere.radius*2.9))});}
  render();
  return {
    add,
    fit,
    play,
    hasPoints:()=>points.length>0||Boolean(pendingEnd),
    hide:()=>{drawingVisible=false;clearDrawing();},
    stopPicking:mapSelection.stop,
    refresh:()=>{drawingVisible=true;draw();},
    handleClick:mapSelection.handle,
  };
}
