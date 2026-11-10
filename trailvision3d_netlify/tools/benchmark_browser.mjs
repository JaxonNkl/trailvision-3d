// Optional browser audit. Requires Playwright and installed Google Chrome; not run during npm build.
// Usage: node tools/benchmark_browser.mjs <base-url> <label> <output.json>
// TRAILVISION_AUDIT_PROFILES=mobile-4g,mobile-slow limits the run to the listed profiles.
// Emulated CPU/network/viewport are a comparable lab setting, not a physical phone.
const {chromium}=await import(process.env.TRAILVISION_PLAYWRIGHT_MODULE||'playwright');
import fs from 'node:fs';
const base=(process.argv[2]||'https://trailvision.pl').replace(/\/$/,''),label=process.argv[3]||'BASELINE';
const output=process.argv[4]||'/tmp/trailvision-performance.json';
const desktop={viewport:{width:1440,height:900}};
// mobile-slow keeps the 21.10.2026 settings (1.6 Mb/s, 150 ms, CPU ×4) so results stay comparable.
// mobile-4g is a mid-range phone on ordinary 4G: 9 Mb/s, 80 ms, CPU ×4 and touch.
// TRAILVISION_AUDIT_DPR sets pixel density (default 3). Use 1 on machines without a GPU,
// where software WebGL makes high-density rendering unrepresentatively slow.
const phone={viewport:{width:390,height:844},deviceScaleFactor:Number(process.env.TRAILVISION_AUDIT_DPR||3),isMobile:true,hasTouch:true};
const PROFILES=[
 {id:'desktop-karkonosze',region:'karkonosze-izery',page:desktop},
 {id:'desktop-tatry',region:'tatry',page:desktop,frames:true},
 {id:'desktop-bieszczady',region:'bieszczady',page:desktop},
 {id:'mobile-slow',region:'tatry',slow:true,page:{viewport:{width:390,height:844}},network:{latency:150,downloadThroughput:200000,uploadThroughput:100000},cpu:4},
 {id:'mobile-4g',region:'tatry',slow:true,page:phone,network:{latency:80,downloadThroughput:1125000,uploadThroughput:375000},cpu:4},
 {id:'mobile-4g-karkonosze',region:'karkonosze-izery',slow:true,page:phone,network:{latency:80,downloadThroughput:1125000,uploadThroughput:375000},cpu:4},
];
const wanted=(process.env.TRAILVISION_AUDIT_PROFILES||'desktop-karkonosze,desktop-tatry,desktop-bieszczady,mobile-slow').split(',').map(v=>v.trim()).filter(Boolean);
const unknown=wanted.filter(id=>!PROFILES.some(p=>p.id===id));
if(unknown.length)throw Error('Nieznany profil: '+unknown.join(', '));
const browser=await chromium.launch({channel:'chrome',headless:true,args:[...(process.platform==='darwin'?['--use-angle=metal']:[]),'--enable-precise-memory-info']});
const reports=[];
// Bytes and requests that finished before a startup milestone, grouped by kind.
function before(resources,ms){
 const done=resources.filter(r=>r.end<=ms),group={};
 for(const r of done){const kind=r.domain.endsWith('cesium.com')?'cesium-ion':/\/assets\/.*\.js$/.test(r.path)?'app-js':/\/(cesiumStatic|cesium-[0-9.]+)\//.test(r.path)?'cesium-static':/\/data\//.test(r.path)?'app-data':'other';group[kind]??={requests:0,transfer:0};group[kind].requests++;group[kind].transfer+=r.transfer;}
 return {requests:done.length,transfer:done.reduce((s,r)=>s+r.transfer,0),group};
}
try{
 for(const profile of PROFILES.filter(p=>wanted.includes(p.id))){
  const {region,slow=false}=profile;
  console.log('Audit',profile.id,region);
  const page=await browser.newPage({...profile.page,acceptDownloads:true}),cdp=await page.context().newCDPSession(page),errors=[];
  await cdp.send('Network.enable');await cdp.send('Network.setCacheDisabled',{cacheDisabled:true});await cdp.send('Performance.enable');
  if(profile.network)await cdp.send('Network.emulateNetworkConditions',{offline:false,...profile.network});
  if(profile.cpu)await cdp.send('Emulation.setCPUThrottlingRate',{rate:profile.cpu});
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{window.__audit={longTasks:[],frames:[],marks:[]};new PerformanceObserver(list=>{for(const entry of list.getEntries())window.__audit.longTasks.push({start:entry.startTime,duration:entry.duration});}).observe({type:'longtask',buffered:true});});
  await page.goto(base+'/mapa/?region='+region);
  await page.waitForFunction(()=>!!document.querySelector('#app')?.dataset.catalogReadyMs,null,{timeout:Number(process.env.TRAILVISION_AUDIT_TIMEOUT_MS||180000)});
  await page.waitForTimeout(1500);
  const startup=await page.evaluate(()=>({marks:{...document.querySelector('#app').dataset},heap:performance.memory?.usedJSHeapSize||null,longTasks:window.__audit.longTasks,paint:performance.getEntriesByType('paint').map(p=>({name:p.name,start:Math.round(p.startTime)})),resources:performance.getEntriesByType('resource').map(r=>({path:new URL(r.name).pathname,domain:new URL(r.name).hostname,transfer:r.transferSize,decoded:r.decodedBodySize,start:Math.round(r.startTime),end:Math.round(r.responseEnd),duration:r.duration})),terrain:document.querySelector('#terrain-connection-status')?.textContent}));
  const mapMs=Number(startup.marks.mapReadyMs),catalogMs=Number(startup.marks.catalogReadyMs);
  const report={base,label,profile:profile.id,region,slow,viewport:page.viewportSize(),startup,beforeMap:before(startup.resources,mapMs),beforeCatalog:before(startup.resources,catalogMs),errors,samples:[]};
  if(profile.frames){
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
  reports.push(report);fs.writeFileSync(output,JSON.stringify(reports,null,2));
  if(process.env.TRAILVISION_AUDIT_DETAIL){
   const kb=v=>Math.round(v/1024),short=r=>(r.domain.endsWith('trailvision.pl')||r.domain.endsWith('pages.dev')?'':r.domain)+r.path.replace(/-[A-Za-z0-9_]{8}(\.\w+)$/,'$1').slice(-70);
   const lt=(a,b)=>Math.round(startup.longTasks.filter(t=>t.start>=a&&t.start<b).reduce((s,t)=>s+t.duration,0));
   console.log('  marks',JSON.stringify(startup.marks),'paint',JSON.stringify(startup.paint));
   console.log('  long tasks ms: before shell',lt(0,Number(startup.marks.shellReadyMs)),'shell→map',lt(Number(startup.marks.shellReadyMs),mapMs),'map→catalog',lt(mapMs,catalogMs));
   for(const [name,list] of [['before map',startup.resources.filter(r=>r.end<=mapMs)],['map→catalog',startup.resources.filter(r=>r.end>mapMs&&r.end<=catalogMs)]]){
    console.log('  resources',name,JSON.stringify(Object.fromEntries(Object.entries(before(list,Infinity).group).map(([k,v])=>[k,v.requests+' req/'+kb(v.transfer)+' KB']))));
    for(const r of [...list].sort((a,b)=>b.transfer-a.transfer).slice(0,12))console.log('   ',String(kb(r.transfer)).padStart(5),'KB',String(r.start).padStart(6),'→',String(r.end).padEnd(6),short(r));
   }
   const ion=startup.resources.filter(r=>r.domain.endsWith('cesium.com')&&r.end<=mapMs).sort((a,b)=>a.start-b.start).slice(0,8);
   for(const r of ion)console.log('    ion',String(r.start).padStart(6),'→',String(r.end).padEnd(6),short(r));
  }
  console.log(JSON.stringify({profile:profile.id,region,shellMs:startup.marks.shellReadyMs,mapMs,catalogMs,heapMB:Math.round(startup.heap/1048576),longTaskMs:Math.round(startup.longTasks.reduce((s,t)=>s+t.duration,0)),beforeMapKB:Math.round(report.beforeMap.transfer/1024),beforeMapRequests:report.beforeMap.requests,errors:errors.length,terrain:startup.terrain,samples:report.samples.map(s=>({on:s.trails,fps:s.record.fps,p95:s.record.p95ms}))}));await page.close();
 }
 fs.writeFileSync(output,JSON.stringify(reports,null,2));
}finally{await browser.close();}
