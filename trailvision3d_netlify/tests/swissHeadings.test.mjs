import test from 'node:test';
import assert from 'node:assert/strict';
import {sitePages} from '../site/render.mjs';
test('Swiss planning coverage heading follows PL, EN and DE on generated pages',()=>{
 const pages=sitePages();
 for(const [language,heading] of [['pl','Gdzie działa planowanie tras?'],['en','Where can I plan routes?'],['de','Wo kann ich Routen planen?']]){
  const html=pages.get((language==='pl'?'':'/'+language)+'/swiss-alps/');
  assert.ok(html.includes('<h2>'+heading+'</h2>'),language);
  if(language!=='pl'){assert.ok(!html.includes('Gdzie działa planowanie tras?'),language);assert.ok(!html.includes('<title>Berneński Oberland'),language);}
 }
});
