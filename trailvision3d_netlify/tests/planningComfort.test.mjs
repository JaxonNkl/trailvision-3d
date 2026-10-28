import vm from 'node:vm';import ts from 'typescript';import {readFileSync} from 'node:fs';
import test from 'node:test';import assert from 'node:assert/strict';import {searchPlaces} from '../src/placeSearch.mjs';import {WalkingGraph} from '../src/routing.mjs';import {createSwissGraph,planSwissRoute,createSwissRoutingService} from '../pilot-szwajcaria/routing.mjs';import {swissRoutingMessage} from '../src/swissRoutingMessages.mjs';
test('equal names favour the previously chosen area, preserve peak/station alternatives and exact matches',()=>{
 const station={name:'First',category:'Stacja / przystanek',lon:8,lat:46.6},peak={...station,category:'Szczyt'},distant={...peak,lon:7.5},partial={name:'Firstbahn',category:'Stacja / przystanek',lon:8,lat:46.6};
 const places=[distant,partial,station,peak,{...peak}],sorted=searchPlaces(places,'first',6,{near:[8,46.6]});assert.deepEqual(sorted,[station,peak,distant,partial]);assert.equal(searchPlaces(places,'first',6,{near:[7.5,46.6]})[0],distant);assert.deepEqual(searchPlaces(places,'first'),searchPlaces(places,'first',6,{near:[NaN,46]}));
});
const source={format:'swiss-pilot-v1',version:'fixture',bbox:[7,46,9,47],verticalDatum:'LN02 (EPSG:5728)',nodes:[[8,46.6,1800],[8.001,46.6,1801],[8.002,46.6,1802]],paths:[[1,[0,1,2],'path']]};
test('same snapped point is a precise user error, distinct from a missing path, including Worker protocol',async()=>{
 const network=createSwissGraph(source,'mountain');assert.throws(()=>planSwissRoute(network,source,[[8,46.6],[8,46.6]]),/^Error: SAME_POINT$/);
 const service=createSwissRoutingService(async()=>source,'swiss-alps'),reply=await service({id:1,method:'plan',args:[[[8,46.6],[8,46.6]],'mountain']});assert.equal(reply.error,'SAME_POINT');
});
test('route size limit retains a stable error code instead of becoming NO_PATH',()=>{
 const count=12001,nodes=Array.from({length:count},(_,i)=>[8+i*.00001,46.6]),links=nodes.slice(1).flatMap((_,i)=>[[i,i+1],[i+1,i]]),graph=new WalkingGraph({version:'fixture',bbox:[7,46,9,47],nodes,links});
 assert.throws(()=>graph.plan([0,count-1]),error=>error.code==='TOO_LONG');
 const network=createSwissGraph(source,'mountain');network.graph.plan=()=>{throw Object.assign(Error('limit'),{code:'TOO_LONG'});};assert.throws(()=>planSwissRoute(network,source,[[8,46.6],[8.002,46.6]]),/^Error: TOO_LONG$/);
});
test('routing guidance is localized and specific to category, region and failure cause',()=>{
 for(const language of ['pl','en','de']){
  for(const code of ['TOO_LONG','SAME_POINT','NO_PATH','NO_TRAIL','DATA'])assert.ok(swissRoutingMessage(code,'swiss-engadin','mountain',language).length>25);
  assert.notEqual(swissRoutingMessage('NO_TRAIL','swiss-engadin','hiking',language),swissRoutingMessage('NO_TRAIL','swiss-engadin','mountain',language));assert.match(swissRoutingMessage('OUTSIDE','swiss-engadin','mountain',language),/Engad/);assert.doesNotMatch(swissRoutingMessage('OUTSIDE','swiss-engadin','mountain',language),/Oberland/);
 }
});

test('destination suggestions use the accepted start even before first graph load finishes',()=>{
 const source=readFileSync(new URL('../src/planner.ts',import.meta.url),'utf8'),start=source.indexOf("  for(const role of ['start','end','via','edit'] as const){"),end=source.indexOf("  document.addEventListener('atlas:places-ready'",start);assert.ok(start>0&&end>start);
 const elements=new Map(),calls=[];const el=id=>{if(!elements.has(id))elements.set(id,{value:'First',events:{},addEventListener(type,fn){this.events[type]=fn;},replaceChildren(){},setAttribute(){},append(){}});return elements.get(id);};
 const context=vm.createContext({el,options:{search:(query,near)=>{calls.push({query,near});return[];}},document:{createElement:()=>({})},mapSelection:{stop(){}},closeEditor(){}});
 vm.runInContext("let operation=0,isSwiss=true,points=[],pendingLabels=new Map([['start',{point:[8.03,46.62]}]]);"+ts.transpileModule(source.slice(start,end),{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText,context);
 el('plan-end-input').events.input();assert.equal(JSON.stringify(calls.at(-1).near),'[8.03,46.62]');
 vm.runInContext('pendingLabels.clear();points=[{point:[9.83,46.48]}];',context);el('plan-end-input').events.input();assert.equal(JSON.stringify(calls.at(-1).near),'[9.83,46.48]');
 vm.runInContext('isSwiss=false;',context);el('plan-end-input').events.input();assert.equal(calls.at(-1).near,undefined);
});
