import {trailLevel,bufferedTrailBounds,contains,intersects,selectTrails,TRAIL_VERTEX_BUDGET} from './trailGeometry.mjs';
// A bounded, cancellable layer. No Entity per trail; at most one visible batch
// and one replacement being prepared. Raw display arrays are released on OFF.
/** @param {{manifest:any,read:Function,render:Function,notify?:(text:string)=>void,delay?:number,maxWait?:number}} options */
export function createTrailLayer({manifest,read,render,notify=()=>{},delay=180,maxWait=1000}){
 let enabled=false,active,loaded,timer,latest,firstScheduled=0,generation=0,request,preferred,preparing;
 function clear(){clearTimeout(timer);timer=undefined;firstScheduled=0;}
 function cancel(){generation++;request?.abort();request=undefined;preparing=undefined;}
 function release(){active?.handle.destroy();active=undefined;loaded=undefined;preferred=undefined;}
 async function update(view){
  if(!enabled||!view)return;
  latest=view;
  const region=manifest.bbox;
  if(!intersects(view.bbox,region)){cancel();release();notify('Szlaki poza widocznym obszarem.');return;}
  const clipped=[Math.max(region[0],view.bbox[0]),Math.max(region[1],view.bbox[1]),Math.min(region[2],view.bbox[2]),Math.min(region[3],view.bbox[3])];
  const desired=trailLevel(view.height,preferred);preferred=desired;
  const viewArea=(clipped[2]-clipped[0])*(clipped[3]-clipped[1]);
  if(active?.preferred===desired&&contains(active.bbox,clipped)&&!(active.level!==desired&&viewArea<active.viewArea*.5))return;
  cancel();const current=generation,controller=new AbortController();request=controller;
  const {signal}=controller,bbox=bufferedTrailBounds(clipped,region);preparing={bbox,preferred:desired};
  try{
   notify('Przygotowywanie szlaków dla widocznego obszaru…');
   const levels=['detail','region','overview'];let selection,level=desired;
   for(let i=levels.indexOf(desired);i<levels.length;i++){
    level=levels[i];
    if(loaded?.level!==level){
     const data=await read(manifest.levels[level].file,signal);
     if(signal.aborted||current!==generation)return;
     loaded={level,data};
    }
    selection=selectTrails(loaded.data,bbox);
    if(selection.vertices<=TRAIL_VERTEX_BUDGET)break;
   }
   if(selection.vertices>TRAIL_VERTEX_BUDGET)throw Error('Przekroczono limit szlaków.');
   if(!selection.lines.length){active?.handle.destroy();active=undefined;notify('Brak oznaczonych szlaków w tym obszarze.');return;}
   // render owns the temporary GPU batch and must destroy it on cancellation.
   const handle=await render(selection.lines,signal);
   if(signal.aborted||current!==generation||!enabled){handle.destroy();return;}
   active?.handle.destroy();handle.show();
   active={handle,bbox,level,preferred:desired,viewArea,vertices:selection.vertices};
   notify(`Szlaki OSM · szczegółowość ${level==='detail'?'lokalna':level==='region'?'regionalna':'przeglądowa'} · dopasowana do widoku.`);
  }catch(error){if(!signal.aborted&&current===generation)notify('Nie wczytano szlaków. Wyłącz i włącz warstwę, aby ponowić.');}
  finally{if(current===generation){request=undefined;preparing=undefined;}}
 }
 function schedule(view){
  latest=view;if(!enabled)return;
  // Cancel an outdated replacement immediately, so it cannot flash into view
  // after a newer camera request. Retain the last completed visible batch.
  if(request){
   const region=manifest.bbox;
   const clipped=[Math.max(region[0],view.bbox[0]),Math.max(region[1],view.bbox[1]),Math.min(region[2],view.bbox[2]),Math.min(region[3],view.bbox[3])];
   if(preparing?.preferred===trailLevel(view.height,preferred)&&contains(preparing.bbox,clipped))return;
   cancel();
  }
  const now=Date.now();if(!timer)firstScheduled=now;
  clearTimeout(timer);
  timer=setTimeout(()=>{timer=undefined;firstScheduled=0;void update(latest);},Math.max(0,Math.min(delay,maxWait-(now-firstScheduled))));
 }
 function setEnabled(value,view=latest){
  enabled=Boolean(value);clear();cancel();
  if(!enabled){release();notify('Szlaki wyłączone · pamięć warstwy zwolniona.');return;}
  if(view)void update(view);
 }
 return {setEnabled,schedule,update,dispose(){enabled=false;clear();cancel();release();},stats:()=>({enabled,pending:Boolean(request),vertices:active?.vertices||0,level:active?.level||null,cachedLevels:loaded?1:0})};
}
