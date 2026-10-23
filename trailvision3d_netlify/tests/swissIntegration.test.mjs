import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import zlib from 'node:zlib';
import manifest from '../pilot-szwajcaria/graph-manifest.json' with {type:'json'};
import {createSwissRoutingService} from '../pilot-szwajcaria/routing.mjs';
import {createSavedRoutes,routeFingerprint,parseRouteLibrary} from '../src/savedRoutes.mjs';
import {capturePreviewDraft} from '../src/playbackSaveState.mjs';
import {getRegion} from '../src/regionCatalog.mjs';import {mountainUrl} from '../src/mapEntry.mjs';import {loadTerrain} from '../src/terrainLoading.mjs';import {sitePages,homePage} from '../site/render.mjs';
const data=JSON.parse(zlib.gunzipSync(fs.readFileSync(new URL('../public/data/swiss-pilot/'+manifest.file,import.meta.url))));
test('main planner protocol uses stable source IDs across Swiss category graphs',async()=>{
 const service=createSwissRoutingService(async()=>data);const loaded=await service({id:1,method:'load'});assert.equal(loaded.result.regionId,'swiss-alps');assert.equal(loaded.result.version,getRegion('swiss-alps').routingVersion);
 const a=(await service({id:2,method:'nearest',args:[[8.03216743,46.62469482],'mountain']})).result,b=(await service({id:3,method:'nearest',args:[[7.90959024,46.59249878],'mountain']})).result;
 assert.deepEqual(a.point,data.nodes[a.id].slice(0,2));const route=(await service({id:4,method:'planIds',args:[[a.id,b.id],'mountain']})).result;assert.equal(route.hasElevation,true);assert.equal(route.elevationDatum,'LN02');assert.ok(route.distance>20000&&route.distance<30000);assert.ok(route.ids.every(id=>id>=0&&id<data.nodes.length));
 assert.equal((await service({id:5,method:'planIds',args:[[-1,b.id],'mountain']})).error,'INVALID');
 assert.equal((await service({id:6,method:'planIds',args:[[a.id,b.id],'hiking']})).error,'NO_PATH');
});
const draft={regionId:'swiss-alps',points:[{name:'A',point:[8.03,46.62]},{name:'B',point:[7.96,46.58]}],networkVersion:manifest.version,routingOptions:{swissCategory:'hiking'}};
test('Swiss category survives save, duplicate, backup and import with format-3 deduplication',()=>{
 let text=null,id=0;const library=createSavedRoutes({storage:{getItem:()=>text,setItem:(_,v)=>text=v},id:()=>String(++id)});
 const a=library.save('Alpy',draft);assert.equal(library.save('Alpy',draft).id,a.id);assert.equal(a.routingOptions.swissCategory,'hiking');assert.equal(library.duplicate(a).routingOptions.swissCategory,'hiking');
 const imported=parseRouteLibrary(library.export());assert.equal(imported[0].routingOptions.swissCategory,'hiking');assert.equal(JSON.parse(library.export()).version,3);
 assert.notEqual(routeFingerprint(draft),routeFingerprint({...draft,routingOptions:undefined}));assert.equal(routeFingerprint({...draft,routingOptions:{swissCategory:'mountain'}}),routeFingerprint({...draft,routingOptions:undefined}));
 const changed=library.update(a,'Alpy',{...draft,routingOptions:undefined});assert.equal(changed.routingOptions,undefined);
 const before=text;assert.throws(()=>library.save('Bad',{...draft,routingOptions:{swissCategory:'alpine'}}));assert.equal(text,before);
});
test('playback snapshots retain their saved category when the planner changes later',()=>{
 const source={...draft,ready:true,routingOptions:{swissCategory:'hiking'}};const captured=capturePreviewDraft(source);source.routingOptions.swissCategory='mountain';assert.equal(captured.routingOptions.swissCategory,'hiking');
});
test('public Swiss terrain can be validated without an ion token',async()=>{
 let created=false;const result=await loadTerrain({token:'',publicService:true,create:async()=>{created=true;return {ready:true};},validate:async p=>assert.equal(p.ready,true)});assert.equal(created,true);assert.equal(result.state,'ready');
});
test('homepage and Swiss region page link to the integrated planner with accurate coverage and photo licence',()=>{
 const pages=sitePages(),home=homePage(),swiss=pages.get('/swiss-alps/');assert.ok(home.includes('href="/swiss-alps/"'));assert.ok(swiss.includes('/mapa/?region=swiss-alps'));assert.ok(swiss.includes('Kanderstegu, Adelboden i Meiringen'));assert.ok(swiss.includes('Lauterbrunnen'));assert.ok(swiss.includes('by-sa/4.0/'));assert.ok(swiss.includes('Oleg.o.lyamin'));assert.doesNotMatch(home,/assets\/main-|cesiumStatic/);assert.match(mountainUrl('swiss-alps'),/region=swiss-alps/);assert.ok(pages.get('/en/swiss-alps/').includes('Bernese Oberland'));assert.ok(pages.get('/de/swiss-alps/').includes('Berner Oberland'));
});

import {insideSwissPilot,SWISS_BOUNDS,SWISS_UX} from '../src/swissUx.mjs';
test('Bernese Oberland coverage validates before routing without changing plans',()=>{const [w,s,e,n]=SWISS_BOUNDS;for(const point of [[w,s],[e,n],[8.03,46.62],[7.6756,46.495],[7.5628,46.4935],[8.1858,46.7274]])assert.equal(insideSwissPilot(point),true);for(const point of [[w-0.001,s],[e,n+0.001],[15,50],[NaN,46.6],null,[]])assert.equal(insideSwissPilot(point),false);for(const language of ['pl','en','de']){assert.ok(SWISS_UX[language].outside.includes('Oberland'));assert.ok(SWISS_UX[language].mountain.includes('SAC'));}});
