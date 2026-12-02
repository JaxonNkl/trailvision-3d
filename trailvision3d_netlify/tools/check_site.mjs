import {readFileSync,existsSync,statSync} from 'node:fs';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import {sitePages,ORIGIN} from '../site/render.mjs';
const root=resolve(import.meta.dirname,'../dist'),titles=new Set(),descriptions=new Set(),pages=sitePages();
for(const path of pages.keys()){
 const html=readFileSync(root+path+'index.html','utf8');
 assert.equal((html.match(/<h1[\s>]/g)||[]).length,1,path+' needs one h1');
 const title=html.match(/<title>(.*?)<\/title>/s)?.[1],description=html.match(/name="description" content="([^"]+)"/)?.[1];
 assert.ok(title&&!titles.has(title),'Duplicate or missing title: '+path);titles.add(title);
 assert.ok(description&&!descriptions.has(description),'Duplicate or missing description: '+path);descriptions.add(description);
 assert.ok(html.includes('rel="canonical" href="'+ORIGIN+path+'"'),'Wrong canonical: '+path);
 assert.ok(!html.includes('noindex'),'Public page must be indexable: '+path);
 for(const block of html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs))assert.ok(JSON.parse(block[1])['@graph'].some(item=>item.url===ORIGIN+path));
 for(const link of html.matchAll(/(?:href|src)="(\/[^"#]*)"/g)){
  const url=new URL(link[1],ORIGIN);let target=root+decodeURIComponent(url.pathname);
  if(url.pathname.endsWith('/'))target+='index.html';
  assert.ok(existsSync(target),'Broken internal link '+link[1]+' from '+path);
 }
 assert.ok(!/src="[^"]*(?:cesium|bootstrap|assets\/main-)/i.test(html),'Public page loads map before intent: '+path);
 assert.ok(Buffer.byteLength(html)<100000,'Public page exceeds 100 kB HTML budget: '+path);
}
const sitemap=readFileSync(root+'/sitemap.xml','utf8');
assert.equal((sitemap.match(/<loc>/g)||[]).length,pages.size);
for(const path of pages.keys())assert.ok(sitemap.includes('<loc>'+ORIGIN+path+'</loc>'));
assert.ok(!sitemap.includes('/mapa/'));assert.ok(!sitemap.includes('/404'));
assert.match(readFileSync(root+'/robots.txt','utf8'),/Sitemap: https:\/\/trailvision\.pl\/sitemap\.xml/);
assert.match(readFileSync(root+'/404.html','utf8'),/noindex,follow/);
assert.match(readFileSync(root+'/mapa/index.html','utf8'),/noindex,follow/);
for(const [path,language] of [['/poradnik/mapy/','pl'],['/en/poradnik/mapy/','en'],['/de/poradnik/mapy/','de']]){
 const html=readFileSync(root+path+'index.html','utf8');
 assert.match(html,/map-guide-gallery[\s\S]*<svg[\s\S]*<svg/,'Map guide needs two screen illustrations: '+path);
 assert.match(html,/data-visit-count/,'Visit count missing from public page: '+path);
 assert.match(html,new RegExp('<html lang="'+language+'">'),'Guide language mismatch: '+path);
}
assert.ok(existsSync(root+'/visit-counter.js'),'Visit counter client missing');
assert.ok(statSync(root+'/site.css').size<25000);assert.ok(statSync(root+'/site-entry.js').size<1500);
assert.ok(statSync(root+'/route-discovery.js').size<5200,'Route discovery exceeds the public-site budget (filters, sorting and shortcuts)');
assert.ok(statSync(root+'/journey.css').size<16000,'Scenic styles exceed the public-site budget');
assert.ok(statSync(root+'/ux.css').size<3000,'Readability layer exceeds the public-site budget');
assert.ok(statSync(root+'/site-transitions.css').size<4000,'Document transitions exceed the public-site budget');
assert.ok(statSync(root+'/mountain-scroll.js').size<5000,'Scenic motion exceeds the public-site budget');
assert.ok(statSync(root+'/nav-slider.js').size<9000,'Header slider script exceeds the public-site budget');
assert.ok(statSync(root+'/nav-slider.css').size<2500,'Header slider styles exceed the public-site budget');
assert.ok(readFileSync(root+'/images/trailvision-share.png').subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex')));
console.log('SEO verified:',pages.size,'static pages, unique metadata, JSON-LD, links, sitemap and lightweight entry');
