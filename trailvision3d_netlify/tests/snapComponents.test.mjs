import test from "node:test";
import assert from "node:assert/strict";
import { WalkingGraph } from "../src/routing.mjs";
import {createRoutingService} from '../src/routingService.mjs';
// Main network: nodes 0-1-2 in a line. Fragment: nodes 3-4, closer to the click.
const graph = () =>
  new WalkingGraph({
    version: "test",
    bbox: [15, 50, 16, 51],
    nodes: [
      [15.5, 50.5],
      [15.501, 50.5],
      [15.502, 50.5],
      [15.5005, 50.5014],
      [15.5006, 50.5014],
      [15.51, 50.51],
    ],
    links: [[0, 1], [1, 2], [3, 4]],
  });
test("snapping prefers the main network over a closer disconnected fragment", () => {
  const g = graph();
  // ~5 m from fragment node 3, ~140 m from main-network node 1.
  const click = [15.50051, 50.50139];
  const snapped = g.nearest(click);
  assert.ok([0, 1, 2].includes(snapped.id), `snapped to ${snapped.id}`);
  assert.ok(snapped.distance < 250);
  // The snapped point must be routable to the far end of the main network.
  assert.ok(g.route(snapped.id, 2).length >= 1);
});
test("falls back to a fragment only when no main-network node is in range", () => {
  const g = graph();
  const snapped = g.nearest([15.50061, 50.50139]); // beside fragment, main > 250 m? no: ~140 m
  assert.ok([0, 1, 2].includes(snapped.id));
  const far = new WalkingGraph({
    version: "test", bbox: [15, 50, 16, 51],
    nodes: [[15.5, 50.5], [15.501, 50.5], [15.55, 50.55], [15.551, 50.55], [15.5505, 50.5505]],
    links: [[0, 1], [2, 3], [3, 4]],
  });
  // Component {2,3,4} is larger than {0,1}; a click next to {0,1} has no main node in range.
  assert.equal(far.nearest([15.5, 50.50001]).id, 0);
});
test("out-of-range and invalid points still fail as before", () => {
  const g = graph();
  assert.throws(() => g.nearest([NaN,50.5]), /Nieprawidłowy/);
  assert.throws(() => g.nearest([14, 50.5]), /poza/);
  assert.throws(() => g.nearest([15.9, 50.9]), /250 m/);
});

test('component preference never exceeds 250 m or invents links across a gap',()=>{
  const nodes=[[15.5,50.5],[15.501,50.5],[15.502,50.5],[15.5,50.503],[15.501,50.503]];
  const g=new WalkingGraph({bbox:[15,50,16,51],nodes,links:[[0,1],[1,0],[1,2],[2,1],[3,4],[4,3]]});
  const snapped=g.nearest([15.5,50.50301]);
  assert.equal(snapped.id,3);assert.ok(snapped.distance<2);
  assert.throws(()=>g.route(snapped.id,0),/Brak połączenia/);
  assert.equal(g.nearest([15.5,50.5028],50).id,3);
});

test('component labels do not change directed walking restrictions',()=>{
  const g=graph();
  const start=g.nearest([15.50051,50.50139]);
  assert.equal(g.component[0],g.component[2]);
  assert.ok(g.route(0,2).length>1);
  assert.throws(()=>g.route(2,0),/Brak połączenia/);
  assert.throws(()=>g.route(2,start.id),/Brak połączenia/);
});

test('Worker service snapping and planning use the same connected network',async()=>{
  const template=graph();
  const data={version:'test',bbox:template.bbox,nodes:Array.from({length:template.nodeCount},(_,i)=>template.point(i)),links:[[0,1],[1,2],[3,4]]};
  const service=createRoutingService(async()=>data);
  const nearest=await service({id:1,method:'nearest',args:[[15.50051,50.50139]]});
  assert.equal(nearest.error,undefined);
  const planned=await service({id:2,method:'plan',args:[[nearest.result.id,2]]});
  assert.equal(planned.error,undefined);assert.ok(planned.result.distance>0);
  assert.ok(planned.result.ids.every(id=>id<3));
});
