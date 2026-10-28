import {swissRoutingMessage} from './swissRoutingMessages.mjs';
import {getRegion} from './regionCatalog.mjs';
import {createWorkerRpc} from './workerRpc.mjs';
import {currentLanguage} from './i18n/runtime.mjs';
export async function createSwissRoutingClient({signal,regionId:requestedRegion='swiss-alps'}:{signal?:AbortSignal,regionId?:string}={}){
 if(signal?.aborted)throw Error('Wczytywanie regionu zostało przerwane.');
 const worker=new Worker(new URL('../pilot-szwajcaria/swissRoutingWorker.ts',import.meta.url),{type:'module'}),rpc=createWorkerRpc(worker);let category='mountain';
 const dispose=()=>{signal?.removeEventListener('abort',dispose);rpc.dispose();};signal?.addEventListener('abort',dispose,{once:true});
 async function call(method:string,...args:any[]){try{return await rpc.call(method,...args);}catch(error){const code=error instanceof Error?error.message:'DATA';throw Error(swissRoutingMessage(code,requestedRegion,category,currentLanguage()));}}
 try{const {version,regionId}=await call('load',requestedRegion);if(regionId!==requestedRegion||version!==getRegion(requestedRegion).routingVersion)throw Error('DATA');if(signal?.aborted)throw Error('Wczytywanie regionu zostało przerwane.');
  return {version,regionId,dispose,isAvailable:rpc.isAvailable,setCategory:(value:string)=>{if(!['hiking','mountain'].includes(value))throw Error('Nieprawidłowa kategoria szlaku.');category=value;},nearest:(point:number[])=>call('nearest',point,category),plan:(ids:number[],_restrictions?:any)=>call('planIds',ids,category)};
 }catch(error){dispose();throw error;}
}
