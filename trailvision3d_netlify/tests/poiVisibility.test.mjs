import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import {MAP_LABEL_SMALL_FONT} from '../src/mapPresentation.mjs';
import {poiPolicy} from '../src/poiPolicy.mjs';
import {createDeferredLabels} from '../src/deferredLabels.mjs';
import {createNearbyNames} from '../src/nearbyNames.mjs';
const labelStore=()=>createDeferredLabels({setVisible:(graphic,visible)=>{if(graphic.show?.setValue)graphic.show.setValue(visible);else graphic.show=visible;}});
const source=fs.readFileSync(new URL('../src/main.ts',import.meta.url),'utf8');
test('region overview never exposes detailed POIs, even with smart labels disabled',()=>{
 for(const smart of [true,false])for(const kind of ['peaks','nature','rocks','towns','huts'])assert.deepEqual(poiPolicy(kind,65000,smart),{distance:0,limit:0});
 assert.equal(poiPolicy('nature',5000).limit,3);assert.equal(poiPolicy('nature',5000,false).limit,6);
 assert.equal(poiPolicy('nature',NaN).limit,0);
});
test('all loading batches create nature entities hidden before yielding or registering them',async()=>{
 const added=[];let batches=0;
 class Value{constructor(...args){this.args=args;}}
 const c=vm.createContext({MAP_LABEL_SMALL_FONT,isSwiss:false,routeHeightsEllipsoidal:true,
  setTimeout(fn){batches++;assert.ok(added.every(e=>e.show===false&&e.label.show===false));fn();},
  Cesium:{Cartesian3:{fromDegrees:(...p)=>p},Color:{fromCssColorString:s=>s,fromBytes:(...p)=>p,BLACK:'#000'},Cartesian2:Value,VerticalOrigin:{BOTTOM:0},HeightReference:{CLAMP_TO_GROUND:0}},
  viewer:{entities:{add(config){assert.equal(config.show,false);assert.equal(config.label.show,false);added.push(config);return config;}}},
  addCatalogEntity:config=>{assert.equal(config.show,false);assert.equal(config.label.show,false);added.push(config);return config;},
  ACTIVE_REGION:{id:"karkonosze-izery"},DEFAULT_REGION_ID:"karkonosze-izery",createNearbyNames,
  orientationIds:new Set(),orientationEntities:[],extendedPoiEntities:[],extendedPoiSeen:new Set(),registerObject(){}
 });
 const fn=source.slice(source.indexOf('async function addExtendedPoi('),source.indexOf('async function loadExtendedPoi()'));
 vm.runInContext(ts.transpileModule(fn,{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText,c);
 c.features=Array.from({length:181},(_,id)=>({type:'node',id,lon:15.3+id*.003,lat:50.9,tags:{name:'Obiekt '+id}}));
 await vm.runInContext('addExtendedPoi("nature", features)',c);
 assert.equal(added.length,181);assert.equal(batches,3);assert.ok(added.every(e=>e.label.fillColor==='#d5ddd7'));
 c.ACTIVE_REGION={id:'tatry'};c.features=[{type:'node',id:999,lon:20,lat:49.2,tags:{name:'Szczyt',natural:'peak',ele:'2600'}}];
 await vm.runInContext('addExtendedPoi("nature",features)',c);assert.equal(c.extendedPoiEntities.at(-1).category,'peaks');assert.match(added.at(-1).label.text,/▲ Szczyt · 2600 m/);
 // The same OSM node in two catalogs (Suszyca: a named stone in rocks and nature) gets one label.
 const before=added.length;c.features=[{type:'node',id:3104986629,lon:15.70766,lat:50.7667255,tags:{name:'Suszyca',natural:'stone'}}];
 await vm.runInContext('addExtendedPoi("rocks",features)',c);await vm.runInContext('addExtendedPoi("nature",features)',c);
 assert.equal(added.length,before+1);assert.match(added.at(-1).label.text,/^◆ Suszyca/);
 assert.match(source,/const extendedPoiSeen = new Set<string>\(\);\nasync function addExtendedPoi\(/);
});

test('hand-authored peak and hut points obey overview visibility, including non-smart mode',()=>{
 const fn=source.slice(source.indexOf('function refreshPlaces()'),source.indexOf('for (const id of [\n  "showpeaks"'));
 for(const smart of [true,false]){
  const items=['peak','hut'].map(type=>({place:{type},entity:{show:true,point:{show:true},label:{show:true}}}));
  const c=vm.createContext({MAP_LABEL_SMALL_FONT,isSwiss:false,routeHeightsEllipsoidal:true,viewer:{camera:{positionWC:{},positionCartographic:{height:65000}},clock:{},scene:{requestRender(){}}},
   poiLabels:labelStore(),measureMapLabel:text=>text.length*8,
  refreshOrientationTowns(){},el:id=>({checked:id==='smartlabels'?smart:true}),poiPolicy,poiEntities:items,osmPoiEntities:[],extendedPoiEntities:[],osmGroups:{viewpoints:[]},placeWorld:()=>({}),overlaysEnabled:()=>true,
   Cesium:{Cartesian3:{distance:()=>1000}},setGraphicVisibility:(graphic,visible)=>{graphic.show=visible;}
  });
  vm.runInContext(ts.transpileModule(fn,{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText,c);
  vm.runInContext('refreshPlaces()',c);
  assert.ok(items.every(x=>!x.entity.show&&!x.entity.point.show&&!x.entity.label.show));
 }
});

test('collision-hidden labels are not toggled on and off at every refresh',()=>{
 const fn=source.slice(source.indexOf('function refreshPlaces()'),source.indexOf('for (const id of [\n  "showpeaks"'));
 class Property{constructor(value){this.value=value;this.changes=0;}getValue(){return this.value;}setValue(value){if(this.value!==value)this.changes++;this.value=value;}}
 const entity=()=>({show:false,position:{getValue:()=>({})},label:{show:new Property(false),text:new Property('Test')}});
 const a=entity(),b=entity();
 const c=vm.createContext({MAP_LABEL_SMALL_FONT,isSwiss:false,routeHeightsEllipsoidal:true,viewer:{camera:{positionWC:{},positionCartographic:{height:1000}},clock:{},scene:{requestRender(){},globe:{getHeight:()=>1000}},canvas:{clientWidth:1200,clientHeight:800}},
  poiLabels:labelStore(),measureMapLabel:text=>text.length*8,
  refreshOrientationTowns(){},el:()=>({checked:true}),poiPolicy,poiEntities:[],osmPoiEntities:[],extendedPoiEntities:[{category:'rocks',entity:a},{category:'rocks',entity:b}],osmGroups:{viewpoints:[]},overlaysEnabled:()=>true,terrainReady:true,
  Cesium:{Cartesian3:{distance:()=>1000,fromRadians:()=>({})},Cartographic:{fromCartesian:()=>({})},SceneTransforms:{worldToWindowCoordinates:()=>({x:600,y:400})}},
  setGraphicVisibility:(graphic,visible)=>graphic.show.setValue(visible),objectInfo:new Map()
 });
 vm.runInContext(ts.transpileModule(fn,{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText,c);
 vm.runInContext('refreshPlaces();refreshPlaces()',c);
 assert.equal(a.label.show.value,true);assert.equal(a.label.show.changes,1);
 assert.equal(b.label.show.value,false);assert.equal(b.label.show.changes,0);
});
