// Compiled-browser checks with explicit API fixtures; no production storage is used.
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
const modulePath=process.env.PLAYWRIGHT_MODULE;
if(!modulePath)throw Error('Set PLAYWRIGHT_MODULE to an installed Playwright module.');
const {chromium}=await import(modulePath.startsWith('/')?pathToFileURL(modulePath).href:modulePath);
const base=process.argv[2]||'http://127.0.0.1:4183';
const browser=await chromium.launch({headless:true,...(process.env.BROWSER_EXECUTABLE?{executablePath:process.env.BROWSER_EXECUTABLE}:{}),args:['--use-angle=metal']});
const errors=[];
try{
for(const [viewport,lang] of [[{width:1440,height:900},'pl'],[{width:390,height:844},'en'],[{width:844,height:390},'de']]){
 console.log('START',viewport.width,lang);const page=await browser.newPage({viewport});page.on('pageerror',e=>errors.push(e.message));let calls=0,dogCalls=0;
 page.on('request',r=>{if(r.url().includes('dog-access.json'))dogCalls++});
 await page.route('**/api/trail-restrictions?*',route=>{calls++;return route.fulfill({json:{regionId:'tatry',state:'available',fetchedAt:new Date().toISOString(),records:[{id:'test',name:'TEST GPX SECTION',kind:'closed',reason:'TEST REASON',from:null,to:null,country:'PL',scheduleKnown:true,paths:[[[19.981,49.267],[19.982,49.264],[19.983,49.26]]]}]}})});
 await page.goto(base+'/mapa/?region=tatry&lang='+lang);await page.waitForSelector('button[data-mode="playback"]',{timeout:90000});
 assert.equal(calls,0,'no restriction request before a route or explicit interaction');assert.equal(dogCalls,0,'no dog geometry on startup');
 await page.locator('button[data-mode="playback"]').click();
 const points=[[19.981,49.267,1000],[19.982,49.264,1050],[19.983,49.26,1100]],name='Original GPX';
 const gpx='<?xml version="1.0"?><gpx version="1.1"><trk><name>'+name+'</name><trkseg>'+points.map(([lon,lat,ele])=>'<trkpt lat="'+lat+'" lon="'+lon+'"><ele>'+ele+'</ele></trkpt>').join('')+'</trkseg></trk></gpx>';
 await page.locator('#gpxfile').setInputFiles({name:name+'.gpx',mimeType:'application/gpx+xml',buffer:Buffer.from(gpx)});
 await page.waitForFunction(()=>!document.querySelector('#remove-gpx').disabled,null,{timeout:90000});
 const card=page.locator('#gpx-restrictions-mount');await card.locator('summary').click();
 await card.getByText('TEST GPX SECTION · TEST REASON',{exact:true}).waitFor();
 assert.ok(calls>0);assert.equal(dogCalls,0);
 await card.locator('[data-dog]').check();await page.waitForFunction(()=>document.querySelector('#gpx-restrictions-mount [data-results]').textContent.includes('TPN:'));
 const text=await card.textContent();assert.match(text,lang==='pl'?/Zasady wejścia z psem/:lang==='en'?/Rules for hiking with a dog/:/Regeln für Wanderungen mit Hund/);
 assert.ok(!text.includes('Przełącznik pokazuje zasady'));
 await page.locator('[data-preview-save]').click();await page.waitForFunction(()=>document.querySelector('[data-preview-save]').disabled);
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('trailvision-my-routes-v1')).routes[0]);assert.deepEqual(saved.track.points,points);
 for(const language of ['de','en','pl']){await page.locator('[data-language-switch]').selectOption(language);await page.waitForFunction(l=>document.documentElement.lang===l,language);assert.equal(await card.locator('[data-dog]').isChecked(),true);assert.equal(await page.locator('#route-name').textContent(),name);}
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
 await card.locator('[data-dog]').scrollIntoViewIfNeeded();await page.screenshot({path:'/tmp/trailvision-access-'+viewport.width+'.png'});
 await page.close();console.log('PASS GPX unchanged, restrictions, dog rules, live languages, layout',viewport.width+'x'+viewport.height);
}
const page=await browser.newPage({viewport:{width:1440,height:900}});page.on('pageerror',e=>errors.push(e.message));
await page.route('**/api/trail-restrictions?*',r=>r.fulfill({json:{regionId:'tatry',state:'available',fetchedAt:new Date().toISOString(),records:[]}}));
await page.goto(base+'/mapa/?region=tatry&trasa=tatry-kalatowki&lang=pl');await page.waitForFunction(()=>document.querySelector('#plan-use')&&!document.querySelector('#plan-use').disabled,null,{timeout:90000});
const card=page.locator('#plan-restrictions-mount');await card.locator('[data-dog]').check();await page.waitForFunction(()=>!document.querySelector('#plan-use').disabled,null,{timeout:90000});assert.equal(await card.locator('[data-dog]').isChecked(),true);
await card.locator('[data-avoid]').uncheck();await page.waitForFunction(()=>!document.querySelector('#plan-use').disabled,null,{timeout:90000});
await card.locator('[data-day]').fill('2026-12-01');await card.locator('[data-day]').dispatchEvent('change');await page.waitForFunction(()=>!document.querySelector('#plan-use').disabled,null,{timeout:90000});assert.match(await card.textContent(),/przyszłej dostępności/);
await page.close();assert.deepEqual(errors,[]);console.log('PASS planned route recalculation, settings, future date; no browser errors');
}finally{await browser.close()}
