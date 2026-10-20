import {createRoutingService} from './routingService.mjs';
// A Worker is permanently bound to one region. Switching means terminating it,
// not reusing old numeric node indices with another graph.
export function createRegionalRoutingService(resolveRegion,load){
 let region,handle;
 return async message=>{
  try{
   if(!['load','nearest','plan'].includes(message.method))throw Error('Nieznana operacja planowania.');
   if(message.method==='load'){
    const selected=resolveRegion(message.args?.[0]);
    if(region&&selected.id!==region.id)throw Error('Zmiana regionu wymaga nowej sesji planera.');
    if(!region){region=selected;handle=createRoutingService(()=>load(region));}
   }
   if(!handle)throw Error('Najpierw wczytaj region do planowania.');
   const reply=await handle(message);
   if(message.method==='load'&&reply.result)reply.result={...reply.result,regionId:region.id};
   return reply;
  }catch(error){return {id:message.id,error:error instanceof Error?error.message:String(error)};}
 };
}
