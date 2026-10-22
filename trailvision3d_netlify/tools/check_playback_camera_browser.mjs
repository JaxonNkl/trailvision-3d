// Isolated browser response instrumentation; this never changes a deployed asset.
import assert from'node:assert/strict';
import {pathToFileURL} from 'node:url';
const modulePath=process.env.PLAYWRIGHT_MODULE;
if(!modulePath)throw Error('Set PLAYWRIGHT_MODULE to an installed Playwright module.');
const {chromium}=await import(modulePath.startsWith('/')?pathToFileURL(modulePath).href:modulePath);
const base=process.argv[2]||'http://127.0.0.1:4183',expectFixed=process.argv.includes('--fixed');
const browser=await chromium.launch({headless:true,...(process.env.BROWSER_EXECUTABLE?{executablePath:process.env.BROWSER_EXECUTABLE}:{}),args:['--use-angle=metal']});
try{
 const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 // Expose read-only references only in this browser response, never on the server.
 await page.route('**/assets/main-*.js',async route=>{const r=await route.fetch(),s=await r.text(),viewer=s.match(/([\w$]+)\.camera\.lookAt\(/)?.[1],walker=s.match(/([\w$]+)=[\w$]+\.entities\.add\(\{name:"Turysta"/)?.[1];assert.ok(viewer&&walker,'Bundle camera references not found');await route.fulfill({response:r,body:s+'\nglobalThis.__cameraRegression=()=>({viewer:'+viewer+',walker:'+walker+'});'});});
 await page.goto(base+'/mapa/?region=karkonosze-izery&lang=pl',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.__cameraRegression?.().viewer?.scene,null,{timeout:90000});
 await page.locator('#map-loading').waitFor({state:'hidden',timeout:90000});
 await page.locator('button[data-mode="playback"]').click();
 const points=[[15.30,50.75,1500],[15.74,50.75,1500],[15.74,50.82,1500],[15.30,50.82,1500],[15.30,50.75,1500]];
 const gpx='<?xml version="1.0"?><gpx version="1.1"><trk><trkseg>'+points.map(([lon,lat,ele])=>'<trkpt lat="'+lat+'" lon="'+lon+'"><ele>'+ele+'</ele></trkpt>').join('')+'</trkseg></trk></gpx>';
 await page.locator('#gpxfile').setInputFiles({name:'Camera stress test.gpx',mimeType:'application/gpx+xml',buffer:Buffer.from(gpx)});
 await page.waitForFunction(()=>!document.querySelector('#use-gpx').disabled);
 await page.evaluate(()=>{const smooth=document.querySelector('#smooth');smooth.value='10';smooth.dispatchEvent(new Event('input'));});
 await page.locator('#use-gpx').click();
 for(const speed of [2,16]){
  await page.evaluate(speed=>{const input=document.querySelector('#speed');input.value=String(speed);input.dispatchEvent(new Event('change'));},speed);
  const samples=[];
  for(let i=0;i<28;i++){
   await page.waitForTimeout(100);
   const result=await page.evaluate(()=>{const {viewer:v,walker:w}=window.__cameraRegression();if(!w?.position)return null;const p=w.position.getValue(v.clock.currentTime),c=v.scene.globe.ellipsoid.cartesianToCartographic(p);c.height=v.scene.globe.getHeight(c)??1500;const position=v.scene.globe.ellipsoid.cartographicToCartesian(c),screen=v.scene.cartesianToCanvasCoordinates(position),canvas=v.scene.canvas;return {x:screen?.x??null,y:screen?.y??null,width:canvas.clientWidth,height:canvas.clientHeight,fraction:document.querySelector('#seek').value};});
   if(result)samples.push(result);
  }
  const lost=samples.filter(p=>p.x===null||p.x<0||p.x>p.width||p.y<0||p.y>p.height),report={speed,samples:samples.length,lost:lost.length,firstLost:lost[0]};console.log(JSON.stringify(report));
  if(expectFixed){assert.equal(samples.length,28);assert.equal(lost.length,0,'Walker left the viewport at '+speed+'x');}
 }
 await page.locator('#play').click();await page.screenshot({path:'/tmp/trailvision-camera-'+(expectFixed?'fixed':'before')+'.png'});assert.deepEqual(errors,[]);
}finally{await browser.close()}
