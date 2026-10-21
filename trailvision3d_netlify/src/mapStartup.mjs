// Reveal once: provider creation alone does not mean the first terrain/imagery
// tiles have been painted. A deadline keeps the map usable on a slow connection.
export function createMapStartup({now, settleMs=450, maxWaitMs=12000, afterReveal=()=>{}}) {
 const started=now();
 let stableSince, revealed=false;
 return {
  update({resourcesSettled, tilesLoaded}) {
   if(revealed)return true;
   const time=now();
   if(resourcesSettled&&tilesLoaded)stableSince??=time;
   else stableSince=undefined;
   revealed=time-started>=maxWaitMs || (stableSince!==undefined&&time-stableSince>=settleMs);
   if(revealed)afterReveal();
   return revealed;
  }
 };
}

// Tile/provider events already request frames. Only keep a coalesced low-rate
// pulse for the quiet-period/deadline checks, rather than a 60 FPS loading loop.
export function createStartupRenderPulse({requestRender,setTimer=setTimeout,clearTimer=clearTimeout,delayMs=100}){
 let timer,disposed=false;
 return {
  schedule(){if(disposed||timer!==undefined)return;timer=setTimer(()=>{timer=undefined;if(!disposed)requestRender();},delayMs);},
  dispose(){disposed=true;if(timer!==undefined)clearTimer(timer);timer=undefined;},
 };
}
