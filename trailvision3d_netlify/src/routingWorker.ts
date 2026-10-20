import {createRegionalRoutingService} from './regionalRoutingService.mjs';
import {loadBinaryRouting} from './binaryRouting.mjs';
import {createBinaryCache} from './binaryCache.mjs';
import {validateRoutingManifest} from './routingManifest.mjs';
import {getRegion} from './regionCatalog.mjs';
import {routingDatasets} from './routingDatasets';
import {loadGraphElevations} from './graphElevations.mjs';
// Bind the dataset index to this bundle; never accept a stale /data/routing.json.
const read=async(base:string,name:string)=>{
 const response=await fetch(base+name,{cache:'force-cache'});
 if(!response.ok)throw Error('Nie odczytano aktualnej sieci szlaków. Odśwież stronę lub zgłoś problem.');
 return response.arrayBuffer();
};
const handle=createRegionalRoutingService(getRegion,async(region:ReturnType<typeof getRegion>)=>{
 const loader=routingDatasets[region.id];if(!loader)throw Error('Brak przygotowanej sieci dla regionu.');
 const {index,binary,elevations}=await loader();
 const verified=validateRoutingManifest(index,region);
 let idb:IDBFactory|undefined;try{idb=globalThis.indexedDB;}catch{}
 const cache=createBinaryCache(idb,region.routingCache);
 const elevationCache=createBinaryCache(idb,region.elevationCache);
 const readAsset=(name:string)=>read(region.dataPath,name);
 const data:any=await loadBinaryRouting(readAsset,binary,verified,cache);
 try{data.elevations=await loadGraphElevations(readAsset,elevations,verified,binary.nodeCount,elevationCache);await elevationCache.prune(new Set([elevations.hash]));}catch{data.elevations=undefined;}
 return data;
});
self.onmessage=async(event)=>self.postMessage(await handle(event.data));
