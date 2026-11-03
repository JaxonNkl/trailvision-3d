import {icon} from './icons';
import {activeMountainName} from './activeRegion.mjs';
import {languageControl,currentLanguage,t} from './i18n/runtime.mjs';
import {installPopoverDismiss} from './popoverDismiss.mjs';
import {mobileTabForMode,walkingStat} from './mobileAtlasState.mjs';
import './mobileAtlas.css';
type Mode='discover'|'plan'|'playback';
type PlannerSheet={view:(next:string,focus?:boolean)=>void;options:HTMLDetailsElement;extras:HTMLElement};
export function installMobileAtlas(o:{panel:HTMLElement;header:HTMLElement;mapTools:HTMLElement;weatherSlot:HTMLElement;playPane:HTMLElement;plannerSheet:PlannerSheet;setMode:(mode:Mode)=>void;sheet:(open:boolean)=>void;getMode:()=>Mode;chooseRegion:(open:boolean)=>void;layers:(open:boolean)=>void;installButton:HTMLButtonElement;helpLink:HTMLAnchorElement;zoom:(direction:number)=>void;locate:()=>Promise<void>}){
 const el=(id:string)=>document.getElementById(id)!;
 const mq=matchMedia('(max-width:700px)'),app=el('app');
 const top=document.createElement('div');top.className='mobile-atlas-header';top.innerHTML=`<button id="mobile-menu-toggle" aria-label="Menu" aria-expanded="false" aria-controls="mobile-menu">${icon('menu')}</button>`;
 const regionTrigger=el('map-region-change'),layerTrigger=el('map-layers'),regionAnchor=document.createComment('region-tool-desktop'),layerAnchor=document.createComment('layer-tool-desktop'),regionMarkup=regionTrigger.innerHTML;regionTrigger.before(regionAnchor);layerTrigger.before(layerAnchor);
 const nav=document.createElement('nav');nav.className='mobile-bottom-nav';nav.setAttribute('aria-label','Nawigacja główna');
 for(const [id,label,glyph]of [['map','Mapa','map'],['plan','Zaplanuj','route'],['saved','Moje trasy','bookmark']]){const b=document.createElement('button');b.dataset.mobileTab=id;b.innerHTML=icon(glyph)+`<span>${label}</span>`;b.onclick=()=>selectTab(id);nav.append(b);}
 const menu=document.createElement('aside');menu.id='mobile-menu';menu.hidden=true;menu.setAttribute('aria-label','Menu');menu.innerHTML=`<div class="popover-heading"><h2>Menu</h2><button class="icon-button" data-mobile-close aria-label="Zamknij menu">${icon('close')}</button></div><a class="mobile-home-link" href="/">${icon('mountain')} TRAILVISION</a><div class="mobile-menu-links"></div><div class="mobile-language"><span>Język</span></div>`;
 const help=o.helpLink.cloneNode(true) as HTMLAnchorElement;help.removeAttribute('id');help.className='mobile-menu-link';
 const feedback=o.header.querySelector<HTMLAnchorElement>('.feedback-link')!.cloneNode(true) as HTMLAnchorElement;feedback.className='mobile-menu-link';
 const install=document.createElement('button');install.className='mobile-menu-link';install.textContent='Zainstaluj aplikację';install.onclick=()=>o.installButton.click();
 const syncInstall=()=>{install.hidden=o.installButton.hidden;install.disabled=o.installButton.disabled;};new MutationObserver(syncInstall).observe(o.installButton,{attributes:true,attributeFilter:['hidden','disabled']});syncInstall();
 menu.querySelector('.mobile-menu-links')!.append(help,install,feedback);languageControl(menu.querySelector('.mobile-language')!);
 const weather=document.createElement('aside');weather.id='mobile-weather';weather.hidden=true;weather.setAttribute('aria-label','Pogoda w górach');weather.innerHTML=`<div class="popover-heading"><h2>Pogoda w górach</h2><button class="icon-button" data-mobile-close aria-label="Zamknij pogodę">${icon('close')}</button></div><p class="mobile-weather-unavailable">Brak danych pogodowych dla tego regionu.</p>`;
 const weatherButton=document.createElement('button');weatherButton.className='mobile-weather-chip';weatherButton.id='mobile-weather-toggle';weatherButton.setAttribute('aria-expanded','false');weatherButton.setAttribute('aria-controls',weather.id);weatherButton.innerHTML=`${icon('compass')}<span>Pogoda w górach</span><small></small><b hidden>!</b>`;
 const tools=document.createElement('div');tools.className='mobile-map-tools';tools.innerHTML=`<button id="mobile-layers" aria-label="Widok mapy">${icon('layers')}</button><div class="mobile-zoom"><button id="mobile-zoom-in" aria-label="Przybliż mapę">+</button><button id="mobile-zoom-out" aria-label="Oddal mapę">−</button></div><button id="mobile-locate" aria-label="Pokaż moją lokalizację">${icon('locate')}</button><button id="mobile-tilt" aria-label="Widok 3D" aria-pressed="false"><b class="tilt-mark" aria-hidden="true">3D</b></button><button id="mobile-fit" aria-label="Pokaż całą trasę" hidden>${icon('fit')}</button>`;
 const saved=document.createElement('section');saved.className='workspace-pane mobile-saved-pane';saved.setAttribute('aria-label','Moje trasy');saved.innerHTML=`<div class="popover-heading"><h2 data-saved-heading>Moje trasy</h2><button class="icon-button" data-saved-back aria-label="Wróć do mapy">${icon('close')}</button></div><button id="mobile-first-route" class="primary-button">Zaplanuj pierwszą trasę</button><p class="mobile-library-scope">Zapis na tym urządzeniu i dla tego adresu strony.</p><div class="mobile-library-host"></div><button id="mobile-import-gpx" class="secondary-button">${icon('file')}<span>Importuj GPX</span></button>`;o.panel.append(saved);
 const live=document.createElement('p');live.id='mobile-action-status';live.setAttribute('role','status');live.hidden=true;
 app.append(top,nav,menu,weather,weatherButton,tools,live);
 const library=el('my-routes-mount'),libraryAnchor=document.createComment('saved-library-desktop'),weatherAnchor=document.createComment('weather-desktop'),saveAnchor=document.createComment('save-plan-desktop');
 library.before(libraryAnchor);o.weatherSlot.before(weatherAnchor);el('plan-save').before(saveAnchor);
 const summaryActions=document.createElement('div');summaryActions.className='mobile-summary-actions';
 summaryActions.innerHTML='<button data-summary="adjust" class="text-button">Dostosuj trasę</button><button data-summary="details" class="text-button">Szczegóły trasy</button><button data-summary="edit" class="text-button">Zmień punkty</button>';
 el('plan-summary').append(summaryActions);
 summaryActions.querySelectorAll<HTMLButtonElement>('button').forEach(b=>b.onclick=()=>{o.plannerSheet.view(b.dataset.summary==='adjust'?'details':b.dataset.summary!,true);if(b.dataset.summary==='adjust'){o.plannerSheet.options.open=true;const timing=o.plannerSheet.options.querySelector<HTMLDetailsElement>('.trip-settings');if(timing)timing.open=true;o.plannerSheet.options.scrollIntoView({block:'start',behavior:'auto'});}});
 const summaryBack=document.createElement('button');summaryBack.className='mobile-detail-back text-button';summaryBack.innerHTML=icon('chevron')+'<span>Podsumowanie</span>';summaryBack.onclick=()=>o.plannerSheet.view('summary',true);document.querySelector('.planner-body')!.prepend(summaryBack);
 const walking=document.createElement('span');walking.className='mobile-walking-stat';walking.innerHTML='<span>Marsz · ok.</span><strong>—</strong>';el('plan-distance').parentElement!.after(walking);
 let previewSaveRequested=false;
 const quickSave=document.createElement('button');quickSave.id='mobile-preview-save';quickSave.innerHTML=icon('bookmark');quickSave.disabled=true;quickSave.setAttribute('aria-label','Zapisz w Moich trasach');
 document.querySelector('.preview-quick-actions')!.append(quickSave);quickSave.onclick=()=>{previewSaveRequested=true;document.querySelector<HTMLButtonElement>('[data-preview-save]')?.click();};
 const mapSearch=document.createElement('button');mapSearch.className='mobile-map-search';mapSearch.innerHTML=icon('search')+'<span>Znajdź miejsce</span>';mapSearch.onclick=()=>{o.sheet(true);el('object-search').focus({preventScroll:true});};document.querySelector('.sheet-peek-content')!.append(mapSearch);
 const backPlan=document.createElement('button');backPlan.className='mobile-preview-back text-button';backPlan.innerHTML=icon('chevron')+'<span>Wróć do planu</span>';backPlan.onclick=()=>{o.setMode('plan');o.plannerSheet.view('summary',true);};o.playPane.prepend(backPlan);
 const advanced=document.createElement('details');advanced.className='mobile-preview-advanced';advanced.innerHTML='<summary>Profil, GPX i dodatkowe sterowanie</summary>';
 const camera=o.playPane.querySelector<HTMLDetailsElement>('[data-section="camera"]')!,actions=el('play').closest('.actions')!;
 const preserved=new Set<Element>([backPlan,camera,actions,o.playPane.querySelector('.view-heading')!]);for(const child of [...o.playPane.children])if(!preserved.has(child))advanced.append(child);
 o.playPane.append(advanced);
 const swissQuick=document.querySelector('.swiss-quick-start'),swissAnchor=document.createComment('swiss-quick-desktop');swissQuick?.before(swissAnchor);let moved=false,cameraDesktopOpen=camera.open;
 let importingFromLibrary=false;
 let activeTab='map',composing=false,ready=false,toastTimer:ReturnType<typeof setTimeout>|undefined;
 const shell=()=>library.querySelector<HTMLDetailsElement>('.saved-routes');
 function announce(text:string){if(!mq.matches||!text)return;live.textContent=text;live.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>live.hidden=true,4200);}
 function closeExtras(){menu.hidden=true;weather.hidden=true;el('mobile-menu-toggle').setAttribute('aria-expanded','false');weatherButton.setAttribute('aria-expanded','false');}
 function closeAll(){closeExtras();o.chooseRegion(false);o.layers(false);}
 function reflect(){
  if(!mq.matches)return;
  document.body.dataset.mobileTab=activeTab;document.body.dataset.mobileCompose=String(composing);
  for(const b of nav.querySelectorAll<HTMLButtonElement>('button')){if(b.dataset.mobileTab===activeTab)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');}
  saved.hidden=activeTab!=='saved';el('mobile-first-route').hidden=library.querySelector('[data-count]')?.textContent!=='0'||composing;saved.querySelector('[data-saved-heading]')!.textContent=t(composing?'Zapisz trasę':'Moje trasy');
  tools.hidden=o.getMode()==='playback'||activeTab!=='map';weatherButton.hidden=o.getMode()==='playback';
  el('mobile-fit').hidden=!ready;const expand=el('sheet-expand');expand.innerHTML=icon(o.getMode()==='playback'?'settings':'up');if(o.getMode()==='playback')expand.setAttribute('aria-label',t('Ustawienia podglądu'));
 }
 function selectTab(next:string){closeAll();live.hidden=true;composing=false;
  if(next==='saved'){o.setMode('plan');activeTab='saved';shell()!.open=true;o.sheet(true);}
  else{o.setMode(next==='map'?'discover':'plan');activeTab=next;o.sheet(next!=='map');}
  reflect();
 }
 function openSave(){if(!mq.matches)return;closeAll();o.setMode('plan');activeTab='saved';composing=true;shell()!.open=true;o.sheet(true);reflect();}
 // Open the existing name form before its trusted click handler focuses it.
 el('plan-save').addEventListener('click',openSave,true);
 el('mobile-first-route').onclick=()=>selectTab('plan');
 el('mobile-import-gpx').onclick=()=>{closeAll();o.setMode('playback');o.sheet(true);importingFromLibrary=true;el('gpx-choose').click();};
 el('gpxfile').addEventListener('change',()=>importingFromLibrary=false);el('gpxfile').addEventListener('cancel',()=>{if(importingFromLibrary){importingFromLibrary=false;selectTab('saved');}});
 saved.querySelector<HTMLButtonElement>('[data-saved-back]')!.onclick=()=>selectTab(composing?'saved':'map');
 regionTrigger.addEventListener('click',()=>{if(mq.matches)closeExtras();});
 el('mobile-menu-toggle').onclick=()=>{const open=menu.hidden;closeAll();menu.hidden=!open;el('mobile-menu-toggle').setAttribute('aria-expanded',String(open));if(open)menu.querySelector<HTMLButtonElement>('[data-mobile-close]')!.focus({preventScroll:true});};
 weatherButton.onclick=()=>{const open=weather.hidden;closeAll();weather.hidden=!open;weatherButton.setAttribute('aria-expanded',String(open));if(open){const p=o.weatherSlot.querySelector<HTMLDetailsElement>('details.weather-panel');if(p)p.open=true;weather.querySelector<HTMLButtonElement>('[data-mobile-close]')!.focus({preventScroll:true});}};
 menu.querySelector<HTMLButtonElement>('[data-mobile-close]')!.onclick=()=>{closeExtras();el('mobile-menu-toggle').focus({preventScroll:true});};weather.querySelector<HTMLButtonElement>('[data-mobile-close]')!.onclick=()=>{closeExtras();weatherButton.focus({preventScroll:true});};
 installPopoverDismiss(menu,el('mobile-menu-toggle'),restore=>{closeExtras();if(restore)el('mobile-menu-toggle').focus({preventScroll:true});});
 installPopoverDismiss(weather,weatherButton,restore=>{closeExtras();if(restore)weatherButton.focus({preventScroll:true});});
 layerTrigger.addEventListener('click',()=>{if(mq.matches)closeExtras();});el('mobile-zoom-in').onclick=()=>o.zoom(1);el('mobile-zoom-out').onclick=()=>o.zoom(-1);el('mobile-fit').onclick=()=>el('map-fit').click();
 el('mobile-locate').onclick=async()=>{const b=el('mobile-locate') as HTMLButtonElement;b.disabled=true;try{await o.locate();}catch(error){announce(error instanceof Error?error.message:String(error));}finally{b.disabled=false;}};
 const popovers=new MutationObserver(()=>{if(el('map-layers').getAttribute('aria-expanded')==='true'||el('map-region-change').getAttribute('aria-expanded')==='true')closeExtras();});for(const id of ['map-layers','map-region-change'])popovers.observe(el(id),{attributes:true,attributeFilter:['aria-expanded']});
 function syncWeather(){
  const preview=o.weatherSlot.querySelector('[data-weather-preview]'),badge=o.weatherSlot.querySelector<HTMLElement>('[data-imgw-badge]');
  const text=preview?.textContent||o.weatherSlot.querySelector('small')?.textContent||t('Brak danych');
  weatherButton.querySelector('small')!.textContent=text;weatherButton.querySelector('b')!.hidden=!badge||badge.hidden;weatherButton.querySelector('b')!.textContent=badge?.dataset.state==='notice'?'!':'?';
  weatherButton.setAttribute('aria-label',t('Pogoda w górach')+' · '+text+(badge&&!badge.hidden?' · '+badge.textContent:''));
  weather.querySelector<HTMLElement>('.mobile-weather-unavailable')!.hidden=Boolean(o.weatherSlot.children.length);
 }
 new MutationObserver(syncWeather).observe(o.weatherSlot,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['hidden']});
 function syncLibrary(){
  const count=library.querySelector('[data-count]')?.textContent||'0';el('mobile-first-route').hidden=count!=='0'||composing;
  const savedShell=shell();if(savedShell&&!savedShell.querySelector('.mobile-library-backup')){const backup=document.createElement('details'),summary=document.createElement('summary');backup.className='mobile-library-backup';summary.textContent=t('Zarządzaj zapisami');backup.append(summary,savedShell.querySelector('.saved-notice')!,savedShell.querySelector('[data-export]')!.closest('.saved-actions')!);backup.open=!mq.matches;savedShell.append(backup);}nav.querySelector('[data-mobile-tab="saved"]')!.setAttribute('aria-label',t('Moje trasy')+' · '+count);
  for(const actions of library.querySelectorAll<HTMLElement>('li .saved-actions')){
   if(!actions.querySelector('[data-saved-id]')||actions.querySelector('.mobile-saved-more'))continue;
   const extra=[...actions.querySelectorAll<HTMLButtonElement>('button')].filter(b=>!b.hasAttribute('data-saved-id')&&!b.hasAttribute('data-expedition-id'));
   const more=document.createElement('details');more.className='mobile-saved-more';const title=document.createElement('summary');title.textContent=t('Więcej opcji');more.append(title,...extra);more.open=!mq.matches;actions.append(more);
  }
 }
 new MutationObserver(syncLibrary).observe(library,{childList:true,subtree:true});
 function syncWalking(){walking.querySelector('strong')!.textContent=walkingStat(el('plan-time').textContent);}
 new MutationObserver(syncWalking).observe(el('plan-time'),{childList:true,subtree:true,characterData:true});
 queueMicrotask(()=>{const target=document.querySelector<HTMLButtonElement>('[data-preview-save]'),status=document.querySelector<HTMLElement>('[data-preview-save-status]');if(!target||!status)return;
  const sync=()=>{quickSave.disabled=target.disabled;quickSave.setAttribute('aria-label',target.textContent||t('Zapisz w Moich trasach'));quickSave.title=status.textContent||'';};
  new MutationObserver(sync).observe(target,{childList:true,attributes:true,attributeFilter:['disabled']});new MutationObserver(()=>{sync();if(previewSaveRequested&&status.textContent){announce(status.textContent);previewSaveRequested=false;}}).observe(status,{childList:true});sync();
 });
 new MutationObserver(()=>{if(mq.matches&&activeTab==='saved'&&(o.panel.classList.contains('sheet-peek')||o.panel.classList.contains('collapsed')))selectTab('map');}).observe(o.panel,{attributes:true,attributeFilter:['class']});
 document.addEventListener('atlas:mode-changed',()=>{if(!mq.matches)return;closeExtras();activeTab=mobileTabForMode(o.getMode());composing=false;reflect();if(o.getMode()==='playback'){const name=el('route-name').textContent;el('sheet-peek-title').textContent=name===t('Zaplanowana trasa')?(el('planner-sheet-route').textContent||name):name;}});
 document.addEventListener('atlas:plan-state',event=>{ready=Boolean((event as CustomEvent).detail?.ready);reflect();});
 function breakpoint(){
  closeExtras();
  if(mq.matches){if(!moved)cameraDesktopOpen=camera.open;moved=true;if(swissQuick)o.plannerSheet.options.append(swissQuick);top.prepend(regionTrigger);regionTrigger.innerHTML=icon('mountain')+'<span translate="no">'+activeMountainName()+'</span>'+icon('chevron');regionTrigger.setAttribute('aria-label',t('Wybierz góry')+' · '+activeMountainName());regionTrigger.title=activeMountainName();if(!tools.contains(layerTrigger))tools.prepend(layerTrigger);el('mobile-layers').hidden=true;layerTrigger.setAttribute('aria-label',t('Widok mapy'));saved.querySelector('.mobile-library-host')!.append(library);weather.append(o.weatherSlot);summaryActions.before(el('plan-save'));advanced.open=false;camera.open=true;activeTab=mobileTabForMode(o.getMode());reflect();}
  else{if(moved)camera.open=cameraDesktopOpen;moved=false;if(swissQuick)swissAnchor.after(swissQuick);regionAnchor.after(regionTrigger);regionTrigger.innerHTML=regionMarkup;layerAnchor.after(layerTrigger);layerTrigger.setAttribute('aria-label',t('Warstwy mapy'));libraryAnchor.after(library);weatherAnchor.after(o.weatherSlot);saveAnchor.after(el('plan-save'));advanced.open=true;saved.hidden=true;delete document.body.dataset.mobileTab;delete document.body.dataset.mobileCompose;}
  syncWeather();syncLibrary();syncWalking();const backup=library.querySelector<HTMLDetailsElement>('.mobile-library-backup');if(backup)backup.open=!mq.matches;library.querySelectorAll<HTMLDetailsElement>('.mobile-saved-more').forEach(d=>d.open=!mq.matches);
 }
 document.addEventListener('trailvision:language',()=>{const l=currentLanguage();if(mq.matches){regionTrigger.querySelector('span')!.textContent=activeMountainName();regionTrigger.setAttribute('aria-label',t('Wybierz góry')+' · '+activeMountainName());regionTrigger.title=activeMountainName();}help.href=l==='pl'?'/poradnik/mapy/':`/${l}/poradnik/mapy/`;syncLibrary();syncWeather();reflect();});
 mq.addEventListener('change',breakpoint);breakpoint();
 // Bare map opening starts with map discovery; deep links retain their planned route.
 const params=new URLSearchParams(location.search);if(mq.matches&&!['trasa','saved','expedition'].some(k=>params.has(k))&&!location.hash.startsWith('#plan='))selectTab('map');
 return {selectTab};
}
