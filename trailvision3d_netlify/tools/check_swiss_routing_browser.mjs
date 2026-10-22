import assert from 'node:assert/strict';import {pathToFileURL} from 'node:url';import fs from 'node:fs/promises';
const mod=process.env.PLAYWRIGHT_MODULE;if(!mod)throw Error('Set PLAYWRIGHT_MODULE');const {chromium}=await import(mod.startsWith('/')?pathToFileURL(mod).href:mod);
const base=process.argv[2]||'http://127.0.0.1:4185';
const browser=await chromium.launch({headless:true,...(process.env.BROWSER_EXECUTABLE?{executablePath:process.env.BROWSER_EXECUTABLE}:{}),args:['--use-angle=metal']});
try{
 const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[],graphs=[];page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.url().includes('/data/swiss-pilot/'))graphs.push({status:r.status(),url:r.url()});});
 // Read-only viewer reference injected into this test response, never deployed.
 await page.route('**/assets/swissPilot-*.js',async route=>{const response=await route.fetch(),body=await response.text(),match=body.match(/([\w$]+)=new [\w$]+\.Viewer\("swiss-map"/);assert.ok(match);await route.fulfill({response,body:body+'\nglobalThis.__swissViewer=()=>'+match[1]+';'});});
 await page.goto(base+'/pilot-szwajcaria/');assert.equal(graphs.length,0);await page.locator('#open-pilot').click();await page.waitForFunction(()=>document.body.dataset.terrain==='ready',null,{timeout:60000});
 await page.locator('[data-waypoint="0"]').selectOption('grindelwald');assert.equal(graphs.length,0);await page.locator('[data-waypoint="1"]').selectOption('lauterbrunnen');
 const done=()=>page.waitForFunction(()=>document.querySelector('#route-status')?.dataset.state==='done',null,{timeout:60000});await done();
 assert.equal(graphs.length,1);assert.equal(graphs[0].status,200);assert.match(await page.locator('#route-result').innerText(),/23(?:[,.]0)? km/);
 const entities=await page.evaluate(()=>window.__swissViewer().entities.values.length);assert.equal(entities,3);
 await page.locator('#route-fit').click();await page.waitForTimeout(4000);await page.screenshot({path:'/tmp/swiss-route-desktop.png'});
 const originalTime=await page.locator('#route-result').innerText();await page.locator('#route-breaks').fill('30');assert.notEqual(await page.locator('#route-result').innerText(),originalTime);
 const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#route-export').click()]);const gpx=await fs.readFile(await download.path(),'utf8');assert.match(gpx,/©swisstopo/);assert.match(gpx,/LN02/);assert.ok((gpx.match(/<trkpt /g)||[]).length>100);
 await page.locator('#route-planner button').filter({hasText:'Dodaj przystanek'}).click();await page.locator('[data-waypoint="1"]').selectOption('scheidegg');await done();
 const before=await page.locator('[data-waypoint="0"]').inputValue();await page.locator('.waypoint-row').nth(1).getByRole('button',{name:'Przesuń wcześniej'}).click();await done();assert.notEqual(await page.locator('[data-waypoint="0"]').inputValue(),before);
 await page.locator('#route-clear').click();await page.locator('[data-waypoint="0"]').selectOption('grindelwald');await page.locator('[data-waypoint="1"]').selectOption('scheidegg');await done();
 await page.locator('#route-mode').selectOption('hiking');await done();assert.match(await page.locator('#route-result').innerText(),/górskie 0.0 km/);
 // Choose a real visible map location using Cesium's projected world point.
 await page.locator('#route-fit').click();await page.waitForTimeout(1500);await page.locator('[data-pick="1"]').click();
 const pixel=await page.evaluate(()=>{const v=window.__swissViewer(),entities=v.entities.values,point=entities[2].position.getValue(v.clock.currentTime),cart=v.scene.globe.ellipsoid.cartesianToCartographic(point);cart.height=v.scene.globe.getHeight(cart)||2000;const world=v.scene.globe.ellipsoid.cartographicToCartesian(cart);return v.scene.cartesianToCanvasCoordinates(world);});
 console.log('Map pick projection',pixel);assert.ok(pixel&&pixel.x>390&&pixel.x<1440&&pixel.y>72&&pixel.y<900,'Map target must be visible outside panel');await page.mouse.click(pixel.x,pixel.y);await done();assert.equal(await page.locator('[data-waypoint="1"]').inputValue(),'map');
 for(const lang of ['de','en','pl']){await page.locator('#language').selectOption(lang);assert.equal(await page.locator('#route-status').getAttribute('data-state'),'done');assert.ok(await page.locator('#route-export').isEnabled());}
 await page.locator('[data-waypoint="1"]').selectOption('lauterbrunnen');await page.waitForFunction(()=>document.querySelector('#route-status')?.dataset.state==='NO_PATH');assert.equal(await page.locator('#route-result').isVisible(),false);assert.equal(await page.evaluate(()=>window.__swissViewer().entities.values.length),0);await page.locator('[data-waypoint="1"]').selectOption('first');await done();
 const layouts=[];for(const [name,width,height] of [['portrait',390,844],['landscape',844,390]]){await page.setViewportSize({width,height});await page.locator('#route-fit').click();await page.waitForTimeout(2000);await page.locator('#route-export').scrollIntoViewIfNeeded();assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);await page.screenshot({path:'/tmp/swiss-route-'+name+'.png'});layouts.push(name);}
 await page.locator('#route-clear').click();assert.equal(await page.locator('#route-result').isVisible(),false);assert.equal(await page.evaluate(()=>window.__swissViewer().entities.values.length),0);assert.equal(graphs.length,1,'Reuse loaded graph when changing stops, mode and language');assert.deepEqual(errors,[]);
 console.log(JSON.stringify({route:'Grindelwald–Lauterbrunnen',graphRequests:graphs.length,entities,GPX:true,reorder:true,mapPick:true,languages:['pl','en','de'],layouts,errors}));
}finally{await browser.close();}
