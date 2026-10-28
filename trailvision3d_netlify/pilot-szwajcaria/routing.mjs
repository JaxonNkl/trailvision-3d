import {WalkingGraph} from '../src/routing.mjs';
import {analyseRoute} from '../src/routeProfile.mjs';
import {metres} from '../src/geoDistance.mjs';
export const MODES=['hiking','mountain'];
export function validateSwissGraph(data,manifest){
 const fail=()=>{throw Error('DATA');};
 if(data.format!=='swiss-pilot-v1'||data.version!==manifest.version||data.verticalDatum!=='LN02 (EPSG:5728)'||JSON.stringify(data.bbox)!==JSON.stringify(manifest.bbox)||!Array.isArray(data.nodes)||!Array.isArray(data.paths)||data.nodes.length!==manifest.nodeCount||data.paths.length!==manifest.pathCount)fail();
 for(const p of data.nodes)if(!Array.isArray(p)||p.length!==3||!p.every(Number.isFinite)||p[0]<data.bbox[0]||p[0]>data.bbox[2]||p[1]<data.bbox[1]||p[1]>data.bbox[3]||p[2]<=-100||p[2]>=5000)fail();
 for(const p of data.paths)if(!Array.isArray(p)||![0,1].includes(p[0])||!Array.isArray(p[1])||p[1].length<2||p[1].some(id=>!Number.isInteger(id)||id<0||id>=data.nodes.length)||typeof p[2]!=='string')fail();
 return data;
}
export function createSwissGraph(source,mode){
 if(!MODES.includes(mode))throw Error('INVALID');
 const nodes=[],original=[],remap=new Map(),links=[],categories=new Map();
 function node(id){if(!remap.has(id)){remap.set(id,nodes.length);nodes.push(source.nodes[id].slice(0,2));original.push(id);}return remap.get(id);}
 for(const [category,path] of source.paths){
  if(category===1&&mode==='hiking')continue;
  for(let i=1;i<path.length;i++){
   const a=node(path[i-1]),b=node(path[i]);if(a===b||metres(nodes[a],nodes[b])<=0)continue;
   links.push([a,b],[b,a]);const key=a<b?a+':'+b:b+':'+a;
   categories.set(key,Math.max(category,categories.get(key)||0));
  }
 }
 const graph=new WalkingGraph({version:source.version,bbox:source.bbox,nodes,links});
 function snap(point){
  if(!Array.isArray(point)||point.length!==2||!point.every(Number.isFinite))throw Error('INVALID');
  const [w,s,e,n]=source.bbox;if(point[0]<w||point[0]>e||point[1]<s||point[1]>n)throw Error('OUTSIDE');
  try{return graph.nearest(point);}catch{throw Error('NO_TRAIL');}
 }
 return {graph,original,snap,categories};
}
export function planSwissRoute(network,source,points){
 if(!Array.isArray(points)||points.length<2||points.length>12)throw Error('INVALID');
 const snapped=points.map(p=>network.snap(p));let plan;
 if(snapped.some(s=>network.graph.component[s.id]!==network.graph.component[snapped[0].id]))throw Error('NO_PATH');
 try{plan=network.graph.plan(snapped.map(p=>p.id));}catch(error){throw Error(['TOO_LONG','SAME_POINT'].includes(error?.code)?error.code:'NO_PATH');}
 const elevated=plan.ids.map(id=>source.nodes[network.original[id]].slice());
 const stats=analyseRoute({...plan,points:elevated,hasElevation:true},{smooth:true});
 const categoryMetres=[0,0];
 for(let i=1;i<plan.ids.length;i++){const a=plan.ids[i-1],b=plan.ids[i],key=a<b?a+':'+b:b+':'+a;categoryMetres[network.categories.get(key)||0]+=metres(elevated[i-1],elevated[i]);}
 return {points:elevated,distance:stats.distance,up:stats.up,down:stats.down,legs:stats.legs,categoryMetres,snapped:snapped.map(p=>({...p,id:network.original[p.id]})),ids:plan.ids.map(id=>network.original[id]),hasElevation:true,elevationState:'ready',elevationSource:'swissTLM3D Wanderwege',elevationDatum:'LN02',verticalDatum:source.verticalDatum,source:'©swisstopo · swissTLM3D Wanderwege',version:source.version,availability:'unknown',sac:'unknown',dogs:'unknown',direction:'bidirectional-assumption'};
}
export function createSwissRoutingService(load,regionId='swiss-alps'){
 let pending;const networks=new Map();
 async function source(){if(!pending)pending=Promise.resolve().then(load).catch(error=>{pending=undefined;throw error;});return pending;}
 return async function handle({id,method,args=[]}){
  try{
   if(!['load','nearest','plan','planIds'].includes(method))throw Error('INVALID');
   const data=await source();let result;
   if(method==='load')result={version:data.version,bbox:data.bbox,regionId};
   else {
    const [input,mode]=args;if(!MODES.includes(mode))throw Error('INVALID');if(!networks.has(mode))networks.set(mode,createSwissGraph(data,mode));const network=networks.get(mode);
    if(method==='nearest'){const snapped=network.snap(input);result={...snapped,id:network.original[snapped.id]};}
    else {
     if(method==='planIds'&&(!Array.isArray(input)||input.some(id=>!Number.isInteger(id)||id<0||id>=data.nodes.length)))throw Error('INVALID');
     const points=method==='planIds'?input.map(id=>data.nodes[id].slice(0,2)):input;result=planSwissRoute(network,data,points);
    }
   }
   return {id,result};
  }catch(error){return {id,error:error instanceof Error&&['DATA','INVALID','OUTSIDE','NO_TRAIL','NO_PATH','TOO_LONG','SAME_POINT'].includes(error.message)?error.message:'DATA'};}
 };
}
export function swissGpx(route,name='TRAILVISION — Berneński Oberland'){
 const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
 return '<?xml version="1.0" encoding="UTF-8"?><gpx version="1.1" creator="TRAILVISION" xmlns="http://www.topografix.com/GPX/1/1"><metadata><desc>©swisstopo — swissTLM3D Wanderwege. Heights LN02 (EPSG:5728). GLAMOS SGI2023 CC BY 4.0: derived glacier exclusion buffer. Availability, SAC and dog access unknown. Test route; verify locally.</desc></metadata><trk><name>'+escape(name)+'</name><trkseg>'+route.points.map(p=>'<trkpt lat="'+p[1]+'" lon="'+p[0]+'"><ele>'+p[2]+'</ele></trkpt>').join('')+'</trkseg></trk></gpx>';
}
