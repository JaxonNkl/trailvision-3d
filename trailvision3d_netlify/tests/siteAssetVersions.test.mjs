import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {sitePages} from '../site/render.mjs';
test('public pages reference matching content revisions for header styles and menu behavior',()=>{
 const pages=sitePages();
 for(const [path,html] of pages){
  for(const file of ['site.css','site-transitions.css','mountain-menu.css','mountain-menu.js','visit-counter.js','site-entry.js','site-transitions.js']){
   const hash=createHash('sha256').update(readFileSync(new URL('../public/'+file,import.meta.url))).digest('hex').slice(0,12);
   if(!html.includes('/'+file))continue;
   assert.ok(html.includes('/'+file+'?v='+hash+'"'),path+' '+file);
   assert.ok(!html.includes('="/'+file+'"'),path+' unversioned '+file);
  }
 }
});

test('every public-site script and stylesheet is linked with a content revision',async()=>{
 const {VERSIONED_ASSETS}=await import('../site/assets.mjs');
 for(const [path,html] of sitePages()){
  for(const match of html.matchAll(/(?:href|src)="\/([a-z-]+\.(?:js|css))(\?v=[0-9a-f]{12})?"/g)){
   if(!VERSIONED_ASSETS.includes(match[1]))continue;
   assert.ok(match[2],path+' links '+match[1]+' without a revision');
  }
 }
});
