import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { WalkingGraph, toGpx } from "../src/routing.mjs";
import {readRegionalGraph,readCatalogue} from "./data.mjs";
const fixture = () =>
  new WalkingGraph({
    version: "test",
    bbox: [15, 50, 16, 51],
    nodes: [
      [15.5, 50.5],
      [15.501, 50.5],
      [15.502, 50.5],
      [15.501, 50.502],
      [15.51, 50.51],
    ],
    links: [
      [0, 1],
      [1, 0],
      [1, 2],
      [2, 1],
      [0, 3],
      [3, 2],
    ],
  });
test("shortest path follows graph edges and supports reverse travel", () => {
  const g = fixture();
  assert.deepEqual(g.route(0, 2), [0, 1, 2]);
  assert.deepEqual(g.route(2, 0), [2, 1, 0]);
  assert.deepEqual(g.route(0, 0), [0]);
});
test("disconnected points fail without straight-line fallback", () =>
  assert.throws(() => fixture().route(0, 4), /Brak połączenia/));
test("via points are respected; same start and destination rejected", () => {
  assert.deepEqual(fixture().plan([0, 3, 2]).ids, [0, 3, 2]);
  assert.throws(() => fixture().plan([0, 0]), /to samo/);
});
test("snap rejects outside coverage and points far from paths", () => {
  const g = fixture();
  assert.equal(g.nearest([15.50001, 50.5]).id, 0);
  assert.throws(() => g.nearest([14, 50.5]), /poza/);
  assert.throws(() => g.nearest([15.9, 50.9]), /250 m/);
});
test("GPX escapes names and never invents elevations", () => {
  const xml = toGpx(
    [
      [15.5, 50.5],
      [15.6, 50.6, 1600],
    ],
    "A & B <test>",
  );
  assert.match(xml, /A &amp; B &lt;test&gt;/);
  assert.equal((xml.match(/<ele>/g) || []).length, 1);
  assert.doesNotMatch(xml, /NaN|undefined/);
});
test("regional graph produces a connected mountain route and round trip", () => {
  const g = new WalkingGraph(
    readRegionalGraph(),
  );
  const a = g.nearest([15.7289722, 50.7395833]),
    b = g.nearest([15.7397073, 50.7363626]);
  const route = g.plan([a.id, b.id]);
  assert.ok(route.distance > 700 && route.distance < 5000);
  for (let i = 1; i < route.ids.length; i++)
    assert.ok(g.adj[route.ids[i - 1]].some(([id]) => id === route.ids[i]));
  assert.ok(g.plan([a.id, b.id, a.id]).distance >= route.distance * 1.9);
  console.log(
    "Dom Śląski → obserwatorium:",
    Math.round(route.distance),
    "m;",
    route.points.length,
    "points",
  );
});
test("walking-specific one-way edges cannot be reversed", () => {
  const g = new WalkingGraph({
    bbox: [15, 50, 16, 51],
    nodes: [
      [15.5, 50.5],
      [15.501, 50.5],
    ],
    links: [[0, 1]],
  });
  assert.deepEqual(g.route(0, 1), [0, 1]);
  assert.throws(() => g.route(1, 0), /Brak połączenia/);
});
test("known OSM foot=no segments are excluded from the regional network", () => {
  const data = readRegionalGraph();
  const g = new WalkingGraph(data);
  const index = new Map(data.nodes.map((p, i) => [p.join(","), i]));
  const source = {elements:readCatalogue("surface")};
  let checked = 0;
  for (const way of source.elements) {
    if (way.tags?.foot !== "no") continue;
    const points = way.geometry || [];
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1],
        b = points[i];
      if (!a || !b) continue;
      const key = (p) =>
        [Number(p.lon.toFixed(7)), Number(p.lat.toFixed(7))].join(",");
      const x = index.get(key(a)),
        y = index.get(key(b));
      if (x !== undefined && y !== undefined) {
        assert.ok(!g.adj[x].some(([id]) => id === y));
        assert.ok(!g.adj[y].some(([id]) => id === x));
        checked++;
      }
    }
  }
  assert.ok(checked > 0);
  console.log("Checked foot=no segments:", checked);
});

test('Izery network connects Swieradow, Stog Izerski, Smrk, Jizerka and the existing Szklarska area',()=>{
 const data=readRegionalGraph(),g=new WalkingGraph(data);
 assert.deepEqual(data.bbox,[15,50.6,15.9,51]);
 const start=g.nearest([15.3332153,50.9093388]);
 for(const [name,p,min,max] of [
  ['Stóg Izerski',[15.3038222,50.8910033],2000,10000],
  ['Smrk',[15.2730576,50.8891265],4000,15000],
  ['Jizerka',[15.3462608,50.8185193],9000,25000],
  ['Szklarska Poręba',[15.5221261,50.8268011],12000,35000],
 ]){
  const end=g.nearest(p),route=g.plan([start.id,end.id]);
  assert.ok(route.distance>min&&route.distance<max,name);
  for(let i=1;i<route.ids.length;i++)assert.ok(g.adj[route.ids[i-1]].some(([n])=>n===route.ids[i]));
  console.log('Świeradów-Zdrój → '+name+': '+Math.round(route.distance)+' m');
 }
});
