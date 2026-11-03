// Optional browser check of the planner's opening view and the 3D button, for a
// deployed page. Requires Playwright and Google Chrome; not part of npm run check.
// Usage: node tools/check_map_view_browser.mjs <base-url>
// It reads the page state, clicks "3D" and back, and compares canvas pixels to
// confirm the camera actually moved. Software WebGL is slow; timings are not measured.
const {chromium}=await import(process.env.TRAILVISION_PLAYWRIGHT_MODULE||'playwright');
const base=(process.argv[2]||'https://trailvision.pl').replace(/\/$/,'');
const browser=await chromium.launch({channel:'chrome',headless:true});
let failures=0;
const check=(ok,message)=>{console.log((ok?'OK   ':'FAIL ')+message);if(!ok)failures++;};
async function canvasHash(page){
 // Only the middle of the map, away from buttons whose pressed state also changes.
 // Software WebGL on CI runners is slow: allow a generous timeout for the capture.
 const {width,height}=page.viewportSize();
 const shot=await page.screenshot({timeout:120000,animations:'disabled',clip:{x:Math.round(width*.42),y:Math.round(height*.34),width:Math.round(width*.3),height:Math.round(height*.22)}});
 let h=0;for(let i=0;i<shot.length;i+=97)h=(h*31+shot[i])>>>0;return {h,size:shot.length};
}
try{
 for(const [label,viewport,button] of [['desktop',{width:1440,height:900},'#map-tilt'],['phone',{width:390,height:844},'#mobile-tilt']]){
  const page=await browser.newPage({viewport,...(label==='phone'?{isMobile:true,hasTouch:true}:{})});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'/mapa/?region=tatry');
  await page.waitForFunction(()=>!!document.querySelector('#app')?.dataset.mapReadyMs,null,{timeout:240000});
  await page.waitForFunction(()=>document.querySelector('#terrain-status')?.textContent.includes('Szlaki'),null,{timeout:120000}).catch(()=>{});
  await page.waitForTimeout(4000);
  const state=await page.evaluate(()=>({view:document.body.dataset.mapView,pressed:document.querySelector('#map-tilt,#mobile-tilt')?.getAttribute('aria-pressed'),layer:document.querySelector('#layer').value,trails:document.querySelector('#osm-trails').checked,trailStatus:document.querySelector('#terrain-status')?.textContent,satellite:performance.getEntriesByType('resource').some(r=>/assets\/(2|3954)\b|virtualearth|World_Imagery|maptiles\/aerial/i.test(r.name)),mapyOutdoor:performance.getEntriesByType('resource').filter(r=>r.name.includes('/v1/maptiles/outdoor/256@2x/')).length,logo:!document.querySelector('.mapy-logo')?.hidden,credit:document.getElementById('base-credit')?.textContent}));
  // Never print tile URLs: they carry the API key.
  console.log(label,JSON.stringify(state));
  check(state.view==='flat'&&state.pressed==='false',label+': opens flat, 3D not pressed');
  if(state.layer==='outdoor'){
   check(state.mapyOutdoor>0,label+': Mapy.com tourist map tiles (Retina) loaded');
   check(!state.trails,label+': OSM trail overlay off (the tourist map has its own trails)');
   check(state.logo&&/Seznam/.test(state.credit||''),label+': Mapy.com logo and copyright shown');
  }else{
   check(state.layer==='map',label+': OSM map layer selected (no Mapy.com key in this build)');
   check(state.trails&&/Szlaki/.test(state.trailStatus||''),label+': trails switched on and loaded');
  }
  check(!state.satellite,label+': no satellite imagery requested');
  const flat=await canvasHash(page);
  await page.locator(button).click();await page.waitForTimeout(5000);
  const tilted=await canvasHash(page),afterTilt=await page.evaluate(()=>({view:document.body.dataset.mapView,pressed:document.querySelector('#map-tilt,#mobile-tilt')?.getAttribute('aria-pressed')}));
  check(afterTilt.view==='3d'&&afterTilt.pressed==='true',label+': 3D button pressed after click');
  check(tilted.h!==flat.h,label+': the map view changed after 3D');
  await page.locator(button).click();await page.waitForTimeout(5000);
  const back=await page.evaluate(()=>({view:document.body.dataset.mapView,pressed:document.querySelector('#map-tilt,#mobile-tilt')?.getAttribute('aria-pressed')}));
  check(back.view==='flat'&&back.pressed==='false',label+': back to flat after second click');
  check(errors.length===0,label+': no page errors'+(errors.length?' — '+errors.join(' | '):''));
  await page.close();
 }
}finally{await browser.close();}
console.log(failures?`${failures} check(s) failed`:'All map view checks passed');
process.exit(failures?1:0);
