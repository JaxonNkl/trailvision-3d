import {APP_VERSION} from './appVersion.mjs';
import {GRAPH_FORMAT,compactGraph,validateCompactGraph} from './compactGraph.mjs';
// Pure routing functions shared by the application and regression tests.
export function metres(a, b) {
  const r = Math.PI / 180,
    dy = (b[1] - a[1]) * r,
    dx = (b[0] - a[0]) * r;
  const h =
    Math.sin(dy / 2) ** 2 +
    Math.cos(a[1] * r) * Math.cos(b[1] * r) * Math.sin(dx / 2) ** 2;
  return 12742000 * Math.asin(Math.min(1, Math.sqrt(h)));
}
class Heap {
  constructor() {
    this.items = [];
  }
  push(item) {
    const a = this.items;
    a.push(item);
    let i = a.length - 1;
    while (i) {
      const p = (i - 1) >> 1;
      if (a[p][0] <= item[0]) break;
      a[i] = a[p];
      i = p;
    }
    a[i] = item;
  }
  pop() {
    const a = this.items;
    if (!a.length) return;
    const root = a[0],
      last = a.pop();
    if (a.length) {
      let i = 0;
      while (2 * i + 1 < a.length) {
        let c = 2 * i + 1;
        if (c + 1 < a.length && a[c + 1][0] < a[c][0]) c++;
        if (a[c][0] >= last[0]) break;
        a[i] = a[c];
        i = c;
      }
      a[i] = last;
    }
    return root;
  }
}
export class WalkingGraph {
  constructor(data) {
    const graph=data.format===GRAPH_FORMAT?validateCompactGraph(data):compactGraph(data,metres);
    this.version=graph.version;this.bbox=graph.bbox;
    for(const key of ['coordinates','offsets','targets','lengths','component','mainComponent'])this[key]=graph[key];
    this.nodeCount=this.coordinates.length/2;
    this.cosLatitudes=new Float64Array(this.nodeCount);
    this.grid=new Map();
    for(let i=0;i<this.nodeCount;i++){
      this.cosLatitudes[i]=Math.cos(this.coordinates[i*2+1]*(Math.PI/180));
      const key=this.cell(this.point(i));
      if(!this.grid.has(key))this.grid.set(key,[]);
      this.grid.get(key).push(i);
    }
  }
  point(id){return [this.coordinates[id*2],this.coordinates[id*2+1]];}
  hasEdge(a,b){for(let i=this.offsets[a];i<this.offsets[a+1];i++)if(this.targets[i]===b)return true;return false;}
  heuristic(a,b){
    const r=Math.PI/180,dy=(this.coordinates[b*2+1]-this.coordinates[a*2+1])*r,dx=(this.coordinates[b*2]-this.coordinates[a*2])*r;
    const h=Math.sin(dy/2)**2+this.cosLatitudes[a]*this.cosLatitudes[b]*Math.sin(dx/2)**2;
    return 12742000*Math.asin(Math.min(1,Math.sqrt(h)));
  }
  cell(p) {
    return `${Math.floor(p[0] / 0.005)},${Math.floor(p[1] / 0.005)}`;
  }
  nearest(p, maxDistance = 250) {
    if (!Array.isArray(p) || p.length !== 2 || !p.every(Number.isFinite))
      throw Error("Nieprawidłowy punkt.");
    const [w, s, e, n] = this.bbox;
    if (p[0] < w || p[0] > e || p[1] < s || p[1] > n)
      throw Error("Punkt jest poza lokalnym obszarem Karkonoszy i Izerów.");
    const x = Math.floor(p[0] / 0.005),
      y = Math.floor(p[1] / 0.005);
    // Prefer the nearest node of the main network. A click that lands next to
    // a tiny disconnected fragment would otherwise fail with "no connection"
    // although a routable trail is within reach. Fall back to the nearest node
    // of any component only when no main-network node is within range.
    let best = -1,
      distance = maxDistance,
      bestMain = -1,
      distanceMain = maxDistance;
    for (let dx = -1; dx <= 1; dx++)
      for (let dy = -1; dy <= 1; dy++)
        for (const id of this.grid.get(`${x + dx},${y + dy}`) || []) {
          const d = metres(p, this.point(id));
          if (d < distance) {
            best = id;
            distance = d;
          }
          if (d < distanceMain && this.component[id] === this.mainComponent) {
            bestMain = id;
            distanceMain = d;
          }
        }
    if (best < 0)
      throw Error(
        "Brak dostępnego szlaku w promieniu 250 m. Wybierz punkt bliżej szlaku.",
      );
    if (bestMain >= 0) {
      best = bestMain;
      distance = distanceMain;
    }
    return { id: best, point: this.point(best), distance };
  }
  route(start, end) {
    if (!Number.isInteger(start)||!Number.isInteger(end)||start<0||end<0||start>=this.nodeCount||end>=this.nodeCount)
      throw Error("Nieprawidłowy punkt sieci.");
    if (start === end) return [start];
    const cost = new Float64Array(this.nodeCount);
    cost.fill(Infinity);
    cost[start] = 0;
    const previous = new Int32Array(this.nodeCount);
    previous.fill(-1);
    const heap = new Heap();
    heap.push([0, start, 0]);
    while (heap.items.length) {
      const [, node, g] = heap.pop();
      if (g > cost[node]) continue;
      if (node === end) {
        const path = [];
        for (let at = end; at !== -1; at = previous[at]) path.push(at);
        return path.reverse();
      }
      for (let edge=this.offsets[node];edge<this.offsets[node+1];edge++) {
        const next=this.targets[edge],length=this.lengths[edge];
        const candidate = g + length;
        if (candidate < cost[next]) {
          cost[next] = candidate;
          previous[next] = node;
          heap.push([
            candidate + this.heuristic(next,end),
            next,
            candidate,
          ]);
        }
      }
    }
    throw Error(
      "Brak połączenia w lokalnej sieci między tymi punktami. Zmień punkt lub dodaj inny punkt pośredni.",
    );
  }
  plan(ids) {
    if (ids.length < 2) throw Error("Wybierz start i cel.");
    let path = [];const legs=[];
    for (let i = 1; i < ids.length; i++) {
      const leg = this.route(ids[i - 1], ids[i]);
      if (path.length + leg.length - (i === 1 ? 0 : 1) > 12000)
        throw Error(
          "Plan jest zbyt rozległy. Skróć trasę (limit 12 000 punktów).",
        );
      const fromIndex=path.length?path.length-1:0;
      path.push(...(i === 1 ? leg : leg.slice(1)));
      legs.push({fromIndex,toIndex:path.length-1});
    }
    const points = path.map((id) => this.point(id));
    const distance = points.reduce(
      (sum, p, i) => sum + (i ? metres(points[i - 1], p) : 0),
      0,
    );
    if (distance < 1) throw Error("Start i cel wskazują to samo miejsce.");
    return { points, distance, ids: path, legs };
  }
}
export function toGpx(points, name = "TRAILVISION — zaplanowana trasa") {
  const escape = (s) =>
    String(s).replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&apos;",
        })[c],
    );
  return `<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="TRAILVISION ${APP_VERSION}" xmlns="http://www.topografix.com/GPX/1/1"><metadata><desc>Trasa wyznaczona po lokalnej sieci OSM. Dane © OpenStreetMap contributors (ODbL). Sprawdź aktualną dostępność szlaków.</desc></metadata><trk><name>${escape(name)}</name><trkseg>${points.map((p) => `<trkpt lat="${p[1].toFixed(7)}" lon="${p[0].toFixed(7)}">${Number.isFinite(p[2]) ? `<ele>${p[2].toFixed(1)}</ele>` : ""}</trkpt>`).join("")}</trkseg></trk></gpx>`;
}
