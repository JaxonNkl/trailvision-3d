// Optional browser comparison of how sharp the flat map is on two deployed pages,
// at Retina density. Requires Playwright and Google Chrome; not part of npm run check.
// Usage: node tools/check_map_sharpness_browser.mjs <baseline-url> <candidate-url>
// Sharpness = variance of the Laplacian of the map area (higher = crisper text and
// lines). Also counts map tiles, the figure behind any tile-provider budget.
import {readPng} from './pngRead.mjs';
const {chromium}=await import(process.env.TRAILVISION_PLAYWRIGHT_MODULE||'playwright');
const [baseline,candidate]=process.argv.slice(2).map(u=>u.replace(/\/$/,''));
const browser=await chromium.launch({channel:'chrome',headless:true});
function sharpness(png,box){
 const gray=(x,y)=>{const [r,g,b]=png.pixel(x,y);return .299*r+.587*g+.114*b;};
 let n=0,sum=0,sq=0;
 for(let y=box.top+1;y<box.bottom-1;y++)for(let x=box.left+1;x<box.right-1;x++){
  const v=4*gray(x,y)-gray(x-1,y)-gray(x+1,y)-gray(x,y-1)-gray(x,y+1);n++;sum+=v;sq+=v*v;
 }
 return sq/n-(sum/n)**2;
}
const results={};
try{
 for(const [label,base] of [['baseline',baseline],['candidate',candidate]]){
  const page=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:2});
  const tiles=[];page.on('request',r=>{const m=r.url().match(/tile\.openstreetmap\.org\/(\d+)\//);if(m)tiles.push(Number(m[1]));});
  await page.goto(base+'/mapa/?region=karkonosze-izery&pasmo=karkonosze');
  await page.waitForFunction(()=>!!document.querySelector('#app')?.dataset.mapReadyMs,null,{timeout:240000});
  await page.waitForFunction(()=>document.querySelector('#terrain-status')?.textContent.includes('Szlaki'),null,{timeout:120000}).catch(()=>{});
  await page.waitForTimeout(15000);
  const panel=await page.locator('.panel').boundingBox();
  const shot=readPng(await page.screenshot({timeout:180000,animations:'disabled'}));
  // Map area right of the side panel and below the tools, in device pixels.
  const box={left:Math.round(((panel?.x??0)+(panel?.width??0)+30)*2),right:Math.round(1100*2),top:Math.round(180*2),bottom:Math.round(860*2)};
  const levels=tiles.reduce((m,z)=>(m[z]=(m[z]||0)+1,m),{});
  results[label]={sharpness:Math.round(sharpness(shot,box)),tiles:tiles.length,maxZoom:Math.max(0,...tiles),levels,mapReadyMs:await page.evaluate(()=>document.querySelector('#app').dataset.mapReadyMs)};
  console.log(label,base,JSON.stringify(results[label]));
  await page.close();
 }
}finally{await browser.close();}
const gain=results.candidate.sharpness/Math.max(1,results.baseline.sharpness);
console.log(`Sharpness ×${gain.toFixed(2)}, tiles ${results.baseline.tiles} → ${results.candidate.tiles}, max zoom ${results.baseline.maxZoom} → ${results.candidate.maxZoom}`);
