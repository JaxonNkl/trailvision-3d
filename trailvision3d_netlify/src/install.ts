type InstallPrompt = Event & {prompt:()=>Promise<void>;userChoice:Promise<{outcome:'accepted'|'dismissed'}>};
let promptEvent:InstallPrompt|null=null;
window.addEventListener('beforeinstallprompt',event=>{
 event.preventDefault();promptEvent=event as InstallPrompt;
 document.dispatchEvent(new Event('trailvision:install-ready'));
});

export function initInstallUi(button:HTMLButtonElement){
 const standalone=matchMedia('(display-mode: standalone)');
 const isInstalled=()=>standalone.matches||(navigator as Navigator & {standalone?:boolean}).standalone===true;
 const dialog=document.createElement('dialog');dialog.className='install-dialog';
 dialog.setAttribute('aria-labelledby','install-title');
 dialog.innerHTML=`<div class="install-heading"><h2 id="install-title">TRAILVISION na telefonie</h2><button type="button" class="icon-button" aria-label="Zamknij instalację">×</button></div><p>Dodaj atlas do ekranu głównego i otwieraj go z własnej ikony.</p><button type="button" id="install-native" hidden>Zainstaluj aplikację</button><div class="install-instructions"><h3>iPhone · Safari</h3><p>Otwórz menu udostępniania, wybierz „Do ekranu początkowego”, a następnie „Dodaj”.</p><h3>Android · Chrome</h3><p>Otwórz menu przeglądarki ⋮ i wybierz „Zainstaluj aplikację” lub „Dodaj do ekranu głównego”. Nazwa opcji zależy od przeglądarki.</p><h3>Komputer</h3><p>Jeśli przeglądarka obsługuje instalację, użyj ikony instalacji przy pasku adresu lub odpowiedniej opcji w jej menu.</p></div><p class="install-note">Mapa i planowanie wymagają internetu. Instalacja nie pobiera map offline. Zapisane trasy pozostają na tym urządzeniu; nie są synchronizowane z innymi urządzeniami.</p><p class="install-status" role="status"></p>`;
 document.body.append(dialog);
 const native=dialog.querySelector<HTMLButtonElement>('#install-native')!;
 const status=dialog.querySelector<HTMLElement>('.install-status')!;
 const sync=()=>{button.hidden=isInstalled();native.hidden=!promptEvent;};
 document.addEventListener('trailvision:install-ready',sync);
 standalone.addEventListener('change',sync);
 window.addEventListener('appinstalled',()=>{promptEvent=null;sync();if(dialog.open)dialog.close();});
 button.addEventListener('click',()=>{sync();status.textContent='';if(!dialog.open)dialog.showModal();});
 dialog.querySelector('button')!.addEventListener('click',()=>dialog.close());
 dialog.addEventListener('close',()=>{if(!button.hidden)button.focus();});
 native.addEventListener('click',async()=>{
  const pending=promptEvent;if(!pending)return;
  promptEvent=null;native.disabled=true;
  try{
   await pending.prompt();const choice=await pending.userChoice;
   status.textContent=choice.outcome==='accepted'?'Prośba o instalację została zaakceptowana.':'Instalacja została anulowana. Możesz wrócić do niej z menu przeglądarki.';
  }catch{status.textContent='Nie udało się otworzyć instalacji. Skorzystaj z instrukcji poniżej.';}
  finally{native.disabled=false;sync();}
 });
 sync();
}
