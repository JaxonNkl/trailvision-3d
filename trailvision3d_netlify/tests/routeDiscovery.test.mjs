import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {sitePages} from '../site/render.mjs';
import {PUBLIC_TRIPS} from '../site/catalog.mjs';

function fixture(isMobile=true,{saved=null,blocked=false}={}){
 const cards=PUBLIC_TRIPS.map(trip=>({dataset:{routeRegion:trip.region},hidden:false}));
 const buttons=['all','karkonosze','izery','tatry','bieszczady','rudawy-janowickie','gory-sowie','gory-stolowe','masyw-snieznika','swiss-alps'].map(region=>({dataset:{region},attributes:{},setAttribute(key,value){this.attributes[key]=value;},closest(){return this;}}));
 const filters={hidden:true,querySelectorAll:()=>buttons,contains:button=>buttons.includes(button),addEventListener(_,fn){this.click=fn;}};
 const shown={},total={},count={hidden:true,querySelector:s=>s==='[data-shown]'?shown:total};
 const moreLabel={},lessLabel={},more={scrollIntoView(options){this.scroll=options;},hidden:true,attributes:{},setAttribute(key,value){this.attributes[key]=value;},querySelector:s=>s==='[data-more-label]'?moreLabel:lessLabel,addEventListener(_,fn){this.click=fn;}};
 const empty={hidden:true},mobile={matches:isMobile,addEventListener(_,fn){this.change=fn;}};
 const nodes={'.route-filters':filters,'.route-results-count':count,'.route-show-more':more,'.route-empty':empty};
 const root={querySelector:s=>nodes[s],querySelectorAll:()=>cards};
 const events=new Map(),frames=[],history={state:saved,replaceState(value){if(blocked)throw Error('history unavailable');this.state=value;}},context={document:{querySelector:()=>root},matchMedia:()=>mobile,history,scrollY:1800,requestAnimationFrame:fn=>frames.push(fn),scrollTo:options=>context.restored=options};
 context.window={addEventListener:(name,fn)=>events.set(name,fn)};
 vm.runInNewContext(readFileSync(new URL('../public/route-discovery.js',import.meta.url),'utf8'),context);
 return {context,events,history,flush(){while(frames.length)frames.shift()();},cards,buttons,filters,shown,total,count,more,empty,mobile,moreLabel,lessLabel,choose(region){filters.click({target:buttons.find(b=>b.dataset.region===region)});},visible(){return cards.filter(card=>!card.hidden);}};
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
  assert.match(html,/src="\/route-discovery\.js\?v=[0-9a-f]{12}" defer/);assert.match(html,/role="group" aria-label="[^"]+" hidden/);
  assert.match(html,/<div class="route-empty" hidden>.*data-reset.*href="\/mapa\/[^"]*"/s,'an empty result offers to clear filters or open the planner');
  if(prefix){assert.ok(!html.includes('>Pokaż więcej tras<'));assert.ok(!html.includes('>Sprawdź w planerze<'));}
 }
});

test('back navigation and reload restore the chosen range, expanded cards and position without touching other history state',()=>{
 const f=fixture(true,{saved:{other:'keep'}});f.choose('swiss-alps');f.more.click();
 f.context.scrollY=2700;f.events.get('pagehide')();assert.equal(f.history.state.other,'keep');
 const returned=fixture(true,{saved:f.history.state});
 assert.deepEqual(returned.buttons.filter(b=>b.attributes['aria-pressed']==='true').map(b=>b.dataset.region),['swiss-alps']);
 assert.equal(returned.visible().length,PUBLIC_TRIPS.filter(t=>['swiss-alps','swiss-engadin'].includes(t.region)).length);
 returned.events.get('pageshow')();returned.flush();assert.equal(returned.context.restored.top,2700);assert.equal(returned.context.restored.behavior,'instant');
});
test('fresh visits, stale range names and unavailable history never break catalogue controls',()=>{
 for(const options of [{},{saved:{trailvisionDiscovery:{version:1,selected:'removed-range',expanded:true,y:123}}},{blocked:true}]){
  const f=fixture(true,options);f.events.get('pageshow')();f.flush();assert.equal(f.context.restored,undefined);
  assert.equal(f.visible().length,3);f.choose('tatry');assert.equal(f.total.textContent,'3');
 }
});

function cardsWith(values){return values.map(([region,minutes,up],i)=>({dataset:{routeRegion:region,minutes:String(minutes),up:String(up)},hidden:false,i}));}
function refined(values,{search=''}={}){
 const cards=cardsWith(values),parent={order:[],append(c){this.order=this.order.filter(x=>x!==c);this.order.push(c);}};for(const c of cards){c.parentNode=parent;parent.order.push(c);}
 const button=region=>({dataset:{region},attributes:{},setAttribute(k,v){this.attributes[k]=v;}}),buttons=[button('all'),button('tatry')];
 const selects=['time','effort','sort'].map(filter=>({dataset:{filter},value:'',addEventListener(_,fn){this.change=fn;}}));
 const reset={addEventListener(_,fn){this.click=fn;}},refine={hidden:true,querySelectorAll:()=>selects};
 const label={},more={hidden:true,attributes:{},setAttribute(k,v){this.attributes[k]=v;},querySelector:()=>label,addEventListener(){} ,scrollIntoView(){}};
 const shown={},total={},nodes={'.route-filters':{hidden:true,querySelectorAll:()=>buttons,addEventListener(){}},'.route-results-count':{hidden:true,querySelector:s=>s==='[data-shown]'?shown:total},'.route-show-more':more,'.route-empty':{hidden:true},'.route-refine':refine,'[data-reset]':reset};
 const root={querySelector:s=>nodes[s],querySelectorAll:()=>cards};
 const context={document:{querySelector:()=>root},matchMedia:()=>({matches:false,addEventListener(){}}),history:{state:null,replaceState(v){this.state=v;}},scrollY:0,location:{search},URLSearchParams};
 context.window={addEventListener(){}};
 vm.runInNewContext(readFileSync(new URL('../public/route-discovery.js',import.meta.url),'utf8'),context);
 const pick=(filter,value)=>{const s=selects.find(s=>s.dataset.filter===filter);s.value=value;s.change();};
 return {cards,parent,pick,reset,refine,total,empty:nodes['.route-empty'],context,visible:()=>parent.order.filter(c=>!c.hidden).map(c=>c.i)};
}
test('time and effort filters use the card estimates, sorting reorders and reset restores everything',()=>{
 const f=refined([['tatry',75,180],['tatry',390,845],['tatry',200,500],['tatry',140,460],['tatry',260,980]]);
 assert.equal(f.refine.hidden,false);assert.deepEqual(f.visible(),[0,1,2,3,4]);
 f.pick('time','krotko');assert.deepEqual(f.visible(),[0]);
 f.pick('time','');f.pick('effort','1');assert.deepEqual(f.visible(),[0],'140 min with 460 m is not light');
 f.pick('effort','3');assert.deepEqual(f.visible(),[1,4],'over 5 h or over 950 m');
 f.pick('effort','');f.pick('sort','up');assert.deepEqual(f.visible(),[0,3,2,1,4]);
 f.pick('sort','-minutes');assert.deepEqual(f.visible(),[1,4,2,3,0]);
 f.pick('time','krotko');f.pick('effort','3');assert.equal(f.empty.hidden,false);assert.equal(f.total.textContent,'0');
 f.reset.click();assert.deepEqual(f.visible(),[0,1,2,3,4]);assert.equal(f.empty.hidden,true);
 assert.equal(f.context.history.state.trailvisionDiscovery.version,2);
});
test('hero shortcuts preselect a time range and links exist in every language',()=>{
 const f=refined([['tatry',75,180],['tatry',200,500],['tatry',390,845]],{search:'?czas=caly-dzien'});assert.deepEqual(f.visible(),[2]);
 const ignored=refined([['tatry',75,180]],{search:'?czas=nonsense'});assert.deepEqual(ignored.visible(),[0]);
 for(const prefix of ['','/en','/de']){const html=sitePages().get(prefix+'/');for(const value of ['krotko','pol-dnia','caly-dzien'])assert.ok(html.includes('href="'+prefix+'/?czas='+value+'#trasy"'),prefix+value);}
});
