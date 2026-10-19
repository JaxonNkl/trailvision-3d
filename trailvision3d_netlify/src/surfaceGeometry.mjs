import {trailLevel} from './trailGeometry.mjs';
export const SURFACE_COLORS={paved:'#7896bb',gravel:'#e9c779',natural:'#a16c43',other:'#b9b9b9'};
export function surfaceLevel(view,current){
 const area=Math.max(0,view.bbox[2]-view.bbox[0])*Math.max(0,view.bbox[3]-view.bbox[1]);
 // A tilted camera may see the whole region despite its low altitude. Do not
 // download two large catalogues just to discover that only overview fits.
 if(area>.02)return 'overview';
 if(area>.004)return view.height>18000?'overview':'region';
 return trailLevel(view.height,current);
}
export function surfaceColor(value){
 const type=String(value||'').trim().toLowerCase();
 if(!type||type==='unknown')return null;
 if(['asphalt','concrete','concrete:lanes','concrete:plates','paved','paving_stones','sett','cobblestone','cobblestone:flattened'].includes(type))return SURFACE_COLORS.paved;
 if(['gravel','fine_gravel','compacted','pebblestone'].includes(type))return SURFACE_COLORS.gravel;
 if(['dirt','earth','ground','mud','grass','sand','clay'].includes(type))return SURFACE_COLORS.natural;
 // In particular, "unpaved" must never match the word "paved".
 return SURFACE_COLORS.other;
}

// Fair spatial sampling for the far overview only. Detailed catalogue and
// routing geometry remain complete. Never draw invented connecting segments.
export function surfaceOverview(lines,budget){
 const cells=new Map();
 for(const line of lines){
  const x=(line.bbox[0]+line.bbox[2])/2,y=(line.bbox[1]+line.bbox[3])/2,key=`${Math.floor(x/.05)},${Math.floor(y/.05)}`;
  if(!cells.has(key))cells.set(key,[]);cells.get(key).push(line);
 }
 for(const list of cells.values())list.sort((a,b)=>b.priority-a.priority||b.length-a.length||a.id-b.id);
 const selected=[];let vertices=0,round=0,remaining=true;
 while(remaining){remaining=false;for(const list of cells.values()){
  const line=list[round];if(!line)continue;remaining=true;
  if(vertices+line.points.length<=budget){selected.push(line);vertices+=line.points.length;}
 }round++;}
 return selected;
}
