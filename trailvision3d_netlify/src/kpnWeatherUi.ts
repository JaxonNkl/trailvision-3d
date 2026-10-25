import {KPN_WEATHER_URL,kpnWeatherEnabled,kpnWeatherView} from './kpnWeather.mjs';
import {t,currentLocale} from './i18n/runtime.mjs';
export function installKpnWeather(panel:HTMLElement,region:string,mountain:string){
 if(!kpnWeatherEnabled(region,mountain))return;
 const summary=panel.querySelector('summary')!,content=panel.querySelector('.weather-content')!;
 const badge=document.createElement('span');badge.className='weather-alert-badge';badge.hidden=true;badge.setAttribute('data-kpn-badge','');summary.append(badge);
 const box=document.createElement('section');box.className='weather-park-notice';box.setAttribute('aria-label',t('Komunikaty pogodowe KPN'));
 const heading=document.createElement('strong'),status=document.createElement('p'),list=document.createElement('ul'),time=document.createElement('small'),note=document.createElement('p'),source=document.createElement('a');
 status.setAttribute('role','status');source.href=KPN_WEATHER_URL;source.target='_blank';source.rel='noopener noreferrer';
 box.append(heading,status,list,time,note,source);content.prepend(box);
 let value:any,lastAttempt=0,busy=false,attempted=false;
 function render(){
  box.setAttribute('aria-label',t('Komunikaty pogodowe KPN'));
  const view=kpnWeatherView(value),notice=view.state==='notice';
  box.dataset.state=view.state;list.replaceChildren();badge.hidden=!attempted&&!value||view.state==='not-listed';
  badge.textContent=notice?'! KPN':'? KPN';badge.dataset.state=view.state;
  badge.setAttribute('aria-label',t(notice?'KPN opublikował komunikat pogodowy':'Status komunikatów KPN niedostępny'));
  heading.textContent=t('Komunikaty pogodowe KPN');
  status.textContent=t(notice?'KPN opublikował komunikat pogodowy':view.state==='not-listed'?'Brak wyróżnionego komunikatu pogodowego KPN':busy?'Sprawdzamy komunikat KPN…':'Status komunikatów KPN niedostępny');
  for(const item of view.notices){const li=document.createElement('li'),title=document.createElement('span');title.setAttribute('translate','no');title.textContent=item.title;li.append(title);list.append(li);}
  list.hidden=!notice;
  time.hidden=!view.checkedAt;
  if(view.checkedAt)time.textContent=t('Sprawdzono stronę KPN: {{0}}').replace('{{0}}',new Intl.DateTimeFormat(currentLocale(),{timeZone:'Europe/Warsaw',dateStyle:'short',timeStyle:'short'}).format(new Date(view.checkedAt)));
  note.textContent=t(notice?'Tekst oryginalny (PL). Termin ważności niepotwierdzony — sprawdź pełny komunikat przed wyjściem.':'Komunikat dotyczy terenu KPN. Brak wyróżnionego ostrzeżenia nie oznacza bezpiecznych warunków.');
  if(view.state==='unavailable')note.textContent=t('Nie udało się potwierdzić komunikatów KPN. Sprawdź stronę parku.');
  source.textContent=t('Otwórz oficjalny komunikat KPN ↗');
 }
 async function load(){
  if(busy||document.hidden||Date.now()-lastAttempt<60000)return;
  busy=true;lastAttempt=Date.now();render();
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),12000);
  try{
   const response=await fetch('/api/kpn-weather',{signal:controller.signal,cache:'no-cache'});
   if(!response.ok)throw Error('KPN unavailable');
   const body=await response.text();if(body.length>50000)throw Error('KPN payload too large');
   const data=JSON.parse(body);if(kpnWeatherView(data).state==='unavailable')throw Error('KPN response invalid or stale');value=data;
  }catch{value=undefined;}
  finally{clearTimeout(timeout);busy=false;attempted=true;render();}
 }
 panel.addEventListener('toggle',()=>{if((panel as HTMLDetailsElement).open){render();if(Date.now()-lastAttempt>=300000||kpnWeatherView(value).state==='unavailable')void load();}});
 panel.querySelector('[data-weather-refresh]')?.addEventListener('click',()=>void load());
 document.addEventListener('trailvision:language',render);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden){render();if(Date.now()-lastAttempt>=300000||kpnWeatherView(value).state==='unavailable')void load();}});
 setInterval(()=>{if(document.hidden)return;render();if(Date.now()-lastAttempt>=300000||kpnWeatherView(value).state==='unavailable')void load();},60000);
 render();void load();
}
