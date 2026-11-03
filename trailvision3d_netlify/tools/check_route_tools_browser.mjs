// Optional browser check of the "Na trasie" panel and dragging the planned line,
// for a deployed page. Requires Playwright and Google Chrome; not part of npm run check.
// Usage: node tools/check_route_tools_browser.mjs <base-url>
// The route line is found by its colour in a screenshot, then dragged with the mouse.
import {readPng} from './pngRead.mjs';
const {chromium}=await import(process.env.TRAILVISION_PLAYWRIGHT_MODULE||'playwright');
const base=(process.argv[2]||'https://trailvision.pl').replace(/\/$/,'');
let failures=0;
const check=(ok,message)=>{console.log((ok?'OK   ':'FAIL ')+message);if(!ok)failures++;};

// The planned line is lavender #c3a5ed; nothing else on the OSM map uses it.
function findRoute(png,box){
 const hits=[];
 for(let y=Math.max(0,box.top);y<Math.min(png.height,box.bottom);y+=2)for(let x=Math.max(0,box.left);x<Math.min(png.width,box.right);x+=2){
  const [r,g,b]=png.pixel(x,y);if(Math.abs(r-195)<28&&Math.abs(g-165)<28&&Math.abs(b-237)<28)hits.push([x,y]);
 }
 return hits;
}

const browser=await chromium.launch({channel:'chrome',headless:true});
try{
 const page=await browser.newPage({viewport:{width:1440,height:900}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base+'/mapa/?region=karkonosze-izery&pasmo=karkonosze&trasa=karpacz-polana');
 await page.waitForFunction(()=>!!document.querySelector('#app')?.dataset.mapReadyMs,null,{timeout:240000});
 await page.waitForFunction(()=>document.querySelector('#plan-summary')?.dataset.ready==='true',null,{timeout:180000});
 await page.waitForTimeout(6000);
 const facts=await page.evaluate(()=>{const panel=document.querySelector('.route-facts-floating');return {mode:document.body.dataset.mode,visible:!!panel&&!panel.hidden&&getComputedStyle(panel).display!=='none',total:panel?.querySelector('summary strong')?.textContent,rows:[...(panel?.querySelectorAll('li')||[])].map(li=>li.dataset.kind+' '+li.querySelector('.route-facts-km')?.textContent+' '+li.querySelector('.route-facts-name')?.textContent)};});
 console.log('facts',JSON.stringify(facts));
 check(facts.mode==='plan'&&facts.visible,'"Na trasie" panel visible while planning');
 check(/km$/.test(facts.total||''),'panel shows the total distance');
 check(facts.rows.some(r=>r.startsWith('start 0,0 km'))&&facts.rows.some(r=>r.startsWith('end ')),'panel lists start and destination with kilometres');
 const before=await page.evaluate(()=>document.querySelector('#plan-point-count')?.textContent);
 const panelBox=await page.locator('.panel').boundingBox(),factsBox=await page.locator('.route-facts-floating').boundingBox();
 const png=readPng(await page.screenshot());
 const area={left:Math.ceil((panelBox?.x??0)+(panelBox?.width??0))+20,right:Math.floor(factsBox?.x??1400)-20,top:170,bottom:880};
 const hits=findRoute(png,area);
 console.log('route pixels found:',hits.length);
 check(hits.length>20,'planned line found on the map');
 if(hits.length>20){
  const [x,y]=hits[Math.floor(hits.length/2)];
  await page.mouse.move(x,y);await page.waitForTimeout(400);
  const cursor=await page.evaluate(()=>getComputedStyle(document.querySelector('#map canvas')).cursor);
  check(cursor==='grab','grab cursor over the line ('+cursor+')');
  await page.mouse.down();
  for(let i=1;i<=12;i++){await page.mouse.move(x+i*8,y-i*5);await page.waitForTimeout(40);}
  const preview=await page.evaluate(()=>getComputedStyle(document.querySelector('#map canvas')).cursor);
  check(preview==='grabbing','grabbing cursor while dragging');
  await page.mouse.up();
  await page.waitForFunction(old=>{const now=document.querySelector('#plan-point-count')?.textContent;return now&&now!==old&&document.querySelector('#plan-summary')?.dataset.ready==='true';},before,{timeout:120000}).catch(()=>{});
  const after=await page.evaluate(()=>({count:document.querySelector('#plan-point-count')?.textContent,status:document.querySelector('#plan-status')?.textContent,rows:[...document.querySelectorAll('.route-facts-floating li')].map(li=>li.dataset.kind+' '+li.querySelector('.route-facts-name')?.textContent)}));
  console.log('before',before,'after',JSON.stringify(after));
  check(after.count!==before,'dragging the line added a stop ('+before+' → '+after.count+')');
  check(after.rows.some(r=>r==='via Punkt na trasie'),'the new stop is listed in the panel');
  const undoable=await page.evaluate(()=>{const b=document.querySelector('#plan-undo');if(!b||b.disabled)return false;b.click();return true;});
  if(undoable){await page.waitForTimeout(3000);const undone=await page.evaluate(()=>document.querySelector('#plan-point-count')?.textContent);check(undone===before,'undo restores the previous route ('+undone+')');}
 }
 check(errors.length===0,'no page errors'+(errors.length?' — '+errors.join(' | '):''));
}finally{await browser.close();}
console.log(failures?`${failures} check(s) failed`:'All route tool checks passed');
process.exit(failures?1:0);
