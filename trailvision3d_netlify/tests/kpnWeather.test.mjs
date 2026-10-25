import test from 'node:test';
import assert from 'node:assert/strict';
import {KPN_WEATHER_URL,parseKpnWeather,kpnWeatherView,kpnWeatherEnabled} from '../src/kpnWeather.mjs';
import {kpnWeatherResponse} from '../server/kpnWeatherService.mjs';
const now=Date.parse('2026-10-25T10:00:00Z');
// Synthetic examples, not an archive of real park notices.
const section=titles=>'<section class="information block"><h2 class="block__title">Ostrzeżenia</h2>'+titles.map(title=>'<div class="information__item"><h4 class="information__text">'+title+'</h4><div>Informacje parku.</div></div>').join('')+'</section>';
const source=section(['Silny wiatr i opady śniegu','Aktualnie zamknięte szlaki'])+'<section><h2>Poradnik burzowy</h2><h4 class="information__text">Jak zachować się podczas burzy</h4></section>';
const data={state:'available',checkedAt:new Date(now).toISOString(),notices:[{title:'Silny wiatr i opady śniegu',day:null}]};
const request=origin=>new Request('https://'+origin+'.invalid/api/kpn-weather');
function memoryCache(){const entries=new Map();return {async match(key){return entries.get(key.url)?.clone();},async put(key,value){entries.set(key.url,value.clone());}};}
const response=html=>new Response(html,{headers:{'Content-Type':'text/html; charset=utf-8'}});
test('KPN weather appears only for Karkonosze, never Izery or other regions',()=>{
 assert.equal(kpnWeatherEnabled('karkonosze-izery','karkonosze'),true);
 for(const pair of [['karkonosze-izery','izery'],['tatry','tatry'],['bieszczady','bieszczady'],['swiss-alps','swiss-alps']])assert.equal(kpnWeatherEnabled(...pair),false);
});
test('parser reads only weather headings from the KPN warning section, not general advice or closures',()=>{
 assert.deepEqual(parseKpnWeather(source),data.notices);
 assert.deepEqual(parseKpnWeather(section(['Zamknięty szlak','Remont mostu'])),[]);
 assert.deepEqual(parseKpnWeather('<section><h2>Ostrzeżenia</h2><p>Brak komunikatów</p></section>'),[]);
 assert.throws(()=>parseKpnWeather('<h2>Ostrzeżenia</h2><div>blocked</div>'));
 assert.throws(()=>parseKpnWeather('<section><h2>Ostrzeżenia</h2><div>Nowy format</div></section>'));
 assert.throws(()=>parseKpnWeather('<html>Maintenance</html>'));
});
test('text extraction decodes entities, removes executable markup and deduplicates notices',()=>{
 const html=section(['Silny <strong>wiatr</strong> &amp; śnieg<script>alert(1)</script>','Silny wiatr &amp; śnieg','Mgła &#8212; uwaga']);
 assert.deepEqual(parseKpnWeather(html),[{title:'Silny wiatr & śnieg',day:null},{title:'Mgła — uwaga',day:null}]);
});
test('explicit expired one-day notices cannot light the badge, including Polish local day at DST change',()=>{
 const notices=parseKpnWeather(section(['Tylko w dniu 24 października 2026 r. silny wiatr','Tylko w dniu 25 października 2026 r. oblodzenie','Śnieg — data ważności niepodana']));
 const view=kpnWeatherView({...data,notices},now);assert.equal(view.notices.length,2);assert.equal(view.expired,1);assert.equal(view.state,'notice');
 const old=kpnWeatherView({...data,notices:notices.slice(0,1)},now);assert.equal(old.state,'not-listed');
 const midnight=Date.parse('2026-10-25T23:30:00Z');assert.equal(kpnWeatherView({...data,checkedAt:new Date(midnight).toISOString(),notices:[notices[1]]},midnight).state,'not-listed');
});
test('unknown validity stays unknown; missing, stale, future or malformed payload is unavailable',()=>{
 assert.equal(kpnWeatherView(data,now).notices[0].day,null);
 assert.equal(parseKpnWeather(section(['W dniu 24 października 2026 wydano ostrzeżenie przed wiatrem do odwołania']))[0].day,null);
 assert.deepEqual(parseKpnWeather(section(['Brak ostrzeżeń pogodowych'])),[]);
 for(const value of [undefined,{...data,state:'unavailable'},{...data,checkedAt:new Date(now-7*60000).toISOString()},{...data,checkedAt:new Date(now+120000).toISOString()},{...data,notices:[null]},{...data,notices:[{title:'wiatr'}]}])assert.equal(kpnWeatherView(value,now).state,'unavailable');
});
test('service caches a verified page for five minutes without relabelling its check time',async()=>{
 const cache=memoryCache();let calls=0;
 const fetcher=async(url,options)=>{calls++;assert.equal(url,KPN_WEATHER_URL);assert.ok(options.signal);assert.match(options.headers['User-Agent'],/TRAILVISION/);return response(source);};
 const first=await kpnWeatherResponse(request('cache'),{fetcher,cache,now});assert.equal(first.status,200);
 const value=await first.json();assert.deepEqual(value.notices,data.notices);
 const second=await kpnWeatherResponse(request('cache'),{fetcher,cache,now:now+299000});assert.equal((await second.json()).checkedAt,value.checkedAt);assert.equal(calls,1);
 await kpnWeatherResponse(request('cache'),{fetcher,cache,now:now+301000});assert.equal(calls,2);
});
test('failure clears current notices, is negatively cached, and can recover after one minute',async()=>{
 const cache=memoryCache();let calls=0;
 const fetcher=async()=>{calls++;return calls===2?new Response('offline',{status:500}):response(source);};
 await kpnWeatherResponse(request('recovery'),{fetcher,cache,now});
 const failed=await kpnWeatherResponse(request('recovery'),{fetcher,cache,now:now+301000});assert.equal(failed.status,503);assert.deepEqual((await failed.json()).notices,[]);assert.equal(failed.headers.get('Cache-Control'),'no-store');
 await kpnWeatherResponse(request('recovery'),{fetcher,cache,now:now+330000});assert.equal(calls,2);
 const recovered=await kpnWeatherResponse(request('recovery'),{fetcher,cache,now:now+362000});assert.equal(recovered.status,200);assert.equal(calls,3);
});
test('concurrent visitors share a request; unsupported methods do not contact KPN',async()=>{
 let calls=0,release;const wait=new Promise(resolve=>release=resolve);
 const fetcher=async()=>{calls++;await wait;return response(source);};
 const work=[kpnWeatherResponse(request('concurrent'),{fetcher,now}),kpnWeatherResponse(request('concurrent'),{fetcher,now})];
 release();await Promise.all(work);assert.equal(calls,1);
 const denied=await kpnWeatherResponse(new Request('https://test.invalid/api/kpn-weather',{method:'POST'}),{fetcher,now});assert.equal(denied.status,405);assert.equal(calls,1);
});
test('oversized, non-HTML and changed source layout never become an empty all-clear',async()=>{
 for(const [index,upstream] of [new Response('x',{headers:{'Content-Type':'text/html','Content-Length':String(5*1024*1024)}}),new Response('{}',{headers:{'Content-Type':'application/json'}}),response('<section><h2>Ostrzeżenia</h2>Layout changed</section>'),response('x'.repeat(4*1024*1024+1))].entries()){
  const r=await kpnWeatherResponse(request('bad'+index),{now,fetcher:async()=>upstream});assert.equal(r.status,503);assert.equal((await r.json()).state,'unavailable');
 }
});
