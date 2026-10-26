import test from 'node:test';
import assert from 'node:assert/strict';
import {sitePages} from '../site/render.mjs';
import {mountainUrl,MOUNTAIN_CHOICES} from '../src/mapEntry.mjs';
import {activeMountainId,regionFromSearch} from '../src/activeRegion.mjs';
import {resolveTripEntry} from '../src/routeEntry.mjs';
import {getTripCatalog} from '../src/tripCatalog.mjs';
import {weatherResponse} from '../server/weatherService.mjs';
import {imgwCoverage} from '../src/imgwWarnings.mjs';
const id='rudawy-janowickie';
test('Rudawy are reachable from public mountain navigation, route catalogue and planner in every language',()=>{
 const pages=sitePages();assert.ok(MOUNTAIN_CHOICES.some(c=>c.id===id));
 for(const prefix of ['', '/en', '/de']){
  for(const path of ['/', '/trasy/'])assert.ok(pages.get(prefix+path).includes('href="'+prefix+'/'+id+'/"'));
  const page=pages.get(prefix+'/'+id+'/');assert.ok(page.includes('region='+id+'&amp;pasmo='+id));
  assert.ok(page.includes('/images/'+id+'-landscape-1920.webp'));assert.ok(page.includes('CC BY 3.0'));
  for(const trip of getTripCatalog(id).local){
   assert.equal(resolveTripEntry('?region='+id+'&trasa='+trip.id).id,trip.id);
   assert.equal(resolveTripEntry('?region=tatry&trasa='+trip.id),undefined);
  }
 }
 const search=new URL(mountainUrl(id),'https://trailvision.pl').search;
 assert.equal(regionFromSearch(search).id,id);assert.equal(activeMountainId(search),id);
});
test('Rudawy weather returns explicitly labelled local forecasts and its own warning scope',async()=>{
 const now=Date.now(),time=new Date(now).toISOString(),urls=[];
 const response=await weatherResponse(new Request('https://trailvision.pl/api/weather?region='+id),{now,fetcher:async url=>{
  urls.push(url);return new Response(JSON.stringify(url.includes('imgw')?[]:{properties:{meta:{updated_at:time},timeseries:[{time,data:{instant:{details:{air_temperature:6,wind_speed:2}}}}]}}));
 }});
 assert.equal(response.status,200);const body=await response.json();assert.equal(body.regionId,id);
 assert.deepEqual(body.places.map(p=>p.id),['janowice','skalnik','sokolik']);
 assert.ok(body.places.every(p=>p.kind==='forecast'&&p.source==='MET Norway'));
 assert.equal(urls.filter(url=>url.includes('met.no')).length,3);
 assert.deepEqual(imgwCoverage(id,id).counties,['0206','0207']);
});
