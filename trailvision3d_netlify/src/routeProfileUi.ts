import {WALKING_TIME_NOTE} from './walkingTime.mjs';
import {formatKm} from './routeFacts.mjs';
import {currentLocale} from './i18n/runtime.mjs';
import {indexAtDistance,profilePlotIndices,formatDuration} from './routeProfile.mjs';
export function installRouteProfile(options:{mount:HTMLElement;select:(point:number[],distance:number,focus:boolean)=>void;clear:()=>void;retry:()=>void;terrain:()=>boolean}){
 const shell=document.createElement('section');shell.className='route-profile';shell.setAttribute('aria-label','Profil i odcinki zaplanowanej trasy');
 shell.innerHTML='<h2>Przebieg wyprawy</h2><p data-elevation-status role="status">Wyznacz trasę, aby zobaczyć profil i odcinki.</p><details class="profile-details"><summary>Profil wysokości i szczegóły</summary><div data-chart hidden><svg viewBox="0 0 600 180" role="img" aria-label="Profil wysokości zaplanowanej trasy" data-svg></svg><label for="plan-profile-seek">Wskaż miejsce na trasie</label><input id="plan-profile-seek" type="range" min="0" max="1000" value="0" step="1"><p data-selection aria-live="polite">Wskaż wykres lub użyj suwaka.</p><div class="profile-extremes"><span>Najniżej<strong data-min>—</strong></span><span>Najwyżej<strong data-max>—</strong></span></div></div><button type="button" data-retry hidden>Ponów pobieranie wysokości</button><small>Czas uwzględnia dystans, podejścia, zejścia i wybrane tempo. Wysokości pochodzą z modelu terenu i mogą różnić się od oznaczeń na mapach. Czas nie obejmuje przerw i warunków na szlaku.</small></details><details class="trip-legs"><summary>Etapy trasy <span data-leg-count></span></summary><ol data-legs></ol></details>';
 const modelNote=document.createElement('small');modelNote.textContent=WALKING_TIME_NOTE;shell.querySelector('.profile-details')!.append(modelNote);
 options.mount.append(shell);const find=<T extends HTMLElement>(selector:string)=>shell.querySelector<T>(selector)!;
 const details=shell.querySelector<HTMLDetailsElement>('.profile-details')!;let drawnPath='';
 // A new profile draws itself from the start of the route the first time it is seen.
 const drawProfile=()=>{delete svg.dataset.fresh;svg.classList.remove('is-drawing');void svg.getBoundingClientRect();svg.classList.add('is-drawing');};
 details.addEventListener('toggle',()=>{if(details.open&&svg.dataset.fresh)drawProfile();});
 const svg=shell.querySelector<SVGSVGElement>('[data-svg]')!,seek=find<HTMLInputElement>('#plan-profile-seek');let route:any,analysis:any,selected:number|undefined,lastMove=0;
 const height=(n:number|null)=>n===null?'—':`${Math.round(n)} m`;
 function select(index:number,focus=false){
  if(!route||!analysis?.elevated||index<0)return;selected=index;const point=route.points[index],distance=analysis.distances[index],total=analysis.distance;
  seek.value=String(total?Math.round(distance/total*1000):0);seek.setAttribute('aria-valuetext',`${formatKm(distance/1000,currentLocale(),2)}, ${Math.round(point[2])} m (model terenu)`);
  find('[data-selection]').textContent=`${formatKm(distance/1000,currentLocale(),2)} · ${Math.round(point[2])} m (model terenu)`;
  const x=38+(total?distance/total:0)*548,y=145-(point[2]-analysis.min)/Math.max(1,analysis.max-analysis.min)*120;
  svg.querySelector('[data-cursor]')?.setAttribute('x1',String(x));svg.querySelector('[data-cursor]')?.setAttribute('x2',String(x));
  svg.querySelector('[data-dot]')?.setAttribute('cx',String(x));svg.querySelector('[data-dot]')?.setAttribute('cy',String(y));
  svg.querySelector('[data-cursor]')?.removeAttribute('visibility');svg.querySelector('[data-dot]')?.removeAttribute('visibility');
  options.select(point,distance,focus);
 }
 function pointer(event:PointerEvent,focus:boolean){
  if(!analysis?.elevated)return;const now=performance.now();if(!focus&&now-lastMove<70)return;lastMove=now;
  const box=svg.getBoundingClientRect(),x=(event.clientX-box.left)/Math.max(1,box.width)*600;
  select(indexAtDistance(analysis.distances,Math.max(0,Math.min(1,(x-38)/548))*analysis.distance),focus);
 }
 svg.addEventListener('pointerdown',event=>{svg.setPointerCapture(event.pointerId);pointer(event,false);});
 svg.addEventListener('pointermove',event=>{if(event.pointerType==='mouse'||event.buttons)pointer(event,false);});
 svg.addEventListener('pointerup',event=>{pointer(event,true);if(svg.hasPointerCapture(event.pointerId))svg.releasePointerCapture(event.pointerId);});
 seek.addEventListener('input',()=>select(indexAtDistance(analysis?.distances||[],Number(seek.value)/1000*(analysis?.distance||0))));
 seek.addEventListener('change',()=>{if(selected!==undefined)select(selected,true);});
 find<HTMLButtonElement>('[data-retry]').onclick=options.retry;
 function update(next:any,stats:any,names:string[]){
  if(next!==route){selected=undefined;options.clear();find('[data-selection]').textContent='Wskaż wykres lub użyj suwaka.';seek.value='0';seek.removeAttribute('aria-valuetext');}
  route=next;analysis=stats;shell.hidden=!next;
  find('[data-chart]').hidden=!stats?.elevated;
  const retry=find<HTMLButtonElement>('[data-retry]');retry.hidden=!route||stats?.elevated||route.elevationState==='loading'||!options.terrain();retry.disabled=!options.terrain();
  find('[data-elevation-status]').textContent=!route?'Wyznacz trasę, aby zobaczyć profil i odcinki.':stats?.elevated?(route.elevationDatum==='LN02'?'swissTLM3D · LN02 · profil przybliżony.':route.elevationSource?'Copernicus GLO-30 (DSM) · EGM2008 · profil przybliżony; obejmuje roślinność i zabudowę.':'Profil z modelu terenu · wartości przybliżone.'):route.elevationState==='loading'?'Pobieranie wysokości terenu…':options.terrain()?'Wysokości niedostępne. Dystanse odcinków są dostępne.':'Brak danych terenu 3D. Dystanse są dostępne; czas nie uwzględnia podejść.';
  if(stats?.elevated){
   const indices=profilePlotIndices(route.points),path=indices.map((i:number,j:number)=>`${j?'L':'M'}${(38+stats.distances[i]/Math.max(1,stats.distance)*548).toFixed(2)},${(145-(route.points[i][2]-stats.min)/Math.max(1,stats.max-stats.min)*120).toFixed(2)}`).join(' ');
   svg.innerHTML=`<path class="profile-area" d="${path} L586,145 L38,145 Z" fill="#91e0ca16"/><path class="profile-line" pathLength="1" d="${path}" stroke="#91e0ca" stroke-width="2" fill="none"/><path d="M38 15V145H586" stroke="#ffffff25" fill="none"/><text x="0" y="24">${Math.round(stats.max)} m</text><text x="0" y="145">${Math.round(stats.min)} m</text><text x="38" y="172">0 km</text><text x="535" y="172">${formatKm(stats.distance/1000,currentLocale())}</text><line data-cursor x1="38" x2="38" y1="15" y2="145" stroke="#f3f0e8" stroke-dasharray="3 3" visibility="hidden"/><circle data-dot r="4" fill="#f3f0e8" visibility="hidden"/>`;
   if(path!==drawnPath){drawnPath=path;svg.dataset.fresh='1';if(details.open)drawProfile();}
   find('[data-min]').textContent=height(stats.min);find('[data-max]').textContent=height(stats.max);
   if(selected!==undefined)select(Math.min(selected,route.points.length-1));
  }
  const list=find<HTMLOListElement>('[data-legs]');list.replaceChildren();find('[data-leg-count]').textContent=String(stats?.legs?.length||0);
  for(const [i,leg] of (stats?.legs||[]).entries()){
   const row=document.createElement('li'),title=document.createElement('strong'),detail=document.createElement('p');
   title.textContent=`${i+1}. ${names[i]||'Punkt'} → ${names[i+1]||'Punkt'}`;
   detail.textContent=`${formatKm(leg.distance/1000,currentLocale(),2)} · ↑ ${height(leg.up)} · ↓ ${height(leg.down)} · ok. ${formatDuration(leg.minutes)}${stats.elevated?'':' (bez podejść i zejść)'}`;
   row.append(title,detail);list.append(row);
  }
 }
 return {update,restore(){if(selected!==undefined)select(selected);},dispose(){options.clear();shell.remove();}};
}
