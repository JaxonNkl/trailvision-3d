import {sha256,decodeResponse} from './binaryRouting.mjs';
export async function loadGraphElevations(read,manifest,index,nodeCount,cache){
 if(manifest.format!=='node-elevation-v1'||manifest.encoding!=='int16-dm-geoid-cm'||manifest.version!==index.version||manifest.nodeCount!==nodeCount||manifest.bytes!==nodeCount*4||manifest.bytes>25*1024**2||manifest.verticalDatum!=='EGM2008 (EPSG:3855)'||manifest.missing!==-32768||JSON.stringify(manifest.bbox)!==JSON.stringify(index.bbox)||JSON.stringify(manifest.sourceHashes)!==JSON.stringify(index.fileHashes)||!/^routing-csr-elevation-[a-f0-9]{12}\.bin\.gz$/.test(manifest.file)||!/^[a-f0-9]{64}$/.test(manifest.hash))throw Error('Wysokości nie pasują do sieci tras.');
 const valid=async bytes=>bytes instanceof ArrayBuffer&&bytes.byteLength===manifest.bytes&&await sha256(bytes)===manifest.hash;
 let bytes;try{bytes=await cache?.get(manifest.hash);}catch{}
 if(!await valid(bytes)){
  bytes=await read(manifest.file);
  if(!await valid(bytes))bytes=await decodeResponse(bytes,manifest.bytes);
  if(!await valid(bytes))throw Error('Niepełne dane wysokości tras.');
  try{await cache?.put(manifest.hash,bytes);}catch{}
 }
 const view=new DataView(bytes);const values=new Int16Array(nodeCount*2);
 for(let i=0;i<values.length;i++)values[i]=view.getInt16(i*2,true);
 for(let i=0;i<nodeCount;i++){
  const height=values[i*2],offset=values[i*2+1];
  if(height===-32768||offset===-32768)continue;
  if(height<-1000||height>30000||offset<2500||offset>6000)throw Error('Wysokości poza zakresem regionu.');
 }
 return {values,source:'Copernicus GLO-30 Public (DSM)',datum:'EGM2008',missing:-32768};
}
export function elevatedPlan(plan,elevations){
 if(!elevations)return plan;
 const points=plan.points.map((p,i)=>{
  const id=plan.ids[i],height=elevations.values[id*2],offset=elevations.values[id*2+1];
  return height===elevations.missing||offset===elevations.missing?p.slice(0,2):[p[0],p[1],height/10,offset/100];
 });
 const hasElevation=points.every(p=>Number.isFinite(p[2]));
 return {...plan,points,hasElevation,elevationState:hasElevation?'ready':'unavailable',elevationSource:elevations.source,elevationDatum:elevations.datum};
}
