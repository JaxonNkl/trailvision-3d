// Optional acceleration, never the authority for data versions. Private modes,
// quotas and unavailable IndexedDB must leave network planning usable.
/** @param {IDBFactory} [idb] */
export function createBinaryCache(idb,name='trailvision-routing-cache'){
 if(arguments.length===0){try{idb=globalThis.indexedDB;}catch{idb=undefined;}}
 let opened;
 function database(){
  if(!idb)return Promise.resolve(undefined);
  if(!opened)opened=new Promise(resolve=>{
   const request=idb.open(name,1);
   let settled=false;
   const finish=value=>{if(settled){value?.close();return;}settled=true;clearTimeout(timer);resolve(value);};
   const timer=setTimeout(()=>finish(undefined),1500);
   request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains('buffers'))request.result.createObjectStore('buffers');};
   request.onsuccess=()=>{request.result.onversionchange=()=>request.result.close();finish(request.result);};
   request.onerror=request.onblocked=()=>finish(undefined);
  }).catch(()=>undefined);
  return opened;
 }
 async function operation(mode,callback){
  try{
   const db=await database();if(!db)return undefined;
   return await new Promise(resolve=>{
    const transaction=db.transaction('buffers',mode),store=transaction.objectStore('buffers');let value;
    transaction.oncomplete=()=>resolve(value);
    transaction.onerror=transaction.onabort=()=>resolve(undefined);
    callback(store,result=>{value=result;});
   });
  }catch{return undefined;}
 }
 return {
  get:key=>operation('readonly',(store,result)=>{const request=store.get(key);request.onsuccess=()=>result(request.result);}),
  put:(key,bytes)=>operation('readwrite',store=>store.put(bytes,key)),
  delete:key=>operation('readwrite',store=>store.delete(key)),
  prune:keys=>operation('readwrite',store=>{const request=store.openCursor();request.onsuccess=()=>{const cursor=request.result;if(!cursor)return;if(!keys.has(cursor.key))cursor.delete();cursor.continue();};}),
 };
}
