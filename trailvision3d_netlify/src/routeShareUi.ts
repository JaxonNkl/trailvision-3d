import {createRouteShare} from './routeShare.mjs';
import {currentLanguage,t} from './i18n/runtime.mjs';

function modal(title:string){
 const dialog=document.createElement('dialog');dialog.className='route-share-dialog';dialog.setAttribute('translate','no');
 const heading=document.createElement('h2');heading.id='route-share-title';heading.textContent=t(title);dialog.setAttribute('aria-labelledby',heading.id);
 const close=document.createElement('button');close.type='button';close.className='secondary-button';close.textContent=t('Zamknij');close.onclick=()=>dialog.close();
 dialog.append(heading);document.body.append(dialog);dialog.addEventListener('close',()=>dialog.remove(),{once:true});
 return {dialog,close};
}
export async function showRouteShare(draft:any,mountainId:string){
 const url=createRouteShare(draft,{mountainId,language:currentLanguage(),origin:location.origin}),{dialog,close}=modal('Udostępnij trasę');
 const note=document.createElement('p');note.textContent=t('Link zawiera punkty i ustawienia planu. Każdy, kto go otrzyma, może je odczytać. Przebieg przeliczymy według aktualnej sieci.');
 const input=document.createElement('input');input.readOnly=true;input.value=url;input.setAttribute('aria-label',t('Link do trasy'));input.onclick=()=>input.select();
 const actions=document.createElement('div');actions.className='saved-actions';
 const copy=document.createElement('button');copy.type='button';copy.className='primary-button';copy.textContent=t('Kopiuj link');
 const status=document.createElement('p');status.setAttribute('role','status');
 copy.onclick=()=>{void navigator.clipboard?.writeText(url).then(()=>{status.textContent=t('Link skopiowany.');copy.classList.add('button-done');copy.textContent=t('Skopiowano');setTimeout(()=>{copy.classList.remove('button-done');copy.textContent=t('Kopiuj link');},1600);}).catch(()=>{input.focus();input.select();status.textContent=t('Zaznaczony link możesz skopiować ręcznie.');});if(!navigator.clipboard){input.focus();input.select();status.textContent=t('Zaznaczony link możesz skopiować ręcznie.');}};
 actions.append(copy);
 if(navigator.share){const share=document.createElement('button');share.type='button';share.className='secondary-button';share.textContent=t('Udostępnij');share.onclick=()=>{void navigator.share({title:'TRAILVISION',url}).catch(error=>{if(error.name!=='AbortError')status.textContent=t('Nie udało się udostępnić. Skopiuj link.');});};actions.append(share);}
 actions.append(close);dialog.append(note,input,actions,status);dialog.showModal();
 // QR is generated locally, loaded only after the sharing dialog opens.
 try{const {default:qrcode}=await import('qrcode-generator');if(!dialog.isConnected)return;const qr=qrcode(0,'L');qr.addData(url);qr.make();const image=document.createElement('div');image.className='route-share-qr';image.setAttribute('role','img');image.setAttribute('aria-label',t('Kod QR do otwarcia trasy'));image.innerHTML=qr.createSvgTag({cellSize:4,margin:16,scalable:true});dialog.insertBefore(image,actions);}
 catch{if(dialog.isConnected)status.textContent=t('Kod QR jest niedostępny. Skopiuj link.');}
}
export function confirmSharedRoute(open:()=>Promise<void>){
 const {dialog,close}=modal('Otworzyć udostępnioną trasę?'),note=document.createElement('p');note.textContent=t('To zastąpi bieżący szkic. Zapisane trasy pozostaną bez zmian. Trasę przeliczymy według aktualnej sieci; sprawdź warunki i dostępność szlaków.');
 const accept=document.createElement('button');accept.type='button';accept.className='primary-button';accept.textContent=t('Otwórz trasę');let busy=false;
 accept.onclick=()=>{if(busy)return;busy=true;accept.disabled=true;dialog.close();void open();};
 dialog.append(note,accept,close);dialog.showModal();close.focus();
}
