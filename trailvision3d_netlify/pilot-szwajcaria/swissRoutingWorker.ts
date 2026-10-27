/// <reference lib="webworker" />
import bernese from './graph-manifest.json';
import engadin from './engadin-manifest.json';
import {decodeResponse,sha256} from '../src/binaryRouting.mjs';
import {createSwissRoutingService,validateSwissGraph} from './routing.mjs';
const manifests:Record<string,typeof bernese>={'swiss-alps':bernese,'swiss-engadin':engadin};
let selected:string|undefined,handle:ReturnType<typeof createSwissRoutingService>|undefined;
self.onmessage=async(event:MessageEvent)=>{
 const request=event.data;
 if(request.method==='load'){
  const regionId=request.args?.[0]||'swiss-alps',manifest=manifests[regionId];
  if(!manifest||selected&&selected!==regionId){self.postMessage({id:request.id,error:'DATA'});return;}
  if(!handle){selected=regionId;handle=createSwissRoutingService(async()=>{
   const response=await fetch('/data/swiss-pilot/'+manifest.file,{cache:'force-cache'});
   if(!response.ok)throw Error('DATA');
   const raw=await decodeResponse(await response.arrayBuffer(),manifest.bytes);if(raw.byteLength!==manifest.bytes||await sha256(raw)!==manifest.hash)throw Error('DATA');
   return validateSwissGraph(JSON.parse(new TextDecoder().decode(raw)),manifest);
  },regionId);}
 }
 self.postMessage(handle?await handle(request):{id:request.id,error:'DATA'});
};
