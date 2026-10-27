import {createWorkerRpc} from './workerRpc.mjs';
import {getRegion,DEFAULT_REGION_ID} from './regionCatalog.mjs';
// Large graph parsing and route search stay off the map/UI thread.
export async function createRoutingClient(regionId=DEFAULT_REGION_ID,{signal}:{signal?:AbortSignal}={}){
 const region=getRegion(regionId);
 if(['swiss-alps','swiss-engadin'].includes(regionId))return (await import('./swissRoutingClient')).createSwissRoutingClient({signal,regionId});
 if(signal?.aborted)throw Error('Wczytywanie regionu zostało przerwane.');
 const worker=new Worker(new URL('./routingWorker.ts',import.meta.url),{type:'module'});
 const rpc=createWorkerRpc(worker);
 const dispose=()=>{signal?.removeEventListener('abort',dispose);rpc.dispose();};
 signal?.addEventListener('abort',dispose,{once:true});
 try{
  const {version,regionId:loadedRegion}=await rpc.call('load',region.id);
  if(loadedRegion!==region.id||version!==region.routingVersion)throw Error('Sieć tras nie pasuje do wybranego regionu.');
  if(signal?.aborted)throw Error('Wczytywanie regionu zostało przerwane.');
  return {version,regionId:region.id,dispose,isAvailable:rpc.isAvailable,nearest:(point:number[])=>rpc.call('nearest',point),plan:(ids:number[],restrictions?:any)=>rpc.call('plan',ids,restrictions)};
 }catch(error){dispose();throw error;}
}
