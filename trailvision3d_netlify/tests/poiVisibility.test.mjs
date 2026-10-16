import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import {poiPolicy} from '../src/poiPolicy.mjs';
const source=fs.readFileSync(new URL('../src/main.ts',import.meta.url),'utf8');
test('region overview never exposes detailed POIs, even with smart labels disabled',()=>{
 for(const smart of [true,false])for(const kind of ['nature','rocks','towns','huts'])assert.deepEqual(poiPolicy(kind,65000,smart),{distance:0,limit:0});
 assert.equal(poiPolicy('nature',5000).limit,3);assert.equal(poiPolicy('nature',5000,false).limit,6);
 assert.equal(poiPolicy('nature',NaN).limit,0);
});
test('all loading batches create nature entities hidden before yielding or registering them',async()=>{
 const added=[];let batches=0;
 class Value{constructor(...args){this.args=args;}}
 const c=vm.createContext({
  setTimeout(fn){batches++;assert.ok(added.every(e=>e.show===false&&e.label.show===false));fn();},
  Cesium:{Cartesian3:{fromDegrees:(...p)=>p},Color:{fromCssColorString:s=>s,fromBytes:(...p)=>p,BLACK:'#000'},Cartesian2:Value,VerticalOrigin:{BOTTOM:0},HeightReference:{CLAMP_TO_GROUND:0}},
  viewer:{entities:{add(config){assert.equal(config.show,false);assert.equal(config.label.show,false);added.push(config);return config;}}},
  orientationIds:new Set(),orientationEntities:[],extendedPoiEntities:[],registerObject(){}
 });
 const fn=source.slice(source.indexOf('async function addExtendedPoi('),source.indexOf('async function loadExtendedPoi()'));
 vm.runInContext(ts.transpileModule(fn,{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText,c);
 c.features=Array.from({length:181},(_,id)=>({type:'node',id,lon:15.3+id*.003,lat:50.9,tags:{name:'Obiekt '+id}}));
 await vm.runInContext('addExtendedPoi("nature", features)',c);
 assert.equal(added.length,181);assert.equal(batches,3);assert.ok(added.every(e=>e.label.fillColor==='#d5ddd7'));
});
