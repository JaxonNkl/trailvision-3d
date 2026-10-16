const instruction=role=>role==='start'?'Wybierz punkt startowy na mapie.':role==='end'?'Wybierz cel na mapie.':role==='via'?'Wybierz przystanek na mapie.':role==='edit'?'Wskaż nowe miejsce wybranego punktu na mapie.':'Klikaj na mapie, aby dodać punkty trasy.';
export function createMapSelection({prepare,locate,add,notify,changed,completed}){
 let active=false,ready=false,generation=0,role='append',queue=Promise.resolve();
 function stop(){++generation;active=false;ready=false;changed(false);}
 async function start(nextRole){
  const id=++generation;role=nextRole;active=true;ready=false;changed(true);
  notify('Przygotowywanie sieci szlaków… Poczekaj chwilę.');
  try{
   await prepare();
   if(generation!==id||!active)return;
   ready=true;notify(instruction(role));
  }catch(error){
   if(generation!==id)return;
   stop();completed();notify(error instanceof Error?error.message:String(error));
  }
 }
 function handle(position){
  if(!active)return false;
  if(!ready){notify('Sieć szlaków jeszcze się wczytuje. Poczekaj chwilę.');return true;}
  let point;
  try{point=locate(position);}catch{}
  if(!point){notify('Nie odczytano powierzchni mapy. Poczekaj na teren lub kliknij inne miejsce.');return true;}
  const id=generation,clickRole=role;
  const current=()=>active&&generation===id;
  queue=queue.then(async()=>{
   if(!current())return;
   const accepted=await add(point,clickRole,current);
   if(!current()||!accepted)return;
   if(clickRole!=='append'){stop();completed();}
   else notify('Dodano punkt. Kliknij kolejne miejsce lub zakończ wybieranie.');
  }).catch(error=>{if(current())notify(error instanceof Error?error.message:String(error));});
  return true;
 }
 return {start,stop,handle,idle:()=>queue};
}
