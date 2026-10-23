import manifest from './graph-manifest.json';
import {decodeResponse,sha256} from '../src/binaryRouting.mjs';
import {createSwissRoutingService,validateSwissGraph} from './routing.mjs';
const handle=createSwissRoutingService(async()=>{
 const response=await fetch('/data/swiss-pilot/'+manifest.file,{cache:'force-cache'});
 if(!response.ok)throw Error('DATA');
 const bytes=await decodeResponse(await response.arrayBuffer(),manifest.bytes);
 if(bytes.byteLength!==manifest.bytes||await sha256(bytes)!==manifest.hash)throw Error('DATA');
 return validateSwissGraph(JSON.parse(new TextDecoder().decode(bytes)),manifest);
});
self.onmessage=async(event:MessageEvent)=>self.postMessage(await handle(event.data));
