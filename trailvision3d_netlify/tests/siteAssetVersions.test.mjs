import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {sitePages} from '../site/render.mjs';
test('public pages reference matching content revisions for header styles and menu behavior',()=>{
 const pages=sitePages();
 for(const [path,html] of pages){
  for(const file of ['site.css','site-transitions.css','mountain-menu.css','mountain-menu.js']){
   const hash=createHash('sha256').update(readFileSync(new URL('../public/'+file,import.meta.url))).digest('hex').slice(0,12);
   assert.ok(html.includes('/'+file+'?v='+hash+'"'),path+' '+file);
   assert.ok(!html.includes('="/'+file+'"'),path+' unversioned '+file);
  }
 }
});
