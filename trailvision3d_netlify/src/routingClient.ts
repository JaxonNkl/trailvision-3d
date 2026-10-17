import {createWorkerRpc} from './workerRpc.mjs';
// Large graph parsing and route search stay off the map/UI thread.
export async function createRoutingClient(){
 const worker=new Worker(new URL('./routingWorker.ts',import.meta.url),{type:'module'});
 const rpc=createWorkerRpc(worker);
 try{
  const {version}=await rpc.call('load');
  return {version,isAvailable:rpc.isAvailable,nearest:(point:number[])=>rpc.call('nearest',point),plan:(ids:number[])=>rpc.call('plan',ids)};
 }catch(error){rpc.dispose();throw error;}
}
