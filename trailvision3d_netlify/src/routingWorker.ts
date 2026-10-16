import {createRoutingService} from './routingService.mjs';
import {loadRoutingData} from './loadRouting.mjs';
import {validateRoutingManifest} from './routingManifest.mjs';
import index from '../public/data/routing.json';
import region from './region.json';
// Bind the dataset index to this bundle; never accept a stale /data/routing.json.
const handle=createRoutingService(()=>loadRoutingData(async(name:string,hash:string)=>{
 const response=await fetch('/data/'+name+'?v='+encodeURIComponent(index.version),{cache:'no-cache'});
 if(!response.ok)throw Error('Nie odczytano aktualnej sieci szlaków. Odśwież stronę lub zgłoś problem.');
 const bytes=await response.arrayBuffer();
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('');
 if(digest!==hash)throw Error('Dane tras są niekompletne lub nieaktualne. Odśwież stronę lub zgłoś problem.');
 return JSON.parse(new TextDecoder().decode(bytes));
},validateRoutingManifest(index,region)));
self.onmessage=async(event)=>self.postMessage(await handle(event.data));
