import {getRegion} from './regionCatalog.mjs';
import {createWorkerRpc} from './workerRpc.mjs';
import {currentLanguage} from './i18n/runtime.mjs';
import {ROUTE_COPY} from '../pilot-szwajcaria/route-copy.mjs';
export async function createSwissRoutingClient({signal}:{signal?:AbortSignal}={}){
 if(signal?.aborted)throw Error('Wczytywanie regionu zostało przerwane.');
 const worker=new Worker(new URL('../pilot-szwajcaria/swissRoutingWorker.ts',import.meta.url),{type:'module'}),rpc=createWorkerRpc(worker);let category='mountain';
 const dispose=()=>{signal?.removeEventListener('abort',dispose);rpc.dispose();};signal?.addEventListener('abort',dispose,{once:true});
 async function call(method:string,...args:any[]){try{return await rpc.call(method,...args);}catch(error){const code=error instanceof Error?error.message:'DATA';const copy=ROUTE_COPY[currentLanguage() as keyof typeof ROUTE_COPY]||ROUTE_COPY.pl;throw Error(copy[code as keyof typeof copy]||copy.PLAN_FAILED);}}
 try{const {version,regionId}=await call('load');if(regionId!=='swiss-alps'||version!==getRegion('swiss-alps').routingVersion)throw Error('DATA');if(signal?.aborted)throw Error('Wczytywanie regionu zostało przerwane.');
  return {version,regionId,dispose,isAvailable:rpc.isAvailable,setCategory:(value:string)=>{if(!['hiking','mountain'].includes(value))throw Error('Nieprawidłowa kategoria szlaku.');category=value;},nearest:(point:number[])=>call('nearest',point,category),plan:(ids:number[],_restrictions?:any)=>call('planIds',ids,category)};
 }catch(error){dispose();throw error;}
}
