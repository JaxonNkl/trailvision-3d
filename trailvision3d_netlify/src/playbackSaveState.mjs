import {analyseRoute} from './routeProfile.mjs';
import {routeFingerprint} from './savedRoutes.mjs';

// Snapshot the route when playback starts. Later planner edits must never alter
// the route saved from a still-open preview.
export function capturePreviewDraft(draft){
 if(!draft)return;
 return {...draft,points:draft.points.map(p=>({name:p.name,point:[...p.point]})),
  track:draft.track?{...draft.track,points:draft.track.points.map(p=>[...p])}:undefined,
  routingOptions:draft.routingOptions?{...draft.routingOptions}:undefined,
  schedule:draft.schedule?{...draft.schedule}:undefined,stats:draft.stats?{...draft.stats}:undefined};
}
export function findPreviewRecord(library,draft){
 if(!draft?.ready)return;
 const fingerprint=routeFingerprint(draft);
 return library.list().find(item=>routeFingerprint(item)===fingerprint);
}
export function savePreviewRoute(library,draft){
 if(!draft?.ready)throw Error('Wróć do planera i sprawdź gotowość trasy oraz godzinę wyjścia.');
 const existing=findPreviewRecord(library,draft);
 if(existing)return existing;
 const name=(draft.kind==='gpx'?draft.name:`${draft.points[0].name} → ${draft.points.at(-1).name}`).slice(0,80);
 return library.save(name,draft);
}

export function createGpxPreviewDraft(points,hasElevation,name,summary){
 // Imported tracks carry raw sensor noise; smooth before counting ascent.
 const stats=analyseRoute({points,hasElevation},{smooth:true});
 return {kind:'gpx',ready:true,name:name.trim().slice(0,80)||'Trasa GPX',
  points:[{name:'Start GPX',point:points[0].slice(0,2)},{name:'Koniec GPX',point:points.at(-1).slice(0,2)}],
  track:{points,hasElevation,summary},stats:{distance:stats.distance,up:stats.up,down:stats.down}};
}
