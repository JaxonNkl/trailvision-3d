import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {sitePages,homePage,escape,ORIGIN} from '../site/render.mjs';
import {PUBLIC_TRIPS,REGIONS} from '../site/catalog.mjs';
import {resolveTripEntry} from '../src/routeEntry.mjs';
import {mountainUrl} from '../src/mapEntry.mjs';
test('public route pages exist as crawlable HTML with distinct titles and matching planner entries',()=>{
 const pages=sitePages();assert.equal(pages.size,180);const titles=new Set();
 for(const trip of PUBLIC_TRIPS){const path='/trasy/'+trip.slug+'/',html=pages.get(path);assert.ok(html);assert.match(html,/<h1>[^<]+<\/h1>/);assert.ok(html.includes(escape(trip.title)));const regionId=REGIONS.find(r=>r.id===trip.region).mapRegion;assert.ok(html.includes(escape(mountainUrl(trip.region,'?trasa='+encodeURIComponent(trip.id)))));assert.equal(resolveTripEntry('?region='+regionId+'&trasa='+trip.id).points.length,trip.points.length);titles.add(html.match(/<title>(.*?)<\/title>/)[1]);assert.ok(html.includes(ORIGIN+path));}
 assert.equal(titles.size,PUBLIC_TRIPS.length);for(const region of REGIONS){const html=pages.get('/'+region.id+'/');assert.ok(html.includes('/mapa/?region='+region.mapRegion));assert.ok(homePage().includes('href="/'+region.id+'/"'));}
});
test('route links accept only catalogue ids and never expose mutable catalogue points',()=>{
 assert.equal(resolveTripEntry('?trasa=https://example.com'),undefined);assert.equal(resolveTripEntry('?trasa=__proto__'),undefined);
 const original=resolveTripEntry('?trasa=karpacz-samotnia');const copy=resolveTripEntry('?trasa=karpacz-samotnia');copy.points[0].point[0]=0;assert.notEqual(original.points[0].point[0],0);
});
test('homepage is useful without JavaScript and never imports the map engine',()=>{
 const html=homePage();assert.match(html,/<h1>Twoje góry/);assert.ok(html.includes('Samotnia'));assert.ok(html.includes('Moich trasach'));assert.ok(!html.includes('/src/bootstrap'));assert.ok(!html.includes('<canvas'));assert.ok(!html.includes('aggregateRating'));
 assert.equal(escape('<script>"&'), '&lt;script&gt;&quot;&amp;');
});
test('route distance data is tied to the current graph and every curated route',()=>{
 const data=JSON.parse(readFileSync(new URL('../site/routes.json',import.meta.url))),region=JSON.parse(readFileSync(new URL('../src/region.json',import.meta.url)));
 assert.equal(data.networkVersions['karkonosze-izery'],region.routingVersion);assert.equal(Object.keys(data.routes).length,PUBLIC_TRIPS.length);
 for(const trip of PUBLIC_TRIPS){const r=data.routes[trip.id];assert.ok(r.distance>1000&&r.maxSnap<=250);assert.ok(r.outline.length>=2&&r.outline.length<=142);}
});
test('moving app entry preserves PWA identity and local route storage keys',()=>{
 const manifest=JSON.parse(readFileSync(new URL('../public/manifest.webmanifest',import.meta.url)));assert.equal(manifest.id,'/');assert.equal(manifest.scope,'/');assert.equal(manifest.start_url,'/mapa/');
 assert.match(readFileSync(new URL('../public/site-entry.js',import.meta.url),'utf8'),/display-mode: standalone/);
 assert.match(readFileSync(new URL('../src/savedRoutes.mjs',import.meta.url),'utf8'),/trailvision-my-routes-v1/);
});
