// Diagnostic: open deployed pages in Firefox and report errors, failed requests
// and whether the map becomes ready. Requires Playwright with Firefox installed.
// Usage: node tools/check_firefox_browser.mjs <base-url> [<base-url>...]
// Each page gets its own browser so one hang or crash does not hide the others;
// events are printed as they happen.
const {firefox}=await import(process.env.TRAILVISION_PLAYWRIGHT_MODULE||'playwright');
const short=u=>u.replace(/apikey=[^&]+/,'apikey=***').slice(0,160);
const paths=(process.env.FF_PATHS||'/|nojs:/|/mapa/?region=tatry').split('|');
for(const base of process.argv.slice(2).map(u=>u.replace(/\/$/,''))){
 for(const entry of paths){
  const nojs=entry.startsWith('nojs:'),path=nojs?entry.slice(5):entry;
  const started=Date.now(),t=()=>String(((Date.now()-started)/1000).toFixed(1)).padStart(6)+'s';
  console.log(`\n== ${base}${path}${nojs?' (JavaScript off)':''}`);
  let browser;
  try{
   // CI machines have no GPU: force WebGL on with software rendering so the map can start.
   browser=await firefox.launch({headless:true,firefoxUserPrefs:{'webgl.force-enabled':true,'webgl.disabled':false,'webgl.enable-webgl2':true,'webgl.disable-fail-if-major-performance-caveat':true,'gfx.webrender.software':true,'layers.acceleration.force-enabled':true}});
   const context=await browser.newContext({viewport:{width:1440,height:900},javaScriptEnabled:!nojs});
   const page=await context.newPage();
   page.on('pageerror',e=>console.log(t(),'PAGEERROR',e.message,'|',(e.stack||'').split('\n').slice(0,4).join(' | ')));
   page.on('console',m=>{if(['error','warning'].includes(m.type()))console.log(t(),'CONSOLE.'+m.type(),m.text().slice(0,300));});
   page.on('requestfailed',r=>console.log(t(),'REQFAILED',short(r.url()),r.failure()?.errorText||''));
   page.on('response',r=>{if(r.status()>=400)console.log(t(),'HTTP',r.status(),short(r.url()));});
   page.on('crash',()=>console.log(t(),'PAGE CRASHED'));
   page.on('domcontentloaded',()=>console.log(t(),'domcontentloaded'));
   page.on('load',()=>console.log(t(),'load'));
   await page.goto(base+path,{waitUntil:'commit',timeout:60000});
   console.log(t(),'committed');
   if(path.startsWith('/mapa/')&&!nojs)await page.waitForFunction(()=>!!document.querySelector('#app')?.dataset.mapReadyMs,null,{timeout:180000}).then(()=>console.log(t(),'map ready')).catch(e=>console.log(t(),'MAP NOT READY',e.message.split('\n')[0]));
   else await page.waitForLoadState('load',{timeout:90000}).catch(e=>console.log(t(),'NO LOAD EVENT',e.message.split('\n')[0]));
   // A page that keeps the main thread busy will not answer this quickly.
   const probe=await Promise.race([page.evaluate(()=>({title:document.title,marks:{...(document.querySelector('#app')?.dataset||{})},text:document.body.innerText.slice(0,140).replace(/\s+/g,' '),scripts:[...document.scripts].map(s=>s.src.split('/').pop()).filter(Boolean)})),new Promise(r=>setTimeout(()=>r('PAGE UNRESPONSIVE (evaluate > 20 s)'),20000))]).catch(e=>'EVAL '+e.message.split('\n')[0]);
   console.log(t(),JSON.stringify(probe));
  }catch(e){console.log(t(),'ERROR',e.message.split('\n')[0]);}
  finally{await Promise.race([browser?.close(),new Promise(r=>setTimeout(r,10000))]).catch(()=>{});}
 }
}
process.exit(0);
