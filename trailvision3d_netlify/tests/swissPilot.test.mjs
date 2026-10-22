import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {COPY,TERRAIN_URL,IMAGE_LAYER,TRAIL_LAYER,VIEWS,PILOT_BOUNDS,QUALITY,tileUrl,terrainProbeValid,languageFrom,REGIO_CREDIT,OFFICIAL_MAP} from '../pilot-szwajcaria/config.mjs';
test('Swiss pilot uses official projected product tiles without third-party background imagery',()=>{
 assert.match(tileUrl(IMAGE_LAYER),/^https:\/\/wmts.geo.admin.ch\/1.0.0\/ch.swisstopo.swissimage-product\/default\/current\/3857\/\{z\}\/\{x\}\/\{y\}\.jpeg$/);
 assert.match(tileUrl(TRAIL_LAYER),/swisstlm3d-wanderwege.*png$/);assert.throws(()=>tileUrl('unreviewed-provider'));
 assert.deepEqual(new URLSearchParams(new URL(OFFICIAL_MAP).hash.split('?')[1]).get('layers').split(';'),[TRAIL_LAYER,'ch.astra.wanderland-sperrungen_umleitungen']);
 assert.match(TERRAIN_URL,/terrain.3d\/v1\/20250101\/$/);assert.match(REGIO_CREDIT,/TINITALY/);assert.match(REGIO_CREDIT,/Baden-Württemberg/);
});
test('terrain readiness requires two real, finite, nonzero regional samples',()=>{
 assert.equal(terrainProbeValid([{height:1038},{height:2020}]),true);
 for(const rows of [[],[{height:0},{height:0}],[{height:1000}],[{height:NaN},{height:2000}],[{height:undefined},{height:2000}],[{height:1000},{height:999999}]])assert.equal(terrainProbeValid(rows),false);
});
test('all pilot languages include the same messages and keep passability unknown',()=>{
 for(const [lang,copy] of Object.entries(COPY)){assert.deepEqual(Object.keys(copy).sort(),Object.keys(COPY.pl).sort());assert.ok(copy.unknown.length>50);assert.ok(copy.note.length>20);assert.ok(copy.safety.length>20);assert.equal(languageFrom('?lang='+lang),lang);}
 assert.equal(languageFrom('?lang=bad'),'pl');assert.equal(languageFrom(''),'pl');
});
test('camera presets remain inside the reviewed region and detail profile has bounded resources',()=>{
 for(const view of Object.values(VIEWS)){assert.ok(view.focus[0]>=PILOT_BOUNDS[0]&&view.focus[0]<=PILOT_BOUNDS[2]);assert.ok(view.focus[1]>=PILOT_BOUNDS[1]&&view.focus[1]<=PILOT_BOUNDS[3]);assert.ok(view.range>=5000&&view.range<=25000);}
 assert.ok(QUALITY.detail.error<QUALITY.balanced.error);assert.ok(QUALITY.detail.cache<=160);assert.ok(QUALITY.detail.resolution<=1.25);
});
test('pilot is isolated from public SEO, starts layers disabled and loads named Cesium exports only on demand',()=>{
 const html=readFileSync(new URL('../pilot-szwajcaria/index.html',import.meta.url),'utf8'),code=readFileSync(new URL('../pilot-szwajcaria/main.ts',import.meta.url),'utf8'),entry=readFileSync(new URL('../pilot-szwajcaria/cesium.ts',import.meta.url),'utf8');
 assert.match(html,/noindex,nofollow/);assert.doesNotMatch(html,/id="swiss-trails"[^>]*checked/);assert.match(code,/open\.onclick=.*start/);assert.match(code,/await import\('\.\/cesium'\)/);assert.doesNotMatch(code,/Ion\.|createWorldTerrain|localStorage|Overpass|\/api\//);assert.doesNotMatch(entry,/export \*/);
});
