import './style.css';
import './install';
import {MOUNTAIN_CHOICES,needsMountainChoice,mountainUrl} from './mapEntry.mjs';
import {regionFromSearch} from './activeRegion.mjs';
import {initializeLanguage,languageControl} from './i18n/runtime.mjs';
async function boot(){
await initializeLanguage();
const root=document.querySelector<HTMLDivElement>('#app')!;
root.dataset.shellReadyMs=String(Math.round(performance.now()));
if(needsMountainChoice(location.search)){
 root.innerHTML='<section class="startup mountain-entry"><div class="startup-logo">△ TRAILVISION</div><p>Twój szlak zaczyna się od wyboru.</p><button type="button" id="choose-mountains">Wybierz pasmo</button><a href="/">Wróć do strony głównej</a></section><dialog class="mountain-picker" aria-labelledby="mountain-title" aria-describedby="mountain-description"><a class="mountain-picker-back" href="/" aria-label="Zamknij i wróć do strony głównej">×</a><p class="mountain-picker-eyebrow">TWÓJ SZLAK. TWOJE TEMPO.</p><h1 id="mountain-title">Dokąd ruszamy?</h1><p id="mountain-description">Wybierz pasmo, w którym chcesz zaplanować wycieczkę.</p><nav class="mountain-picker-grid" aria-label="Wybierz pasmo górskie">'+MOUNTAIN_CHOICES.map((choice,index)=>'<a class="mountain-choice mountain-choice-'+choice.id+'" href="'+mountainUrl(choice.id,location.search,location.hash).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;')+'"><span class="mountain-choice-number">0'+(index+1)+' / ODKRYWAJ</span><strong>'+choice.name+'</strong><span>'+choice.detail+'</span><b aria-hidden="true">↗</b></a>').join('')+'</nav><p class="mountain-picker-note">Pasmo możesz później zmienić w mapie. Twoje zapisane trasy zostają z Tobą.</p></dialog>';
 const dialog=root.querySelector<HTMLDialogElement>('dialog')!;
 dialog.addEventListener('keydown',event=>{
  if(event.key!=='Tab')return;
  const links=Array.from(dialog.querySelectorAll<HTMLElement>('a[href],button,select'));
  const first=links[0],last=links[links.length-1];
  if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}
  else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}
 });
 languageControl(dialog);
 dialog.showModal();
 dialog.addEventListener('cancel',event=>{event.preventDefault();dialog.close();root.querySelector<HTMLButtonElement>('#choose-mountains')!.focus();});
 root.querySelector<HTMLButtonElement>('#choose-mountains')!.onclick=()=>dialog.showModal();
}else{
root.innerHTML='<section class="startup" aria-label="Uruchamianie mapy"><div class="startup-logo">△ TRAILVISION</div><h1>Twoja następna wyprawa</h1><p role="status">Przygotowujemy mapę: '+regionFromSearch(location.search).name+'…</p><button type="button" hidden>Spróbuj ponownie</button></section>';
// Give the lightweight shell a paint before downloading/evaluating the 3D app.
requestAnimationFrame(()=>requestAnimationFrame(()=>{
 void import('./main').catch(()=>{
  root.innerHTML='<section class="startup"><div class="startup-logo">△ TRAILVISION</div><h1>Mapa nie została wczytana</h1><p role="alert">Sprawdź połączenie z internetem i spróbuj ponownie.</p><button type="button">Spróbuj ponownie</button></section>';
  root.querySelector('button')!.onclick=()=>window.location.reload();
 });
}));
}

}
void boot();
