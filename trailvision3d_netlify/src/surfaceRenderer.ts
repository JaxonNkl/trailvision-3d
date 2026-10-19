import * as Cesium from 'cesium';
import manifest from '../public/data/surface-display.json';
import {SURFACE_COLORS,surfaceLevel} from './surfaceGeometry.mjs';
import {createLineRenderer} from './trailRenderer';
export function createSurfaceRenderer(viewer:Cesium.Viewer,notify:(text:string)=>void){
 return createLineRenderer(viewer,notify,{manifest,pattern:/^surface-display-(detail|region|overview)-[a-f0-9]{12}\.json$/,palette:SURFACE_COLORS,levelForView:surfaceLevel,label:'Nawierzchnie',subject:'nawierzchni',overviewNote:' Widok uproszczony — przybliż, aby zobaczyć więcej.'});
}
