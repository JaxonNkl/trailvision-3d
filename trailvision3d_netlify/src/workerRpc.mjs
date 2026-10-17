// A dead or silent Worker must not leave route selection waiting forever.
export function createWorkerRpc(worker,{timeouts={load:90000,nearest:30000,plan:45000},setTimer=setTimeout,clearTimer=clearTimeout}={}){
 let sequence=0,closed;const pending=new Map();
 function stop(error){
  if(closed)return;closed=error;worker.terminate();
  for(const task of pending.values()){clearTimer(task.timer);task.reject(error);}pending.clear();
 }
 worker.onmessage=({data})=>{
  const task=pending.get(data?.id);if(!task)return;
  pending.delete(data.id);clearTimer(task.timer);
  if(data.error)task.reject(Error(String(data.error)));else task.resolve(data.result);
 };
 worker.onerror=event=>{event.preventDefault?.();stop(Error('Planowanie zostało przerwane. Spróbuj ponownie — wczytamy szlaki od nowa.'));};
 worker.onmessageerror=()=>stop(Error('Nie udało się odczytać odpowiedzi planera. Spróbuj ponownie.'));
 function call(method,...args){
  if(closed)return Promise.reject(closed);
  return new Promise((resolve,reject)=>{
   const id=++sequence,timer=setTimer(()=>stop(Error(method==='load'?'Wczytywanie szlaków trwa zbyt długo. Sprawdź internet i spróbuj ponownie.':'Planowanie trwa zbyt długo. Spróbuj ponownie.')),timeouts[method]||45000);
   pending.set(id,{resolve,reject,timer});
   try{worker.postMessage({id,method,args});}catch{stop(Error('Nie uruchomiono planowania w tle. Spróbuj ponownie.'));}
  });
 }
 return {call,isAvailable:()=>!closed,dispose:()=>stop(Error('Planowanie zakończone.'))};
}
