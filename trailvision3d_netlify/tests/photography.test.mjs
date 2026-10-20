import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {sitePages} from '../site/render.mjs';
import {REGION_PHOTOS} from '../site/photography.mjs';
test('every range has a single moving photographic background and visible attribution',()=>{
 const pages=sitePages();
 for(const id of ['karkonosze','izery','tatry','bieszczady']){
  const html=pages.get('/'+id+'/');
  assert.equal((html.match(/class="mountain-scene"/g)||[]).length,1);
  assert.match(html,/mountain-scroll.js/);assert.match(html,/class="photo-credit"/);assert.match(html,/creativecommons.org\/licenses\/by-sa\//);
  assert.ok(!html.includes('/src/bootstrap'));assert.match(html,/fetchpriority="high"/);
  for(const other of Object.keys(REGION_PHOTOS).filter(other=>other!==id))assert.ok(!html.includes('/images/'+other+'-'));
  for(const path of html.matchAll(/(?:src|srcset)="([^\"]+)"/g))for(const asset of path[1].split(',').map(part=>part.trim().split(' ')[0]))if(asset.startsWith('/images/'))assert.ok(existsSync(new URL('../public'+asset,import.meta.url)),asset);
 }
 const motion=readFileSync(new URL('../public/mountain-scroll.js',import.meta.url),'utf8');assert.match(motion,/prefers-reduced-motion/);
});
