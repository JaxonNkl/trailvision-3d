import {t} from './i18n/runtime.mjs';

// Presentation only: move existing controls with their handlers, never copy a plan.
export function installPlannerSheet(panel:HTMLElement,show:(open:boolean)=>void){
 const shell=panel.querySelector<HTMLElement>('.planner-shell')!,scroll=shell.querySelector<HTMLElement>('.planner-scroll')!;
 const find=(selector:string)=>shell.querySelector<HTMLElement>(selector)!;
 const pane=shell.closest?.<HTMLElement>('.plan-pane');
 const scrollSurface=()=>scroll.scrollHeight>scroll.clientHeight?scroll:pane&&pane.scrollHeight>pane.clientHeight?pane:scroll;
 const mobile=matchMedia('(max-width:700px)');
 const editor=document.createElement('section');editor.className='planner-editor';editor.setAttribute('aria-label','Punkty trasy');
 const first=find('.route-fields'),last=find('.route-tools');first.before(editor);
 let node:Element|null=first;while(node){const next:Element|null=node.nextElementSibling;editor.append(node);if(node===last)break;node=next;}
 const details=document.createElement('section');details.className='planner-route-details';details.id='planner-route-details';
 const trip=find('#plan-trip');trip.before(details);details.append(trip,find('#plan-profile-mount'),find('#trip-brief-mount'));
 const options=document.createElement('details');options.className='planner-options';options.id='planner-options';
 const optionsTitle=document.createElement('summary');optionsTitle.textContent='Opcje trasy';options.append(optionsTitle);
 options.append(find('.trip-settings'),find('#plan-restrictions-mount'),find('.planner-more'));
 // Library and trip suggestions remain reachable, but no longer precede start/destination.
 const extras=document.createElement('section');extras.className='planner-extras';extras.id='planner-extras';
 extras.append(find('#my-routes-mount'),find('#trip-assistant-toggle'),find('#trip-assistant-mount'));
 scroll.append(details,options,extras);
 const heading=document.createElement('div');heading.className='planner-sheet-heading';
 const name=document.createElement('strong');name.id='planner-sheet-route';name.setAttribute('translate','no');heading.append(name);
 const nav=document.createElement('nav');nav.className='planner-sheet-nav';nav.setAttribute('aria-label','Widok planu');
 const buttons:Record<string,HTMLButtonElement>={};
 for(const [id,label] of [['edit','Edytuj trasę'],['summary','Podsumowanie'],['details','Szczegóły trasy']]){
  const button=document.createElement('button');button.type='button';button.dataset.planView=id;button.textContent=label;
  button.onclick=()=>view(id,true);buttons[id]=button;nav.append(button);
 }
 shell.querySelector('.planner-body')!.prepend(heading,nav);
 const actions=document.createElement('div');actions.className='planner-detail-actions';actions.append(find('#plan-save'),find('#plan-share'),find('#plan-export'));details.prepend(actions);
 let current='edit',ready=false,revision=-1,pendingRevision:number|undefined;
 const scrollPositions:Record<string,number>={edit:0,summary:0,details:0};
 function view(next:string,focus=false){
  const previous=current;
  if(previous!==next)scrollPositions[previous]=scrollSurface().scrollTop||0;
  current=next==='summary'&&!ready?'edit':next;shell.dataset.planView=current;
  shell.dataset.routeReady=String(ready);
  panel.dataset.planSheet=current;panel.classList.toggle('plan-sheet-summary',mobile.matches&&current==='summary'&&document.body.dataset.mode==='plan');
  for(const [key,button] of Object.entries(buttons)){button.setAttribute('aria-pressed',String(key===current));button.hidden=key==='summary'&&!ready;}
  buttons.details.disabled=!ready;
  const peek=document.getElementById('sheet-peek-title');
  if(peek){
   if(ready&&document.body.dataset.mode==='plan')peek.setAttribute('translate','no');else peek.removeAttribute('translate');
   if(document.body.dataset.mode==='plan')peek.textContent=ready?(name.textContent||t('Podsumowanie')):t('Zaplanuj trasę');
  }
  if(focus){
   if(pendingRevision!==undefined&&ready){revision=pendingRevision;pendingRevision=undefined;}
   if(current==='edit'){const library=extras.querySelector<HTMLDetailsElement>('.saved-routes');if(library)library.open=false;options.open=false;}
   show(true);
   if(previous!==current)scrollSurface().scrollTop=scrollPositions[current]||0;
  }
  document.dispatchEvent(new Event('atlas:plan-layout'));
 }
 function editing(){return editor.contains(document.activeElement)||options.contains(document.activeElement)||extras.contains(document.activeElement);}
 function settle(){
  if(pendingRevision===undefined||!ready||editing()||document.body.dataset.mode!=='plan')return;
  const minimized=panel.classList.contains('sheet-peek')||panel.classList.contains('collapsed');
  revision=pendingRevision;pendingRevision=undefined;view('summary');if(!minimized)show(true);
 }
 function update(event:Event){
  const state=(event as CustomEvent).detail;if(!state)return;
  ready=state.ready;
  shell.dataset.routeReady=String(ready);
  name.textContent=state.summary??find('#trip-endpoints').textContent;
  name.title=find('#trip-endpoints').textContent||'';
  buttons.details.disabled=!ready;
  buttons.summary.hidden=!ready;
  if(ready&&state.revision!==revision){pendingRevision=state.revision;settle();}
  if(!ready&&current!=='edit')view('edit');
 }
 document.addEventListener('atlas:plan-state',update);
 shell.addEventListener('focusout',()=>queueMicrotask(settle));
 extras.addEventListener('toggle',event=>{
  const target=event.target as HTMLDetailsElement;
  if(target.matches('.saved-routes')&&target.open&&mobile.matches){if(ready)view('details');show(true);}
 },true);
 // Save must reveal the existing name form before its focus/scroll handler runs.
 find('#plan-save').addEventListener('click',()=>{view('details');show(true);},true);
 options.addEventListener('toggle',()=>{if(options.open){const library=extras.querySelector<HTMLDetailsElement>('.saved-routes');if(library)library.open=false;}});
 document.addEventListener('atlas:plan-edit',()=>view('edit'));
 document.addEventListener('atlas:plan-mode',()=>{view(current);settle();});
 mobile.addEventListener('change',()=>view(current));
 document.addEventListener('trailvision:language',()=>{optionsTitle.textContent=t('Opcje trasy');});
 view('edit');
 return {options,extras,view};
}
