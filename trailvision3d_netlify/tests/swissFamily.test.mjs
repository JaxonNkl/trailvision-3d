import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {groupMountainFamilies,publicMountains} from '../src/mountainGroups.mjs';import {MOUNTAIN_CHOICES} from '../src/mapEntry.mjs';import {mountainGroupLinks} from '../src/mountainPicker.mjs';import {REGIONS} from '../site/catalog.mjs';import {sitePages} from '../site/render.mjs';import {activeMountainName} from '../src/activeRegion.mjs';import {createTranslator} from '../src/i18n/core.mjs';
const messages=JSON.parse(readFileSync(new URL('../src/i18n/messages.json',import.meta.url)));
test('Swiss Alps is one public mountain family with two areas, not two mountain ranges',()=>{
 const groups=groupMountainFamilies(MOUNTAIN_CHOICES),alps=groups.find(g=>g.id==='alpy');assert.equal(alps.mountains.length,1);assert.equal(alps.mountains[0].name,'Alpy Szwajcarskie');assert.deepEqual(alps.mountains[0].children.map(c=>c.id),['swiss-alps','swiss-engadin']);assert.deepEqual(alps.mountains[0].children.map(c=>c.name),['Oberland Berneński','Engadyna']);
 const publicList=publicMountains(REGIONS);assert.equal(publicList.filter(r=>r.id==='swiss-alps').length,1);assert.equal(publicList.filter(r=>r.id==='swiss-engadin').length,0);
 for(const id of ['swiss-alps','swiss-engadin'])assert.match(activeMountainName('?region='+id+'&pasmo='+id),/^Alpy Szwajcarskie · /);
});
test('map family selector localizes parent and areas, auto-opens active Swiss area and preserves URLs',()=>{
 for(const language of ['pl','en','de']){const tx=createTranslator(messages,language);for(const variant of ['list','cards']){
 const html=mountainGroupLinks({search:'?lang='+language,activeId:'swiss-engadin',translate:tx.text,variant});assert.match(html,/<details class="mountain-family" open>/);assert.ok(html.includes('<summary>'+tx.text('Alpy Szwajcarskie')));for(const area of ['Oberland Berneński','Engadyna'])assert.ok(html.includes('<strong>'+tx.text(area)+'</strong>'));assert.ok(html.includes('region=swiss-engadin'));assert.ok(html.includes('region=swiss-alps'));assert.equal((html.match(/aria-current="page"/g)||[]).length,1);
 }}
});
test('Swiss hub, navigation and home consistently nest Engadin under the Swiss Alps in all languages',()=>{
 const pages=sitePages();for(const prefix of ['','/en','/de']){
 const home=pages.get(prefix+'/'),hub=pages.get(prefix+'/swiss-alps/'),area=pages.get(prefix+'/swiss-engadin/');assert.equal((home.match(/class="region-card journey-region journey-reveal"/g)||[]).length,9);assert.ok(!home.includes('data-region="swiss-engadin"'));assert.match(home,/<details class="mountain-menu-family">/);
 assert.match(hub,/id="oberland"/);assert.match(hub,/id="engadin"/);assert.match(hub,/region=swiss-alps/);assert.match(hub,/region=swiss-engadin/);assert.ok(hub.includes('href="'+prefix+'/swiss-engadin/"'));assert.ok(area.includes('href="'+prefix+'/swiss-alps/"'));
 if(prefix){assert.doesNotMatch(hub,/>Wybierz swój obszar\.</);assert.doesNotMatch(home,/>Oberland Berneński</);}
 }
});
