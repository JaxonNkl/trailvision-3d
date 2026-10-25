import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';import ts from 'typescript';
import {imgwWarningsView,imgwCoverage} from '../src/imgwWarnings.mjs';import {createTranslator} from '../src/i18n/core.mjs';
const messages=JSON.parse(readFileSync(new URL('../src/i18n/messages.json',import.meta.url),'utf8'));
const tick=()=>new Promise(resolve=>setImmediate(resolve));
function fixture(kind='imgw',region='karkonosze-izery',mountain='karkonosze',duration=30000){
 let now=Date.parse('2026-10-25T10:00:00Z'),language='pl',calls=0,next,doc;const timers=new Map(),intervals=[],events=new Map(),urls=[];let timerId=0;
 class Element{
  constructor(tag='div'){this.tagName=tag;this.children=[];this.dataset={};this.attributes={};this.hidden=false;this.open=false;this.listeners=new Map();this.text='';}
  set innerHTML(value){throw Error('Untrusted content must never use innerHTML');}
  set textContent(value){this.text=value;this.children=[];}get textContent(){return this.text+this.children.map(item=>item.textContent||'').join('');}
  append(...nodes){for(const node of nodes){node.parent=this;this.children.push(node);}}
  remove(){if(this.parent)this.parent.children=this.parent.children.filter(node=>node!==this);}
  insertBefore(node,before){node.remove();node.parent=this;const i=this.children.indexOf(before);this.children.splice(i<0?this.children.length:i,0,node);}prepend(...nodes){this.children.unshift(...nodes);}replaceChildren(...nodes){this.children=nodes;}
  setAttribute(key,value){this.attributes[key]=value;}
  addEventListener(key,fn){if(!this.listeners.has(key))this.listeners.set(key,[]);this.listeners.get(key).push(fn);}fire(key){for(const fn of this.listeners.get(key)||[])fn();}
 }
 const panel=new Element('details'),summary=new Element('summary'),content=new Element(),refresh=new Element('button');panel.querySelector=selector=>selector==='summary'?summary:selector==='.weather-content'?content:selector==='[data-weather-refresh]'?refresh:null;
 doc={hidden:false,createElement:tag=>new Element(tag),addEventListener:(key,fn)=>events.set(key,fn)};
 const body=()=>({state:'available',version:2,coverageId:mountain,regionId:region,counties:imgwCoverage(region,mountain)?.counties,checkedAt:new Date(now).toISOString(),warnings:[{counties:[imgwCoverage(region,mountain)?.counties[0]],id:'test',title:'Silny wiatr',level:2,from:new Date(now-10000).toISOString(),to:new Date(now+duration).toISOString(),published:new Date(now-20000).toISOString(),text:'Treść testowa (PL).',comment:''}]});
 const context=vm.createContext({document:doc,imgwCoverage,IMGW_COUNTIES:{'0206':'karkonoski','0207':'kamiennogórski','0210':'lubański','0212':'lwówecki','1217':'tatrzański','1801':'bieszczadzki','1817':'sanocki','1821':'leski'},encodeURIComponent,imgwWarningsView:(value,unused,area)=>imgwWarningsView(value,now,area),t:value=>createTranslator(messages,language).text(value),currentLocale:()=>language==='de'?'de-DE':language==='en'?'en-GB':'pl-PL',Date:class extends Date{static now(){return now;}},Intl,AbortController,setTimeout:(fn,ms)=>{timers.set(++timerId,{fn,ms});return timerId;},clearTimeout:id=>timers.delete(id),setInterval:fn=>{intervals.push(fn);},fetch:async url=>{urls.push(url);calls++;if(next instanceof Error)throw next;return new Response(JSON.stringify(next??body()));}});
 const name='installImgwWarnings',file='imgwWarningsUi.ts';
 const source=readFileSync(new URL('../src/'+file,import.meta.url),'utf8').replace(/^import .*;\n/gm,'').replace('export function '+name,'function '+name);
 vm.runInContext(ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText,context);context.panel=panel;context.region=region;context.mountain=mountain;vm.runInContext(`${name}(panel,region,mountain)`,context);
 return {panel,summary,content,refresh,doc,timers,urls,calls:()=>calls,advance:ms=>now+=ms,respond:value=>next=value,language:value=>{language=value;events.get('trailvision:language')();},event:key=>events.get(key)?.(),interval:()=>intervals.forEach(fn=>fn()),text:()=>content.textContent,badge:()=>summary.children[0]};
}
test('unsupported region/mountain combinations and Switzerland do not fetch Polish warnings',async()=>{
 for(const kind of ['imgw'])for(const [region,mountain] of [['invalid','izery'],['tatry','izery'],['swiss-alps','swiss-alps']]){const f=fixture(kind,region,mountain);await tick();assert.equal(f.calls(),0);assert.equal(f.summary.children.length,0);assert.equal(f.content.children.length,0);}
});
test('IMGW shows an official level and validity period with separate original Polish text',async()=>{
 const f=fixture('imgw');await tick();assert.equal(f.badge().textContent,'! IMGW');assert.equal(f.badge().dataset.level,'2');assert.match(f.text(),/Stopień 2 z 3/);assert.match(f.text(),/Treść testowa \(PL\)/);assert.match(f.text(),/karkonoski/);
 f.language('de');assert.match(f.text(),/Stufe 2 von 3/);assert.match(f.text(),/Treść testowa \(PL\)/);
});
test('IMGW badge expires at its deadline without waiting for the five-minute refresh',async()=>{
 const f=fixture('imgw');await tick();const boundary=[...f.timers.values()].find(item=>item.ms===30001);assert.ok(boundary);
 f.advance(30001);boundary.fn();assert.equal(f.badge().hidden,true);assert.match(f.text(),/Brak obowiązujących/);assert.equal(f.calls(),1);
});
test('hidden pages do not poll, and returning to a stale page refreshes each source',async()=>{
 for(const kind of ['imgw']){const f=fixture(kind);await tick();f.doc.hidden=true;f.advance(400000);f.interval();assert.equal(f.calls(),1);f.doc.hidden=false;f.event('visibilitychange');await tick();assert.equal(f.calls(),2);}
});
test('stale or invalid IMGW responses show unknown rather than no warnings',async()=>{
 const f=fixture('imgw');await tick();f.respond({state:'available',county:'1201',checkedAt:'2026-10-25T10:00:00Z',warnings:[]});f.advance(301000);f.refresh.fire('click');await tick();assert.equal(f.badge().textContent,'? IMGW');assert.match(f.text(),/Status ostrzeżeń IMGW niedostępny/);assert.doesNotMatch(f.text(),/Brak obowiązujących/);
});

test('IMGW preserves expanded warning details across refresh and language changes',async()=>{
 const f=fixture('imgw','karkonosze-izery','karkonosze',900000);await tick();
 const list=f.content.children[0].children[3],row=list.children[0],details=row.children[2];details.open=true;
 f.advance(60000);f.interval();f.language('en');assert.equal(list.children[0],row);assert.equal(row.children[2],details);assert.equal(details.open,true);
 f.advance(241000);f.interval();await tick();assert.equal(list.children[0],row);assert.equal(details.open,true);
});
test('IMGW retains verified positive alerts after transient failure, but never beyond freshness',async()=>{
 const f=fixture('imgw','karkonosze-izery','karkonosze',900000);await tick();f.respond(new Error('offline'));f.advance(301000);f.interval();await tick();
 assert.equal(f.badge().textContent,'! IMGW');assert.match(f.text(),/Nie udało się odświeżyć/);assert.match(f.text(),/25.10.2026, 11:00/);
 f.advance(60001);f.interval();await tick();assert.equal(f.badge().textContent,'? IMGW');assert.doesNotMatch(f.text(),/Brak obowiązujących/);
});
test('failed refresh of a previously empty IMGW feed cannot display all-clear',async()=>{
 const f=fixture('imgw');await tick();f.respond({state:'available',version:2,coverageId:'karkonosze',regionId:'karkonosze-izery',counties:['0206','0207'],checkedAt:'2026-10-25T10:05:01Z',warnings:[]});f.advance(301000);f.interval();await tick();assert.equal(f.badge().hidden,true);
 f.respond(new Error('offline'));f.advance(301000);f.interval();await tick();assert.equal(f.badge().textContent,'? IMGW');assert.doesNotMatch(f.text(),/Brak obowiązujących/);
});
test('hiding the page cancels IMGW boundary work until it becomes visible',async()=>{
 const f=fixture('imgw');await tick();assert.ok(f.timers.size);f.doc.hidden=true;f.event('visibilitychange');assert.equal(f.timers.size,0);
 f.doc.hidden=false;f.event('visibilitychange');assert.ok(f.timers.size);
});

test('an alert expiring after a failed refresh becomes unknown, never all-clear',async()=>{
 const f=fixture('imgw','karkonosze-izery','karkonosze',320000);await tick();f.respond(new Error('offline'));f.advance(301000);f.interval();await tick();assert.equal(f.badge().textContent,'! IMGW');
 f.advance(20000);f.interval();await tick();assert.equal(f.badge().textContent,'? IMGW');assert.doesNotMatch(f.text(),/Brak obowiązujących/);
});

test('weather panel installs IMGW only, with no park weather request or badge',()=>{
 const panel=readFileSync(new URL('../src/weatherPanel.ts',import.meta.url),'utf8');
 assert.match(panel,/installImgwWarnings\(panel/);assert.doesNotMatch(panel,/installKpnWeather|kpn-weather|komunikat KPN|ACTIVE_REGION.links/);
 const ui=readFileSync(new URL('../src/imgwWarningsUi.ts',import.meta.url),'utf8');assert.doesNotMatch(ui,/kpnWeather|data-kpn/);
});

test('all Polish mountain panels use scoped URLs and translated coverage labels',async()=>{
 for(const [region,mountain,county] of [['karkonosze-izery','karkonosze','kamiennogórski'],['karkonosze-izery','izery','lubański'],['tatry','tatry','tatrzański'],['bieszczady','bieszczady','sanocki']]){
  const f=fixture('imgw',region,mountain);await tick();assert.equal(f.calls(),1);assert.equal(f.urls[0],'/api/weather-warnings?region='+region+'&pasmo='+mountain);assert.equal(f.badge().textContent,'! IMGW');assert.ok(f.text().includes(county));
  f.language('en');assert.match(f.text(),/Counties:/);assert.match(f.text(),/Area:/);f.language('de');assert.match(f.text(),/Landkreise:/);assert.match(f.text(),/Gebiet:/);
 }
});
test('wrong-region response is unavailable even if its warning dates are current',async()=>{
 const f=fixture('imgw','tatry','tatry',900000);await tick();f.respond({state:'available',version:2,coverageId:'izery',regionId:'karkonosze-izery',counties:['0206','0210','0212'],checkedAt:'2026-10-25T10:05:01Z',warnings:[]});f.advance(301000);f.interval();await tick();assert.equal(f.badge().textContent,'! IMGW');
 f.advance(60001);f.interval();await tick();assert.equal(f.badge().textContent,'? IMGW');assert.doesNotMatch(f.text(),/Brak obowiązujących/);
});
