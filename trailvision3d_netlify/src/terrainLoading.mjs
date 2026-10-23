// Service configuration is separate from the rendered scene and never exposes token values.
export async function withTimeout(operation,milliseconds=15000){
 let timer;
 try{return await Promise.race([Promise.resolve().then(operation),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('terrain-timeout')),milliseconds);})]);}
 finally{clearTimeout(timer);}
}
export async function loadTerrain({token,create,validate,timeout=15000,publicService=false}){
 if(!publicService&&!token?.trim())return {state:'missing',message:'Teren 3D nie jest skonfigurowany.'};
 try{
  const provider=await withTimeout(async()=>{const value=await create(token?.trim()||'');if(validate)await validate(value);return value;},timeout);
  return {state:'ready',provider,message:'Teren 3D aktywny'};
 }catch(error){
  const denied=[401,403].includes(error?.statusCode)||[401,403].includes(error?.response?.status);
  return {state:denied?'denied':'unavailable',message:denied?'Brak dostępu do terenu 3D. Sprawdź konfigurację usługi.':'Nie udało się wczytać terenu 3D. Możesz ponowić próbę.'};
 }
}
