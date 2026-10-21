// Optional browser audit. Requires Playwright and installed Google Chrome; not run during npm build.
const {chromium}=await import(process.env.TRAILVISION_PLAYWRIGHT_MODULE||'playwright');
import fs from 'node:fs';
const base=process.argv[2]||'https://trailvision.pl',label=process.argv[3]||'BASELINE';
const output=process.argv[4]||'/tmp/trailvision-performance.json';
const browser=await chromium.launch({channel:'chrome',headless:true,args:[...(process.platform==='darwin'?['--use-angle=metal']:[]),'--enable-precise-memory-info']});
const reports=[];
try{
 for(const [region,slow] of [['karkonosze-izery',false],['tatry',false],['bieszczady',false],['tatry',true]]){
  console.log('Audit',region,slow?'slow 4G / CPU4':'desktop');
  const page=await browser.newPage({viewport:slow?{width:390,height:844}:{width:1440,height:900},acceptDownloads:true}),cdp=await page.context().newCDPSession(page),errors=[];
  await cdp.send('Network.enable');await cdp.send('Network.setCacheDisabled',{cacheDisabled:true});await cdp.send('Performance.enable');
  if(slow){await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:200000,uploadThroughput:100000});await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});}
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{window.__audit={longTasks:[],frames:[],marks:[]};new PerformanceObserver(list=>{for(const entry of list.getEntries())window.__audit.longTasks.push({start:entry.startTime,duration:entry.duration});}).observe({type:'longtask',buffered:true});});
  await page.goto(base+'/mapa/?region='+region);
  await page.waitForFunction(()=>!!document.querySelector('#app')?.dataset.catalogReadyMs,null,{timeout:120000});
  await page.waitForTimeout(1500);
  const startup=await page.evaluate(()=>({marks:{...document.querySelector('#app').dataset},heap:performance.memory?.usedJSHeapSize||null,longTasks:window.__audit.longTasks,resources:performance.getEntriesByType('resource').map(r=>({path:new URL(r.name).pathname,domain:new URL(r.name).hostname,transfer:r.transferSize,decoded:r.decodedBodySize,duration:r.duration})),terrain:document.querySelector('#terrain-connection-status')?.textContent}));
  const report={base,region,slow,viewport:page.viewportSize(),startup,errors,samples:[]};
  if(region==='tatry'&&!slow){
   for(const on of [false,true]){
    await page.locator('#map-layers').click();if(on){await page.locator('#osm-trails').check();await page.waitForFunction(()=>document.querySelector('#terrain-status')?.textContent.includes('Szlaki OSM'),null,{timeout:60000});}
    // Lazy diagnostics are installed by the app's existing button.
    
    await page.locator('.performance-panel').evaluate(panel=>panel.open=true);
    await page.locator('[data-measure]').click();await page.locator('#layers-close').click();
    const stop=Date.now()+15400;let i=0;
    while(Date.now()<stop){const x=950+(i%2?90:-90);await page.mouse.move(x,440);await page.mouse.down();await page.mouse.move(x+(i%2?-100:100),450,{steps:12});await page.mouse.up();await page.waitForTimeout(80);i++;}
    await page.locator('#map-layers').click();await page.locator('[data-download]').waitFor({state:'visible'});
    const download=page.waitForEvent('download');await page.locator('[data-download]').click();const file=await download;const content=JSON.parse(fs.readFileSync(await file.path(),'utf8'));report.samples.push({trails:on,record:content.records.at(-1)});await page.locator('#layers-close').click();
   }
  }
  reports.push(report);fs.writeFileSync(output,JSON.stringify(reports,null,2));console.log(JSON.stringify({region,slow,mapMs:startup.marks.mapReadyMs,catalogMs:startup.marks.catalogReadyMs,heapMB:Math.round(startup.heap/1048576),longTaskMs:Math.round(startup.longTasks.reduce((s,t)=>s+t.duration,0)),samples:report.samples.map(s=>({on:s.trails,fps:s.record.fps,p95:s.record.p95ms}))}));await page.close();
 }
 fs.writeFileSync(output,JSON.stringify(reports,null,2));
}finally{await browser.close();}
