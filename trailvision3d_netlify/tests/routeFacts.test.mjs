import test from 'node:test';
import assert from 'node:assert/strict';
import {cumulativeDistances,kilometreStep,kilometreMarks,placesAlongRoute,waypointKilometres,formatKm,pointAtDistance} from '../src/routeFacts.mjs';
import {metres} from '../src/geoDistance.mjs';

// A straight line due east at 50.7°N, about 7.05 km long, sampled every ~100 m.
const line=Array.from({length:101},(_,i)=>[15.70+i*0.001,50.70]);
const total=cumulativeDistances(line).at(-1);

test('marks every kilometre on a day hike, every 5 or 10 km on long routes',()=>{
 assert.equal(kilometreStep(0),0);assert.equal(kilometreStep(12000),1000);assert.equal(kilometreStep(20000),1000);
 assert.equal(kilometreStep(35000),5000);assert.equal(kilometreStep(90000),10000);
});

test('kilometre marks sit on the route at the right distance from the start',()=>{
 assert.ok(total>7000&&total<7100);
 const marks=kilometreMarks(line);
 assert.deepEqual(marks.map(m=>m.km),[1,2,3,4,5,6,7].filter(k=>k*1000<total-250));
 for(const mark of marks){
  assert.equal(mark.point[1],50.70);
  assert.ok(Math.abs(metres(line[0],mark.point)-mark.km*1000)<1,'within a metre');
 }
 assert.deepEqual(kilometreMarks([[15,50]]),[]);
});

test('no mark crowds the finish: the last one is dropped within a quarter step of the end',()=>{
 const short=line.slice(0,15);const length=cumulativeDistances(short).at(-1); // ~0.99 km
 assert.deepEqual(kilometreMarks(short).map(m=>m.km),length>1250?[1]:[]);
});

test('places near the route get their kilometre; distant ones are left out',()=>{
 const places=[
  {name:'Schronisko',lon:15.7354,lat:50.7005,category:'Nocleg / schronisko'}, // ~55 m north of km ~2.5
  {name:'Daleki szczyt',lon:15.74,lat:50.71,category:'Szczyt'},             // ~1.1 km away
  {name:'Przystanek',lon:15.70,lat:50.70,category:'Stacja / przystanek'},    // at the start
 ];
 const found=placesAlongRoute(line,places);
 assert.deepEqual(found.map(p=>p.name),['Przystanek','Schronisko']);
 assert.ok(Math.abs(found[1].km-metres(line[0],[15.7354,50.70])/1000)<0.01);
 assert.ok(found[1].offset>50&&found[1].offset<60);
 assert.equal(placesAlongRoute(line,places,{maxOffset:30}).length,1);
});

test('a place listed twice is shown once, at its closest entry',()=>{
 const twice=[{name:'Samotnia',lon:15.72,lat:50.7004},{name:'Samotnia',lon:15.7201,lat:50.7001}];
 const found=placesAlongRoute(line,twice);assert.equal(found.length,1);assert.ok(found[0].offset<15);
});

test('start, via points and destination carry the kilometre where each leg ends',()=>{
 const cumulative=cumulativeDistances(line);
 const stops=waypointKilometres([{fromIndex:0,toIndex:40},{fromIndex:40,toIndex:100}],cumulative,['Karpacz','Samotnia','Śnieżka']);
 assert.deepEqual(stops.map(s=>[s.name,s.kind]),[['Karpacz','start'],['Samotnia','via'],['Śnieżka','end']]);
 assert.equal(stops[0].km,0);assert.ok(Math.abs(stops[1].km-cumulative[40]/1000)<1e-9);assert.ok(Math.abs(stops[2].km-total/1000)<1e-9);
 assert.deepEqual(waypointKilometres([],cumulative,[]),[]);
});

test('kilometres are written the Polish way with one decimal',()=>{
 assert.equal(formatKm(10.24),'10,2 km');assert.equal(formatKm(0),'0,0 km');
});

test('a point at a given distance is interpolated, including its height when known',()=>{
 const withHeight=line.map((p,i)=>[p[0],p[1],1000+i]);
 const cumulative=cumulativeDistances(withHeight);
 const half=pointAtDistance(withHeight,cumulative[50]+(cumulative[51]-cumulative[50])/2,cumulative);
 assert.ok(Math.abs(half[0]-15.7505)<1e-9);assert.ok(Math.abs(half[2]-1050.5)<1e-9);
 assert.deepEqual(pointAtDistance(line,-5),line[0]);
 assert.deepEqual(pointAtDistance(line,1e9),line.at(-1));
 assert.equal(pointAtDistance([],10),undefined);
});

test('distances use one locale-aware formatter across the planner panels',async()=>{
 assert.equal(formatKm(4.264,'pl-PL'),'4,3 km');assert.equal(formatKm(4.264,'en-GB'),'4.3 km');assert.equal(formatKm(4.264,'de-DE'),'4,3 km');
 assert.equal(formatKm(4.264,'pl-PL',2),'4,26 km');
 const {readFileSync}=await import('node:fs');
 for(const file of ['planner.ts','routeProfileUi.ts','routeFactsUi.ts','tripBrief.ts','tripAssistant.ts','main.ts']){
  const source=readFileSync(new URL('../src/'+file,import.meta.url),'utf8');
  assert.doesNotMatch(source,/toFixed\(\d\)\}? ?km/,file+' formats kilometres by hand (mixes 4.26 with 4,3)');
 }
});
