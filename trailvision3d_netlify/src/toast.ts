// Short confirmation after an action (route saved, GPX downloaded): a pill above the
// map with a tick that draws itself. One at a time; announced to screen readers.
import {t} from './i18n/runtime.mjs';
let host:HTMLElement|undefined,timer=0;
export function showToast(text:string,{kind='success',duration=2600}:{kind?:'success'|'error';duration?:number}={}){
 if(!host){host=document.createElement('div');host.className='toast-host';host.setAttribute('role','status');host.setAttribute('aria-live','polite');document.body.append(host);}
 const toast=document.createElement('div');toast.className=`toast toast-${kind}`;
 const mark=kind==='success'?'<path d="M5 12.5l4.2 4.2L19 7"/>':'<path d="M7 7l10 10M17 7 7 17"/>';
 toast.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true">${mark}</svg><span></span>`;
 toast.querySelector('span')!.textContent=t(text);
 host.replaceChildren(toast);
 clearTimeout(timer);timer=window.setTimeout(()=>{toast.classList.add('is-leaving');toast.addEventListener('animationend',()=>toast.remove(),{once:true});setTimeout(()=>toast.remove(),400);},duration);
}
