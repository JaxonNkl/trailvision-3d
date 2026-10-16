import test from 'node:test';import assert from 'node:assert/strict';import {searchPlaces,normalizeSearch} from '../src/placeSearch.mjs';
test('place search accepts Polish and Czech names without diacritics',()=>{assert.equal(normalizeSearch('  Śląski  '),'slaski');const places=[{name:'Dom Śląski',lat:50.7,lon:15.7},{name:'Luční bouda',lat:50.71,lon:15.71}];assert.equal(searchPlaces(places,'slaski')[0].name,'Dom Śląski');assert.equal(searchPlaces(places,'lucni')[0].name,'Luční bouda');});
test('exact place ranks before partial matches and duplicate labels are removed',()=>{const places=[{name:'Hotel Śnieżka',lat:50.5,lon:15.5},{name:'Śnieżka',lat:50.73,lon:15.73},{name:'Śnieżka',lat:50.73,lon:15.73}];assert.deepEqual(searchPlaces(places,'sniezka').map(p=>p.name),['Śnieżka','Hotel Śnieżka']);assert.equal(searchPlaces(places,'s').length,0);assert.equal(searchPlaces(places,'sniezka',1).length,1);});

test('search context distinguishes matching names with category, height and nearby town',async()=>{
 const {describePlace}=await import('../src/placeSearch.mjs');
 const towns=[{lon:15.3,lat:50.9,tags:{name:'Świeradów-Zdrój',place:'town'}},{lon:15.7,lat:50.7,tags:{name:'Karpacz',place:'town'}}];
 const a=describePlace({name:'Smrk',category:'Szczyt',elevation:1124,lon:15.28,lat:50.89},towns);
 const b=describePlace({name:'Smrk',category:'Szczyt',lon:15.71,lat:50.71},towns);
 assert.match(a,/1124 m/);assert.match(a,/Świeradów/);assert.match(b,/Karpacz/);assert.equal(describePlace({name:'A'}),'');
});
