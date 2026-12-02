import {routeViewport} from '../src/routeFraming.mjs';
import {isSwissRegion,swissPlaces,swissQuickIds} from '../src/swissRegions.mjs';
import {swissUx,insideSwissPilot} from '../src/swissUx.mjs';
import {createTranslator} from '../src/i18n/core.mjs';
import {routeWaypointSummary} from '../src/routeSummary.mjs';
import {MAP_LABEL_FONT,MAP_LABEL_SMALL_FONT} from '../src/mapPresentation.mjs';
import {validDay,warsawDay} from '../src/trailRestrictions.mjs';
import {ACTIVE_REGION,activeMountainName,regionUrl} from "../src/activeRegion.mjs";
import {DEFAULT_REGION_ID,assertPlanRegion} from '../src/regionCatalog.mjs';
import {WALKING_PACES,walkingEstimate,missingHeightNote} from '../src/walkingTime.mjs';
import {normaliseSchedule} from '../src/savedRoutes.mjs';
import {tripTiming,arrivalLabel} from '../src/tripTiming.mjs';
import fs from 'node:fs';import vm from 'node:vm';import ts from 'typescript';
import {insertWaypoint,moveWaypoint} from '../src/waypoints.mjs';
import {createPlanHistory,replaceWaypoint,removeWaypoint} from '../src/planHistory.mjs';
import {createMapSelection} from '../src/mapSelection.mjs';
import {wireWaypointDrag} from '../src/waypointDrag.mjs';
import {toGpx} from '../src/routing.mjs';
import {analyseRoute,elevationIndices,applyElevations,formatDuration} from '../src/routeProfile.mjs';
import {withTimeout} from '../src/terrainLoading.mjs';
import {createPointQueue} from '../src/pointQueue.mjs';
import {wirePlaceSelection} from '../src/placeSelection.mjs';
import {kilometreMarks,formatKm} from '../src/routeFacts.mjs';
import {createRouteDrag,nearestSegment,legOfSegment,insertWaypointAt} from '../src/routeDrag.mjs';
export const tick=()=>new Promise(resolve=>setTimeout(resolve,0));
export function plannerFixture({restrictionInstaller,openGpx,expedition,nearest,stored,routingClient,searchReady,placeSearch,terrain=false,sampleTerrain,profileInstaller=()=>({update(){},restore(){}}),savedInstaller=()=>({refresh(){}})}={}){
 const elements=new Map(),listeners=new Map(),storage=new Map(stored?[['trailvision-plan-v5',JSON.stringify(stored)]]:[]),activated=[],plans=[],entities=[];
 let doc,blob;class Element{
  constructor(tag='div'){this.tagName=tag;this.children=[];this.dataset={};this.value='';this.disabled=false;this.hidden=false;this.listeners=new Map();this.attributes={};this.classList={remove(){},add(){},contains(){return false;}};}
  append(...items){for(const item of items){item.parentElement=this;this.children.push(item);}}
  closest(){return undefined;}
  getBoundingClientRect(){return {width:0,height:0,top:0,left:0,right:0,bottom:0};}
  before(){}replaceChildren(...items){this.children=[];this.append(...items);}setAttribute(k,v){this.attributes[k]=v;}removeAttribute(k){delete this.attributes[k];}
  addEventListener(k,fn){this.listeners.set(k,fn);}removeEventListener(k){this.listeners.delete(k);}
  dispatchEvent(event){return this.listeners.get(event.type)?.(event);}
  focus(){doc.activeElement=this;}blur(){if(doc.activeElement===this)doc.activeElement=undefined;}select(){}scrollIntoView(){}click(){return this.onclick?.();}
  contains(node){return node===this||this.children.some(c=>c.contains(node));}
  querySelectorAll(selector){const all=this.children.flatMap(c=>[c,...c.querySelectorAll('*')]);return selector==='*'?all:all.filter(c=>selector==='button'?c.tagName==='button':selector==='span'?c.tagName==='span':selector==='.waypoint-marker'?c.className==='waypoint-marker':selector.includes('data-move')?c.dataset.move!==undefined&&(!selector.includes('not(:disabled)')||!c.disabled)&&(!selector.includes('="')||selector.includes(`="${c.dataset.move}"`)):false);}
  querySelector(selector){return this.querySelectorAll(selector)[0];}
 }
 const el=id=>{if(!elements.has(id))elements.set(id,new Element());if(id==='trip-departure'&&!elements.get(id).initialised){elements.get(id).value='08:00';elements.get(id).initialised=true;}if(id==='trip-breaks'&&!elements.get(id).initialised){elements.get(id).value='0';elements.get(id).initialised=true;}return elements.get(id);};
 doc={activeElement:undefined,createElement:tag=>new Element(tag),getElementById:el,querySelector:el,addEventListener:(key,fn)=>listeners.set(key,fn),removeEventListener:key=>listeners.delete(key),dispatchEvent:event=>listeners.get(event.type)?.(event)};
 // The banner HTML isn't parsed by this adapter; provide its status span.
 const originalAppend=Element.prototype.append;Element.prototype.append=function(...items){for(const item of items)if(item.id==='planning-banner')item.append(new Element('span'));originalAppend.apply(this,items);};
 let node=0;const coords=new Map();
 const graph={version:'test',nearest:nearest||(async(point)=>{const id=++node;coords.set(id,point);return {id,point:[...point],distance:0};}),plan:async(ids)=>{plans.push([...ids]);return {distance:ids.length*100,points:ids.map(id=>coords.get(id)||[id,50]),legs:ids.slice(1).map((_,i)=>({fromIndex:i,toIndex:i+1}))};}};
 class Value{constructor(...args){this.args=args;}}
 class Sphere extends Value{static fromPoints(){return {radius:100};}}
 const viewer={canvas:{getBoundingClientRect:()=>({width:390,height:844,top:0,left:0})},terrainProvider:{},entities:{add(e){entities.push(e);return e;},remove(e){const i=entities.indexOf(e);if(i>=0)entities.splice(i,1);}},camera:{getPickRay:p=>p,flyToBoundingSphere(){},cancelFlight(){},lookAtTransform(){},frustum:{fovy:Math.PI/3}},scene:{globe:{pick:p=>p.point,getHeight:()=>0},pickPositionSupported:false}};
 const Cesium={Matrix4:{IDENTITY:{}},Cartesian3:{fromDegrees:(...p)=>p},Cartesian2:Value,sampleTerrainMostDetailed:sampleTerrain,BoundingSphere:Sphere,HeadingPitchRange:Value,Cartographic:{fromDegrees:(longitude,latitude)=>({longitude,latitude}),fromCartesian:p=>({longitude:p[0],latitude:p[1]})},Math:{toDegrees:v=>v,toRadians:v=>v*Math.PI/180},Color:{LIME:'lime',ORANGERED:'red',WHITE:'white',fromCssColorString:v=>v},HeightReference:{CLAMP_TO_GROUND:0},PolylineOutlineMaterialProperty:Value,DistanceDisplayCondition:Value};
 const options={openGpx,expedition,viewer:()=>viewer,terrain:()=>typeof terrain==='function'?terrain():terrain,pause(){},activate:(p,e)=>activated.push(p),searchReady,search:placeSearch||(q=>[{name:'Samotnia',point:[15.7,50.75]},{name:'Śnieżka',point:[15.739,50.736]}].filter(p=>p.name.toLowerCase().includes(q.toLowerCase())))};
 const context=vm.createContext({routeViewport,routeCameraFrame:()=>({sphere:{radius:100},offset:new Value()}),isSwissRegion,swissPlaces,swissQuickIds,swissUx,insideSwissPilot,t:createTranslator().text,routeWaypointSummary,MAP_LABEL_FONT,MAP_LABEL_SMALL_FONT,validDay,loadDogAccess:async()=>undefined,loadTrailRestrictions:async()=>({regionId:ACTIVE_REGION.id,state:"unavailable",records:[]}),installRestrictions:restrictionInstaller||(()=>({settings:()=>({day:warsawDay(),avoid:true,dog:false}),update(){},setData(){},setDogData(){}})),document:doc,options,Cesium,DEFAULT_REGION_ID,assertPlanRegion,ACTIVE_REGION,activeMountainName,regionUrl,location:{assign(){throw Error("Region navigation requested");}},WALKING_PACES,walkingEstimate,missingHeightNote,normaliseSchedule,tripTiming,arrivalLabel,createPointQueue,wirePlaceSelection,installRouteProfile:profileInstaller,installRouteFacts:()=>({update(){}}),kilometreMarks,formatKm,currentLocale:()=>"pl-PL",rollText:(element,text)=>{element.textContent=text;},showToast(){},createRouteDrag,nearestSegment,legOfSegment,insertWaypointAt,analyseRoute,elevationIndices,applyElevations,formatDuration,withTimeout,installSavedRoutes:savedInstaller,insertWaypoint,moveWaypoint,createPlanHistory,replaceWaypoint,removeWaypoint,wireWaypointDrag:args=>wireWaypointDrag({...args,doc}),createMapSelection,createRoutingClient:routingClient|| (async()=>graph),icon:()=>'',toGpx,Blob,URL:{createObjectURL:b=>{blob=b;return 'blob:test';},revokeObjectURL(){}},setTimeout,Event,CustomEvent:class{},matchMedia:()=>({matches:true}),localStorage:{setItem:(k,v)=>storage.set(k,v),getItem:k=>storage.get(k)}});
 const source=fs.readFileSync(new URL('../src/planner.ts',import.meta.url),'utf8').replace(/^import .*;\n/gm,'');
 vm.runInContext(ts.transpileModule(source.replace('export function createPlanner','function createPlanner')+'\nconst planner=createPlanner(options);',{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.None}}).outputText,context);
 return {el,doc,plans,activated,entities,run:code=>vm.runInContext(code,context),stored:()=>JSON.parse(storage.get('trailvision-plan-v5')||'null'),blob:()=>blob,async add(point,name,role='append'){const ok=await vm.runInContext(`planner.add(${JSON.stringify(point)},${JSON.stringify(name)},${JSON.stringify(role)})`,context);await tick();return ok;},async search(role,query){el(`plan-${role}-input`).value=query;el(`plan-${role}-input`).dispatchEvent({type:'input'});await el(`plan-${role}-results`).children[0]?.click();await tick();}};
}
