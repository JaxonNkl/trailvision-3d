import {swissLabelFits} from '../src/swissPoiLayout.mjs';
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {gunzipSync} from 'node:zlib';import {createSwissGraph,validateSwissGraph,planSwissRoute} from '../pilot-szwajcaria/routing.mjs';import {searchPlaces,describePlace} from '../src/placeSearch.mjs';import {swissPoiPolicy,poiPolicy} from '../src/poiPolicy.mjs';import {createTranslator} from '../src/i18n/core.mjs';
const root=new URL('../',import.meta.url),json=p=>JSON.parse(readFileSync(new URL(p,root))),points=json('src/swissPlanningPoints.json'),audit=json('docs/SWISS-PLANNING-POINTS-AUDIT.json');
for(const [region,file]of [['swiss-alps','graph-manifest.json'],['swiss-engadin','engadin-manifest.json']])test(region+': expanded named points snap to the connected graph and work in search',()=>{
 const manifest=json('pilot-szwajcaria/'+file),data=validateSwissGraph(JSON.parse(gunzipSync(readFileSync(new URL('public/data/swiss-pilot/'+manifest.file,root)))),manifest),network=createSwissGraph(data,'mountain'),all=[...points[region].towns,...points[region].nature];
 assert.ok(all.length>400&&all.length<=600);assert.equal(all.length,audit.regions[region].selected);assert.equal(audit.regions[region].graphHash,manifest.hash);assert.equal(new Set(all.map(p=>p.id)).size,all.length);
 for(const point of all){const snap=network.snap([point.lon,point.lat]);assert.ok(snap.distance<=200);assert.equal(network.graph.component[snap.id],network.graph.mainComponent);assert.ok(Number.isFinite(Number(point.tags.ele)));assert.match(point.source,/swisstopo/);}
 const searchable=all.map(p=>({...p,name:p.tags.name}));
 for(const kind of ['town','peak','pass','station','viewpoint','waterfall']){
  const group=all.filter(p=>p.kind===kind);assert.ok(group.length);assert.ok(group.length<=audit.quotas[kind]);
  const point=group[Math.floor(group.length/2)];assert.ok(searchPlaces(searchable,point.tags.name).some(p=>p.id===point.id));
  const anchor=points[region].towns.filter(p=>Math.hypot(p.lon-point.lon,p.lat-point.lat)>.003).sort((a,b)=>Math.hypot(a.lon-point.lon,a.lat-point.lat)-Math.hypot(b.lon-point.lon,b.lat-point.lat))[0];
  const route=planSwissRoute(network,data,[[anchor.lon,anchor.lat],[point.lon,point.lat]]);assert.ok(route.points.length>=2);assert.equal(route.availability,'unknown');assert.equal(route.sac,'unknown');
 }
});
test('Swiss visible markers increase without unbounded rendering or changing Polish map policies',()=>{
 for(const kind of ['peaks','nature','huts']){const p=swissPoiPolicy(kind,5000);assert.ok(p.limit>poiPolicy(kind,5000).limit);assert.ok(p.limit<=18);assert.deepEqual(swissPoiPolicy(kind,100000),{distance:0,limit:0});assert.deepEqual(swissPoiPolicy(kind,NaN),{distance:0,limit:0});}
 assert.ok(swissPoiPolicy('peaks',30000).limit>0);assert.ok(swissPoiPolicy('nature',30000).limit>0);
 assert.deepEqual(poiPolicy('nature',5000),{distance:4500,limit:3});assert.equal(swissPoiPolicy('nature',5000,false).limit,36);
});
test('new planning categories are translated without translating geographic names',()=>{
 const messages=json('src/i18n/messages.json');for(const language of ['en','de']){const tx=createTranslator(messages,language);for(const text of ['Przełęcz','Stacja / przystanek','Wodospad'])assert.notEqual(tx.text(text),text);assert.equal(tx.text('Hahnenmoospass'),'Hahnenmoospass');}
});

test('Swiss labels keep text inside the map and away from controls or an open mobile panel',()=>{
 const viewport={width:390,height:844,exclusions:[{left:8,right:382,top:500,bottom:830},{left:110,right:378,top:116,bottom:160}]};
 assert.equal(swissLabelFits({x:200,y:300,w:120,h:32},viewport),true);
 for(const box of [{x:20,y:300,w:120,h:32},{x:375,y:300,w:120,h:32},{x:200,y:145,w:120,h:32},{x:200,y:550,w:120,h:32},{x:200,y:90,w:120,h:32}])assert.equal(swissLabelFits(box,viewport),false);
});

test('planning search localizes category and nearby context without translating town names',()=>{
 const messages=json('src/i18n/messages.json'),place={name:'Faulhorn',category:'Szczyt',elevation:2680,lon:8.0,lat:46.6},towns=[{lon:8.0,lat:46.61,tags:{name:'Grindelwald',place:'town'}}];
 for(const [language,prefix]of [['pl','okolice:'],['en','near:'],['de','bei:']]){const tx=createTranslator(messages,language),detail=describePlace(place,towns,tx.text);assert.ok(detail.includes(prefix+' Grindelwald'));assert.ok(detail.includes(tx.text('Szczyt')));assert.match(detail,/2680 m/);}
});
