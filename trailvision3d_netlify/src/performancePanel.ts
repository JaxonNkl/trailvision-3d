import {APP_VERSION} from './appVersion.mjs';
import {createFrameSample,frameContextKey} from './frameSample.mjs';
type Options={viewer:()=>any;context:()=>any};
export function installPerformancePanel(options:Options){
 const panel=document.createElement('details');panel.className='performance-panel';
 panel.innerHTML='<summary>Sprawdź płynność mapy</summary><p>Poczekaj na wczytanie warstw. Zmierz przez 15 s, obracając mapę. Powtórz dla tego samego miejsca, włączając i wyłączając szlaki lub nawierzchnie.</p><button type="button" data-measure>Rozpocznij pomiar · 15 s</button><button type="button" data-download disabled>Pobierz wyniki</button><p data-status role="status">Pomiar uruchamia się tylko na Twoje żądanie.</p><ol data-results></ol><small>Pamięć oznacza tylko stertę JavaScript, jeśli przeglądarka ją udostępnia. Pomiar nie obejmuje całego RAM ani pamięci karty graficznej. Wyniki pozostają na urządzeniu.</small>';
 document.getElementById('map-settings')!.append(panel);
 const start=panel.querySelector<HTMLButtonElement>('[data-measure]')!,download=panel.querySelector<HTMLButtonElement>('[data-download]')!,status=panel.querySelector<HTMLElement>('[data-status]')!,list=panel.querySelector<HTMLOListElement>('[data-results]')!;
 const records:any[]=[];let cancel:(()=>void)|undefined;
 const heap=()=>{const value=(performance as any).memory?.usedJSHeapSize;return Number.isFinite(value)?value:null;};
 start.onclick=()=>{
  if(cancel){cancel();return;}
  const viewer=options.viewer();if(!viewer){status.textContent='Poczekaj na uruchomienie mapy.';return;}
  const context=options.context();if(context.trails?.pending||context.surfaces?.pending){status.textContent='Poczekaj na przygotowanie warstw i spróbuj ponownie.';return;}
  const key=frameContextKey(context),sample=createFrameSample(),memoryBefore=heap();
  const started=performance.now(),camera=viewer.camera;
  const cameraState=()=>[...Object.values(camera.positionWC||{}),...Object.values(camera.directionWC||{}).map(v=>Number(v)*10000)];
  let lastCamera=cameraState(),moved=false;
  function cleanup(){removeFrame();clearTimeout(timeout);document.removeEventListener('visibilitychange',visibility);start.textContent='Rozpocznij pomiar · 15 s';cancel=undefined;}
  function abort(message:string){cleanup();status.textContent=message;}
  const visibility=()=>{if(document.hidden)abort('Pomiar przerwany — karta była w tle. Uruchom ponownie.');};
  const removeFrame=viewer.scene.postRender.addEventListener(()=>{
   if(document.hidden)return;
   if(frameContextKey(options.context())!==key){abort('Pomiar przerwany — zmieniły się warstwy lub rozmiar mapy. Uruchom ponownie.');return;}
   const current=cameraState();
   if(current.some((v,i)=>Math.abs(Number(v)-Number(lastCamera[i]))>1))moved=true;lastCamera=current;
   sample.frame(performance.now());
  });
  const timeout=setTimeout(()=>{
   // Validate again: resize or layer change may have stopped all rendering.
   if(document.hidden||frameContextKey(options.context())!==key){abort('Warunki pomiaru zmieniły się. Uruchom ponownie.');return;}
   const result=sample.finish(),memoryAfter=heap();cleanup();
   const record={date:new Date().toISOString(),version:APP_VERSION,...result,wallTimeMs:performance.now()-started,memoryBefore,memoryAfter,moved,context,endTrails:options.context().trails,endSurfaces:options.context().surfaces};
   records.push(record);if(records.length>4)records.shift();list.replaceChildren();
   for(const r of records){const item=document.createElement('li');const trails=r.context.layers['osm-trails']&&r.context.layer!=='satellite',surfaces=r.context.layers['osm-surface']&&r.context.layer!=='satellite';item.textContent=`Szlaki ${trails?'ON':'OFF'} · nawierzchnie ${surfaces?'ON':'OFF'} · ${r.frames>1?r.fps.toFixed(1)+' FPS':'widok nieruchomy — obróć mapę podczas pomiaru'} · 95% odstępów między klatkami ≤ ${r.p95ms===null?'—':r.p95ms.toFixed(1)} ms · pamięć JS: ${r.memoryAfter===null?'brak danych':(r.memoryAfter/1024**2).toFixed(1)+' MB'}${r.moved?'':' · kamera nieruchoma'}`;list.append(item);}
   download.disabled=false;status.textContent='Pomiar zakończony. Porównuj wyniki przy takim samym widoku i podobnym ruchu kamery.';
  },15000);
  cancel=()=>abort('Pomiar anulowany.');document.addEventListener('visibilitychange',visibility);
  start.textContent='Anuluj pomiar';status.textContent='Pomiar trwa 15 s. Obracaj mapę; zachowaj te same warstwy i rozmiar okna.';
 };
 download.onclick=()=>{
  const blob=new Blob([JSON.stringify({description:'Pomiary klatek Cesium. Pamięć: tylko JS heap; nie cały RAM ani GPU.',userAgent:navigator.userAgent,records},null,2)],{type:'application/json'});
  const url=URL.createObjectURL(blob),anchor=document.createElement('a');anchor.href=url;anchor.download=`TRAILVISION-plynnosc-${APP_VERSION}.json`;anchor.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 };
 return {open(){panel.open=true;},dispose(){cancel?.();panel.remove();}};
}

