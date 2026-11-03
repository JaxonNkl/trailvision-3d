// Diagnostic: is the home page responsive in Firefox after the visit counter answers?
// Opens each page, then for 25 s checks every 2 s that the page still answers within 3 s,
// scrolls, and reports the visit count text. Requires Playwright with Firefox.
// Usage: node tools/check_firefox_home.mjs <url> [<url>...]
const {firefox}=await import(process.env.TRAILVISION_PLAYWRIGHT_MODULE||'playwright');
let failures=0;
for(const url of process.argv.slice(2)){
 console.log('\n== '+url);
 const browser=await firefox.launch({headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  page.on('pageerror',e=>console.log('  PAGEERROR',e.message));
  page.on('response',r=>{if(r.url().includes('/api/visits'))console.log('  /api/visits',r.status());});
  await page.goto(url,{waitUntil:'load',timeout:60000});
  let frozen=false,last;
  for(let i=0;i<13&&!frozen;i++){
   await page.mouse.wheel(0,i%2?-600:600).catch(()=>{});
   const answer=await Promise.race([
    page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>r({count:document.querySelector('[data-visit-count]')?.textContent||'',scroll:Math.round(scrollY)})))),
    new Promise(r=>setTimeout(()=>r(null),3000)),
   ]).catch(()=>null);
   if(!answer){frozen=true;console.log(`  FROZEN: no answer within 3 s at ~${i*2} s`);break;}
   last=answer;await page.waitForTimeout(2000);
  }
  console.log('  last',JSON.stringify(last));
  if(frozen)failures++;else console.log('  OK: responsive for 25 s after load');
 }catch(e){failures++;console.log('  ERROR',e.message.split('\n')[0]);}
 finally{await Promise.race([browser.close(),new Promise(r=>setTimeout(r,10000))]).catch(()=>{});}
}
console.log(failures?`${failures} page(s) froze or failed`:'All pages responsive');
process.exit(failures?1:0);
