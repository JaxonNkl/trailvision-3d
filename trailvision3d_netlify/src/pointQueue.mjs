// Preserve accepted choices across different fields, commit in click order,
// and discard stale endpoint replacements or explicit cancellation.
/** @param {(count:number)=>void} [changed] */
export function createPointQueue(changed=()=>{}){
 let generation=0,tail=Promise.resolve(),sequence=0;const pending=new Set(),latest=new Map();
 return {
  /** @param {string} key @param {(valid:()=>boolean)=>Promise<boolean>} work @param {{replace?:boolean,current?:()=>boolean}} [options] */
  run(key,work,{replace=false,current=()=>true}={}){
   const token=++sequence,epoch=generation;if(replace)latest.set(key,token);
   pending.add(token);changed(pending.size);
   const valid=()=>epoch===generation&&(!replace||latest.get(key)===token)&&current();
   const result=tail.then(async()=>valid()?await work(valid):false);
   tail=result.catch(()=>{});
   return result.finally(()=>{pending.delete(token);changed(pending.size);});
  },
  cancel(){generation++;pending.clear();latest.clear();changed(0);},
  get pending(){return pending.size;},
 };
}
