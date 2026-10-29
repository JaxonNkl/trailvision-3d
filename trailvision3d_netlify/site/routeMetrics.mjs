import {analyseRoute,formatDuration} from '../src/routeProfile.mjs';
import {walkingEstimate} from '../src/walkingTime.mjs';
export const METRICS_MODEL='standard-walk-smoothed-ascent-v1';
export function routeMetrics(route){
 const profile=analyseRoute(route,{smooth:Boolean(route.elevationSource)});
 if(!profile.elevated)return {up:null,down:null,walkingMinutes:null,metricsModel:METRICS_MODEL};
 const estimate=walkingEstimate({...route,up:profile.up,down:profile.down},'normal');
 return {up:Math.round(profile.up),down:Math.round(profile.down),walkingMinutes:Math.round(estimate.minutes*100)/100,metricsModel:METRICS_MODEL};
}
export function metricLabels(route){return {
 duration:Number.isFinite(route?.walkingMinutes)?formatDuration(route.walkingMinutes):'Brak danych',
 ascent:Number.isFinite(route?.up)?'↗ '+Math.round(route.up).toLocaleString('pl-PL')+' m':'Brak danych',
};}
