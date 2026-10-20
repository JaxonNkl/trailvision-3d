// Static display LODs; never modify the precise routing graph or source trails.
import {readFileSync,writeFileSync,unlinkSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {trailColor,simplifyTrail,trailBounds,TRAIL_VERTEX_BUDGET} from '../src/trailGeometry.mjs';
import {regionBuildPaths} from './region_build_paths.mjs';
import {surfaceOverview} from '../src/surfaceGeometry.mjs';
import {metres} from '../src/geoDistance.mjs';
const base=regionBuildPaths().data;
const bytes=readFileSync(new URL('trails.json',base)),source=JSON.parse(bytes);
const sourceHash=createHash('sha256').update(bytes).digest('hex');
const lines=[],viewpoints=[];
for(const original of source.elements){
 const features=original.type==='relation'?(original.members||[]).filter(m=>m.type==='way'&&m.geometry).map(m=>({...m,tags:{...original.tags,...m.tags}})):[original];
 for(const feature of features){
  if(feature.type==='node'&&feature.tags?.tourism==='viewpoint')viewpoints.push(feature);
  const color=trailColor(feature.tags);if(!color||!feature.geometry)continue;
  let points=[];
  const flush=()=>{if(points.length>=2)lines.push({color,points});points=[];};
  for(const p of feature.geometry){if(!Number.isFinite(p?.lon)||!Number.isFinite(p?.lat)){flush();continue;}if(points.at(-1)?.[0]!==p.lon||points.at(-1)?.[1]!==p.lat)points.push([p.lon,p.lat]);}
  flush();
 }
}
const manifest={version:1,bbox:source.bbox,sourceHash,sourceLines:lines.length,sourceVertices:lines.reduce((n,l)=>n+l.points.length,0),levels:{}};
const generated=[];
for(const [level,tolerance] of [['detail',5],['region',25],['overview',100]]){
 const chunks=[];
 for(const line of lines){
  const points=simplifyTrail(line.points,tolerance);
  // Local bounding boxes prevent a long route crossing the region from pulling
  // thousands of off-screen vertices into a close view. One shared seam vertex.
  for(let start=0;start<points.length-1;start+=63){const part=points.slice(start,start+64);chunks.push({color:line.color,bbox:trailBounds(part),points:part});}
 }
 let display=chunks;
 if(level==='overview'&&chunks.reduce((n,line)=>n+line.points.length,0)>TRAIL_VERTEX_BUDGET){
  display=surfaceOverview(chunks.map((line,id)=>({...line,id,priority:1,length:line.points.reduce((n,p,i)=>n+(i?metres(line.points[i-1],p):0),0)})),TRAIL_VERTEX_BUDGET).map(({color,bbox,points})=>({color,bbox,points}));
 }
 const data=JSON.stringify({version:1,level,lines:display}),hash=createHash('sha256').update(data).digest('hex');
 const file=`trail-display-${level}-${hash.slice(0,12)}.json`;
 writeFileSync(new URL(file,base),data);generated.push(file);
 const vertices=display.reduce((n,l)=>n+l.points.length,0);
 if(level==='overview'&&vertices>TRAIL_VERTEX_BUDGET)throw Error('Overview exceeds the bounded display budget');
 manifest.levels[level]={file,hash,vertices,lines:display.length,toleranceMetres:tolerance,bytes:Buffer.byteLength(data),sampled:display.length<chunks.length};
}
const vp=JSON.stringify({elements:viewpoints}),vpHash=createHash('sha256').update(vp).digest('hex');
const vpFile=`trail-viewpoints-${vpHash.slice(0,12)}.json`;writeFileSync(new URL(vpFile,base),vp);generated.push(vpFile);manifest.viewpoints={file:vpFile,hash:vpHash,count:viewpoints.length};
writeFileSync(new URL('trail-display.json',base),JSON.stringify(manifest,null,2)+'\n');
for(const file of readdirSync(base))if(/^trail-(display-(detail|region|overview)|viewpoints)-[a-f0-9]{12}\.json$/.test(file)&&!generated.includes(file))unlinkSync(new URL(file,base));
console.log(JSON.stringify(manifest,null,2));
