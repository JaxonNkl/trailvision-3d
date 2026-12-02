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
   assert.doesNotMatch(html,/<canvas|cesiumStatic|\/cesium-[0-9]|src\/bootstrap|assets\/main-|journey-trace/);
  }
  const home=pages.get(prefix+'/');
  for(const id of ['karkonosze','izery','tatry','bieszczady','swiss-alps','rudawy-janowickie','gory-sowie','gory-stolowe','masyw-snieznika'])assert.ok(home.includes('href="'+prefix+'/'+id+'/"'));
  assert.equal((home.match(/loading="lazy"/g)||[]).length,11);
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
  assert.ok(!html.includes('class="journey-shortcuts"'),'the hero has one way down, not a second shortcut row');
  assert.match(html,/href="[^"]*#trasy"/);
  // Sections follow the header tabs (Góry, Trasy, Poradnik), so the slider moves left to right.
  const order=['id="pasma"','id="trasy"','id="mapa"','id="poradnik"','class="section faq"'].map(mark=>html.indexOf(mark));
  assert.deepEqual([...order].sort((a,b)=>a-b),order,'Góry, Trasy, Ruszaj, then "Jak to działa" next to the FAQ');
  assert.ok(html.indexOf('class="journey-credits"')>html.indexOf('class="section faq"'),'photo credits sit at the end of the page');
  assert.ok(html.includes('href="'+prefix+'/trasy/"'));
  assert.ok(html.includes('href="'+prefix+'/poradnik/mapy/"'));
  assert.ok(pages.has(prefix+'/trasy/'));assert.ok(pages.has(prefix+'/poradnik/mapy/'));
 }
});

function motionFixture(withNavigation=false,{mobile=false,reduce=false}={}){
 const listeners=new Map(),frames=new Map(),classes=new Set();let next=0,disconnected=false,clock=0;
 const reduced={matches:reduce,listeners:[],addEventListener(_,fn){this.listeners.push(fn);}};
 const small={matches:mobile,addEventListener(){}};
 const photo={style:{}},properties=new Map(),scene={style:{setProperty:(key,value)=>properties.set(key,value)}};
 const sections=['pasma','trasy','poradnik'].map((id,index)=>({id,getBoundingClientRect:()=>({top:800+index*1000-context.scrollY,bottom:1800+index*1000-context.scrollY})}));
 const links=sections.map(section=>({hash:'#'+section.id,attributes:new Map(),setAttribute(key,value){this.attributes.set(key,value);},removeAttribute(key){this.attributes.delete(key);}}));
 const document={hidden:false,documentElement:{scrollHeight:10000},body:{matches:()=>true,classList:{add:name=>classes.add(name),remove:name=>classes.delete(name)}},querySelector:selector=>selector==='.mountain-photo'?photo:selector==='.site-header'?{getBoundingClientRect:()=>({bottom:120})}:scene,querySelectorAll:selector=>!withNavigation?[]:selector==='main section[id]'?sections:selector==='.site-header>nav:first-of-type>a'?links:[],addEventListener:(name,fn)=>listeners.set(name,fn)};
 const context={document,innerWidth:mobile?390:1440,innerHeight:800,scrollY:0,matchMedia:query=>query.includes('reduced-motion')?reduced:small,requestAnimationFrame:fn=>{const id=++next;frames.set(id,fn);return id;},cancelAnimationFrame:id=>frames.delete(id),addEventListener:(name,fn)=>listeners.set(name,fn),IntersectionObserver:class{observe(){}unobserve(){}disconnect(){disconnected=true;}}};
 context.window=context;vm.runInNewContext(readFileSync(new URL('../public/mountain-scroll.js',import.meta.url),'utf8'),context);
 const flush=()=>{clock+=16.67;const pending=[...frames.values()];frames.clear();pending.forEach(fn=>fn(clock));};
 const settle=()=>{for(let i=0;frames.size&&i<100;i++)flush();assert.equal(frames.size,0);};
 return {context,document,photo,properties,links,reduced,frames,classes,listeners,flush,settle,disconnected:()=>disconnected};
}
test('descent coalesces scroll events, clamps progress and has no animation loop at rest',()=>{
 const f=motionFixture();assert.equal(f.frames.size,1);f.flush();assert.equal(f.frames.size,0);
 f.context.scrollY=1200;for(let i=0;i<20;i++)f.listeners.get('scroll')();assert.equal(f.frames.size,1);
 f.flush();assert.ok(Number(f.properties.get('--journey-progress'))>.38);assert.equal(f.frames.size,0);
 f.context.scrollY=50000;f.listeners.get('scroll')();f.flush();assert.equal(f.properties.get('--journey-progress'),'1.0000');
 f.listeners.get('scroll')();f.listeners.get('pagehide')();assert.equal(f.frames.size,0);
});
test('changing reduced-motion preference restores static content and stops photographic movement',()=>{
 const f=motionFixture();f.flush();assert.ok(f.classes.has('motion-ready'));
 f.reduced.matches=true;f.reduced.listeners.forEach(fn=>fn());f.flush();
 assert.equal(f.photo.style.transform,'none');assert.equal(f.properties.get('--journey-progress'),'0');
 assert.ok(!f.classes.has('motion-ready'));assert.ok(f.disconnected());assert.equal(f.frames.size,0);
});

test('section navigation follows scrolling in both directions, including reduced motion',()=>{
 const f=motionFixture(true);f.flush();
 const current=()=>f.links.filter(link=>link.attributes.has('aria-current')).map(link=>link.hash);
 assert.deepEqual(current(),[]);
 for(const [position,hash] of [[700,'#pasma'],[1700,'#trasy'],[2700,'#poradnik'],[700,'#pasma']]){
  f.context.scrollY=position;f.listeners.get('scroll')();f.flush();assert.deepEqual(current(),[hash]);
 }
 f.reduced.matches=true;f.context.scrollY=1700;f.listeners.get('scroll')();f.flush();assert.deepEqual(current(),['#trasy']);
 f.context.scrollY=5000;f.listeners.get('scroll')();f.flush();assert.deepEqual(current(),[]);assert.equal(f.frames.size,0);
});
test('guide precedes the planner promotion and all eleven compact summaries are localized',()=>{
 const pages=sitePages();
 for(const prefix of ['', '/en', '/de']){
  const html=pages.get(prefix+'/');assert.ok(html.indexOf('id="poradnik"')>html.indexOf('id="mapa"'));
  assert.equal((html.match(/class="region-description-short"/g)||[]).length,11);
  if(prefix)assert.ok(!html.includes('>Schroniska, wodospady i górskie grzbiety.<'));
 }
});

test('photographic descent continues through the full page rather than stopping after three screens',()=>{
 const f=motionFixture(true);f.flush();let previous=0,transform='';
 for(const y of [400,800,1800,2400,2800,4000,6000,9200]){
  f.context.scrollY=y;f.listeners.get('scroll')();f.flush();
  const progress=Number(f.properties.get('--journey-progress'));
  assert.ok(progress>previous,'Scene should keep descending at '+y);
  assert.notEqual(f.photo.style.transform,transform);
  previous=progress;transform=f.photo.style.transform;
 }
 assert.equal(previous,1);assert.equal(f.frames.size,0);
});
test('photo progression is reversible and stays bounded during overscroll and restored scroll',()=>{
 for(const mobile of [false]){
  const f=motionFixture(true,{mobile});f.flush();
  f.context.scrollY=1800;f.listeners.get('scroll')();f.settle();const middle=f.photo.style.transform;
  f.context.scrollY=9200;f.listeners.get('scroll')();f.settle();const end=f.photo.style.transform;
  assert.match(end,new RegExp('scale\\('+(mobile?'1.3800':'1.6200')+'\\)'));
  f.context.scrollY=30000;f.listeners.get('scroll')();f.flush();assert.equal(f.photo.style.transform,end);
  f.context.scrollY=1800;f.listeners.get('pageshow')();f.settle();assert.equal(f.photo.style.transform,middle);
  f.context.scrollY=-100;f.listeners.get('scroll')();f.settle();assert.equal(f.properties.get('--journey-progress'),'0.0000');
 }
});
test('hidden pages stop scheduling and restored visibility remeasures the descent',()=>{
 const f=motionFixture();f.flush();f.document.hidden=true;
 f.listeners.get('visibilitychange')();f.listeners.get('scroll')();assert.equal(f.frames.size,0);
 f.context.scrollY=8000;f.document.hidden=false;f.listeners.get('visibilitychange')();f.flush();
 assert.ok(Number(f.properties.get('--journey-progress'))>.9);assert.equal(f.frames.size,0);
});
test('reduced motion enabled before startup keeps photography static without hidden entrances',()=>{
 const f=motionFixture(true,{reduce:true});f.flush();
 assert.equal(f.photo.style.transform,'none');assert.ok(!f.classes.has('motion-ready'));
 f.context.scrollY=4000;f.listeners.get('scroll')();f.flush();assert.equal(f.photo.style.transform,'none');
});


test('compact public navigation keeps map access, grouped mountain cards and future coverage in all languages',()=>{
 const pages=sitePages();
 for(const [prefix,map,guide] of [['','Mapa','Jak to działa'],['/en','Map','How it works'],['/de','Karte','So funktioniert es']]){
  const home=pages.get(prefix+'/'),header=home.slice(home.indexOf('<header'),home.indexOf('</header>'));
  assert.match(header,/class="site-header-actions"/);assert.ok(header.includes('class="mobile-map-link"'));assert.ok(header.includes('<span>'+map+'</span>'));
  assert.ok(home.includes('<h2>'+guide+'</h2>'));assert.doesNotMatch(home,/<h2>Twój następny krok/);
  for(const family of ['sudety','karpaty','alpy'])assert.ok(home.includes('id="journey-family-'+family+'"'));
  assert.equal((home.match(/class="region-card journey-region journey-reveal"/g)||[]).length,11);
  assert.ok(header.indexOf('/swiss-engadin/')<header.indexOf('class="mountain-menu-future"'));
  assert.match(header,/<details class="mountain-menu-future"><summary>/);
 }
});

 test('Safari toolbar resize preserves the mobile photo and descent coordinates',()=>{
 const f=motionFixture(true,{mobile:true});f.settle();f.context.scrollY=9000;f.listeners.get('scroll')();f.settle();
 const transform=f.photo.style.transform,progress=f.properties.get('--journey-progress');
 f.context.innerHeight=900;f.listeners.get('resize')();f.settle();assert.equal(f.photo.style.transform,transform);assert.equal(f.properties.get('--journey-progress'),progress);
 f.context.innerHeight=760;f.listeners.get('resize')();f.settle();assert.equal(f.photo.style.transform,transform);
 f.context.innerWidth=844;f.context.innerHeight=390;f.listeners.get('resize')();f.settle();assert.equal(f.photo.style.transform,'');assert.equal(f.frames.size,0);
 });
test('mobile scroll has native ownership without JS catch-up frames or photo transforms',()=>{
 const f=motionFixture(true,{mobile:true});f.settle();assert.equal(f.photo.style.transform,'');
 for(const y of [100,2800,0,9200,-50]){f.context.scrollY=y;f.listeners.get('scroll')();f.flush();assert.equal(f.frames.size,0);assert.equal(f.photo.style.transform,'');}
 const g=motionFixture(true,{mobile:true,reduce:true});g.settle();assert.equal(g.photo.style.transform,'none');
});
test('all scenic pages load native mobile motion, with static and reduced-motion fallbacks',()=>{
 const pages=sitePages();for(const prefix of ['', '/en','/de'])for(const path of ['/', '/trasy/','/poradnik/mapy/','/swiss-oberland/'])assert.ok(pages.get(prefix+path).includes('/mobile-parallax.css'));
 const css=readFileSync(new URL('../public/mobile-parallax.css',import.meta.url),'utf8');assert.match(css,/@supports\(animation-timeline:scroll\(root block\)\)/);assert.match(css,/prefers-reduced-motion:reduce/);assert.match(css,/animation:none!important/);assert.ok(Buffer.byteLength(css)<1500);
});

test('native motion stylesheet and scroll script are versioned together on scenic pages',()=>{
 const pages=sitePages();for(const prefix of ['', '/en','/de'])for(const path of ['/', '/trasy/','/swiss-oberland/']){
 const html=pages.get(prefix+path);assert.match(html,/href="\/mobile-parallax\.css\?v=[a-f0-9]{12}"/);assert.match(html,/src="\/mountain-scroll\.js\?v=[a-f0-9]{12}"/);
 }
});

test('readability pass: ranges listed once, orphan-free groups, planner benefits, hidden public counter',()=>{
 const pages=sitePages();
 for(const prefix of ['','/en','/de']){
  const home=pages.get(prefix+'/');
  assert.doesNotMatch(home,/class="hero-regions"/,'the plan panel must not repeat the list of ranges');
  for(const count of home.matchAll(/class="region-grid journey-regions" data-count="(\d+)"/g))assert.ok(Number(count[1])>0);
  assert.equal((home.match(/<ul class="journey-planner-features">(?:<li>[^<]+<\/li>){4}<\/ul>/g)||[]).length,1);
  assert.match(home,/<link rel="stylesheet" href="\/ux\.css\?v=[0-9a-f]{12}">/);
  assert.match(home,/class="visit-count" data-visit-count aria-live="polite" hidden>/,'the counter still counts, but is not shown');
 }
 const css=readFileSync(new URL('../public/ux.css',import.meta.url),'utf8');
 assert.match(css,/\.eyebrow\{font-size:11px!important/);
 assert.match(css,/data-count="4"\]>\.journey-region/);assert.match(css,/data-count="1"\]>\.journey-region\{grid-column:1\/-1/);
});

test('cards show an effort level derived only from walking time and ascent',async()=>{
 const {tripEffort,trimRetrace}=await import('../site/tripEffort.mjs');
 assert.equal(tripEffort({walkingMinutes:150,up:450}),1);assert.equal(tripEffort({walkingMinutes:151,up:100}),2);
 assert.equal(tripEffort({walkingMinutes:301,up:100}),3);assert.equal(tripEffort({walkingMinutes:120,up:951}),3);
 assert.equal(tripEffort({walkingMinutes:null,up:300}),null,'missing heights are unknown, not light');
 assert.deepEqual(trimRetrace(['a','b','c','x','y','c','b','a']),['a','b','c','x','y','c']);assert.deepEqual(trimRetrace(['a','b','c','d']),['a','b','c','d']);
 const pages=sitePages();
 for(const [prefix,word] of [['','Wysiłek: '],['/en','Effort: '],['/de','Anstrengung: ']]){
  const html=pages.get(prefix+'/');assert.ok((html.match(/class="effort effort-[123]"/g)||[]).length>=40);assert.ok(html.includes(word),prefix);
  assert.match(html,/data-minutes="\d+" data-up="\d+"/);
 }
});
