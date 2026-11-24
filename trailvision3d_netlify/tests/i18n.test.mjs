import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createTranslator} from '../src/i18n/core.mjs';
import {languageFromUrl} from '../src/i18n/runtime.mjs';
import {localizeSource,localizationPlugin} from '../tools/localize_source.mjs';
import {sitePages,ORIGIN} from '../site/render.mjs';
const messages=JSON.parse(readFileSync(new URL('../src/i18n/messages.json',import.meta.url)));
test('every translated message retains its interpolation slots in both languages',()=>{
 for(const [source,pair] of Object.entries(messages)){assert.equal(pair.length,2);const slots=s=>[...new Set(s.match(/\{\{\d+\}\}/g)||[])].sort();for(const value of pair){assert.ok(value);assert.deepEqual(slots(value),slots(source),source);}}
});
test('translation leaves interpolated user names and markup untouched',()=>{
 const tx=createTranslator(messages,'de'),name='Usuń <img src=x onerror=alert(1)> {{9}}';
 assert.equal(tx.tag`Usuń zapis ${name}`,'Gespeicherte Tour '+name+' löschen');
 assert.equal(tx.tag`<button title="Usuń zapis ${name}">Usuń</button>`,'<button title="Gespeicherte Tour '+name+' löschen">Löschen</button>');
 assert.equal(tx.html('<input id="Usuń" value="Usuń" placeholder="Wybierz trasę"><script>Usuń</script>'),'<input id="Usuń" value="Usuń" placeholder="Tour wählen"><script>Usuń</script>');
});
test('translation switches back through canonical messages including dynamic slots',()=>{
 const de=createTranslator(messages,'de'),en=createTranslator(messages,'en');
 assert.equal(de.canonical('Gespeicherte Tour Morning hike löschen'),'Usuń zapis Morning hike');
 assert.equal(en.text(de.canonical('Gespeicherte Tour Morning hike löschen')),'Delete saved route Morning hike');
 assert.equal(de.text(' Zapisz trasę '),' Tour speichern ');
 assert.equal(de.text('Śnieżka'),'Śnieżka');
});
test('planner expandable controls translate their isolated text nodes in English and German',()=>{
 const en=createTranslator(messages,'en'),de=createTranslator(messages,'de');
 assert.equal(en.text('Więcej opcji'),'More options');assert.equal(de.text('Więcej opcji'),'Weitere Optionen');
 assert.equal(en.text('Przywróć ostatni szkic'),'Restore last draft');assert.equal(de.text('Przywróć ostatni szkic'),'Letzten Entwurf wiederherstellen');
});
test('Izery discovery, OSM status and the selected animation speed are translated in both UI languages',()=>{
 const en=createTranslator(messages,'en'),de=createTranslator(messages,'de');
 assert.equal(en.text('Góry Izerskie'),'Izery');assert.equal(de.text('Góry Izerskie'),'Isergebirge');
 assert.equal(en.text('Odkrywaj')+' '+en.text('Góry Izerskie'),'Explore Izery');assert.equal(de.text('Odkrywaj')+' '+de.text('Góry Izerskie'),'Entdecken Isergebirge');
 for(const source of ['Szczyt Gór Izerskich','Polana i schronisko','Szczyt na granicy polsko-czeskiej']){assert.notEqual(en.text(source),source);assert.notEqual(de.text(source),source);}
 assert.equal(en.text('×2 — domyślnie'),'×2 — default');assert.equal(de.text('×2 — domyślnie'),'×2 — Standard');
 assert.equal(en.text('Lokalny OSM: {{0}} punktów widokowych. Szlaki i nawierzchnie wczytywane niezależnie.').replace('{{0}}','42'),'Local OSM: 42 viewpoints. Trails and surfaces load independently.');
 assert.equal(de.text('Lokalny OSM: {{0}} punktów widokowych. Szlaki i nawierzchnie wczytywane niezależnie.').replace('{{0}}','42'),'Lokales OSM: 42 Aussichtspunkte. Wege und Oberflächen werden unabhängig geladen.');
 const status=tx=>tx.text('Lokalny OSM · {{0}}').replace('{{0}}',[['skały',236],['miejscowości',344],['przyroda i atrakcje',3373]].map(([label,count])=>tx.text(label)+': '+count).join(' · '));
 assert.equal(status(en),'Local OSM · rocks: 236 · towns: 344 · nature and attractions: 3373');
 assert.equal(status(de),'Lokales OSM · Felsen: 236 · Orte: 344 · Natur und Sehenswürdigkeiten: 3373');
});
test('language selection is explicit, has Polish fallback and preserves region and route query',()=>{
 const url=new URL('https://trailvision.pl/mapa/?region=tatry&trasa=tatry-ornak&lang=de#profile');
 assert.equal(languageFromUrl(url,'en'),'de');assert.equal(url.searchParams.get('trasa'),'tatry-ornak');
 assert.equal(languageFromUrl(new URL('https://trailvision.pl/mapa/')),'pl');
 assert.equal(languageFromUrl(new URL('https://trailvision.pl/mapa/'),'en'),'en');
 assert.equal(languageFromUrl(new URL('https://trailvision.pl/mapa/?lang=xx'),'en'),'pl');
 assert.equal(languageFromUrl(new URL('https://trailvision.pl/en/tatry/')),'en');
});
test('build translation preserves identifiers, types, user names and data fields',()=>{
 const source=`import {thing} from './things';type Mode='plan'|'playback';const model={id:'plan',name:'Śnieżka'};const observatory=places.find(p=>p.name==='Obserwatorium na Śnieżce');button.textContent='Zapisz trasę';button.textContent=item.name;const markup=\`<b>Usuń zapis \${item.name}</b>\`;`;
 const output=localizeSource(source,'/src/example.ts').code;
 assert.match(output,/name: 'Śnieżka'/);assert.ok(output.includes("p.name === 'Obserwatorium na Śnieżce'"));assert.match(output,/textContent = item.name/);assert.ok(output.includes('__tvT("Zapisz tras\\u0119")'));assert.match(output,/__tvTT/);assert.match(output,/type Mode = 'plan' \| 'playback'/);
});
test('public English and German pages are complete static alternatives with reciprocal SEO links',()=>{
 const pages=sitePages();assert.equal(pages.size,180);
 for(const [path,html] of pages){const lang=path.startsWith('/en/')?'en':path.startsWith('/de/')?'de':'pl';assert.ok(html.includes('<html lang="'+lang+'">'));for(const alternate of ['pl','en','de','x-default'])assert.ok(html.includes('hreflang="'+alternate+'"'));assert.ok(html.includes('rel="canonical" href="'+ORIGIN+path+'"'));if(lang!=='pl'){assert.ok(!html.includes('>Zaplanuj trasę<'));assert.ok(html.includes('lang='+lang));}}
 assert.match(pages.get('/en/'),/Your mountains/);assert.match(pages.get('/de/'),/Deine Berge/);
 assert.ok(pages.get('/en/poradnik/mapy/').includes('Open the map →'));
 assert.ok(pages.get('/de/poradnik/mapy/').includes('Karte öffnen →'));
});

test('map section identity is independent of its translated heading',()=>{
 const source=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8');
 assert.ok(source.includes('details.dataset.section = selectors.includes(".layer-controls")'));
});

test('translated PWA manifests retain identity, scope and matching launch language',()=>{
 const original=JSON.parse(readFileSync(new URL('../public/manifest.webmanifest',import.meta.url)));
 for(const lang of ['en','de']){const manifest=JSON.parse(readFileSync(new URL('../public/manifest-'+lang+'.webmanifest',import.meta.url)));assert.equal(manifest.id,original.id);assert.equal(manifest.scope,original.scope);assert.equal(manifest.lang,lang);assert.equal(manifest.start_url,'/mapa/?lang='+lang);assert.deepEqual(manifest.icons,original.icons);}
});

test('live weather distinguishes translated station observations from model forecasts',()=>{
 const en=createTranslator(messages,'en'),de=createTranslator(messages,'de');
 assert.equal(en.text('Pomiar · IMGW-PIB'),'Observation · IMGW-PIB');
 assert.equal(de.text('Pomiar · IMGW-PIB'),'Messung · IMGW-PIB');
 assert.equal(de.text('Prognoza na teraz · MET Norway'),'Aktuelle Vorhersage · MET Norway');
});

 test('build translation never changes planner roles into translated DOM identifiers',()=>{
 const source=`const roles=['start','end','via','edit'];for(const role of roles){document.getElementById(\`plan-\${role}-input\`).addEventListener('input',refresh);}button.textContent=t('start');`;
 const output=localizeSource(source,'/src/planner.ts').code;
 assert.doesNotMatch(output,/__tvT\(["']start["']\)/);
 for(const language of ['pl','en','de']){
  const t=createTranslator(messages,language).text;const lookups=[];
  Function('document','refresh','button','t',output)({getElementById:id=>({addEventListener:()=>lookups.push(id)})},()=>{},{},t);
  assert.deepEqual(lookups,['plan-start-input','plan-end-input','plan-via-input','plan-edit-input']);
 }
});

test('planning search categories stay canonical across languages for deduplication',()=>{
 const source=readFileSync(new URL('../src/planningCatalog.mjs',import.meta.url),'utf8');
 assert.equal(localizationPlugin().transform(source,'/app/src/planningCatalog.mjs'),undefined);
});
