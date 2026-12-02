import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=path=>fs.readFileSync(new URL('../src/'+path,import.meta.url),'utf8');

test('only useful kinds of places are listed along the route, with a short label',async()=>{
 const source=read('routeFactsUi.ts');
 for(const [category,label] of [['Nocleg / schronisko','schronisko'],['Schronisko','schronisko'],['Szczyt','szczyt'],['Przełęcz','przełęcz'],['Stacja / przystanek','przystanek'],['Wyciąg / kolej','kolej linowa'],['Wodospad','wodospad'],['Punkt widokowy','punkt widokowy']])
  assert.ok(new RegExp(label).test(source),label+' for '+category);
 for(const skipped of ['Miejscowość','Skała / formacja','Przyroda / atrakcja','Obiekt'])
  assert.ok(!/miejscowo|skał|przyroda|obiekt/i.test(source.slice(source.indexOf('const KINDS'),source.indexOf('];',source.indexOf('const KINDS')))),skipped);
});

test('the planner keeps the panel in step with the route and the place catalogue',()=>{
 const planner=read('planner.ts');
 assert.match(planner,/draw\(\);savedRoutesUi\?\.refresh\(\);updateProfile\(\);refreshFacts\(\);/);
 assert.match(planner,/'atlas:places-ready',\(\)=>\{showCoverage\(\);refreshFacts\(\);\}/);
 assert.match(planner,/routeFactsUi\?\.update\(result,points\.map\(p=>p\.name\),options\.places\?\.\(\)\?\?\[\]\)/);
 assert.match(planner,/select:showRoutePoint,/,'the profile and the panel share one way of showing a point');
 assert.match(planner,/for \(const mark of kilometreMarks\(result\.points\)\)/);
 assert.match(read('main.ts'),/places:\(\)=>\[\.\.\.planningSearch,\.\.\.new Set\(objectInfo\.values\(\)\)\]/);
});

test('the profile label does not print NaN before heights arrive',()=>{
 assert.match(read('planner.ts'),/currentLocale\(\),2\)\}\$\{Number\.isFinite\(point\[2\]\)\?` · \$\{Math\.round\(point\[2\]\)\} m`:''\}/);
});

test('desktop shows the panel at the right of the map in planning; phones show it in the plan sheet',()=>{
 const css=read('style.css');
 assert.match(css,/\.route-facts-floating\{position:absolute;top:158px;right:24px/);
 assert.match(css,/body:not\(\[data-mode=plan\]\) \.route-facts-floating\{display:none\}/);
 assert.match(css,/@media\(max-width:700px\)\{\.route-facts-floating\{display:none\}\.route-facts-inline:not\(\[hidden\]\)\{display:block/);
});

test('hotels and guest houses do not appear as huts along the route; real huts and unknown lodging do',async()=>{
 const {MOUNTAIN_HUT,planningPlaces}=await import('../src/planningCatalog.mjs');
 assert.equal(MOUNTAIN_HUT({tourism:'alpine_hut'}),true);assert.equal(MOUNTAIN_HUT({tourism:'hotel'}),false);assert.equal(MOUNTAIN_HUT({amenity:'shelter'}),true);
 const places=planningPlaces({huts:[{lon:19.03,lat:49.68,tags:{name:'Schronisko PTTK Skrzyczne',tourism:'alpine_hut'}},{lon:19.02,lat:49.71,tags:{name:'Hotel Belvedere',tourism:'hotel'}}]});
 assert.deepEqual(places.map(p=>[p.name,p.mountainHut]),[['Schronisko PTTK Skrzyczne',true],['Hotel Belvedere',false]]);
 const source=read('routeFactsUi.ts');
 assert.match(source,/place\.mountainHut===false&&factKind\(place\.category\)==='schronisko'/);
});
