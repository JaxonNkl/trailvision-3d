import {preferPreparedSwissPlaces} from '../src/swissCatalog.mjs';
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {gunzipSync} from 'node:zlib';import {PUBLIC_TRIPS} from '../site/catalog.mjs';import {sitePages} from '../site/render.mjs';import {getTripCatalog} from '../src/tripCatalog.mjs';import {resolveTripEntry} from '../src/routeEntry.mjs';import {createSwissGraph,validateSwissGraph,planSwissRoute} from '../pilot-szwajcaria/routing.mjs';
const root=new URL('../',import.meta.url),json=p=>JSON.parse(readFileSync(new URL(p,root))),manifest=json('pilot-szwajcaria/graph-manifest.json'),data=validateSwissGraph(JSON.parse(gunzipSync(readFileSync(new URL('public/data/swiss-pilot/'+manifest.file,root)))),manifest),graph=createSwissGraph(data,'mountain'),trips=PUBLIC_TRIPS.filter(t=>t.region==='swiss-alps'),distances=json('site/routes.json');
test('six Bernese public hikes resolve to real regional plans and computed distances',()=>{
 assert.equal(trips.length,6);for(const trip of trips){assert.ok(getTripCatalog('swiss-alps').local.some(t=>t.id===trip.id));assert.equal(resolveTripEntry('?region=swiss-alps&trasa='+trip.id).id,trip.id);const route=planSwissRoute(graph,data,trip.points.map(p=>p.point));assert.equal(Math.round(route.distance),distances.routes[trip.id].distance);assert.ok(route.distance>5000&&route.distance<25000);assert.ok(route.snapped.every(p=>p.distance<250));assert.equal(route.availability,'unknown');assert.equal(route.sac,'unknown');}
});
test('Bernese cards appear on home, Swiss hub and route pages in PL/EN/DE without breaking page budgets',()=>{
 const pages=sitePages();for(const prefix of ['', '/en','/de']){
 const home=pages.get(prefix+'/'),hub=pages.get(prefix+'/swiss-oberland/');assert.ok(Buffer.byteLength(home)<100000);assert.ok(home.includes('data-route-region="swiss-alps"'));assert.ok([...home.matchAll(/data-route-region="([^"]+)"/g)].slice(0,3).some(m=>m[1]==='swiss-alps'));assert.ok(hub.includes('id="trasy-bernenskie"'));
 assert.equal((home.match(/id="route-diagram-background"/g)||[]).length,1);assert.ok(home.includes('href="#route-diagram-background"'));
 for(const trip of trips){assert.ok(home.includes('/trasy/'+trip.slug+'/'));assert.ok(hub.includes('/trasy/'+trip.slug+'/'));const page=pages.get(prefix+'/trasy/'+trip.slug+'/');assert.ok(page.includes('region=swiss-alps'));assert.match(page,/swissTLM3D/);assert.doesNotMatch(page,/https:\/\/kpn.gov|https:\/\/meteo.imgw/);if(prefix){assert.ok(!page.includes('Piesze podejście z Grindelwaldu'));assert.ok(!page.includes('Propozycja katalogu TRAILVISION'));assert.ok(!page.includes('ALPY SZWAJCARSKIE /'));}}
 if(prefix)assert.ok(!hub.includes('>Propozycje w Alpach Berneńskich<'));
 }
});

test('typed Swiss features replace nearby generic pins without hiding summit/station alternatives',()=>{
 const legacy=[{lon:8.05,lat:46.66,tags:{name:'First'}},{lon:7.5,lat:46.5,tags:{name:'First'}}],prepared=[{lon:8.05,lat:46.66,tags:{name:'First',natural:'peak'}},{lon:8.0501,lat:46.66,tags:{name:'First',public_transport:'station'}}];
 const result=preferPreparedSwissPlaces(legacy,prepared);assert.equal(result.length,3);assert.ok(!result.includes(legacy[0]));assert.ok(result.includes(legacy[1]));for(const p of prepared)assert.ok(result.includes(p));
});


test('Bernese Alps has a dedicated localized page and direct navigation like Engadin',()=>{
 const pages=sitePages();for(const prefix of ['', '/en','/de']){
  const hub=pages.get(prefix+'/swiss-alps/'),bernese=pages.get(prefix+'/swiss-oberland/'),home=pages.get(prefix+'/');
  assert.ok(bernese);assert.ok(bernese.includes('region=swiss-alps'));
  assert.ok(bernese.includes('swiss-alps-landscape'));assert.ok(home.includes('href="'+prefix+'/swiss-oberland/"'));
  assert.ok(hub.includes('href="'+prefix+'/swiss-oberland/"'));
  assert.ok(bernese.includes('rel="canonical" href="https://trailvision.pl'+prefix+'/swiss-oberland/"'));
  assert.equal((hub.match(/id="oberland"/g)||[]).length,1);
  for(const trip of trips)assert.ok(pages.get(prefix+'/trasy/'+trip.slug+'/').includes('href="'+prefix+'/swiss-oberland/"'));
  if(prefix)assert.doesNotMatch(bernese,/Grindelwald, Lauterbrunnen, Kandersteg, Adelboden i Meiringen/);
 }
});
