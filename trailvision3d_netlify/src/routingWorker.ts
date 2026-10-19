import {createRoutingService} from './routingService.mjs';
import {loadBinaryRouting} from './binaryRouting.mjs';
import {createBinaryCache} from './binaryCache.mjs';
import {validateRoutingManifest} from './routingManifest.mjs';
import index from '../public/data/routing.json';
import region from './region.json';
import binary from '../public/data/routing-binary.json';
import elevations from '../public/data/routing-elevations.json';
import {loadGraphElevations} from './graphElevations.mjs';
// Bind the dataset index to this bundle; never accept a stale /data/routing.json.
const cache=createBinaryCache();
const read=async(name:string)=>{
 const response=await fetch('/data/'+name,{cache:'force-cache'});
 if(!response.ok)throw Error('Nie odczytano aktualnej sieci szlaków. Odśwież stronę lub zgłoś problem.');
 return response.arrayBuffer();
};
// Separate cache namespace: pruning graph buffers must not discard elevations.
let elevationCache:ReturnType<typeof createBinaryCache>|undefined;try{elevationCache=createBinaryCache(globalThis.indexedDB,'trailvision-elevation-cache');}catch{}
const handle=createRoutingService(async()=>{
 const verified=validateRoutingManifest(index,region);
 const data:any=await loadBinaryRouting(read,binary,verified,cache);
 try{data.elevations=await loadGraphElevations(read,elevations,verified,binary.nodeCount,elevationCache);await elevationCache?.prune(new Set([elevations.hash]));}catch{data.elevations=undefined;}
 return data;
});
self.onmessage=async(event)=>self.postMessage(await handle(event.data));
