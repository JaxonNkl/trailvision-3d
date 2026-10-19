import {createSavedRoutes,ROUTE_LIBRARY_KEY} from './savedRoutes.mjs';
import {capturePreviewDraft,findPreviewRecord,savePreviewRoute} from './playbackSaveState.mjs';
type Draft={kind?:string;name?:string;track?:{points:number[][];hasElevation:boolean;summary:string};ready:boolean;points:{name:string;point:number[]}[];schedule?:{departure:string;breakMinutes:number;pace?:string};stats?:any;networkVersion?:string};
export function installPlaybackSave(anchor:HTMLElement){
 const shell=document.createElement('div');shell.className='playback-save';shell.hidden=true;
 shell.innerHTML='<button type="button" class="secondary-button" data-preview-save>Zapisz w Moich trasach</button><p role="status" data-preview-save-status></p><small>Zapis na tym urządzeniu i dla tego adresu strony.</small>';
 anchor.after(shell);
 const button=shell.querySelector<HTMLButtonElement>('[data-preview-save]')!,status=shell.querySelector<HTMLElement>('[data-preview-save-status]')!;
 const library=createSavedRoutes({storage:{getItem:(key:string)=>localStorage.getItem(key),setItem:(key:string,value:string)=>localStorage.setItem(key,value)}});
 let draft:Draft|undefined;
 function refresh(){
  shell.hidden=!draft;if(!draft)return;
  button.disabled=!draft.ready;button.textContent='Zapisz w Moich trasach';
  status.textContent=draft.ready?'':'Wróć do planera i sprawdź gotowość trasy oraz godzinę wyjścia.';
  try{const saved=findPreviewRecord(library,draft);if(saved){button.disabled=true;button.textContent='Zapisano w Moich trasach';status.textContent=`Zapisana jako: ${saved.name}.`;}}
  catch(error){button.disabled=true;status.textContent=error instanceof Error?error.message:String(error);}
 }
 button.onclick=()=>{
  button.disabled=true;
  try{savePreviewRoute(library,draft);window.dispatchEvent(new Event('atlas:library-changed'));refresh();}
  catch(error){button.disabled=false;status.textContent=error instanceof Error?error.message:String(error);}
 };
 const storageChanged=(event:StorageEvent)=>{if(event.key===ROUTE_LIBRARY_KEY||event.key===null)refresh();};
 window.addEventListener('storage',storageChanged);window.addEventListener('atlas:library-changed',refresh);
 return {setDraft(next:Draft|undefined){draft=capturePreviewDraft(next);refresh();}};
}
