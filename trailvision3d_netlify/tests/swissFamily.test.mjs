import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {groupMountainFamilies,publicMountains} from '../src/mountainGroups.mjs';import {SWISS_RANGES} from '../src/swissRanges.mjs';import {MOUNTAIN_CHOICES} from '../src/mapEntry.mjs';import {mountainGroupLinks} from '../src/mountainPicker.mjs';import {REGIONS} from '../site/catalog.mjs';import {sitePages} from '../site/render.mjs';import {activeMountainName} from '../src/activeRegion.mjs';import {createTranslator} from '../src/i18n/core.mjs';
const messages=JSON.parse(readFileSync(new URL('../src/i18n/messages.json',import.meta.url)));
test('Swiss Alps lists seven requested mountain ranges, with only verified maps enabled',()=>{
 const alps=groupMountainFamilies(MOUNTAIN_CHOICES).find(g=>g.id==='alpy');assert.equal(alps.name,'Alpy Szwajcarskie');assert.deepEqual(alps.mountains.map(r=>r.name),['Alpy Berneńskie','Alpy Glarneńskie','Alpy Lepontyńskie','Alpy Livigno','Alpy Retyckie','Alpy Pennińskie','Masyw Mont Blanc']);assert.equal(alps.mountains.filter(r=>r.planned).length,5);assert.deepEqual(alps.mountains.filter(r=>!r.planned).map(r=>r.regionId),['swiss-alps','swiss-engadin']);
 const publicList=publicMountains(REGIONS);assert.equal(publicList.filter(r=>r.id==='swiss-alps').length,1);assert.equal(publicList.filter(r=>r.id==='swiss-engadin').length,0);assert.equal(activeMountainName('?region=swiss-alps'),'Alpy Szwajcarskie · Alpy Berneńskie');assert.equal(activeMountainName('?region=swiss-engadin'),'Alpy Szwajcarskie · Alpy Retyckie');
});
test('map range list localizes names and preparation state without fake links or expanded graph coverage',()=>{
 for(const language of ['pl','en','de']){const tx=createTranslator(messages,language);for(const variant of ['list','cards']){
 const html=mountainGroupLinks({search:'?lang='+language,activeId:'swiss-engadin',translate:tx.text,variant});assert.equal((html.match(/aria-disabled="true"/g)||[]).length,5);for(const range of SWISS_RANGES){assert.ok(html.includes(tx.text(range.name)));if(!range.mapId)assert.ok(!html.includes('region='+range.id));}assert.ok(html.includes(tx.text('Dostępny obszar: Engadyna · Davos · Klosters')));assert.ok(html.includes('region=swiss-alps'));assert.ok(html.includes('region=swiss-engadin'));assert.equal((html.match(/aria-current="page"/g)||[]).length,1);
 }}
});
test('Swiss hub and menus expose geographic ranges, with planned ranges labelled and unavailable in every language',()=>{
 const pages=sitePages();for(const prefix of ['','/en','/de']){
 const language=prefix.slice(1)||'pl',tx=createTranslator(messages,language),home=pages.get(prefix+'/'),hub=pages.get(prefix+'/swiss-alps/'),area=pages.get(prefix+'/swiss-engadin/');assert.equal((home.match(/class="region-card journey-region journey-reveal"/g)||[]).length,11);assert.ok(!home.includes('data-region="swiss-engadin"'));assert.equal((home.match(/class="mountain-menu-planned"/g)||[]).length,5);assert.equal((hub.match(/class="swiss-range-planned"/g)||[]).length,5);
 for(const range of SWISS_RANGES){assert.ok(hub.includes(tx.text(range.name)));assert.ok(home.includes(tx.text(range.name)));}assert.match(hub,/id="oberland"/);assert.match(hub,/id="engadin"/);assert.match(hub,/region=swiss-alps/);assert.match(hub,/region=swiss-engadin/);assert.ok(area.includes('href="'+prefix+'/swiss-alps/"'));if(prefix)assert.doesNotMatch(hub,/>W przygotowaniu</);
 }
});
