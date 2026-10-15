import * as Cesium from "cesium";
import { WalkingGraph, toGpx } from "./routing.mjs";
type Waypoint = { id: number; point: number[]; name: string; distance: number };
type Options = {
  viewer: () => Cesium.Viewer | undefined;
  terrain: () => boolean;
  activate: (points: number[][], hasElevation: boolean) => void;
  pause: () => void;
};
export function createPlanner(options: Options) {
  const shell = document.createElement("details");
  shell.className = "panel-section planner-shell";
  shell.open = true;
  shell.innerHTML = `<summary>Zaplanuj trasę · 5.0</summary><div class="planner-body"><p>Start → punkty pośrednie → cel. Wyznaczanie po lokalnej sieci szlaków i dróg pieszych.</p><label class="poi-toggle"><input id="plan-enabled" type="checkbox"> Dodawaj punkty kliknięciem mapy</label><ol id="plan-points"></ol><div class="plan-actions"><button id="plan-undo">Cofnij punkt</button><button id="plan-reverse">Odwróć trasę</button><button id="plan-loop">Zamknij pętlę</button><button id="plan-clear">Wyczyść plan</button></div><div class="plan-stats"><span>Dystans<strong id="plan-distance">—</strong></span><span>Podejścia<strong id="plan-up">—</strong></span><span>Zejścia<strong id="plan-down">—</strong></span></div><p id="plan-time"></p><p id="plan-status" role="status">Wybierz start i cel na mapie albo w karcie obiektu.</p><div class="plan-actions"><button id="plan-use" disabled>Użyj w symulacji</button><button id="plan-export" disabled>Eksport GPX</button><button id="plan-restore">Przywróć zapisany plan</button></div><small>Punkty są przyciągane do sieci do 250 m. Aktualne zamknięcia szlaków nie są uwzględniane. Plan zapisuje się w tej przeglądarce.</small></div>`;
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
  let result: any;
  let revision = 0;
  let entities: Cesium.Entity[] = [];
  const key = "trailvision-plan-v5";
  function status(text: string) {
    el("plan-status").textContent = text;
  }
  function setPicking(on: boolean) {
    enabled.checked = on;
    banner.hidden = !on;
    if (on) {
      options.pause();
      if (matchMedia("(max-width:700px)").matches) {
        document.querySelector(".panel")!.classList.add("collapsed");
        el("panel-toggle").textContent = "Pokaż panel";
        el("panel-toggle").setAttribute("aria-expanded", "false");
      }
    }
  }
  function reveal() {
    shell.open = true;
    document.querySelector(".panel")!.classList.remove("collapsed");
    el("panel-toggle").textContent = "Ukryj panel";
    el("panel-toggle").setAttribute("aria-expanded", "true");
  }
  async function loadGraph() {
    if (graph) return graph;
    if (!graphRequest) {
      status("Wczytywanie lokalnej sieci szlaków…");
      graphRequest = fetch("/data/routing.json")
        .then(async (response) => {
          if (!response.ok)
            throw Error("Nie odczytano sieci szlaków. Spróbuj ponownie.");
          graph = new WalkingGraph(await response.json());
          return graph;
        })
        .catch((error) => {
          graphRequest = undefined;
          throw error;
        });
    }
    return graphRequest;
  }
  function clearDrawing() {
    const viewer = options.viewer();
    if (viewer) entities.forEach((e) => viewer.entities.remove(e));
    entities = [];
  }
  function draw() {
    const viewer = options.viewer();
    clearDrawing();
    if (!viewer) return;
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
              color: Cesium.Color.fromCssColorString("#df77ff"),
              outlineColor: Cesium.Color.fromCssColorString("#311b42"),
              outlineWidth: 2,
            }),
            clampToGround: true,
          },
        }),
      );
    points.forEach((p, i) =>
      entities.push(
        viewer.entities.add({
          name: `Punkt planu ${i + 1}: ${p.name}`,
          position: Cesium.Cartesian3.fromDegrees(p.point[0], p.point[1]),
          point: {
            pixelSize: 15,
            color:
              i === 0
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
            text: String(i + 1),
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
          points: points.map((p) => ({ point: p.point, name: p.name })),
        }),
      );
    } catch {}
  }
  function render() {
    const list = el("plan-points");
    list.replaceChildren();
    points.forEach((p, i) => {
      const li = document.createElement("li");
      const text = document.createElement("span");
      text.textContent = `${i === 0 ? "Start" : destinationSet && i === points.length - 1 ? "Cel" : "Przez"}: ${p.name}`;
      const note = document.createElement("small");
      note.textContent = `Przyciągnięcie do sieci: ${Math.round(p.distance)} m`;
      const button = document.createElement("button");
      button.textContent = "×";
      button.setAttribute("aria-label", `Usuń punkt ${i + 1}`);
      button.onclick = () => {
        if (i === points.length - 1) destinationSet = false;
        points.splice(i, 1);
        if (points.length < 2) destinationSet = false;
        void calculate();
      };
      li.append(text, note, button);
      list.append(li);
    });
    (el("plan-undo") as HTMLButtonElement).disabled = !points.length;
    (el("plan-reverse") as HTMLButtonElement).disabled =
      points.length < 2 || !destinationSet;
    (el("plan-loop") as HTMLButtonElement).disabled =
      points.length < 2 || !destinationSet;
    (el("plan-clear") as HTMLButtonElement).disabled = !points.length;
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
        points.length
          ? "Wybierz cel lub dodaj kolejny punkt."
          : "Wybierz start i cel na mapie albo w karcie obiektu.",
      );
      return;
    }
    try {
      const network = await loadGraph();
      if (current !== revision) return;
      result = network.plan(points.map((p) => p.id));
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
  ) {
    if (!options.viewer()) {
      status("Poczekaj na uruchomienie mapy.");
      return;
    }
    if (show) reveal();
    try {
      const network = await loadGraph();
      const snapped = network.nearest(point);
      const p = { ...snapped, name: name.slice(0, 100) };
      if (
        points.length >= 12 &&
        role !== "start" &&
        !(role === "end" && destinationSet)
      )
        throw Error("Maksymalnie 12 punktów planu.");
      if (role === "start") {
        if (points.length) points[0] = p;
        else points.push(p);
      } else if (role === "end") {
        if (destinationSet && points.length >= 2) points[points.length - 1] = p;
        else points.push(p);
        destinationSet = points.length >= 2;
      } else if (role === "via") {
        if (destinationSet && points.length >= 2)
          points.splice(points.length - 1, 0, p);
        else points.push(p);
      } else {
        points.push(p);
        destinationSet = points.length >= 2;
      }
      await calculate();
    } catch (error) {
      status(error instanceof Error ? error.message : String(error));
    }
  }
  enabled.onchange = async () => {
    try {
      if (enabled.checked) await loadGraph();
      setPicking(enabled.checked);
    } catch (error) {
      setPicking(false);
      status(String(error));
    }
  };
  el("plan-done").onclick = () => setPicking(false);
  el("plan-undo").onclick = () => {
    points.pop();
    destinationSet = points.length >= 2;
    void calculate();
  };
  el("plan-clear").onclick = () => {
    points = [];
    destinationSet = false;
    setPicking(false);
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
  el("plan-use").onclick = () => {
    if (!result) return;
    setPicking(false);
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
  };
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
      if (!stored?.points?.length) {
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
          ...network.nearest(p.point),
          name: String(p.name || "Zapisany punkt").slice(0, 100),
        });
      }
      points = restored;
      destinationSet = stored.destinationSet !== false && points.length >= 2;
      await calculate();
    } catch (error) {
      status(String(error));
    }
  };
  render();
  return {
    add,
    refresh: draw,
    handleClick(position: Cesium.Cartesian2) {
      if (!enabled.checked) return false;
      const viewer = options.viewer();
      if (viewer) {
        const ray = viewer.camera.getPickRay(position);
        const picked = ray && viewer.scene.globe.pick(ray, viewer.scene);
        if (picked) {
          const c = Cesium.Cartographic.fromCartesian(picked);
          void add(
            [
              Cesium.Math.toDegrees(c.longitude),
              Cesium.Math.toDegrees(c.latitude),
            ],
            "Punkt na mapie",
            "append",
            false,
          );
        } else status("Kliknij powierzchnię mapy.");
      }
      return true;
    },
  };
}
