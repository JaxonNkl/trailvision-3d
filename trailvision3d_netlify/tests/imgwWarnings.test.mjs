import test from 'node:test';import assert from 'node:assert/strict';
import {warningTime,normaliseImgwWarnings,imgwWarningsView,IMGW_WARNINGS_URL,imgwCoverage,IMGW_COUNTIES} from '../src/imgwWarnings.mjs';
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

test('prepared Polish mountain selections have explicit county coverage; unsupported and foreign regions do not',()=>{
 assert.deepEqual(imgwCoverage('karkonosze-izery','izery').counties,['0206','0210','0212']);
 assert.deepEqual(imgwCoverage('karkonosze-izery','karkonosze').counties,['0206','0207']);
 assert.deepEqual(imgwCoverage('tatry','tatry').counties,['1217']);
 assert.deepEqual(imgwCoverage('bieszczady','bieszczady').counties,['1801','1817','1821']);
 for(const [region,mountain] of [['swiss-alps','swiss-alps'],['tatry','izery'],['unknown','karkonosze']])assert.equal(imgwCoverage(region,mountain),undefined);
 for(const area of [imgwCoverage('tatry','tatry'),imgwCoverage('bieszczady','bieszczady')])for(const code of area.counties)assert.ok(IMGW_COUNTIES[code]);
});
test('each regional API response contains only its own counties and cannot be read as another region',async()=>{
 const rows=[row,...['0210','0212','1217','1801','1817','1821'].map(code=>({...row,id:code,teryt:[code]}))];
 for(const [region,mountain] of [['karkonosze-izery','karkonosze'],['karkonosze-izery','izery'],['tatry','tatry'],['bieszczady','bieszczady']]){
  const area=imgwCoverage(region,mountain),response=await imgwWarningsResponse(new Request('https://scope-'+mountain+'.invalid/api/weather-warnings?region='+region+'&pasmo='+mountain),{fetcher:async()=>new Response(JSON.stringify(rows)),now}),data=await response.json();
  assert.equal(data.version,2);assert.deepEqual(data.counties,area.counties);assert.ok(data.warnings.every(item=>item.counties.every(code=>area.counties.includes(code))));assert.equal(imgwWarningsView(data,now,area).state,'active');
  const other=imgwCoverage(region==='tatry'?'bieszczady':'tatry',region==='tatry'?'bieszczady':'tatry');assert.equal(imgwWarningsView(data,now,other).state,'unavailable');
 }
});
test('newer warnings in one county cannot erase an older warning in another county',()=>{
 const area=imgwCoverage('karkonosze-izery','izery');
 const warnings=normaliseImgwWarnings([{...row,id:'older',teryt:['0206','0210'],opublikowano:'2026-10-24 08:00:00'},{...row,id:'new',teryt:['0210'],stopien:'3'}],area.counties);
 const view=imgwWarningsView({state:'available',version:2,coverageId:area.id,regionId:area.region,counties:area.counties,checkedAt:new Date(now).toISOString(),warnings},now,area);
 assert.deepEqual(view.warnings.find(item=>item.id==='older').counties,['0206']);assert.deepEqual(view.warnings.find(item=>item.id==='new').counties,['0210']);
});
test('regions share one upstream cache snapshot without sharing filtered warning results',async()=>{
 let calls=0;const values=new Map(),cache={async match(key){return values.get(key.url)?.clone();},async put(key,value){values.set(key.url,value.clone());}};
 const fetcher=async()=>{calls++;return new Response(JSON.stringify([row,{...row,id:'tatry',teryt:['1217']}]))};
 const request=(region,mountain)=>new Request('https://shared-regional.invalid/api/weather-warnings?region='+region+'&pasmo='+mountain);
 const k=await imgwWarningsResponse(request('karkonosze-izery','karkonosze'),{fetcher,cache,now}),t=await imgwWarningsResponse(request('tatry','tatry'),{fetcher,cache,now:now+60000});
 assert.equal(calls,1);assert.equal((await k.json()).warnings[0].id,row.id);assert.equal((await t.json()).warnings[0].id,'tatry');
});
test('unsupported or ambiguous API coverage is rejected without contacting IMGW',async()=>{
 for(const query of ['region=swiss-alps&pasmo=swiss-alps','region=tatry&pasmo=izery','region=tatry','pasmo=tatry','region=tatry&region=bieszczady&pasmo=tatry']){
  const response=await imgwWarningsResponse(new Request('https://bad-coverage.invalid/api/weather-warnings?'+query),{fetcher:()=>{throw Error('Must not fetch');},now});assert.equal(response.status,400);
 }
});
