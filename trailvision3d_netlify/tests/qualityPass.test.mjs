import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {sitePages} from '../site/render.mjs';
import {PUBLIC_TRIPS} from '../site/catalog.mjs';
import {localizedPage} from '../site/localization.mjs';
import {createTranslator} from '../src/i18n/core.mjs';
import {routeWaypointSummary} from '../src/routeSummary.mjs';
import {plannerFixture} from './plannerFixture.mjs';
const messages=JSON.parse(readFileSync(new URL('../src/i18n/messages.json',import.meta.url),'utf8'));
const pages=sitePages();
test('all public skip links target their own focusable content without rewriting navigation links',()=>{
 for(const [path,html] of pages){assert.match(html,/<a class="skip-link" href="#tresc">/,path);assert.match(html,/<main id="tresc" tabindex="-1">/,path);}
 const html=localizedPage('<html lang="pl"><head></head><body><a href="#profil">Profil</a><a href="/#trasy">Trasy</a></body></html>','/trasy/test/','de');
 assert.ok(html.includes('href="#profil"'));assert.ok(html.includes('href="/de/#trasy"'));
});
test('all English and German route articles translate descriptions even when joined with planning copy',()=>{
 for(const language of ['en','de']){
  const tx=createTranslator(messages,language);
  for(const trip of PUBLIC_TRIPS){
   const html=pages.get('/'+language+'/trasy/'+trip.slug+'/');
   assert.notEqual(tx.text(trip.description),trip.description,trip.id);
   assert.ok(!html.includes(trip.description),language+' '+trip.id);
   assert.ok(!html.includes('pilot Szwajcarii:'),language+' footer');
  }
 }
});
test('localization safely escapes combined catalogue descriptions instead of interpreting markup',()=>{
 const html=localizedPage('<html lang="pl"><head></head><body><p>Pogoda w górach &lt;script&gt;test&lt;/script&gt;</p></body></html>','/trasy/test/','en');
 assert.ok(html.includes('Mountain weather &lt;script&gt;test&lt;/script&gt;'));
 assert.ok(!html.includes('<script>test</script>'));
 const direct=localizedPage('<html lang="pl"><head></head><body><p>Góry Izerskie</p></body></html>','/izery/','en');
 assert.ok(direct.includes('<p>Izery</p>'),'an exact dictionary result is not translated a second time');
});
test('a return route keeps its intermediate destination in both trip details and compact name',async()=>{
 const f=plannerFixture();await f.add([20.1,49.25],'Palenica Białczańska','start');await f.add([20.07,49.2],'Morskie Oko','via');await f.add([20.1,49.25],'Palenica Białczańska','end');
 assert.equal(f.el('trip-endpoints').textContent,'Palenica Białczańska → Morskie Oko → Palenica Białczańska');
 const points=[{name:'Palenica Białczańska'},{name:'Morskie Oko'},{name:'Palenica Białczańska'}];assert.equal(routeWaypointSummary(points,true),f.el('trip-endpoints').textContent);
 const long=Array.from({length:12},(_,i)=>({name:'Punkt '+i})),before=structuredClone(long);assert.equal(routeWaypointSummary(long,true),'Punkt 0 → Punkt 1 → … → Punkt 11');assert.equal(routeWaypointSummary(long).split(' → ').length,12);assert.deepEqual(long,before);
 assert.equal(routeWaypointSummary([{name:'<b>Usuń</b>'},{name:'Zapisz'}],true),'<b>Usuń</b> → Zapisz');
});
test('the current guide explains summary, options, visible weather, saving and opt-in foreground GPS in all languages',()=>{
 for(const [language,terms] of [['pl',['Podsumowanie','Opcje trasy','Pogoda w górach','GPS','Szczegóły trasy']],['en',['Summary','Route options','Mountain weather','GPS','Route details']],['de',['Übersicht','Routenoptionen','Bergwetter','GPS','Routendetails']]]){
  const html=pages.get((language==='pl'?'':'/'+language)+'/poradnik/mapy/');for(const term of terms)assert.ok(html.includes(term),language+' '+term);
  assert.match(html,/<svg[^>]+role="img"/);assert.ok(html.includes(language==='de'?'Oberflächenschema':language==='en'?'Interface diagram':'Schemat interfejsu'));
  if(language!=='pl')assert.ok(!html.includes('Tryb działa przy otwartej aplikacji'));
 }
});
test('the map document opts in before bootstrap, matching the outgoing site transition with reduced-motion fallback',()=>{
 const html=readFileSync(new URL('../mapa/index.html',import.meta.url),'utf8');assert.ok(html.indexOf('/site-transitions.css')<html.indexOf('/src/bootstrap.ts'));
 const css=readFileSync(new URL('../public/site-transitions.css',import.meta.url),'utf8');assert.match(css,/@view-transition\{navigation:auto\}/);assert.match(css,/@media\(prefers-reduced-motion:reduce\)/);assert.match(css,/@view-transition\{navigation:none\}/);
});
