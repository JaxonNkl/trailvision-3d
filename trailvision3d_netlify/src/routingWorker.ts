import {createRoutingService} from './routingService.mjs';
import {loadRoutingData} from './loadRouting.mjs';
const handle=createRoutingService(()=>loadRoutingData(async(name)=>{
 const response=await fetch('/data/'+name);
 if(!response.ok)throw Error('Nie odczytano sieci szlaków. Spróbuj ponownie.');
 return response.json();
}));
self.onmessage=async(event)=>self.postMessage(await handle(event.data));
