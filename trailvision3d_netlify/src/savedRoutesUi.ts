import {tripTiming,arrivalLabel} from './tripTiming.mjs';
import {formatDuration} from './routeProfile.mjs';
import {showToast} from './toast';
import {createSavedRoutes,routeFingerprint,ROUTE_LIBRARY_KEY,ROUTE_LIBRARY_BACKUP_LIMIT} from './savedRoutes.mjs';
type Draft={points:{name:string;point:number[]}[];ready:boolean;regionId?:string;routingOptions?:any;networkVersion?:string;stats?:any;schedule?:{departure:string;breakMinutes:number;pace?:string}};
export function installSavedRoutes(options:{mount:HTMLElement;draft:()=>Draft;open:(record:any)=>Promise<boolean>;expedition?:(record:any)=>Promise<boolean>}){
 const shell=document.createElement('details');shell.className='saved-routes';
 shell.innerHTML='<summary>Moje trasy <span data-count>0</span></summary><p class="saved-notice">Zapis na tym urządzeniu, w tej przeglądarce i dla tego adresu strony. Pobierz kopię przed czyszczeniem danych lub zmianą urządzenia.</p><label for="saved-route-name">Nazwa trasy</label><input id="saved-route-name" maxlength="80" placeholder="Np. Poranek w górach" autocomplete="off"><div class="saved-actions"><button type="button" data-save>Zapisz jako nową</button><button type="button" data-update disabled>Aktualizuj otwartą</button></div><p data-state></p><p data-status role="status"></p><ul data-list></ul><div class="saved-actions"><button type="button" data-export>Pobierz kopię</button><button type="button" data-import>Wczytaj kopię</button><input type="file" data-file hidden accept=".json,application/json"></div>';
 options.mount.append(shell);
 const find=<T extends HTMLElement>(selector:string)=>shell.querySelector<T>(selector)!;
 const name=find<HTMLInputElement>('#saved-route-name'),save=find<HTMLButtonElement>('[data-save]'),update=find<HTMLButtonElement>('[data-update]'),list=find<HTMLUListElement>('[data-list]'),status=find<HTMLElement>('[data-status]'),state=find<HTMLElement>('[data-state]'),file=find<HTMLInputElement>('[data-file]');
 // Access localStorage inside guarded calls: even its getter can throw in privacy modes.
 const library=createSavedRoutes({storage:{getItem:(key:string)=>localStorage.getItem(key),setItem:(key:string,value:string)=>localStorage.setItem(key,value)}});
 let active:any,baseline='',busy=false,opening=0,available=false,records:any[]=[];
 function message(text:string){status.textContent=text;}
 function refresh(){
  name.disabled=busy;find<HTMLButtonElement>('[data-import]').disabled=busy;
  const draft=options.draft(),alreadySaved=records.some(item=>item.name===name.value.trim()&&routeFingerprint(item)===routeFingerprint(draft));save.disabled=busy||!available||!draft.ready||alreadySaved;save.textContent=alreadySaved?'Trasa zapisana':'Zapisz jako nową';
  const dirty=active&&active.kind!=='gpx'&&(routeFingerprint(draft)!==baseline||name.value.trim()!==active.name);
  update.disabled=busy||!available||!active||!draft.ready||!dirty;
  state.textContent=active?`Otwarta: ${active.name}${dirty?' · niezapisane zmiany':''}`:draft.points.length?'Gotowy plan możesz zapisać pod własną nazwą.':'Zaplanuj trasę, a potem nadaj jej nazwę.';
  if(alreadySaved)state.textContent+=' Ten plan jest już zapisany. Zmień nazwę, aby zapisać kopię.';
 }
 function render(){
  list.replaceChildren();
  try{
   const routes=library.list();records=routes;available=true;find('[data-count]').textContent=String(routes.length);
   find<HTMLButtonElement>('[data-export]').disabled=busy||!routes.length;
   if(!routes.length){const empty=document.createElement('li');empty.className='saved-empty';empty.textContent='Twoje zapisane trasy pojawią się tutaj.';list.append(empty);}
   for(const item of routes){
    const row=document.createElement('li'),title=document.createElement('strong'),detail=document.createElement('small'),actions=document.createElement('div');
    row.dataset.active=String(active?.id===item.id);title.setAttribute('translate','no');title.textContent=item.name;const timing=item.kind==='gpx'?null:tripTiming(item.stats,item.schedule.departure,item.schedule.breakMinutes,item.schedule.pace),legs=item.points.length-1;detail.textContent=`${item.kind==='gpx'?'Ślad GPX':legs+' '+(legs===1?'etap':legs<5?'etapy':'etapów')}${Number.isFinite(item.stats.distance)?' · '+(item.stats.distance/1000).toFixed(1)+' km':''}${timing?` · ok. ${formatDuration(timing.total)} z przerwami`:''}${item.kind==='gpx'?' · '+item.track.points.length+' punktów':' · wyjście '+item.schedule.departure}${timing?` · dotarcie ok. ${arrivalLabel(timing)}${timing.elevated?'':' (niepełne wysokości)'}`:''} · zapis ${new Date(item.updatedAt).toLocaleDateString('pl-PL')}`;
    actions.className='saved-actions';
    const open=document.createElement('button');open.type='button';open.dataset.savedId=item.id;open.textContent='Otwórz';open.disabled=busy;open.setAttribute('aria-label',`Otwórz trasę ${item.name}`);
    open.onclick=async()=>{
     const ticket=++opening;busy=true;render();message(`Otwieranie: ${item.name}…`);
     try{if(await options.open(item)&&ticket===opening){active=item;name.value=item.name;baseline=routeFingerprint(options.draft());message(item.kind==='gpx'?'Otworzono oryginalny ślad GPX w podglądzie 3D.':'Otworzono plan. Poprzedni przywrócisz przyciskiem Cofnij. Trasę przeliczamy według aktualnej sieci.');}else if(ticket===opening)message('Nie otwarto trasy — plan został zmieniony lub otwieranie przerwano.');}
     catch(error){message(error instanceof Error?error.message:String(error));}
     finally{if(ticket===opening){busy=false;render();}}
    };
    const remove=document.createElement('button');remove.type='button';remove.textContent='Usuń';remove.disabled=busy;remove.setAttribute('aria-label',`Usuń zapis ${item.name}`);
    remove.onclick=()=>{
     actions.replaceChildren();const warning=document.createElement('span');warning.textContent='Usunąć zapis?';
     const yes=document.createElement('button');yes.type='button';yes.textContent='Usuń zapis';const no=document.createElement('button');no.type='button';no.textContent='Anuluj';
     let removed=false;no.onclick=()=>render();yes.onclick=()=>{if(removed)return;try{library.remove(item);removed=true;if(active?.id===item.id){active=undefined;baseline='';}render();message('Usunięto zapis. Bieżący plan na mapie pozostał bez zmian.');}catch(error){message(error instanceof Error?error.message:String(error));}};
     actions.append(warning,yes,no);yes.focus();
    };
    const duplicate=document.createElement('button');duplicate.type='button';duplicate.textContent='Duplikuj';duplicate.disabled=busy;duplicate.setAttribute('aria-label',`Duplikuj trasę ${item.name}`);
    duplicate.onclick=()=>{
     actions.replaceChildren();const prompt=document.createElement('span');prompt.textContent=`Utworzyć kopię: ${item.name}?`;
     const yes=document.createElement('button'),no=document.createElement('button');yes.type=no.type='button';yes.textContent='Utwórz kopię';no.textContent='Anuluj';let done=false;
     no.onclick=()=>render();yes.onclick=()=>{if(done)return;try{const copy=library.duplicate(item);done=true;render();message(`Utworzono: ${copy.name}. Otwórz kopię, aby zmienić wariant. Bieżący plan pozostał bez zmian.`);}catch(error){message(error instanceof Error?error.message:String(error));}};
     actions.append(prompt,yes,no);yes.focus();
    };
    if(options.expedition){const begin=document.createElement('button');begin.type='button';begin.className='primary-button saved-expedition';begin.textContent='Rozpocznij wyprawę';begin.dataset.expeditionId=item.id;begin.disabled=busy;
     begin.onclick=async()=>{if(busy)return;const ticket=++opening;busy=true;render();message('Przygotowywanie wyprawy…');try{if(await options.expedition!(item)&&ticket===opening)message('Wyprawa gotowa. Włącz GPS, aby rozpocząć.');}catch(error){if(ticket===opening)message(error instanceof Error?error.message:String(error));}finally{if(ticket===opening){busy=false;render();}}};actions.append(begin);}
    actions.append(open,remove,duplicate);row.append(title,detail,actions);list.append(row);
   }
  }catch(error){available=false;message(error instanceof Error?error.message:String(error));}
  refresh();
 }
 function persist(replace:boolean){
  if(busy)return;
  try{const draft=options.draft();if(!draft.ready)throw Error('Wyznacz trasę i uzupełnij poprawnie godzinę wyjścia oraz minuty przerw.');const item=replace?library.update(active,name.value,draft):library.save(name.value,draft);active=item;baseline=routeFingerprint(draft);name.value=item.name;render();message(replace?'Zaktualizowano zapis trasy.':'Zapisano nową trasę na tym urządzeniu.');showToast(replace?'Zapis trasy zaktualizowany.':'Trasa zapisana w Moich trasach.');}
  catch(error){message(error instanceof Error?error.message:String(error));}
 }
 save.onclick=()=>persist(false);update.onclick=()=>persist(true);name.addEventListener('input',refresh);
 find<HTMLButtonElement>('[data-export]').onclick=()=>{try{const blob=new Blob([library.export()],{type:'application/json'}),url=URL.createObjectURL(blob),anchor=document.createElement('a');anchor.href=url;anchor.download='TRAILVISION-moje-trasy.json';anchor.click();setTimeout(()=>URL.revokeObjectURL(url),1000);message('Pobrano kopię. Możesz wczytać ją na innym urządzeniu.');}catch(error){message(error instanceof Error?error.message:String(error));}};
 find<HTMLButtonElement>('[data-import]').onclick=()=>file.click();
 file.onchange=async()=>{const chosen=file.files?.[0];if(!chosen)return;busy=true;render();try{if(chosen.size>ROUTE_LIBRARY_BACKUP_LIMIT)throw Error('Kopia może mieć maksymalnie 16 MB.');const count=library.import(await chosen.text());message(`Wczytano ${count} zapisów jako nowe trasy.`);}catch(error){message(error instanceof Error?error.message:String(error));}finally{file.value='';busy=false;render();}};
 const storageChanged=(event:StorageEvent)=>{if(event.key===ROUTE_LIBRARY_KEY||event.key===null){render();message('Lista zapisów zmieniła się w innej karcie. Otwartą trasę zapisz jako nową lub otwórz ponownie przed aktualizacją.');}};
 window.addEventListener('storage',storageChanged);window.addEventListener('atlas:library-changed',render);render();
 return {refresh,beginSave(){shell.open=true;shell.scrollIntoView({block:'nearest',behavior:'auto'});name.focus();},dispose(){++opening;window.removeEventListener('storage',storageChanged);window.removeEventListener('atlas:library-changed',render);shell.remove();}};
}
