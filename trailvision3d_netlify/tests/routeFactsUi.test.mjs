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
 assert.match(read('planner.ts'),/km\$\{Number\.isFinite\(point\[2\]\)\?` · \$\{Math\.round\(point\[2\]\)\} m`:''\}/);
});

test('desktop shows the panel at the right of the map in planning; phones show it in the plan sheet',()=>{
 const css=read('style.css');
 assert.match(css,/\.route-facts-floating\{position:absolute;top:158px;right:24px/);
 assert.match(css,/body:not\(\[data-mode=plan\]\) \.route-facts-floating\{display:none\}/);
 assert.match(css,/@media\(max-width:700px\)\{\.route-facts-floating\{display:none\}\.route-facts-inline:not\(\[hidden\]\)\{display:block/);
});
