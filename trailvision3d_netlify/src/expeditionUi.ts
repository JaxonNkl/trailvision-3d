import {prepareExpedition,createExpeditionSession} from './expedition.mjs';
import {formatDuration} from './routeProfile.mjs';
import {t,currentLocale} from './i18n/runtime.mjs';
export function installExpedition(options:{route:any;name:string;pace?:string;waypoints?:any[];position:(point:number[]|null,accuracy?:number)=>void;locate:()=>void;fit:()=>void;close:()=>void;geo?:Geolocation}){
 const track=prepareExpedition(options.route,{name:options.name,pace:options.pace,waypoints:options.waypoints});
 const card=document.createElement('section');card.className='expedition-card';card.setAttribute('aria-label',t('Moja wyprawa'));card.tabIndex=-1;
 const heading=document.createElement('h2'),name=document.createElement('strong'),status=document.createElement('p'),metrics=document.createElement('div'),next=document.createElement('p'),note=document.createElement('p'),actions=document.createElement('div');
 name.textContent=options.name;name.setAttribute('translate','no');status.setAttribute('role','status');metrics.className='expedition-metrics';note.className='expedition-note';actions.className='expedition-actions';
 const values=['Postęp trasy','Pozostały dystans','Pozostały marsz'].map(key=>{const box=document.createElement('div'),label=document.createElement('span'),value=document.createElement('strong');box.append(label,value);metrics.append(box);return {key,label,value};});
 const start=document.createElement('button'),locate=document.createElement('button'),fit=document.createElement('button'),stop=document.createElement('button');for(const button of [start,locate,fit,stop])button.type='button';start.className='primary-button';start.setAttribute('data-expedition-gps','');actions.append(start,locate,fit,stop);card.append(heading,name,status,metrics,next,note,actions);document.getElementById('app')!.append(card);
 const km=(metres:number)=>new Intl.NumberFormat(currentLocale(),{maximumFractionDigits:2}).format(metres/1000)+' km';
 let session:ReturnType<typeof createExpeditionSession>,state:any={phase:'ready',fix:null},disposed=false;
 const labels:Record<string,string>={ready:'Trasa gotowa. Włącz GPS, gdy chcesz wyruszyć.',waiting:'Czekamy na aktualną pozycję GPS…',tracking:'Jesteś przy zaplanowanej trasie.',poor:'Słaba dokładność GPS. Postęp i zejście z trasy nie są potwierdzone.',stale:'Pozycja GPS jest nieaktualna. Czekamy na nowy odczyt.',invalid:'Nie udało się potwierdzić pozycji GPS.',uncertain:'Niepewne dopasowanie pozycji do trasy.',paused:'GPS wstrzymany.',hidden:'GPS wstrzymany po ukryciu aplikacji. Wznów, gdy wrócisz.',denied:'Brak zgody na lokalizację. Włącz ją w ustawieniach przeglądarki i spróbuj ponownie.',unavailable:'Pozycja GPS niedostępna. Spróbuj ponownie.',timeout:'Nie udało się uzyskać pozycji GPS na czas. Spróbuj ponownie.',unsupported:'Ta przeglądarka nie udostępnia lokalizacji.',arrived:'Jesteś przy końcu zaplanowanej trasy.'};
 function render(){
  const fix=state.fix,good=fix?.quality==='good',running=['waiting','tracking','poor','stale','invalid','uncertain','arrived'].includes(state.phase);
  heading.textContent=t('Moja wyprawa');status.textContent=t(labels[state.phase]||labels.unavailable);
  if(good&&fix.off)status.textContent=t('Jesteś poza korytarzem trasy. Sprawdź mapę i swoją pozycję.');
  else if(good&&fix.offPending)status.textContent=t('Sprawdzamy dopasowanie pozycji do trasy…');
  card.dataset.state=good&&fix.off?'off':state.phase;
  if(good)status.textContent+=' '+t('Dokładność GPS: ±{{0}} m').replace('{{0}}',String(Math.ceil(fix.accuracy)));
  values.forEach(item=>item.label.textContent=t(item.key));
  values[0].value.textContent=good&&fix.progress?km(fix.progress.along)+' · '+Math.round(fix.progress.along/track.total*100)+'%':'—';
  values[1].value.textContent=good&&fix.remaining!==null?km(fix.remaining):state.phase==='ready'?km(track.total):'—';
  values[2].value.textContent=good&&fix.minutes!==null?formatDuration(fix.minutes):'—';
  next.replaceChildren();if(good&&fix.next){next.append(t('Następny przystanek')+': ');const title=document.createElement('span');title.setAttribute('translate','no');title.textContent=fix.next.name||t('Cel trasy');next.append(title,fix.next.distance!==null?' · '+km(fix.next.distance):'');}
  note.textContent=t('GPS działa przy otwartej aplikacji. Pozycja pozostaje na urządzeniu. Czas marszu jest szacunkiem bez przyszłych przerw.');
  if(!track.elevated)note.textContent+=' '+t('Brak wysokości — czas nie uwzględnia podejść i zejść.');
  if(good&&(fix.off||fix.offPending))note.textContent+=' '+t('Postęp zatrzymany do potwierdzenia powrotu na trasę.');
  start.textContent=t(running?'Wstrzymaj GPS':state.phase==='ready'?'Włącz GPS':'Wznów GPS');start.disabled=state.phase==='unsupported';
  locate.textContent=t('Moja pozycja');locate.disabled=!good;fit.textContent=t('Cała trasa');stop.textContent=t('Zakończ wyprawę');
 }
 function dispose(){if(disposed)return;disposed=true;session.stop();clearInterval(timer);document.removeEventListener('visibilitychange',visibility);document.removeEventListener('trailvision:language',render);window.removeEventListener('pagehide',pagehide);options.position(null);card.remove();}
 session=createExpeditionSession({track,geo:options.geo??navigator.geolocation,changed:(next:any)=>{state=next;options.position(next.fix?.quality==='good'?next.fix.point:null,next.fix?.accuracy);if(!disposed)render();}});
 start.onclick=()=>{if(['waiting','tracking','poor','stale','invalid','uncertain','arrived'].includes(state.phase))session.pause();else if(!document.hidden)session.start();};locate.onclick=options.locate;fit.onclick=options.fit;stop.onclick=()=>{dispose();options.close();};
 function isRunning(){return ['waiting','tracking','poor','stale','invalid','uncertain','arrived'].includes(state.phase);}
 function visibility(){if(document.hidden&&isRunning())session.pause('hidden');}
 function pagehide(event:PageTransitionEvent){if(event.persisted){if(isRunning())session.pause('hidden');}else dispose();}
 document.addEventListener('visibilitychange',visibility);document.addEventListener('trailvision:language',render);window.addEventListener('pagehide',pagehide);const timer=setInterval(()=>session.poll(),5000);
 render();card.focus({preventScroll:true});return {dispose};
}
