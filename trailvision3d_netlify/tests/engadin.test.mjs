import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {gunzipSync} from 'node:zlib';import {createHash} from 'node:crypto';
import {createSwissGraph,validateSwissGraph,planSwissRoute,createSwissRoutingService} from '../pilot-szwajcaria/routing.mjs';
import {getRegion,assertPlanRegion} from '../src/regionCatalog.mjs';import {swissPlaces} from '../src/swissRegions.mjs';import {insideSwissPilot,swissUx} from '../src/swissUx.mjs';
import {createSavedRoutes,parseRouteLibrary} from '../src/savedRoutes.mjs';import {capturePreviewDraft} from '../src/playbackSaveState.mjs';import {getTripCatalog} from '../src/tripCatalog.mjs';import {resolveTripEntry} from '../src/routeEntry.mjs';import {sitePages} from '../site/render.mjs';
const root=new URL('../',import.meta.url),json=p=>JSON.parse(readFileSync(new URL(p,root))),manifest=json('pilot-szwajcaria/engadin-manifest.json'),packed=readFileSync(new URL('public/data/swiss-pilot/'+manifest.file,root)),raw=gunzipSync(packed),data=validateSwissGraph(JSON.parse(raw),manifest),places=swissPlaces('swiss-engadin'),network=createSwissGraph(data,'mountain');
test('Engadine asset is bounded, hash verified, elevated and distinct from Bernese graph',()=>{
 assert.equal(createHash('sha256').update(raw).digest('hex'),manifest.hash);assert.equal(raw.length,manifest.bytes);assert.equal(packed.length,manifest.compressedBytes);assert.ok(packed.length<11e6);
 assert.deepEqual(data.bbox,getRegion('swiss-engadin').bbox);assert.equal(data.version,getRegion('swiss-engadin').routingVersion);assert.notEqual(data.version,getRegion('swiss-alps').routingVersion);
 for(const p of places){assert.equal(insideSwissPilot(p.point,'swiss-engadin'),true);assert.equal(insideSwissPilot(p.point),false);assert.ok(network.snap(p.point).distance<250);}
 for(const language of ['pl','en','de']){assert.match(swissUx('swiss-engadin',language).scope,/Engad/);assert.doesNotMatch(swissUx('swiss-engadin',language).outside,/Oberland/);}
});
test('all Engadine, Davos and Klosters towns connect with real LN02 heights and conservative unknown states',()=>{
 for(let i=1;i<places.length;i++){
 const route=planSwissRoute(network,data,[places[i-1].point,places[i].point]);assert.ok(route.distance>1000);assert.ok(route.up>=0&&route.down>=0);assert.equal(route.hasElevation,true);assert.equal(route.elevationDatum,'LN02');assert.ok(route.points.every(p=>p.length===3&&Number.isFinite(p[2])&&p[2]>500&&p[2]<5000));
 assert.equal(route.availability,'unknown');assert.equal(route.sac,'unknown');assert.equal(route.dogs,'unknown');assert.ok(Math.abs(route.categoryMetres.reduce((a,b)=>a+b,0)-route.distance)<1);
 }
});
test('yellow-only mode rejects absent trails and still connects Pontresina to Samedan',()=>{
 const hiking=createSwissGraph(data,'hiking');assert.throws(()=>hiking.snap(places[0].point),/NO_TRAIL/);const route=planSwissRoute(hiking,data,[places[1].point,places[2].point]);assert.equal(route.categoryMetres[1],0);assert.ok(route.distance>6000&&route.distance<6500);
});
test('Engadine worker protocol reports the selected identity and stable source IDs',async()=>{
 const service=createSwissRoutingService(async()=>data,'swiss-engadin');assert.equal((await service({id:1,method:'load'})).result.regionId,'swiss-engadin');
 const a=(await service({id:2,method:'nearest',args:[places[0].point,'mountain']})).result,b=(await service({id:3,method:'nearest',args:[places[1].point,'mountain']})).result;
 const reply=await service({id:4,method:'planIds',args:[[a.id,b.id],'mountain']});assert.ok(reply.result.distance>7000);assert.equal((await service({id:5,method:'nearest',args:[[8,46.6],'mountain']})).error,'OUTSIDE');
});
test('Engadine saves, category, backup, duplicates and 3D draft retain regional identity',()=>{
 let text=null;const library=createSavedRoutes({storage:{getItem:()=>text,setItem:(_,v)=>text=v},id:()=> 'engadin-record'}),draft={regionId:'swiss-engadin',networkVersion:data.version,points:places.slice(1,3).map(p=>({name:p.name,point:p.point})),routingOptions:{swissCategory:'hiking'}};
 const record=library.save('Engadin',draft);assert.equal(library.save('Engadin',draft).id,record.id);assert.equal(parseRouteLibrary(library.export())[0].regionId,'swiss-engadin');assert.equal(capturePreviewDraft({...draft,ready:true}).routingOptions.swissCategory,'hiking');assert.throws(()=>assertPlanRegion(record,'swiss-alps'));assert.equal(assertPlanRegion(record,'swiss-engadin').id,'swiss-engadin');
});
test('every Engadine catalogue route resolves, computes and has localized site entry',()=>{
 const pages=sitePages(),catalog=getTripCatalog('swiss-engadin');assert.equal(catalog.local.length,3);
 for(const trip of catalog.local){assert.equal(resolveTripEntry('?region=swiss-engadin&trasa='+trip.id).id,trip.id);const route=planSwissRoute(network,data,trip.points.map(p=>p.point));assert.ok(route.distance>10000&&route.distance<16000);}
 for(const language of ['pl','en','de']){const prefix=language==='pl'?'':'/'+language,page=pages.get(prefix+'/swiss-engadin/');assert.match(page,/region=swiss-engadin/);assert.match(page,/Tiia Monto/);assert.match(page,/by-sa\/4.0/);if(language==='de')assert.match(page,/3D-Planer öffnen/);if(language==='en')assert.match(page,/Open the 3D planner/);assert.match(pages.get(prefix+'/'),/swiss-engadin/);if(language!=='pl'){assert.doesNotMatch(page,/>Gdzie działa planowanie tras\?</);assert.doesNotMatch(page,/St\. Moritz, Pontresina, Samedan, Silvaplana i Sils\./);}}
});

test('Engadine route pages credit their actual graph and do not link to KPN or IMGW',()=>{const pages=sitePages();for(const trip of getTripCatalog('swiss-engadin').local){const page=pages.get('/trasy/'+trip.id+'/');assert.match(page,/lokalnej sieci swissTLM3D/);assert.match(page,/lokalnych danych swissTLM3D/);assert.doesNotMatch(page,/https:\/\/kpn\.gov|https:\/\/meteo\.imgw/);}});

test('Klosters–St. Moritz uses a connected elevated network with source categories, not a straight connector',()=>{
 const from=places.find(p=>p.id==='klosters'),to=places.find(p=>p.id==='st-moritz'),route=planSwissRoute(network,data,[from.point,to.point]);
 assert.ok(route.distance>60000&&route.distance<75000);assert.ok(route.up>1500&&route.up<3500);assert.ok(route.down>1000);assert.ok(route.points.length>5000);
 assert.ok(route.categoryMetres[1]>0);assert.equal(route.sac,'unknown');assert.equal(route.availability,'unknown');
 for(let i=1;i<route.ids.length;i++){const a=route.ids[i-1],b=route.ids[i];assert.ok(Math.abs(route.points[i][2]-route.points[i-1][2])<300,'No artificial altitude bridge');assert.ok(a!==b);}
});
test('swissNAMES3D huts have stable source IDs, real positions and no invented booking/availability data',()=>{
 const huts=json('src/swissHuts.json');for(const region of ['swiss-alps','swiss-engadin']){
  assert.ok(huts[region].length>10);const ids=new Set();for(const hut of huts[region]){
   assert.ok(!ids.has(hut.id));ids.add(hut.id);assert.match(hut.id,/^swissnames3d:/);assert.equal(insideSwissPilot([hut.lon,hut.lat],region),true);
   assert.ok(Number.isFinite(Number(hut.tags.ele)));assert.equal(hut.availability,'unknown');assert.equal(hut.website,undefined);assert.equal(hut.booking,undefined);
  }
 }
 assert.ok(huts['swiss-engadin'].some(h=>h.tags.name==='Kesch-Hütte SAC'));assert.ok(huts['swiss-engadin'].some(h=>h.tags.name==='Silvrettahütte SAC'));
});
