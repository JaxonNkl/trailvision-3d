import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';import ts from 'typescript';
import {KPN_WEATHER_URL,kpnWeatherEnabled,kpnWeatherView} from '../src/kpnWeather.mjs';import {imgwWarningsView} from '../src/imgwWarnings.mjs';import {createTranslator} from '../src/i18n/core.mjs';
const messages=JSON.parse(readFileSync(new URL('../src/i18n/messages.json',import.meta.url),'utf8'));
const tick=()=>new Promise(resolve=>setImmediate(resolve));
function fixture(kind='kpn',region='karkonosze-izery',mountain='karkonosze',duration=30000){
 let now=Date.parse('2026-10-25T10:00:00Z'),language='pl',calls=0,next,doc;const timers=new Map(),intervals=[],events=new Map();let timerId=0;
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
 const body=()=>kind==='kpn'?{state:'available',checkedAt:new Date(now).toISOString(),notices:[{title:'Silny wiatr — przykład testowy',day:null}]}:{state:'available',county:'0206',checkedAt:new Date(now).toISOString(),warnings:[{id:'test',title:'Silny wiatr',level:2,from:new Date(now-10000).toISOString(),to:new Date(now+duration).toISOString(),published:new Date(now-20000).toISOString(),text:'Treść testowa (PL).',comment:''}]};
 const context=vm.createContext({document:doc,KPN_WEATHER_URL,kpnWeatherEnabled,kpnWeatherView:value=>kpnWeatherView(value,now),imgwWarningsView:value=>imgwWarningsView(value,now),t:value=>createTranslator(messages,language).text(value),currentLocale:()=>language==='de'?'de-DE':language==='en'?'en-GB':'pl-PL',Date:class extends Date{static now(){return now;}},Intl,AbortController,setTimeout:(fn,ms)=>{timers.set(++timerId,{fn,ms});return timerId;},clearTimeout:id=>timers.delete(id),setInterval:fn=>{intervals.push(fn);},fetch:async()=>{calls++;if(next instanceof Error)throw next;return new Response(JSON.stringify(next??body()));}});
 const name=kind==='kpn'?'installKpnWeather':'installImgwWarnings',file=kind==='kpn'?'kpnWeatherUi.ts':'imgwWarningsUi.ts';
 const source=readFileSync(new URL('../src/'+file,import.meta.url),'utf8').replace(/^import .*;\n/gm,'').replace('export function '+name,'function '+name);
 vm.runInContext(ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText,context);context.panel=panel;context.region=region;context.mountain=mountain;vm.runInContext(`${name}(panel,region,mountain)`,context);
 return {panel,summary,content,refresh,doc,timers,calls:()=>calls,advance:ms=>now+=ms,respond:value=>next=value,language:value=>{language=value;events.get('trailvision:language')();},event:key=>events.get(key)?.(),interval:()=>intervals.forEach(fn=>fn()),text:()=>content.textContent,badge:()=>summary.children[0]};
}
test('KPN badge is visible with a collapsed panel; source text remains original while UI changes language',async()=>{
 const f=fixture();await tick();assert.equal(f.calls(),1);assert.equal(f.panel.open,false);assert.equal(f.badge().hidden,false);assert.equal(f.badge().textContent,'! KPN');assert.match(f.text(),/Termin ważności niepotwierdzony/);
 f.language('en');assert.match(f.text(),/Validity unconfirmed/);assert.match(f.text(),/Silny wiatr — przykład testowy/);
 f.language('de');assert.match(f.text(),/Gültigkeitsdauer unbestätigt/);assert.match(f.text(),/Silny wiatr — przykład testowy/);
 assert.equal(f.content.children[0].children.at(-1).href,KPN_WEATHER_URL);
});
test('neither weather source is installed or fetched for Izery, Tatry, Bieszczady or Switzerland',async()=>{
 for(const kind of ['kpn','imgw'])for(const [region,mountain] of [['karkonosze-izery','izery'],['tatry','tatry'],['bieszczady','bieszczady'],['swiss-alps','swiss-alps']]){const f=fixture(kind,region,mountain);await tick();assert.equal(f.calls(),0);assert.equal(f.summary.children.length,0);assert.equal(f.content.children.length,0);}
});
test('failed KPN refresh removes the previous warning and marks the status unavailable',async()=>{
 const f=fixture();await tick();f.respond(new Error('offline'));f.advance(301000);f.interval();await tick();assert.equal(f.badge().textContent,'? KPN');assert.doesNotMatch(f.text(),/Silny wiatr — przykład testowy/);assert.match(f.text(),/Status komunikatów KPN niedostępny/);
});
test('IMGW shows an official level and validity period with separate original Polish text',async()=>{
 const f=fixture('imgw');await tick();assert.equal(f.badge().textContent,'! IMGW');assert.equal(f.badge().dataset.level,'2');assert.match(f.text(),/Stopień 2 z 3/);assert.match(f.text(),/Treść testowa \(PL\)/);assert.match(f.text(),/Powiat karkonoski/);
 f.language('de');assert.match(f.text(),/Stufe 2 von 3/);assert.match(f.text(),/Treść testowa \(PL\)/);
});
test('IMGW badge expires at its deadline without waiting for the five-minute refresh',async()=>{
 const f=fixture('imgw');await tick();const boundary=[...f.timers.values()].find(item=>item.ms===30001);assert.ok(boundary);
 f.advance(30001);boundary.fn();assert.equal(f.badge().hidden,true);assert.match(f.text(),/Brak obowiązujących/);assert.equal(f.calls(),1);
});
test('hidden pages do not poll, and returning to a stale page refreshes each source',async()=>{
 for(const kind of ['kpn','imgw']){const f=fixture(kind);await tick();f.doc.hidden=true;f.advance(400000);f.interval();assert.equal(f.calls(),1);f.doc.hidden=false;f.event('visibilitychange');await tick();assert.equal(f.calls(),2);}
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
 const f=fixture('imgw');await tick();f.respond({state:'available',county:'0206',checkedAt:'2026-10-25T10:05:01Z',warnings:[]});f.advance(301000);f.interval();await tick();assert.equal(f.badge().hidden,true);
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
