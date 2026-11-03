// Diagnostic: open deployed pages in Firefox and report errors, failed requests
// and whether the map becomes ready. Requires Playwright with Firefox installed.
// Usage: node tools/check_firefox_browser.mjs <base-url> [<base-url>...]
const {firefox}=await import(process.env.TRAILVISION_PLAYWRIGHT_MODULE||'playwright');
const browser=await firefox.launch({headless:true});
console.log('Firefox',browser.version());
const short=u=>u.replace(/apikey=[^&]+/,'apikey=***').slice(0,160);
for(const base of process.argv.slice(2).map(u=>u.replace(/\/$/,''))){
 for(const path of ['/','/mapa/?region=tatry','/mapa/?region=karkonosze-izery&pasmo=karkonosze&trasa=karpacz-polana']){
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  const log=[];
  page.on('pageerror',e=>log.push('PAGEERROR '+e.message+' @ '+(e.stack||'').split('\n').slice(0,3).join(' | ')));
  page.on('console',m=>{if(['error','warning'].includes(m.type()))log.push('CONSOLE.'+m.type()+' '+m.text().slice(0,300));});
  page.on('requestfailed',r=>log.push('REQFAILED '+short(r.url())+' '+(r.failure()?.errorText||'')));
  page.on('response',r=>{if(r.status()>=400)log.push('HTTP '+r.status()+' '+short(r.url()));});
  const started=Date.now();
  try{await page.goto(base+path,{waitUntil:'load',timeout:120000});}catch(e){log.push('GOTO '+e.message.split('\n')[0]);}
  let state;
  if(path.startsWith('/mapa/')){
   await page.waitForFunction(()=>!!document.querySelector('#app')?.dataset.mapReadyMs,null,{timeout:240000}).catch(()=>log.push('MAP NOT READY within 240 s'));
  }else await page.waitForTimeout(4000);
  state=await page.evaluate(()=>({title:document.title,marks:{...(document.querySelector('#app')?.dataset||{})},bodyText:document.body.innerText.slice(0,160).replace(/\s+/g,' '),startup:document.querySelector('.startup')?.innerText?.replace(/\s+/g,' ').slice(0,160),canvas:!!document.querySelector('#map canvas'),layer:document.querySelector('#layer')?.value})).catch(e=>({evalError:e.message}));
  console.log(`\n== ${base}${path} (${Date.now()-started} ms)`);
  console.log(JSON.stringify(state));
  for(const line of [...new Set(log)].slice(0,40))console.log('  '+line);
  await page.close();
 }
}
await browser.close();
