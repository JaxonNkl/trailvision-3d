// Optional compiled-browser regression. No Playwright dependency in the app.
// PLAYWRIGHT_MODULE=/absolute/path/to/playwright/index.mjs
// BROWSER_EXECUTABLE=/absolute/path/to/chrome node tools/check_languages_browser.mjs URL
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
const modulePath=process.env.PLAYWRIGHT_MODULE;
if(!modulePath)throw Error('Set PLAYWRIGHT_MODULE to an installed Playwright module.');
const {chromium}=await import(modulePath.startsWith('/')?pathToFileURL(modulePath).href:modulePath);
const base=(process.argv[2]||'http://127.0.0.1:4173').replace(/\/$/,''),browser=await chromium.launch({headless:true,...(process.env.BROWSER_EXECUTABLE?{executablePath:process.env.BROWSER_EXECUTABLE}:{}),args:['--use-angle=metal']});
const errors=[];
async function pageFor(viewport){const page=await browser.newPage({viewport});page.on('pageerror',error=>errors.push(error.message));return page;}
try{
 for(const viewport of [{width:1440,height:900},{width:390,height:844},{width:844,height:390}])for(const language of ['en','de']){
  const page=await pageFor(viewport);
  await page.goto(base+'/'+language+'/');
  assert.equal(await page.locator('html').getAttribute('lang'),language);
  assert.equal(await page.locator('.language-nav a[data-language="pl"]').isVisible(),true);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
  await page.goto(base+'/mapa/?lang='+language);await page.waitForSelector('dialog[open]');
  assert.equal(await page.locator('.mountain-picker [data-language-switch]').isVisible(),true);
  await page.locator('.mountain-choice-tatry').click();await page.waitForSelector('button[data-mode="plan"]',{timeout:90000});
  assert.equal(await page.locator('html').getAttribute('lang'),language);
  assert.equal(new URL(await page.locator('.atlas-brand').getAttribute('href'),base).pathname,'/'+language+'/');
  const inside=await page.evaluate(()=>{const control=document.querySelector('.atlas-header .language-control').getBoundingClientRect(),header=document.querySelector('.atlas-header').getBoundingClientRect();return control.bottom<=header.bottom+1&&control.left>=0&&control.right<=innerWidth;});
  assert.equal(inside,true,'language control must remain inside header');
  if(viewport.width===390){await page.locator('#sheet-expand').click();await page.waitForTimeout(300);}
  await page.locator('#plan-start-input').scrollIntoViewIfNeeded();assert.equal(await page.locator('#plan-start-input').isVisible(),true);
  await page.close();console.log('PASS language layout',language,viewport.width+'×'+viewport.height);
 }
 const page=await pageFor({width:1440,height:900});
 const dictionaryRequests=[];page.on('request',request=>{if(/\/assets\/messages-/.test(request.url()))dictionaryRequests.push(request.url());});
 await page.goto(base+'/mapa/?region=tatry&trasa=tatry-kalatowki&lang=pl');
 await page.waitForFunction(()=>document.querySelector('#plan-use')&&!document.querySelector('#plan-use').disabled,null,{timeout:90000});
 assert.equal(dictionaryRequests.length,0,'Polish startup must not fetch translation pack');
 const distance=await page.locator('#plan-distance').textContent();
 await page.locator('[data-language-switch]').selectOption('en');await page.waitForFunction(()=>document.documentElement.lang==='en');
 assert.equal(await page.locator('#plan-distance').textContent(),distance);assert.equal(await page.locator('#plan-use').isEnabled(),true);
 await page.locator('button[data-mode="playback"]').click();
 const points=[[19.981,49.267,1000],[19.982,49.264,1050],[19.983,49.26,1100]],name='Zapisz trasę';
 const gpx='<?xml version="1.0"?><gpx version="1.1"><trk><name>'+name+'</name><trkseg>'+points.map(([lon,lat,ele])=>'<trkpt lat="'+lat+'" lon="'+lon+'"><ele>'+ele+'</ele></trkpt>').join('')+'</trkseg></trk></gpx>';
 await page.locator('#gpxfile').setInputFiles({name:name+'.gpx',mimeType:'application/gpx+xml',buffer:Buffer.from(gpx)});
 await page.waitForFunction(()=>!document.querySelector('#remove-gpx').disabled);
 await page.locator('[data-preview-save]').click();await page.waitForFunction(()=>document.querySelector('[data-preview-save]').disabled);
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('trailvision-my-routes-v1')).routes[0]);assert.equal(saved.name,name);assert.deepEqual(saved.track.points,points);
 for(const language of ['de','pl','en']){
  await page.locator('[data-language-switch]').selectOption(language);await page.waitForFunction(lang=>document.documentElement.lang===lang,language);
  assert.equal(await page.locator('#gpx-filename').textContent(),name+'.gpx');assert.equal(await page.locator('#plan-use').isEnabled(),true);assert.equal(await page.locator('#remove-gpx').isEnabled(),true);
 }
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('trailvision-my-routes-v1')).routes.length),1);
 await page.locator('button[data-mode="plan"]').click();await page.locator('.saved-routes summary').click();await page.locator('[data-saved-id]').first().click();
 await page.waitForFunction(()=>document.body.dataset.mode==='playback');assert.equal(await page.locator('#route-name').textContent(),name);
 await page.close();console.log('PASS live language switch, GPX geometry, save and reopen');
 assert.deepEqual(errors,[]);console.log('Compiled language browser checks passed. Viewport checks are not physical-phone tests.');
}finally{await browser.close();}
