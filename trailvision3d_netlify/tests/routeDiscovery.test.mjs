import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {sitePages} from '../site/render.mjs';
import {PUBLIC_TRIPS} from '../site/catalog.mjs';

function fixture(isMobile=true){
 const cards=PUBLIC_TRIPS.map(trip=>({dataset:{routeRegion:trip.region},hidden:false}));
 const buttons=['all','karkonosze','izery','tatry','bieszczady','rudawy-janowickie','gory-sowie','gory-stolowe','masyw-snieznika','swiss-alps'].map(region=>({dataset:{region},attributes:{},setAttribute(key,value){this.attributes[key]=value;},closest(){return this;}}));
 const filters={hidden:true,querySelectorAll:()=>buttons,contains:button=>buttons.includes(button),addEventListener(_,fn){this.click=fn;}};
 const shown={},total={},count={hidden:true,querySelector:s=>s==='[data-shown]'?shown:total};
 const moreLabel={},lessLabel={},more={scrollIntoView(options){this.scroll=options;},hidden:true,attributes:{},setAttribute(key,value){this.attributes[key]=value;},querySelector:s=>s==='[data-more-label]'?moreLabel:lessLabel,addEventListener(_,fn){this.click=fn;}};
 const empty={hidden:true},mobile={matches:isMobile,addEventListener(_,fn){this.change=fn;}};
 const nodes={'.route-filters':filters,'.route-results-count':count,'.route-show-more':more,'.route-empty':empty};
 const root={querySelector:s=>nodes[s],querySelectorAll:()=>cards};
 vm.runInNewContext(readFileSync(new URL('../public/route-discovery.js',import.meta.url),'utf8'),{document:{querySelector:()=>root},matchMedia:()=>mobile});
 return {cards,buttons,filters,shown,total,count,more,empty,mobile,moreLabel,lessLabel,choose(region){filters.click({target:buttons.find(b=>b.dataset.region===region)});},visible(){return cards.filter(card=>!card.hidden);}};
}

test('discovery starts with three mobile ideas, expands and collapses without duplicating cards',()=>{
 const f=fixture();assert.equal(f.visible().length,3);assert.equal(f.shown.textContent,'3');assert.equal(f.total.textContent,String(PUBLIC_TRIPS.length));assert.equal(f.filters.hidden,false);
 f.more.click();assert.equal(f.visible().length,PUBLIC_TRIPS.length);assert.equal(f.more.attributes['aria-expanded'],'true');assert.equal(f.lessLabel.hidden,false);
 f.more.click();assert.equal(f.visible().length,3);assert.equal(f.more.attributes['aria-expanded'],'false');assert.equal(f.moreLabel.hidden,false);assert.equal(f.more.scroll.block,'center');
});
test('each range shows only its own ideas, resets expansion and exposes exactly one selected filter',()=>{
 const f=fixture();f.more.click();
 for(const region of ['karkonosze','izery','tatry','bieszczady','rudawy-janowickie','gory-sowie','gory-stolowe','masyw-snieznika']){
  f.choose(region);const expected=PUBLIC_TRIPS.filter(t=>t.region===region);
  assert.equal(f.total.textContent,String(expected.length));assert.equal(f.visible().length,Math.min(3,expected.length));
  assert.ok(f.visible().every(card=>card.dataset.routeRegion===region));assert.equal(f.empty.hidden,true);
  assert.deepEqual(f.buttons.filter(b=>b.attributes['aria-pressed']==='true').map(b=>b.dataset.region),[region]);
 }
 f.choose('swiss-alps');const swiss=PUBLIC_TRIPS.filter(t=>['swiss-alps','swiss-engadin'].includes(t.region));assert.equal(f.visible().length,Math.min(3,swiss.length));assert.equal(f.empty.hidden,Boolean(swiss.length));assert.equal(f.more.hidden,swiss.length<=3);assert.equal(f.total.textContent,String(swiss.length));assert.ok(f.visible().every(c=>['swiss-alps','swiss-engadin'].includes(c.dataset.routeRegion)));
 f.choose('all');assert.equal(f.visible().length,3);assert.equal(f.empty.hidden,true);
});
test('desktop limit is six and resizing respects an explicitly expanded list',()=>{
 const f=fixture(false);assert.equal(f.visible().length,6);
 f.mobile.matches=true;f.mobile.change();assert.equal(f.visible().length,3);
 f.more.click();f.mobile.matches=false;f.mobile.change();assert.equal(f.visible().length,PUBLIC_TRIPS.length);
 f.choose('tatry');assert.equal(f.visible().length,3);assert.equal(f.more.hidden,true);
});
test('all route links and localized controls exist before JavaScript, with honest missing metrics',()=>{
 for(const prefix of ['', '/en', '/de']){
  const html=sitePages().get(prefix+'/');
  assert.equal((html.match(/data-route-region=/g)||[]).length,PUBLIC_TRIPS.length);
  for(const trip of PUBLIC_TRIPS)assert.ok(html.includes('href="'+prefix+'/trasy/'+trip.slug+'/"'));
  assert.match(html,/src="\/route-discovery.js" defer/);assert.match(html,/role="group" aria-label="[^"]+" hidden/);
  assert.ok(html.includes('pasmo=swiss-alps'));
  if(prefix){assert.ok(!html.includes('>Pokaż więcej tras<'));assert.ok(!html.includes('>Sprawdź w planerze<'));}
 }
});
