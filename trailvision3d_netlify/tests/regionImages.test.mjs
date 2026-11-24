import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
import {sitePages} from '../site/render.mjs';
const source=readFileSync(new URL('../public/region-images.js',import.meta.url),'utf8');
function fixture(observer=true){
 const images=[0,1,2].map(n=>({dataset:{src:'/image-'+n+'.webp',srcset:'/small-'+n+'.webp 480w, /large-'+n+'.webp 960w'},src:'placeholder',loading:'lazy'}));
 let callback,options;const observed=new Set(),loaded=[];
 const context={document:{querySelectorAll:()=>images},window:{}};
 if(observer){context.IntersectionObserver=class{constructor(cb,o){callback=cb;options=o;}observe(i){observed.add(i);}unobserve(i){observed.delete(i);loaded.push(i);}};context.window.IntersectionObserver=context.IntersectionObserver;}
 vm.runInNewContext(source,context);return {images,observed,loaded,options,enter:entries=>callback(entries)};
}
test('far-away photos have no network source until they approach the viewport',()=>{
 const f=fixture();assert.equal(f.observed.size,3);assert.ok(f.images.every(i=>i.src==='placeholder'));
 f.enter([{target:f.images[0],isIntersecting:false},{target:f.images[1],isIntersecting:true}]);
 assert.equal(f.images[0].src,'placeholder');assert.equal(f.images[1].src,'/image-1.webp');assert.equal(f.images[1].loading,'eager');assert.ok(f.images[1].srcset.includes('960w'));assert.equal(f.images[1].dataset.src,undefined);assert.equal(f.observed.size,2);
});
test('browsers without the observer still show every mountain photo',()=>{
 const f=fixture(false);assert.ok(f.images.every(i=>i.src.startsWith('/image-')&&i.loading==='eager'));
});
test('PL EN DE retain direct links, no-script photos and responsive images',()=>{
 for(const prefix of ['','/en','/de']){
  const html=sitePages().get(prefix+'/');
  assert.equal((html.match(/data-region-image/g)||[]).length,11);assert.equal((html.match(/<noscript><img/g)||[]).length,11);
  assert.match(html,/region-images\.js\?v=[a-f0-9]{12}/);assert.match(html,/card-480\.webp 480w/);assert.match(html,/card-1440\.webp 1440w/);
 }
});
test('the prepared photos have reproducible hashes, three sizes and bounded card bytes',()=>{
 const manifest=JSON.parse(readFileSync(new URL('../site/region-card-assets.json',import.meta.url),'utf8'));
 assert.equal(Object.keys(manifest.images).length,11);
 for(const entry of Object.values(manifest.images)){
  assert.deepEqual(entry.files.map(f=>f.width),[480,960,1440]);
  for(const file of entry.files){const b=readFileSync(new URL('../public/images/'+file.filename,import.meta.url));assert.equal(b.length,file.bytes);assert.equal(createHash('sha256').update(b).digest('hex'),file.sha256);assert.ok(b.length<240000);}
 }
});
