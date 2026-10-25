import test from 'node:test';
import assert from 'node:assert/strict';
import {orientationTowns,selectTownLabels} from '../src/townLabels.mjs';
test('regional orientation uses OSM settlements and removes duplicate names',()=>{
 const data=[{type:'node',id:1,lon:15.3,lat:50.9,tags:{name:'Świeradów-Zdrój',place:'town'}},{type:'node',id:2,lon:15.31,lat:50.91,tags:{name:'Świeradów-Zdrój',place:'town'}},{type:'node',id:3,lon:15.2,lat:50.8,tags:{name:'Osada',place:'hamlet'}},{type:'way',id:4,tags:{name:'Miasto',place:'town'}}];
 assert.deepEqual(orientationTowns(data).map(x=>x.id),[1]);
});
test('landing shows more than four towns, hides overlapping villages and respects panel footprint',()=>{
 const towns=Array.from({length:8},(_,i)=>({id:i,name:'Miasto '+i,kind:'town',distance:i,x:240+(i%4)*180,y:200+Math.floor(i/4)*100}));
 const candidates=[...towns,{id:9,name:'Wieś',kind:'village',distance:0,x:240,y:200}];
 const visible=selectTownLabels(candidates,{width:1000,height:700,excludeLeft:0});
 assert.equal(visible.length,8);assert.ok(!visible.includes(9));
 const compact=selectTownLabels(candidates,{width:1000,height:700,excludeLeft:400,excludeBottom:420,close:true});
 assert.ok(!compact.includes(0));assert.ok(!compact.includes(4));assert.ok(compact.includes(2));
});

test('bundled landing catalogue includes the major towns on both sides of the expanded region',async()=>{
 const {readFileSync}=await import('node:fs');
 const places=orientationTowns(JSON.parse(readFileSync(new URL('../src/orientation-towns.json',import.meta.url))));
 for(const name of ['Świeradów-Zdrój','Szklarska Poręba','Karpacz','Jelenia Góra','Harrachov','Liberec'])assert.ok(places.some(p=>p.name===name),name);
});

test('wide measured town names do not overlap even when character counts are short',()=>{
 const towns=[{id:1,name:'WWW',kind:'town',distance:1,x:300,y:200,labelWidth:180},{id:2,name:'iii',kind:'town',distance:2,x:420,y:200,labelWidth:100}];
 assert.deepEqual(selectTownLabels(towns,{width:1000,height:700}),[1]);
});
