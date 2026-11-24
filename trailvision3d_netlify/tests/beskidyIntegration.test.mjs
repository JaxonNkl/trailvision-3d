import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {getRegion} from '../src/regionCatalog.mjs';
import {MOUNTAIN_CHOICES} from '../src/mapEntry.mjs';
import {getTripCatalog} from '../src/tripCatalog.mjs';
import {REGIONAL_WEATHER} from '../src/weatherData.mjs';
import {readCandidate} from '../tools/region_candidate.mjs';

const ids=['beskid-slaski','beskid-zywiecki'];
const inside=([lon,lat],[w,s,e,n])=>lon>=w&&lon<=e&&lat>=s&&lat<=n;

test('both Beskid ranges are registered with the prepared, verified data version',()=>{
 for(const id of ids){
  const region=getRegion(id),config=JSON.parse(readFileSync(new URL('../tools/regions/'+id+'.json',import.meta.url)));
  assert.equal(region.routingVersion,config.routingVersion);assert.deepEqual([...region.bbox],config.bbox);
  const {index,files}=readCandidate(new URL('../prepared-regions/'+id+'/',import.meta.url).pathname);
  assert.equal(index.regionId,id);assert.ok(files.has('routing.json')&&files.has('NOTICE.txt'));
  assert.equal(JSON.parse(files.get('routing.json')).version,config.routingVersion);
  assert.ok(MOUNTAIN_CHOICES.some(choice=>choice.id===id&&choice.regionId===id));
  assert.ok(inside([region.opening.longitude,region.opening.latitude],region.bbox));
 }
});

test('every audited connection is connected and every proposal stays inside its range',()=>{
 for(const id of ids){
  const audit=JSON.parse(readFileSync(new URL(`../tools/regions/${id}-audit-2026-11-23.json`,import.meta.url)));
  assert.ok(audit.routes.length>=4);for(const route of audit.routes)assert.equal(route.connected,true,route.start+' → '+route.end);
  const trips=getTripCatalog(id).local,bbox=getRegion(id).bbox;assert.equal(trips.length,3);
  for(const trip of trips)for(const point of trip.points)assert.ok(inside(point.point,bbox),trip.id+' '+point.name);
 }
 const routes=JSON.parse(readFileSync(new URL('../site/routes.json',import.meta.url))).routes;
 for(const id of ids)for(const trip of getTripCatalog(id).local){const r=routes[trip.id];assert.ok(r,trip.id);assert.equal(r.regionId,id);assert.ok(r.distance>4000&&r.distance<25000);assert.ok(r.maxSnap<=250);}
});

test('forecast points, IMGW counties and photo credits cover the new ranges',()=>{
 for(const id of ids){assert.equal(REGIONAL_WEATHER[id].length,3);for(const p of REGIONAL_WEATHER[id])assert.ok(inside([p.lon,p.lat],getRegion(id).bbox),p.name);}
 const imgw=readFileSync(new URL('../src/imgwWarnings.mjs',import.meta.url),'utf8');
 assert.match(imgw,/id:'beskid-slaski'[^}]*counties:\['2402','2403','2461'\]/);assert.match(imgw,/id:'beskid-zywiecki'[^}]*counties:\['2417','1215'\]/);
 const sources=JSON.parse(readFileSync(new URL('../tools/regions/photo-sources.json',import.meta.url)));
 assert.equal(sources['beskid-slaski'].license,'CC BY 4.0');assert.equal(sources['beskid-zywiecki'].license,'CC BY-SA 4.0');
});
