import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {groupMountains,groupMountainFamilies} from '../src/mountainGroups.mjs';
import {MOUNTAIN_CHOICES} from '../src/mapEntry.mjs';
import {mountainGroupLinks} from '../src/mountainPicker.mjs';
import {createTranslator} from '../src/i18n/core.mjs';
import {sitePages} from '../site/render.mjs';
const messages=JSON.parse(readFileSync(new URL('../src/i18n/messages.json',import.meta.url)));
test('map mountain groups preserve every choice exactly once in the same geographic order as the site',()=>{
 const groups=groupMountains(MOUNTAIN_CHOICES);
 assert.deepEqual(groups.map(g=>g.id),['sudety','karpaty','alpy']);
 assert.deepEqual(groups[1].mountains.map(m=>m.id),['tatry','beskid-slaski','beskid-zywiecki','bieszczady']);
 assert.deepEqual(groups[2].mountains.map(m=>m.id),['swiss-alps','swiss-engadin']);
 assert.equal(new Set(groups.flatMap(g=>g.mountains.map(m=>m.id))).size,MOUNTAIN_CHOICES.length);
});
test('both map selectors retain language, graph, selected mountain and canonical names',()=>{
 for(const language of ['pl','en','de'])for(const variant of ['list','cards']){
  const tx=createTranslator(messages,language),html=mountainGroupLinks({search:'?lang='+language+'&saved=test-id',hash:'#map',activeId:'gory-stolowe',translate:tx.text,variant});
  for(const group of groupMountainFamilies(MOUNTAIN_CHOICES))assert.ok(html.includes('>'+tx.text(group.name)+'</h3>'));
  const links=[...html.matchAll(/<a class="[^"]+" href="([^"]+)"([^>]*)>/g)];assert.equal(links.length,12);
  for(const [href,attributes] of links.map(m=>[m[1],m[2]])){
   const url=new URL(href.replaceAll('&amp;','&'),'https://trailvision.pl');const choice=MOUNTAIN_CHOICES.find(c=>c.id===url.searchParams.get('pasmo'));
   assert.ok(choice);assert.equal(url.searchParams.get('region'),choice.regionId);assert.equal(url.searchParams.get('lang'),language);assert.equal(url.searchParams.get('saved'),'test-id');assert.equal(url.hash,'#map');
   assert.equal(attributes.includes('aria-current="page"'),choice.id==='gory-stolowe');
  }
  if(language==='pl'){assert.ok(html.includes('<strong>Góry Izerskie</strong>'));assert.ok(html.includes('<strong>Góry Stołowe</strong>'));assert.ok(!html.includes('Górach'));}
 }
 const atlas=readFileSync(new URL('../src/atlasUi.ts',import.meta.url),'utf8'),boot=readFileSync(new URL('../src/bootstrap.ts',import.meta.url),'utf8');
 for(const source of [atlas,boot]){assert.ok(source.includes('mountainGroupLinks({'));assert.ok(source.includes('translate="no"'));assert.ok(source.includes("document.addEventListener('trailvision:language'"));}
 assert.ok(atlas.includes('<span>Góry</span>'));assert.ok(!atlas.includes('<span>Pasmo</span>'));
});
test('map guide has one responsive licensed mountain scene, readable article and localized alternatives',()=>{
 const pages=sitePages();for(const prefix of ['', '/en','/de']){
  const page=pages.get(prefix+'/poradnik/mapy/');assert.match(page,/scenic-guide/);
  assert.equal((page.match(/class="mountain-scene"/g)||[]).length,1);assert.ok(page.includes('/images/kotly-portrait-800.avif'));assert.ok(page.includes('/map-guide.css'));assert.ok(page.includes('/mountain-scroll.js'));
  assert.ok(page.includes('CC BY-SA 4.0'));assert.ok(page.includes('map-guide-gallery'));assert.ok(!page.includes('cesiumStatic')&&!/\/cesium-[0-9]/.test(page));
 }
});
