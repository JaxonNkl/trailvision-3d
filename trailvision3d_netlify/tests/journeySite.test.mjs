import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import vm from 'node:vm';
import {sitePages} from '../site/render.mjs';
import {JOURNEY_MESSAGES} from '../site/journey.mjs';

test('home and route catalogue keep complete, localized, directly linked content without the map engine',()=>{
 const pages=sitePages();
 for(const language of ['pl','en','de']){
  const prefix=language==='pl'?'':'/'+language;
  for(const path of ['/', '/trasy/']){
   const html=pages.get(prefix+path);
   assert.match(html,new RegExp('<html lang="'+language+'">'));
   assert.equal((html.match(/<h1[\s>]/g)||[]).length,1);
   assert.equal((html.match(/class="mountain-scene"/g)||[]).length,1);
   for(const asset of ['journey.css','site-transitions.css','mountain-scroll.js']){
    assert.ok(html.includes('/'+asset));assert.ok(existsSync(new URL('../public/'+asset,import.meta.url)));
   }
   const header=html.slice(html.indexOf('<header'),html.indexOf('</header>'));
   for(const section of ['pasma','trasy','poradnik'])assert.ok(header.includes('href="'+prefix+'/#'+section+'"'));
   assert.match(html,/CC BY-SA 4.0/);
   assert.doesNotMatch(html,/<canvas|cesiumStatic|src\/bootstrap|assets\/main-/);
  }
  const home=pages.get(prefix+'/');
  for(const id of ['karkonosze','izery','tatry','bieszczady','swiss-alps'])assert.ok(home.includes('href="'+prefix+'/'+id+'/"'));
  assert.equal((home.match(/loading="lazy"/g)||[]).length,5);
  if(language!=='pl')for(const source of Object.keys(JOURNEY_MESSAGES)){
   if(pages.get('/').includes('>'+source+'<'))assert.ok(!home.includes('>'+source+'<'),'Untranslated '+language+': '+source);
  }
 }
});

test('home navigation targets real inline sections while full route and guide pages remain available',()=>{
 const pages=sitePages();
 for(const prefix of ['', '/en', '/de']){
  const html=pages.get(prefix+'/');
  for(const id of ['pasma','trasy','poradnik'])assert.ok(html.includes('id="'+id+'"'));
  const shortcuts=html.match(/<nav class="journey-shortcuts"[\s\S]*?<\/nav>/)?.[0];
  assert.ok(shortcuts.includes('href="'+prefix+'/#trasy"'));
  assert.ok(html.includes('href="'+prefix+'/trasy/"'));
  assert.ok(html.includes('href="'+prefix+'/poradnik/mapy/"'));
  assert.ok(pages.has(prefix+'/trasy/'));assert.ok(pages.has(prefix+'/poradnik/mapy/'));
 }
});

function motionFixture(){
 const listeners=new Map(),frames=new Map(),classes=new Set();let next=0,disconnected=false;
 const reduced={matches:false,listeners:[],addEventListener(_,fn){this.listeners.push(fn);}};
 const small={matches:false,addEventListener(){}};
 const photo={style:{}},properties=new Map(),scene={style:{setProperty:(key,value)=>properties.set(key,value)}};
 const document={hidden:false,documentElement:{scrollHeight:10000},body:{matches:()=>true,classList:{add:name=>classes.add(name),remove:name=>classes.delete(name)}},querySelector:selector=>selector==='.mountain-photo'?photo:scene,querySelectorAll:()=>[],addEventListener:(name,fn)=>listeners.set(name,fn)};
 const context={document,innerHeight:800,scrollY:0,matchMedia:query=>query.includes('reduced-motion')?reduced:small,requestAnimationFrame:fn=>{const id=++next;frames.set(id,fn);return id;},cancelAnimationFrame:id=>frames.delete(id),addEventListener:(name,fn)=>listeners.set(name,fn),IntersectionObserver:class{observe(){}unobserve(){}disconnect(){disconnected=true;}}};
 context.window=context;vm.runInNewContext(readFileSync(new URL('../public/mountain-scroll.js',import.meta.url),'utf8'),context);
 const flush=()=>{const pending=[...frames.values()];frames.clear();pending.forEach(fn=>fn());};
 return {context,document,photo,properties,reduced,frames,classes,listeners,flush,disconnected:()=>disconnected};
}
test('descent coalesces scroll events, clamps progress and has no animation loop at rest',()=>{
 const f=motionFixture();assert.equal(f.frames.size,1);f.flush();assert.equal(f.frames.size,0);
 f.context.scrollY=1200;for(let i=0;i<20;i++)f.listeners.get('scroll')();assert.equal(f.frames.size,1);
 f.flush();assert.equal(f.properties.get('--journey-progress'),'0.5000');assert.equal(f.frames.size,0);
 f.context.scrollY=50000;f.listeners.get('scroll')();f.flush();assert.equal(f.properties.get('--journey-progress'),'1.0000');
 f.listeners.get('scroll')();f.listeners.get('pagehide')();assert.equal(f.frames.size,0);
});
test('changing reduced-motion preference restores static content and stops photographic movement',()=>{
 const f=motionFixture();f.flush();assert.ok(f.classes.has('motion-ready'));
 f.reduced.matches=true;f.reduced.listeners.forEach(fn=>fn());f.flush();
 assert.equal(f.photo.style.transform,'none');assert.equal(f.properties.get('--journey-progress'),'0');
 assert.ok(!f.classes.has('motion-ready'));assert.ok(f.disconnected());assert.equal(f.frames.size,0);
});
