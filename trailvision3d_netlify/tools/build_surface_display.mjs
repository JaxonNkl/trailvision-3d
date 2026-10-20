import {readFileSync,writeFileSync,existsSync,readdirSync,unlinkSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {surfaceColor,surfaceOverview} from '../src/surfaceGeometry.mjs';
import {simplifyTrail,trailBounds,TRAIL_VERTEX_BUDGET} from '../src/trailGeometry.mjs';
import {metres} from '../src/geoDistance.mjs';
import {regionBuildPaths} from './region_build_paths.mjs';
const base=regionBuildPaths().data,sourceBytes=readFileSync(new URL('surface.json',base)),source=JSON.parse(sourceBytes);
const hash=b=>createHash('sha256').update(b).digest('hex'),sourceHashes={'surface.json':hash(sourceBytes)};
for(const file of source.files||[])sourceHashes[file]=hash(readFileSync(new URL(file,base)));
const path=new URL('surface-display.json',base);let existing;try{existing=JSON.parse(readFileSync(path));}catch{}
if(existing?.buildVersion===1&&JSON.stringify(existing.sourceHashes)===JSON.stringify(sourceHashes)&&Object.values(existing.levels).every(e=>existsSync(new URL(e.file,base))&&hash(readFileSync(new URL(e.file,base)))===e.hash)){
 console.log('Surface display already verified:',existing.sourceLines,'mapped lines');
}else{
 const lines=[];let sourceWays=0,unknownWays=0;
 for(const group of source.files||[null])for(const feature of group?JSON.parse(readFileSync(new URL(group,base))):source.elements){
  sourceWays++;const color=surfaceColor(feature.tags?.surface);if(!color){unknownWays++;continue;}
  const priority=['path','footway','track','steps','pedestrian','bridleway'].includes(feature.tags?.highway)?2:1;
  let points=[];
  const flush=()=>{if(points.length>1)lines.push({color,priority,points});points=[];};
  for(const p of feature.geometry||[]){
   if(!Number.isFinite(p?.lon)||!Number.isFinite(p?.lat)){flush();continue;}
   if(!points.length||p.lon!==points.at(-1)[0]||p.lat!==points.at(-1)[1])points.push([p.lon,p.lat]);
  }flush();
 }
 const manifest={version:1,buildVersion:1,bbox:source.bbox,sourceHashes,sourceWays,unknownWays,sourceLines:lines.length,sourceVertices:lines.reduce((n,l)=>n+l.points.length,0),attribution:source.attribution,license:source.license,levels:{}};
 const generated=new Set();
 for(const [level,tolerance] of [['detail',5],['region',25],['overview',100]]){
  let chunks=[];
  for(const line of lines){const points=simplifyTrail(line.points,tolerance);
   for(let start=0;start<points.length-1;start+=63){const part=points.slice(start,start+64);
    if(new Set(part.map(p=>p.join(','))).size<2)continue;
    chunks.push({id:chunks.length,color:line.color,priority:line.priority,length:part.reduce((n,p,i)=>n+(i?metres(part[i-1],p):0),0),bbox:trailBounds(part),points:part});
   }
  }
  const all=chunks.length;if(level==='overview')chunks=surfaceOverview(chunks,TRAIL_VERTEX_BUDGET);
  const compact=chunks.map(({color,bbox,points})=>({color,bbox,points})),data=JSON.stringify({version:1,level,lines:compact}),digest=hash(data),file=`surface-display-${level}-${digest.slice(0,12)}.json`;
  if(Buffer.byteLength(data)>8*1024**2)throw Error('Surface display exceeds file budget');
  writeFileSync(new URL(file,base),data);generated.add(file);
  manifest.levels[level]={file,hash:digest,bytes:Buffer.byteLength(data),vertices:chunks.reduce((n,l)=>n+l.points.length,0),lines:chunks.length,toleranceMetres:tolerance,sampled:chunks.length<all};
 }
 writeFileSync(path,JSON.stringify(manifest,null,2)+'\n');
 for(const file of readdirSync(base))if(/^surface-display-(detail|region|overview)-[a-f0-9]{12}\.json$/.test(file)&&!generated.has(file))unlinkSync(new URL(file,base));
 console.log('Surface display prepared:',JSON.stringify(manifest.levels));
}
