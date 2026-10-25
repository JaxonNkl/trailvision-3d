import test from 'node:test';import assert from 'node:assert/strict';
import {warningTime,normaliseImgwWarnings,imgwWarningsView,IMGW_WARNINGS_URL} from '../src/imgwWarnings.mjs';
import {imgwWarningsResponse} from '../server/imgwWarningsService.mjs';
const now=Date.parse('2026-10-25T10:00:00Z');
const row={id:'synthetic-warning',nazwa_zdarzenia:'Silny wiatr',stopien:'2',teryt:['0206'],obowiazuje_od:'2026-10-25 08:00:00',obowiazuje_do:'2026-10-25 18:00:00',opublikowano:'2026-10-25 07:00:00',tresc:'Syntetyczny przykład testowy — silne porywy wiatru.',komentarz:'Brak.'};
const payload=warnings=>({state:'available',county:'0206',checkedAt:new Date(now).toISOString(),warnings});
test('warning timestamps use Polish winter/summer time and reject invalid or ambiguous local hours',()=>{
 assert.equal(warningTime('2026-10-25 08:00:00'),'2026-10-25T07:00:00.000Z');
 assert.equal(warningTime('2026-07-01 10:00:00'),'2026-07-01T08:00:00.000Z');
 assert.equal(warningTime('2026-12-01 10:00:00'),'2026-12-01T09:00:00.000Z');
 for(const value of ['2026-10-25 02:30:00','2026-03-29 02:30:00','2026-02-30 10:00:00','2026-02-30T10:00:00Z','2026-10-25 25:00:00','bad'])assert.equal(warningTime(value),null);
 assert.equal(warningTime('2026-10-25T08:00:00+01:00'),'2026-10-25T07:00:00.000Z');
});
test('normalisation selects the verified Karkonosze county and retains official degree/text',()=>{
 const warnings=normaliseImgwWarnings([row,{...row,id:'elsewhere',teryt:['1201']}]);assert.equal(warnings.length,1);assert.equal(warnings[0].level,2);assert.equal(warnings[0].text,row.tresc);
 assert.deepEqual(normaliseImgwWarnings([]),[]);assert.throws(()=>normaliseImgwWarnings({}));assert.throws(()=>normaliseImgwWarnings([{...row,teryt:null}]));
 assert.throws(()=>normaliseImgwWarnings([{...row,stopien:'0'}]));assert.throws(()=>normaliseImgwWarnings([{...row,obowiazuje_do:row.obowiazuje_od}]));
});
test('active, future, expired and unavailable states remain distinct at exact validity boundaries',()=>{
 const warnings=normaliseImgwWarnings([row]),data=payload(warnings),from=Date.parse(warnings[0].from),to=Date.parse(warnings[0].to);
 const at=time=>imgwWarningsView({...data,checkedAt:new Date(time).toISOString()},time);
 assert.equal(at(from-1).state,'upcoming');assert.equal(at(from).state,'active');assert.equal(at(to-1).state,'active');assert.equal(at(to).state,'none');
 assert.equal(imgwWarningsView(data,now).level,2);assert.equal(imgwWarningsView(data,now+400000).state,'unavailable');
 assert.equal(imgwWarningsView({...data,county:'1201'},now).state,'unavailable');
});
test('newest current update replaces the same hazard, but future update does not erase today’s warning early',()=>{
 const old={...row,id:'old',opublikowano:'2026-10-24 08:00:00'};
 const update={...row,id:'update',stopien:'3',opublikowano:'2026-10-25 09:00:00'};
 const view=imgwWarningsView(payload(normaliseImgwWarnings([old,update])),now);assert.equal(view.warnings.length,1);assert.equal(view.warnings[0].id,'update');assert.equal(view.level,3);
 const future={...update,obowiazuje_od:'2026-10-25 15:00:00'};
 const before=imgwWarningsView(payload(normaliseImgwWarnings([old,future])),now);assert.equal(before.state,'active');assert.equal(before.warnings.length,2);
});
test('service caches successful responses and uses only the official endpoint',async()=>{
 let calls=0;const entries=new Map(),cache={async match(key){return entries.get(key.url)?.clone();},async put(key,value){entries.set(key.url,value.clone());}};
 const fetcher=async url=>{calls++;assert.equal(url,IMGW_WARNINGS_URL);return new Response(JSON.stringify([row]));};
 const request=new Request('https://imgw-test.invalid/api/weather-warnings');
 const first=await imgwWarningsResponse(request,{fetcher,cache,now});assert.equal(first.status,200);const firstData=await first.json();assert.equal(imgwWarningsView(firstData,now).state,'active');
 const cached=await imgwWarningsResponse(request,{fetcher,cache,now:now+60000});assert.equal((await cached.json()).checkedAt,firstData.checkedAt);assert.equal(calls,1);
 const denied=await imgwWarningsResponse(new Request(request,{method:'POST'}),{fetcher,cache,now});assert.equal(denied.status,405);assert.equal(calls,1);
 const empty=await imgwWarningsResponse(new Request('https://empty-warnings.invalid/api/weather-warnings'),{fetcher:async()=>new Response('[]'),now});assert.equal(imgwWarningsView(await empty.json(),now).state,'none');
});
test('failed or malformed upstream is unavailable rather than an empty no-warning result',async()=>{
 for(const [index,fetcher] of [async()=>{throw Error('offline');},async()=>new Response('{}'),async()=>new Response(JSON.stringify([{...row,obowiazuje_od:'bad'}]))].entries()){
  const response=await imgwWarningsResponse(new Request('https://broken'+index+'.invalid/api/weather-warnings'),{fetcher,now});assert.equal(response.status,503);assert.equal((await response.json()).state,'unavailable');
 }
});

test('warning response reader rejects oversized declared and streamed bodies',async()=>{
 const {boundedText}=await import('../server/boundedText.mjs');
 await assert.rejects(()=>boundedText(new Response('short',{headers:{'Content-Length':'100'}}),10),/too large/);
 await assert.rejects(()=>boundedText(new Response('12345678901'),10),/too large/);
 assert.equal(await boundedText(new Response('żółć'),10),'żółć');
});
