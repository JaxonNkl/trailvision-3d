import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {deferSkyBox,STARS_VISIBLE_HEIGHT} from '../src/deferredSkyBox.mjs';

const sceneWith=skyBox=>{const scene={skyBox,renders:0,requestRender(){scene.renders++;}};return scene;};

test('the sky box is detached before the first frame and the same one is restored once',()=>{
 const stars={name:'default stars'},scene=sceneWith(stars);
 const deferred=deferSkyBox(scene);
 assert.equal(scene.skyBox,undefined);assert.equal(deferred.restored,false);
 assert.equal(deferred.restore(),true);assert.equal(scene.skyBox,stars);assert.equal(scene.renders,1);
 assert.equal(deferred.restore(),false);assert.equal(scene.renders,1);
});

test('stars return early only when the camera is high enough to see them',()=>{
 const stars={},scene=sceneWith(stars),deferred=deferSkyBox(scene);
 for(const height of [1646,12000,STARS_VISIBLE_HEIGHT-1,NaN,undefined])assert.equal(deferred.restoreAbove(height),false);
 assert.equal(scene.skyBox,undefined);
 assert.equal(deferred.restoreAbove(STARS_VISIBLE_HEIGHT),true);assert.equal(scene.skyBox,stars);
 assert.equal(deferred.restoreAbove(1e7),false);
});

test('a scene without a sky box is left alone',()=>{
 const scene=sceneWith(undefined),deferred=deferSkyBox(scene);
 assert.equal(deferred.restored,true);assert.equal(deferred.restore(),false);assert.equal(scene.skyBox,undefined);assert.equal(scene.renders,0);
});

test('start-up defers stars right after the viewer and restores them with the place catalog',()=>{
 const source=fs.readFileSync(new URL('../src/main.ts',import.meta.url),'utf8');
 const viewer=source.indexOf('viewer = new Cesium.Viewer("map"'),defer=source.indexOf('deferSkyBox(viewer.scene)'),render=source.indexOf('drawRoute();',viewer);
 assert.ok(viewer>0&&defer>viewer&&defer<render,'detached before anything is drawn');
 const catalog=source.slice(source.indexOf('const loadCatalog='),source.indexOf("document.dispatchEvent(new Event('atlas:places-ready'));",source.indexOf('const loadCatalog=')));
 assert.match(catalog,/catalogReadyMs[\s\S]*stars\.restore\(\)/);
});
