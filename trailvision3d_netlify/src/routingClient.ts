// Large graph parsing and route search stay off the map/UI thread.
export async function createRoutingClient(){
 const worker=new Worker(new URL('./routingWorker.ts',import.meta.url),{type:'module'});
 let sequence=0;
 const pending=new Map<number,{resolve:(result:any)=>void;reject:(error:Error)=>void}>();
 worker.onmessage=({data})=>{const task=pending.get(data.id);if(!task)return;pending.delete(data.id);if(data.error)task.reject(Error(data.error));else task.resolve(data.result);};
 worker.onerror=()=>{for(const task of pending.values())task.reject(Error('Nie uruchomiono planowania w tle. Odśwież stronę.'));pending.clear();worker.terminate();};
 const call=(method:string,...args:any[])=>new Promise<any>((resolve,reject)=>{const id=++sequence;pending.set(id,{resolve,reject});worker.postMessage({id,method,args});});
 try{
  const {version}=await call('load');
  return {version,nearest:(point:number[])=>call('nearest',point),plan:(ids:number[])=>call('plan',ids)};
 }catch(error){worker.terminate();throw error;}
}
