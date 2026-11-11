import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=path=>fs.readFileSync(new URL('../src/'+path,import.meta.url),'utf8');
const main=read('main.ts');

test('the map opens on the OSM map with marked trails switched on',()=>{
 assert.match(main,/<option value="map" selected>🗺 Mapa OSM<\/option>/);
 assert.match(main,/<input id="osm-trails" type="checkbox" checked\/>/);
 const reveal=main.slice(main.indexOf('app.dataset.mapReadyMs='),main.indexOf('removeStartup();',main.indexOf('app.dataset.mapReadyMs=')));
 assert.match(reveal,/showOsmGroup\("trails",true\)/,'trail data loads once the map is visible, not before');
});

test('satellite imagery is requested only when photos are shown',()=>{
 assert.match(main,/const imageryStartup=startBase==="map"\|\|startBase==="outdoor"\?Promise\.resolve\(\):loadSatellite\(\);/);
 assert.match(main,/loadSatellite=\(\)=>satelliteRequest\?\?=/,'repeated choices reuse one request');
 const apply=main.slice(main.indexOf('function applyBaseLayers(){'),main.indexOf('\n}\n',main.indexOf('function applyBaseLayers(){')));
 assert.match(apply,/if\(base!=="map"&&base!=="outdoor"&&!satelliteLayer\)void loadSatellite\?\.\(\);/);
 const change=main.slice(main.indexOf('(el("layer") as HTMLSelectElement).onchange'),main.indexOf('el("freecam").onclick'));
 assert.match(change,/applyBaseLayers\(\);/);
});

test('the opening view looks straight down, north up, unless 3D is on',()=>{
 assert.match(main,/const FLAT_PITCH=-90,TILTED_PITCH=-40;\nlet mapTilted=false,tiltGesture=false;/);
 const opening=main.slice(main.indexOf('function showOpeningView(){'),main.indexOf('viewer.camera.lookAt(',main.indexOf('function showOpeningView(){')));
 assert.match(opening,/const view=mapTilted\?scenic:\{\.\.\.scenic,heading:0,pitch:FLAT_PITCH/);
});

test('one 3D button on desktop and on phones tilts around the middle of the map and reports its state',()=>{
 assert.match(read('atlasUi.ts'),/<button id="map-tilt"[^>]*aria-pressed="false"/);
 assert.match(read('mobileAtlasUi.ts'),/<button id="mobile-tilt"[^>]*aria-pressed="false"/);
 const tilt=main.slice(main.indexOf('function setMapTilt('),main.indexOf('\n}\n',main.indexOf('function setMapTilt(')));
 assert.match(tilt,/mapCenterOnGround\(\)/);
 assert.match(tilt,/tilted\?TILTED_PITCH:FLAT_PITCH/);
 assert.match(tilt,/workspaceMode==="playback"&&!freeCamera&&playing\)\)return/,'a following 3D preview camera is left alone');
 assert.match(main,/closest\?\.\("#map-tilt,#mobile-tilt"\)\)setMapTilt\(!mapTilted\)/);
 assert.match(main,/camera\.moveEnd\.addEventListener\(\(\)=>\{\n\s*if\(!tiltGesture\)return;tiltGesture=false;\n\s*if\(workspaceMode==="playback"&&!freeCamera\)return;\n\s*const tilted=Cesium\.Math\.toDegrees\(viewer\.camera\.pitch\)>-75;/,'tilting by hand updates the button');
 assert.match(main,/createCameraRelease\(\{release:\(\)=>\{tiltGesture=true;/,'only a gesture on the map counts, never programmatic framing');
});

test('route framing in the planner follows the flat or tilted view',()=>{
 assert.match(main,/pitch:\(\)=>Cesium\.Math\.toRadians\(mapTilted\?-60:FLAT_PITCH\)/);
 assert.match(read('planner.ts'),/\.\.\.\(options\.pitch\?\{pitch:options\.pitch\(\)\}:\{\}\)/);
});

test('the flat map leaves terrain idle until a 3D view or preview is requested',()=>{
 assert.match(main,/const flatStart=!mapTilted&&workspaceMode!=="playback";\n\s*void Promise\.allSettled\(\[imageryStartup,flatStart\?Promise\.resolve\(\):ensureTerrain\(\)\]\)/);
 const reveal=main.slice(main.indexOf('app.dataset.mapReadyMs='),main.indexOf('removeStartup();',main.indexOf('app.dataset.mapReadyMs=')));
 assert.doesNotMatch(reveal,/activateTerrain|ensureTerrain/,'a flat view does not switch the terrain provider in the background');
 assert.match(main,/if\(tilted\)void ensureTerrain\(\)/,'button and manual tilt can request terrain');
 assert.match(main,/if\(next==="playback"\)void ensureTerrain\(\)/,'a route preview also requests terrain');
});

test('parent tiles wait until the map is shown; the screen pixel ratio picks the tourist tiles',()=>{
 assert.match(main,/viewer\.scene\.globe\.preloadAncestors=false;/);
 const reveal=main.slice(main.indexOf('app.dataset.mapReadyMs='),main.indexOf('removeStartup();',main.indexOf('app.dataset.mapReadyMs=')));
 assert.match(reveal,/viewer\.scene\.globe\.preloadAncestors=true;/);
 assert.match(main,/mapyTiles\("outdoor",MAPY_KEY,\{dpr:window\.devicePixelRatio\}\)/);
});

test('dragging the route works before 3D terrain arrives: the hit test uses the drawn (ground) height',()=>{
 const planner=read('planner.ts');
 const world=planner.slice(planner.indexOf('function routeWorld('),planner.indexOf('function groundAt('));
 assert.match(world,/const terrain=options\.terrain\(\);/);
 assert.match(world,/routeWorldCache\.terrain===terrain/,'the cache is rebuilt once terrain is in');
 assert.match(world,/!terrain\?0:/,'on the bare ellipsoid the line lies at height 0');
});
