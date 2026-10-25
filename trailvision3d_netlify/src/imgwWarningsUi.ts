import {imgwWarningsView} from './imgwWarnings.mjs';
import {kpnWeatherEnabled} from './kpnWeather.mjs';
import {t,currentLocale} from './i18n/runtime.mjs';
export function installImgwWarnings(panel:HTMLElement,region:string,mountain:string){
 if(!kpnWeatherEnabled(region,mountain))return;
 const badge=document.createElement('span');badge.className='weather-alert-badge';badge.setAttribute('data-imgw-badge','');badge.hidden=true;panel.querySelector('summary')!.append(badge);
 const box=document.createElement('section');box.className='weather-park-notice';
 const heading=document.createElement('strong'),coverage=document.createElement('p'),status=document.createElement('p'),list=document.createElement('ul'),time=document.createElement('small'),source=document.createElement('a');
 status.setAttribute('role','status');source.href='https://meteo.imgw.pl/';source.target='_blank';source.rel='noopener noreferrer';box.append(heading,coverage,status,list,time,source);panel.querySelector('.weather-content')!.prepend(box);
 let value:any,lastAttempt=0,busy=false,attempted=false,boundary:ReturnType<typeof setTimeout>|undefined;
 const format=(value:string)=>new Intl.DateTimeFormat(currentLocale(),{timeZone:'Europe/Warsaw',dateStyle:'short',timeStyle:'short'}).format(new Date(value));
 function render(){
  if(boundary!==undefined)clearTimeout(boundary);
  const now=Date.now(),view=imgwWarningsView(value),hasWarnings=view.warnings.length>0;
  box.dataset.state=hasWarnings?'notice':view.state;box.setAttribute('aria-label',t('Oficjalne ostrzeżenia IMGW'));
  badge.hidden=!attempted&&!value||view.state==='none';badge.textContent=hasWarnings?'! IMGW':'? IMGW';badge.dataset.state=hasWarnings?'notice':'unavailable';badge.dataset.level=String(view.level);
  badge.setAttribute('aria-label',t(hasWarnings?'IMGW: oficjalne ostrzeżenia pogodowe':'Status ostrzeżeń IMGW niedostępny'));
  heading.textContent=t('Oficjalne ostrzeżenia IMGW');coverage.textContent=t('Powiat karkonoski (PL). Godziny w czasie polskim.');
  status.textContent=t(view.state==='active'?'Obowiązujące ostrzeżenia IMGW':view.state==='upcoming'?'Zapowiedziane ostrzeżenia IMGW':view.state==='none'?'Brak obowiązujących i zapowiedzianych ostrzeżeń IMGW dla tego powiatu.':busy?'Sprawdzamy ostrzeżenia IMGW…':'Status ostrzeżeń IMGW niedostępny');
  list.replaceChildren();
  for(const item of view.warnings){
   const li=document.createElement('li'),name=document.createElement('strong'),original=document.createElement('span'),level=document.createElement('span'),validity=document.createElement('p'),details=document.createElement('details'),toggle=document.createElement('summary'),body=document.createElement('p');
   original.textContent=item.title;original.setAttribute('translate','no');level.textContent=' · '+t('Stopień {{0}} z 3').replace('{{0}}',String(item.level));name.append(original,level);
   validity.textContent=t(Date.parse(item.from)>now?'Zapowiedziane':'Obowiązuje')+' · '+t('Od {{0}} do {{1}}').replace('{{0}}',format(item.from)).replace('{{1}}',format(item.to));
   toggle.textContent=t('Treść ostrzeżenia (PL)');body.setAttribute('translate','no');body.textContent=item.text+(item.comment?'\n'+item.comment:'');details.append(toggle,body);li.append(name,validity,details);list.append(li);
  }
  list.hidden=!hasWarnings;time.hidden=!view.checkedAt;
  if(view.checkedAt)time.textContent=t('Sprawdzono IMGW: {{0}}').replace('{{0}}',format(view.checkedAt));
  source.textContent=t('Sprawdź ostrzeżenia na stronie IMGW ↗');
  const changes=[...view.warnings.flatMap(item=>[Date.parse(item.from),Date.parse(item.to)]),Date.parse(value?.checkedAt)+360001].filter(at=>at>now);
  if(changes.length)boundary=setTimeout(()=>{render();if(imgwWarningsView(value).state==='unavailable')void load();},Math.min(...changes)-now+1);
 }
 async function load(){
  if(busy||document.hidden||Date.now()-lastAttempt<60000)return;
  busy=true;lastAttempt=Date.now();render();const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);
  try{
   const response=await fetch('/api/weather-warnings',{signal:controller.signal,cache:'no-cache'});if(!response.ok)throw Error('IMGW unavailable');
   const body=await response.text();if(body.length>200000)throw Error('IMGW response too large');const next=JSON.parse(body);if(imgwWarningsView(next).state==='unavailable')throw Error('IMGW response invalid or stale');value=next;
  }catch{value=undefined;}finally{clearTimeout(timer);busy=false;attempted=true;render();}
 }
 panel.querySelector('[data-weather-refresh]')?.addEventListener('click',()=>void load());
 panel.addEventListener('toggle',()=>{if((panel as HTMLDetailsElement).open){render();if(Date.now()-lastAttempt>=300000||imgwWarningsView(value).state==='unavailable')void load();}});
 document.addEventListener('trailvision:language',render);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden){render();if(Date.now()-lastAttempt>=300000||imgwWarningsView(value).state==='unavailable')void load();}});
 setInterval(()=>{if(document.hidden)return;render();if(Date.now()-lastAttempt>=300000||imgwWarningsView(value).state==='unavailable')void load();},60000);
 render();void load();
}
