import {installMobileAtlas} from './mobileAtlasUi';
import {isSwissRegion} from './swissRegions.mjs';
import {installPopoverDismiss} from './popoverDismiss.mjs';
import {installPlannerSheet} from './plannerSheet';
import {languageControl,currentLanguage,t} from './i18n/runtime.mjs';
import {ACTIVE_REGION,ACTIVE_MOUNTAIN_ID,activeMountainName} from './activeRegion.mjs';
import {mountainGroupLinks} from './mountainPicker.mjs';
import { icon } from './icons';
import { initInstallUi } from './install';
import { installTrailColorUi } from './trailColorUi';
import {springTo,rubberBand,nearestSnap} from './motion.mjs';
import {shouldPeekPlaybackPanel,panelAfterBreakpoint,dismissPanelKeyboard} from './mobilePanelState.mjs';
type Mode='discover'|'plan'|'playback';
type Language='pl'|'en'|'de';
const mapHelpLabels:Record<Language,{label:string;aria:string}>={pl:{label:'Instrukcja',aria:'Instrukcja obsługi mapy'},en:{label:'Guide',aria:'Map user guide'},de:{label:'Anleitung',aria:'Anleitung zur Kartennutzung'}};
const getMapHelpLanguage=():Language=>{const language=currentLanguage();return language==='en'||language==='de'?language:'pl';};
export function initAtlasUi(options:{region:()=>void;beforePlayback:()=>boolean;pause:()=>void;stopPicking:()=>void;fit:()=>void;overview:()=>void;zoom:(direction:number)=>void;locate:()=>Promise<void>;onMode:(mode:Mode)=>void}){
 const el=(id:string)=>document.getElementById(id)!;
 const panel=document.querySelector('.panel') as HTMLElement;
 document.querySelector('.top')?.remove();
 const header=document.createElement('header');header.className='atlas-header';
 header.innerHTML=`<a class="atlas-brand" href="/" aria-label="TRAILVISION — strona główna">${icon('mountain')}<span>TRAILVISION<small>ATLAS GÓRSKI · <span class="beta-label">BETA</span></small></span></a><nav class="mode-nav" aria-label="Tryb aplikacji"><button data-mode="discover">${icon('compass')}<span>Odkrywaj</span></button><button data-mode="plan" aria-pressed="true">${icon('route')}<span>Zaplanuj</span></button><button data-mode="playback">${icon('play')}<span>Podgląd 3D</span></button></nav><div class="atlas-region"><span class="atlas-region-name"><span class="region-dot"></span>${activeMountainName()} <span class="region-divider">/</span><small data-region-countries translate="no">${t(ACTIVE_REGION.countries||"PL · CZ")}</small></span><a class="feedback-link" href="https://docs.google.com/forms/d/e/1FAIpQLScS2OWz0gu-HgyWxWh4R0GcZ86pt1cVJXwIsrTICrJI3wQ_TQ/viewform" target="_blank" rel="noopener noreferrer">Zgłoś problem<span class="sr-only"> — formularz Google, otwiera się w nowej karcie</span></a></div>`;
 document.querySelector('#app')!.append(header);
 languageControl(header.querySelector('.atlas-region')!);
 const refreshRegionCaptions=()=>{
  document.querySelectorAll('[data-region-countries]').forEach(node=>{node.textContent=t(ACTIVE_REGION.countries||'PL · CZ');});
  document.getElementById('map-region')?.setAttribute('aria-label',t('Wróć do widoku startowego'));
  const caption=document.getElementById('plan-region-caption');if(caption)caption.textContent=activeMountainName()+' · '+t(ACTIVE_REGION.countries||'PL · CZ')+'.';
 };
 refreshRegionCaptions();
 document.addEventListener('trailvision:language',()=>{
  refreshRegionCaptions();
  const labels={discover:'Odkrywaj',plan:'Zaplanuj',playback:'Podgląd 3D'};
  header.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach(button=>{button.querySelector('span')!.textContent=labels[button.dataset.mode as Mode];});
  const language=getMapHelpLanguage(),help=document.querySelector<HTMLAnchorElement>('#map-help');if(help){help.href=language==='pl'?'/poradnik/mapy/':`/${language}/poradnik/mapy/`;help.setAttribute('aria-label',mapHelpLabels[language].aria);help.querySelectorAll('span')[1].textContent=mapHelpLabels[language].label;}
 });

 const sheetToggle=document.createElement('button');sheetToggle.id='sheet-toggle';sheetToggle.setAttribute('aria-label','Zwiń lub rozwiń dolną kartę');sheetToggle.setAttribute('aria-expanded','true');sheetToggle.innerHTML='<span class="sheet-handle"></span><span class="sheet-toggle-label">Zobacz mapę</span>';
 const peek=document.createElement('div');peek.className='sheet-peek-content';peek.innerHTML='<div><span class="eyebrow">TWÓJ PLAN</span><strong id="sheet-peek-title">Zaplanuj trasę</strong></div><button id="sheet-expand" class="icon-button" aria-label="Rozwiń planowanie">'+icon('up')+'</button>';
 const previewQuick=document.createElement('div');previewQuick.className='preview-quick-actions';
 const quickPlay=document.createElement('button'),quickOverview=document.createElement('button');quickPlay.id='preview-quick-play';quickOverview.id='preview-quick-overview';quickOverview.innerHTML=icon('fit');
 quickPlay.onclick=()=>el('play').click();quickOverview.onclick=()=>el('overview').click();
 previewQuick.append(quickPlay,quickOverview);peek.insertBefore(previewQuick,peek.querySelector('#sheet-expand'));
 const playLabelShowsPause=()=>el('play').textContent?.includes('Ⅱ')||el('play').textContent?.trim()===t('Pauza');
 const syncPreviewQuick=()=>{
  quickPlay.textContent=playLabelShowsPause()?'Ⅱ':'▶';quickPlay.setAttribute('aria-label',el('play').textContent||t('Odtwórz'));
  quickPlay.disabled=(el('play') as HTMLButtonElement).disabled;quickOverview.disabled=(el('overview') as HTMLButtonElement).disabled;
  quickOverview.setAttribute('aria-label',t('Cała trasa'));quickOverview.setAttribute('aria-pressed',String(el('overview').classList.contains('active')));
 };
 const quickObserver=new MutationObserver(syncPreviewQuick);quickObserver.observe(el('play'),{childList:true,subtree:true,attributes:true,attributeFilter:['disabled']});quickObserver.observe(el('overview'),{attributes:true,attributeFilter:['class','disabled']});
 document.addEventListener('trailvision:language',syncPreviewQuick);syncPreviewQuick();
 const weatherSlot=document.createElement('div');weatherSlot.className='planner-weather';
 panel.prepend(sheetToggle,weatherSlot,peek);
 const playPane=document.createElement('section');playPane.className='workspace-pane playback-pane';playPane.setAttribute('aria-label','Odtwarzanie trasy');
 const planPane=document.createElement('section');planPane.className='workspace-pane plan-pane';planPane.setAttribute('aria-label','Planowanie trasy');
 const discoverPane=document.createElement('section');discoverPane.className='workspace-pane discover-pane';discoverPane.setAttribute('aria-label','Odkrywanie miejsc');
 const planner=document.querySelector('.planner-shell')!;planPane.append(planner);
 const search=document.querySelector('.object-search')!;
 discoverPane.innerHTML=`<div class="view-heading"><span class="eyebrow" data-region-countries translate="no">${t(ACTIVE_REGION.countries||"PL · CZ")}</span><h1>${t('Odkrywaj')}<br>${activeMountainName()}</h1><p>${t('Szczyty, schroniska i miejsca po drodze.')}</p></div>`;
 discoverPane.append(search);
 const suggestions:Record<string,string[][]>={
  'karkonosze-izery':[['Śnieżka','Szczyt i obserwatorium'],['Samotnia','Schronisko nad Małym Stawem'],['Słonecznik','Formacja skalna na grzbiecie']],
  izery:[['Stóg Izerski','Szczyt Gór Izerskich'],['Hala Izerska','Polana i schronisko'],['Smrek','Szczyt na granicy polsko-czeskiej']],
  'swiss-engadin':[['St. Moritz','St. Moritz'],['Pontresina','Pontresina'],['Samedan','Samedan'],['Silvaplana','Silvaplana'],['Sils Maria','Sils Maria']],
  'swiss-alps':[['Grindelwald','Dolina Grindelwaldu'],['Lauterbrunnen','Dolina Lauterbrunnen'],['Kandersteg','Kandersteg'],['Adelboden','Adelboden'],['Meiringen','Meiringen'],['Kleine Scheidegg','Przełęcz między dolinami']],
  'rudawy-janowickie':[['Skalnik','Szczyt Rudaw Janowickich'],['Sokolik','Skały i punkt widokowy'],['Janowice Wielkie','Punkt startowy w Rudawach']],
  'gory-stolowe':[['Szczeliniec Wielki','Najwyższy szczyt Gór Stołowych'],['Karłów','Punkt startowy pod Szczelińcem'],['Pasterka','Miejscowość u stóp Szczelińca']],
  'masyw-snieznika':[['Śnieżnik','Najwyższy szczyt Masywu Śnieżnika'],['Czarna Góra','Szczyt nad Przełęczą Puchaczówka'],['Międzygórze','Miejscowość u stóp Śnieżnika']],
  'gory-sowie':[['Wielka Sowa','Najwyższy szczyt Gór Sowich'],['Kalenica','Szczyt na grzbiecie Gór Sowich'],['Przełęcz Jugowska','Punkt startowy na przełęczy']],
  tatry:[['Kasprowy Wierch','Na głównej grani Tatr'],['Morskie Oko','Jezioro w Dolinie Rybiego Potoku'],['Murowaniec','Schronisko na Hali Gąsienicowej']],
  'beskid-slaski':[['Skrzyczne','Najwyższy szczyt Beskidu Śląskiego'],['Barania Góra','Źródła Wisły'],['Czantoria Wielka','Grzbiet graniczny nad Ustroniem']],
  'beskid-zywiecki':[['Babia Góra','Najwyższy szczyt polskich Beskidów'],['Pilsko','Szczyt nad Halą Miziową'],['Hala Miziowa','Schronisko pod Pilskiem']],
  bieszczady:[['Tarnica','Najwyższy szczyt polskich Bieszczadów'],['Chatka Puchatka','Schron na Połoninie Wetlińskiej'],['Wielka Rawka','Panorama połonin']],
 };
 const suggested=document.createElement('div');suggested.className='suggested-places';suggested.innerHTML=`<span class="eyebrow">OD CZEGO ZACZNIEMY?</span>${(suggestions[ACTIVE_MOUNTAIN_ID]||suggestions[ACTIVE_REGION.id]).map(([name,description])=>`<button data-place="${name}"><span class="place-icon">${icon('mountain')}</span><span>${name}<small>${t(description)}</small></span>${icon('arrow')}</button>`).join('')}`;
 discoverPane.append(suggested);suggested.querySelectorAll<HTMLButtonElement>('button').forEach(button=>button.onclick=()=>{const input=el('object-search') as HTMLInputElement;input.value=button.dataset.place!;input.dispatchEvent(new Event('input'));input.focus();});
 const layerSection=document.querySelector('[data-section="layers"]') as HTMLDetailsElement;layerSection.open=true;
 const layerPanel=document.createElement('aside');layerPanel.id='map-settings';layerPanel.hidden=true;layerPanel.setAttribute('aria-label','Warstwy mapy');layerPanel.innerHTML=`<div class="popover-heading"><h2>Twoja mapa</h2><button id="layers-close" class="icon-button" aria-label="Zamknij warstwy">${icon('close')}</button></div>`;layerPanel.append(layerSection);layerSection.querySelector("summary")!.after(el("terrain-connection-status").parentElement!);document.querySelector('#app')!.append(layerPanel);
 // Keep the common choices visible; advanced layers retain their existing controls/events.
 const basic=document.createElement('div');basic.className='basic-layers';
 basic.append(layerSection.querySelector('.layer-controls')!);
 for(const id of ['osm-towns','osm-trails','showpeaks','showhuts'])basic.append(el(id).closest('label')!);
 // High contrast for reading the planner outdoors in bright light; remembered on this device.
 const contrast=document.createElement('label');contrast.className='poi-toggle contrast-toggle';contrast.innerHTML='<input id="high-contrast" type="checkbox"/> ◐ Wysoki kontrast (w słońcu)';basic.append(contrast);
 const contrastInput=contrast.querySelector<HTMLInputElement>('input')!;
 const applyContrast=(on:boolean)=>{if(on)document.body.dataset.contrast='high';else delete document.body.dataset.contrast;contrastInput.checked=on;};
 try{applyContrast(localStorage.getItem('trailvision-contrast')==='high');}catch{applyContrast(false);}
 contrastInput.addEventListener('change',()=>{applyContrast(contrastInput.checked);try{localStorage.setItem('trailvision-contrast',contrastInput.checked?'high':'normal');}catch{}});
 const advanced=document.createElement('details');advanced.className='advanced-layers';
 const advancedTitle=document.createElement('summary');advancedTitle.textContent='Więcej warstw i ustawień';advanced.append(advancedTitle);
 advanced.append(el('terrain-connection-status').parentElement!,layerSection.querySelector('.terrain-controls')!,layerSection.querySelector('.poi-controls')!);
 const legend=layerSection.querySelector('.map-legend')!;basic.append(legend);
 const trails=basic.querySelector<HTMLInputElement>('#osm-trails')!;
 if(!isSwissRegion(ACTIVE_REGION.id))installTrailColorUi(trails);
 else {legend.textContent='Żółty: piesze · czerwony: górskie · niebieski: alpejskie. Kategorie nie są oceną SAC.';for(const id of ['osm-surface','osm-viewpoints']){const control=advanced.querySelector<HTMLInputElement>('#'+id)!;control.disabled=true;control.closest('label')!.hidden=true;} }
 const showLegend=()=>{(legend as HTMLElement).hidden=!trails.checked;};trails.addEventListener('change',showLegend);showLegend();
 const summary=layerSection.querySelector('summary')!;layerSection.replaceChildren(summary,basic,advanced);
 const health=el('terrain-health');health.classList.add('map-health');document.querySelector('#app')!.append(health);
 const remaining=[...panel.children].filter(node=>node!==sheetToggle&&node!==peek&&node!==weatherSlot);
 const playbackHeading=document.createElement('div');playbackHeading.className='view-heading';playbackHeading.innerHTML='<span class="eyebrow">ZOBACZ TRASĘ Z INNEJ STRONY</span><h1>Podgląd trasy w 3D</h1>';
 playPane.append(playbackHeading,...remaining);panel.append(planPane,discoverPane,playPane);
 const mapTools=document.createElement('div');mapTools.className='map-tools';const helpLanguage=getMapHelpLanguage();mapTools.innerHTML=`<button id="map-layers" class="map-tool" aria-label="Warstwy mapy" aria-expanded="false" aria-controls="map-settings">${icon('layers')}<span>Warstwy</span></button><button id="map-fit" class="map-tool" aria-label="Pokaż całą trasę" aria-pressed="false">${icon('fit')}<span>Cała trasa</span></button><button id="map-region" class="map-tool" aria-label="Wróć do widoku startowego" aria-pressed="false">${icon('compass')}<span>Panorama</span></button><button id="map-tilt" class="map-tool map-tilt" aria-label="Widok 3D" aria-pressed="false"><b class="tilt-mark" aria-hidden="true">3D</b><span>Widok 3D</span></button><button id="map-region-change" class="map-tool" aria-label="Wybierz góry" aria-expanded="false" aria-controls="region-picker">${icon('mountain')}<span>Góry</span></button><a id="map-help" class="map-tool map-help" href="/poradnik/mapy/" aria-label="${mapHelpLabels[helpLanguage].aria}"><span class="help-mark" aria-hidden="true">?</span><span>${mapHelpLabels[helpLanguage].label}</span></a>`;document.querySelector('#app')!.append(mapTools);
 const helpLink=mapTools.querySelector<HTMLAnchorElement>('#map-help')!;helpLink.href=helpLanguage==='pl'?'/poradnik/mapy/':`/${helpLanguage}/poradnik/mapy/`;
 const installButton=document.createElement('button');installButton.type='button';installButton.className='map-tool';installButton.setAttribute('aria-label','Zainstaluj aplikację');installButton.innerHTML=icon('download')+'<span>Zainstaluj</span>';mapTools.append(installButton);initInstallUi(installButton);
 // Rarely used tools (opening view, guide, install) live in one "More" menu, so the bar keeps the everyday actions.
 const moreButton=document.createElement('button');moreButton.type='button';moreButton.id='map-more';moreButton.className='map-tool';moreButton.setAttribute('aria-expanded','false');moreButton.setAttribute('aria-controls','map-more-menu');moreButton.setAttribute('aria-label','Więcej narzędzi');moreButton.innerHTML=icon('menu')+'<span>Więcej</span>';
 const moreMenu=document.createElement('div');moreMenu.id='map-more-menu';moreMenu.className='map-more-menu';moreMenu.hidden=true;moreMenu.append(el('map-region'),helpLink,installButton);
 const moreWrap=document.createElement('div');moreWrap.className='map-more';moreWrap.append(moreButton,moreMenu);mapTools.append(moreWrap);
 const showMore=(open:boolean)=>{moreMenu.hidden=!open;moreButton.setAttribute('aria-expanded',String(open));};
 moreButton.onclick=()=>showMore(moreMenu.hidden);
 moreMenu.addEventListener('click',event=>{if((event.target as Element).closest('button,a'))showMore(false);});
 installPopoverDismiss(moreMenu,moreButton,restore=>{showMore(false);if(restore)moreButton.focus({preventScroll:true});});
 const regionPicker=document.createElement('aside');regionPicker.id='region-picker';regionPicker.hidden=true;regionPicker.setAttribute('aria-label','Wybierz góry');
 regionPicker.innerHTML=`<div class="popover-heading"><h2>Wybierz góry</h2><button id="region-close" class="icon-button" aria-label="Zamknij wybór gór">${icon('close')}</button></div><nav aria-label="Góry" translate="no"></nav><p>Zapisane trasy znajdziesz w „Moich trasach”.</p>`;
 const renderMountainChoices=()=>{const nav=regionPicker.querySelector('nav')!;nav.setAttribute('aria-label',t('Góry'));nav.innerHTML=mountainGroupLinks({search:'?lang='+currentLanguage(),activeId:ACTIVE_MOUNTAIN_ID,translate:t});};
 renderMountainChoices();document.addEventListener('trailvision:language',renderMountainChoices);
 document.querySelector('#app')!.append(regionPicker);
 function chooseRegion(open:boolean){regionPicker.hidden=!open;el('map-region-change').setAttribute('aria-expanded',String(open));if(open){layers(false);el('region-close').focus({preventScroll:true});}}
 el('map-region-change').onclick=()=>chooseRegion(regionPicker.hidden);
 el('region-close').onclick=()=>{chooseRegion(false);el('map-region-change').focus({preventScroll:true});};
 installPopoverDismiss(regionPicker,el('map-region-change'),restore=>{chooseRegion(false);if(restore)el('map-region-change').focus({preventScroll:true});});
 const plannerSheet=installPlannerSheet(panel,sheet);
 if(ACTIVE_REGION.links){
  const notice=document.createElement('details');notice.className='region-conditions';
  notice.innerHTML=`<summary>Przed wyjściem · komunikaty parków</summary><p>Plan nie potwierdza otwarcia szlaków. Odcinki z warunkowymi ograniczeniami w OSM są pomijane. Sprawdź sezonowe zamknięcia i zasady poruszania się po zmroku.</p>${ACTIVE_REGION.links.map(link=>`<a href="${link.url}" target="_blank" rel="noopener noreferrer">${link.name} ↗</a>`).join(' ')}`;
  plannerSheet.options.append(notice);
 }
 const modes:Record<Mode,HTMLElement>={plan:planPane,discover:discoverPane,playback:playPane};let mode:Mode='plan';
 function setMode(next:Mode){layers(false);chooseRegion(false);const weather=weatherSlot.querySelector<HTMLDetailsElement>('.weather-panel');if(weather)weather.open=false;mode=next;options.onMode(next);document.body.dataset.mode=next;Object.entries(modes).forEach(([key,pane])=>{pane.hidden=key!==next;});header.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.mode===next)));if(next!=='plan')options.stopPicking();if(next!=='playback')options.pause();panel.classList.remove('collapsed','sheet-peek');el('panel-toggle').setAttribute('aria-expanded','true');el('panel-toggle').textContent=matchMedia('(max-width:700px)').matches?'Zobacz mapę':'Ukryj panel';sheetToggle.querySelector('.sheet-toggle-label')!.textContent=el('panel-toggle').textContent;peek.querySelector('.eyebrow')!.textContent=next==='plan'?'TWÓJ PLAN':next==='discover'?'ODKRYWAJ':'PODGLĄD 3D';el('sheet-expand').setAttribute('aria-label',next==='plan'?'Rozwiń planowanie':next==='playback'?'Pokaż sterowanie':'Pokaż miejsca');el('sheet-peek-title').textContent=next==='plan'?'Zaplanuj trasę':next==='discover'?'Odkrywaj '+activeMountainName():'Podgląd trasy w 3D';document.dispatchEvent(new Event('atlas:plan-mode'));if(shouldPeekPlaybackPanel(next,matchMedia('(max-width:700px)').matches))sheet(false);updateFit();document.dispatchEvent(new CustomEvent('atlas:mode-changed',{detail:next}));requestAnimationFrame(()=>window.dispatchEvent(new Event('resize')));}
 header.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach(button=>button.onclick=()=>{if(button.dataset.mode==='playback'&&options.beforePlayback())return;setMode(button.dataset.mode as Mode);});
 function sheet(open:boolean){if(!open)dismissPanelKeyboard(panel);panel.classList.remove('collapsed');panel.classList.toggle('sheet-peek',!open);sheetToggle.setAttribute('aria-expanded',String(open));el('panel-toggle').setAttribute('aria-expanded',String(open));el('panel-toggle').textContent=open?'Zobacz mapę':mode==='plan'?'Pokaż plan':mode==='playback'?'Pokaż sterowanie':'Pokaż miejsca';sheetToggle.querySelector('.sheet-toggle-label')!.textContent=el('panel-toggle').textContent;setTimeout(()=>window.dispatchEvent(new Event('resize')),250);}
 let draggedSheet=false;sheetToggle.onclick=()=>{if(draggedSheet){draggedSheet=false;return;}sheet(panel.classList.contains('sheet-peek'));};el('sheet-expand').onclick=()=>sheet(true);
 el('panel-toggle').onclick=()=>{if(matchMedia('(max-width:700px)').matches)sheet(panel.classList.contains('sheet-peek')||panel.classList.contains('collapsed'));else{const hidden=panel.classList.toggle('collapsed');el('panel-toggle').textContent=hidden?'Pokaż panel':'Ukryj panel';el('panel-toggle').setAttribute('aria-expanded',String(!hidden));}if(!panel.classList.contains('sheet-peek')&&!panel.classList.contains('collapsed')&&document.activeElement===el('panel-toggle')){const next=[...panel.querySelectorAll<HTMLButtonElement>('button')].find(button=>button.getClientRects().length&&!button.disabled);next?.focus({preventScroll:true});}};
 function updateFit(){(el('map-fit') as HTMLButtonElement).disabled=mode==='plan'&&el('plan-point-count').textContent?.startsWith('0 ')===true;}
 new MutationObserver(updateFit).observe(el('plan-point-count'),{childList:true});
 function layers(open:boolean){if(open)chooseRegion(false);layerPanel.hidden=!open;el('map-layers').setAttribute('aria-expanded',String(open));if(open)el('layers-close').focus({preventScroll:true});}
 // Show which of the two framing buttons set the current view, until the camera is moved.
 const pressView=(id:string)=>{for(const button of ['map-fit','map-region'])el(button).setAttribute('aria-pressed',String(button===id));};
 document.addEventListener('atlas:camera-moved',()=>pressView(''));
 el('map-region').onclick=()=>{options.region();pressView('map-region');if(matchMedia('(max-width:700px)').matches)sheet(false);};
 function revealCameraView(){
  if(!matchMedia('(max-width:700px)').matches)return;
  sheet(false);el('panel-toggle').focus({preventScroll:true});
 }
 // Existing camera handlers run first; only then hide the mobile controls.
 for(const id of ['drone','hiker','overview','freecam','follow'])el(id).addEventListener('click',revealCameraView);
 el('map-layers').onclick=()=>layers(layerPanel.hidden);el('layers-close').onclick=()=>{layers(false);el('map-layers').focus({preventScroll:true});};el('map-fit').onclick=()=>{if(mode==='plan')options.fit();else options.overview();pressView('map-fit');revealCameraView();};
 installPopoverDismiss(layerPanel,el('map-layers'),restore=>{layers(false);if(restore)el('map-layers').focus({preventScroll:true});});
 document.addEventListener('atlas:reveal-plan',()=>{setMode('plan');sheet(true);});
 document.addEventListener('atlas:picking',event=>{document.body.dataset.picking=String((event as CustomEvent).detail);if((event as CustomEvent).detail&&matchMedia('(max-width:700px)').matches)sheet(false);});
 el('poi-close').addEventListener('click',()=>{if(matchMedia('(max-width:700px)').matches)sheet(false);});
 // Semantic button labels stay available even when compact controls use only icons.
 const decorate=(id:string,name:string,text:string)=>{el(id).innerHTML=icon(name)+`<span>${text}</span>`;};
 for(const [id,name,text] of [['reset','undo','Od początku'],['drone','eye','Dron'],['hiker','compass','Turysta'],['overview','fit','Cała trasa'],['freecam','compass','Wolna kamera'],['follow','pin','Śledź'],['osm-retry','undo','Wczytaj ponownie'],['observatory-shortcut','mountain','Obserwatorium na Śnieżce'],['poi-focus','eye','Pokaż z bliska'],['poi-plan-start','pin','Start tutaj'],['poi-plan-end','pin','Cel tutaj'],['poi-plan-via','plus','Dodaj do trasy']] as const)decorate(id,name,text);
 function decoratePlay(){if(!el('play').querySelector('svg')){const playing=playLabelShowsPause();decorate('play',playing?'pause':'play',playing?'Pauza':'Odtwórz');}}
 new MutationObserver(decoratePlay).observe(el('play'),{childList:true});decoratePlay();
 el('cinematic').querySelectorAll('option').forEach(option=>option.textContent=option.value==='cinematic'?'Filmowa · płynna':'Bezpośrednia');
 const optionLabels:Record<string,string>={hybrid:'Hybryda',satellite:'Satelita',map:'Mapa OSM'};el('layer').querySelectorAll('option').forEach(option=>option.textContent=optionLabels[option.value]);
 const cleanLabels:Record<string,string>={showpeaks:'Szczyty',showhuts:'Schroniska i budowle',showlifts:'Wyciągi i koleje','osm-rocks':'Skały i formacje','osm-towns':'Miejscowości','osm-nature':'Przyroda i atrakcje',smartlabels:'Inteligentne etykiety','terrain-slope':'Nachylenie zboczy','terrain-contours':'Poziomice · 20 m','terrain-aspect':'Ekspozycja zboczy','osm-surface':'Nawierzchnia','osm-trails':'Kolorowe szlaki','osm-viewpoints':'Punkty widokowe'};
 for(const [id,label] of Object.entries(cleanLabels)){const input=el(id);const parent=input.parentElement!;parent.replaceChildren(input,document.createTextNode(label));}
 // Drag the sheet by its handle: it follows the finger, stretches with resistance past
 // its limits and settles on the nearest height (or the next one after a flick) on the spring.
 let drag:{id:number;y:number;start:number;last:number;time:number;v:number;peek:number;open:number;moved:boolean}|undefined;
 const sheetHeights=()=>{const peek=panel.classList.contains('sheet-peek');panel.classList.add('sheet-peek');const low=panel.offsetHeight;panel.classList.remove('sheet-peek');const high=panel.offsetHeight;panel.classList.toggle('sheet-peek',peek);return {low,high};};
 sheetToggle.addEventListener('pointerdown',event=>{
  if(!matchMedia('(max-width:700px)').matches||event.button!==0||panel.classList.contains('collapsed'))return;
  const {low,high}=sheetHeights();drag={id:event.pointerId,y:event.clientY,start:panel.offsetHeight,last:event.clientY,time:performance.now(),v:0,peek:low,open:high,moved:false};
  sheetToggle.setPointerCapture(event.pointerId);
 });
 sheetToggle.addEventListener('pointermove',event=>{
  if(!drag||event.pointerId!==drag.id)return;const dy=event.clientY-drag.y;
  if(!drag.moved){if(Math.abs(dy)<6)return;drag.moved=true;panel.classList.add('is-dragging');panel.classList.remove('sheet-peek');panel.style.maxHeight='none';}
  const now=performance.now();drag.v=(event.clientY-drag.last)/Math.max(1,now-drag.time)*1000;drag.last=event.clientY;drag.time=now;
  let height=drag.start-dy;
  if(height>drag.open)height=drag.open+rubberBand(height-drag.open,80);else if(height<drag.peek)height=drag.peek+rubberBand(height-drag.peek,50);
  panel.style.height=height+'px';
 });
 const endDrag=(event:PointerEvent)=>{
  if(!drag||event.pointerId!==drag.id)return;const done=drag;drag=undefined;if(!done.moved)return;draggedSheet=true;setTimeout(()=>{draggedSheet=false;},350);
  const from=panel.offsetHeight,target=nearestSnap(from,[done.peek,done.open],done.v);
  void springTo('sheet',from,target,(value:number)=>{panel.style.height=value+'px';},{velocity:-done.v}).then(()=>{
   panel.classList.remove('is-dragging');panel.style.height='';panel.style.maxHeight='';sheet(target===done.open);
  });
 };
 sheetToggle.addEventListener('pointerup',endDrag);sheetToggle.addEventListener('pointercancel',endDrag);
 const mq=matchMedia('(max-width:700px)');mq.addEventListener('change',()=>{
  const expanded=!panel.classList.contains('sheet-peek')&&!panel.classList.contains('collapsed'),state=panelAfterBreakpoint(mq.matches,expanded);
  panel.classList.toggle('sheet-peek',state.peek);panel.classList.toggle('collapsed',state.collapsed);
  sheetToggle.setAttribute('aria-expanded',String(expanded));el('panel-toggle').setAttribute('aria-expanded',String(expanded));
  el('panel-toggle').textContent=mq.matches?(expanded?'Zobacz mapę':mode==='plan'?'Pokaż plan':mode==='playback'?'Pokaż sterowanie':'Pokaż miejsca'):(expanded?'Ukryj panel':'Pokaż panel');
  sheetToggle.querySelector('.sheet-toggle-label')!.textContent=el('panel-toggle').textContent;
 });
 setMode('plan');
 // Let the opening mountain panorama show on phones; the existing peek card
 // opens planning with one tap. Deep links/opened routes still reveal the plan.
 if(mq.matches){panel.style.transition='none';sheet(false);panel.getBoundingClientRect();panel.style.transition='';}
 installMobileAtlas({panel,header,mapTools,weatherSlot,playPane,plannerSheet,setMode,sheet,getMode:()=>mode,chooseRegion,layers,installButton,helpLink,zoom:options.zoom,locate:options.locate});
 return {setMode,fitSpace:()=>{if(mq.matches){sheet(false);if(innerHeight<500)panel.classList.add('collapsed');}}};
}

