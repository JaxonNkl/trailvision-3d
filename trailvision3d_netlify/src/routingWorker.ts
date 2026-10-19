import {createRoutingService} from './routingService.mjs';
import {loadBinaryRouting} from './binaryRouting.mjs';
import {createBinaryCache} from './binaryCache.mjs';
import {validateRoutingManifest} from './routingManifest.mjs';
import index from '../public/data/routing.json';
import region from './region.json';
import binary from '../public/data/routing-binary.json';
// Bind the dataset index to this bundle; never accept a stale /data/routing.json.
const cache=createBinaryCache();
const handle=createRoutingService(()=>loadBinaryRouting(async(name:string)=>{
 const response=await fetch('/data/'+name,{cache:'force-cache'});
 if(!response.ok)throw Error('Nie odczytano aktualnej sieci szlaków. Odśwież stronę lub zgłoś problem.');
 return response.arrayBuffer();
},binary,validateRoutingManifest(index,region),cache));
self.onmessage=async(event)=>self.postMessage(await handle(event.data));
