import {WalkingGraph} from './routing.mjs';
import {elevatedPlan} from './graphElevations.mjs';
import {restrictionEdgeMask} from './restrictionRouting.mjs';
export function createRoutingService(load){
 let pending;
 async function network(){
  if(!pending)pending=Promise.resolve().then(load).then(data=>{const graph=new WalkingGraph(data);graph.elevations=data.elevations;return graph;}).catch(error=>{pending=undefined;throw error;});
  return pending;
 }
 return async function handle({id,method,args=[]}){
  try{
   const graph=await network();
   let result;
   if(method==='plan'){
    const blocked=restrictionEdgeMask(graph,args[1]);
    try{result=elevatedPlan(graph.plan(args[0],blocked),graph.elevations);result.avoidedEdges=blocked.size;}
    catch(error){if(blocked.size)throw Error('Nie znaleziono połączenia z pominięciem dopasowanych zamknięć. Zmień punkty trasy i sprawdź komunikat parku.');throw error;}
   }else result=method==='load'?{version:graph.version}:method==='nearest'?graph.nearest(...args):(()=>{throw Error('Nieznana operacja planowania.');})();
   return {id,result};
  }catch(error){return {id,error:error instanceof Error?error.message:String(error)};}
 };
}
