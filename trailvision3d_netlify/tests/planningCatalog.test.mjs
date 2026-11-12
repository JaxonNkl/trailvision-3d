import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {planningPlaces,readPlanningCatalog} from '../src/planningCatalog.mjs';
import {searchPlaces} from '../src/placeSearch.mjs';
import {REGIONS} from '../src/regionCatalog.mjs';
test('unrendered names are searchable with coordinates and an honest missing elevation',()=>{
 const catalog=planningPlaces({towns:[{tags:{name:'Karpacz'},lon:15.75,lat:50.77}],nature:[{tags:{name:'Szrenica',natural:'peak',ele:'1362'},center:{lon:15.51,lat:50.79}},{tags:{name:'Invalid'},lon:NaN,lat:0}]});
 assert.equal(catalog.length,2);assert.equal(searchPlaces(catalog,'szre')[0].name,'Szrenica');assert.equal(catalog[1].category,'Szczyt');assert.equal(catalog[1].elevation,1362);assert.equal(catalog[0].elevation,undefined);assert.ok(!('entity' in catalog[0]));
});
test('index preserves local names and distinct locations but deduplicates the same record',()=>{
 const a={tags:{name:'Smrk','name:pl':'Smrek',ele:''},lon:15.2,lat:50.8};
 const p=planningPlaces({nature:[a,a,{...a,lat:50.81},{tags:{name:'Przełęcz',mountain_pass:'yes'},lat:50.8,lon:15.1}]});
 assert.equal(p.length,3);assert.equal(p[0].name,'Smrek');assert.equal(p[0].elevation,undefined);assert.equal(p[2].category,'Przełęcz');
});
test('malformed search indexes do not silently become an empty successful catalogue',()=>{
 for(const d of [{version:2,places:[]},{version:1,places:[{name:'X',lat:999,lon:0,category:'Szczyt'}]},{version:1,places:[{name:'X',lat:50,lon:15,category:'Szczyt',elevation:null}]}])assert.throws(()=>readPlanningCatalog(d));
 assert.deepEqual(readPlanningCatalog({version:1,places:[]}),[]);
});
test('every prepared Polish region ships a small validated search index with its actual region',()=>{
 for(const region of REGIONS.filter(r=>!r.id.startsWith('swiss-'))){
  const bytes=readFileSync(new URL('../public'+region.dataPath+'planning-places.json',import.meta.url));
  const d=JSON.parse(bytes);assert.equal(d.regionId,region.id);assert.ok(readPlanningCatalog(d).length>0);assert.ok(bytes.length<2000000);
 }
});
