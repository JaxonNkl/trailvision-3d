import {WalkingGraph} from './routing.mjs';
export function createRoutingService(load){
 let pending;
 async function network(){
  if(!pending)pending=Promise.resolve().then(load).then(data=>new WalkingGraph(data)).catch(error=>{pending=undefined;throw error;});
  return pending;
 }
 return async function handle({id,method,args=[]}){
  try{
   const graph=await network();
   const result=method==='load'?{version:graph.version}:method==='nearest'?graph.nearest(...args):method==='plan'?graph.plan(...args):(()=>{throw Error('Nieznana operacja planowania.');})();
   return {id,result};
  }catch(error){return {id,error:error instanceof Error?error.message:String(error)};}
 };
}
