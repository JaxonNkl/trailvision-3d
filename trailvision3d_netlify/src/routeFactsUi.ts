// "Na trasie": a small panel with the route's running kilometres — where the
// stops, huts, peaks and stations are along the planned line. On desktop it
// floats at the right of the map; on phones the same list sits in the plan sheet.
import {cumulativeDistances,placesAlongRoute,waypointKilometres,formatKm,pointAtDistance} from './routeFacts.mjs';
import {t,currentLocale} from './i18n/runtime.mjs';
import {rollText} from './motion.mjs';

export type FactsPlace={name:string;lat:number;lon:number;category:string;mountainHut?:boolean};
type Route={points:number[][];distance:number;legs?:{fromIndex:number;toIndex:number}[];up?:number;down?:number};

// Catalogue categories worth a line in the panel, with their short label.
const KINDS:[RegExp,string][]=[
 [/schronisk|nocleg/i,'schronisko'],[/szczyt/i,'szczyt'],[/przełęcz/i,'przełęcz'],
 [/stacja|przystan/i,'przystanek'],[/wyciąg|kolej/i,'kolej linowa'],[/wodospad/i,'wodospad'],[/punkt widokowy/i,'punkt widokowy'],
];
export const factKind=(category:string)=>KINDS.find(([pattern])=>pattern.test(category))?.[1];
const MAX_PLACES=14;

export function installRouteFacts({parent,inlineBefore,select}:{parent:HTMLElement;inlineBefore:HTMLElement;select:(point:number[],metres:number)=>void}){
 const floating=document.createElement('aside');floating.className='route-facts route-facts-floating';floating.setAttribute('aria-label','Na trasie');floating.hidden=true;
 const inline=document.createElement('section');inline.className='route-facts route-facts-inline';inline.setAttribute('aria-label','Na trasie');inline.hidden=true;
 parent.append(floating);inlineBefore.before(inline);
 let points:number[][]=[],cumulative:number[]=[],shownTotal='';
 // The floating panel covers the map: open by default only on wide screens, then keep the visitor's choice.
 let floatingOpen:boolean|null=null;
 const wide=()=>typeof matchMedia!=='function'||matchMedia('(min-width:1500px)').matches;
 const onClick=(event:Event)=>{
  const row=(event.target as Element).closest<HTMLElement>('[data-km]');if(!row||!points.length)return;
  const at=Number(row.dataset.km)*1000,point=pointAtDistance(points,at,cumulative);if(point)select(point,at);
 };
 floating.addEventListener('click',onClick);inline.addEventListener('click',onClick);
 function update(route:Route|undefined,names:string[],places:FactsPlace[]){
  if(!route?.points?.length){floating.hidden=inline.hidden=true;floating.replaceChildren();inline.replaceChildren();points=[];return;}
  points=route.points;cumulative=cumulativeDistances(points);
  const stops=waypointKilometres(route.legs||[],cumulative,names).map(stop=>({...stop,label:stop.kind==='start'?'start':stop.kind==='end'?'cel':'przystanek planu'}));
  const along=placesAlongRoute(points,places.filter(place=>factKind(place.category)&&!(place.mountainHut===false&&factKind(place.category)==='schronisko')),{cumulative})
   .filter(place=>!stops.some(stop=>stop.name===place.name))
   .slice(0,MAX_PLACES).map(place=>({name:place.name,km:place.km,kind:'place',label:factKind(place.category)!}));
  const rows=[...stops,...along].sort((a,b)=>a.km-b.km||(a.kind==='end'?1:b.kind==='end'?-1:0));
  const total=formatKm(route.distance/1000,currentLocale());
  const climb=[Number.isFinite(route.up)?`↗ ${Math.round(route.up!)} m`:'',Number.isFinite(route.down)?`↘ ${Math.round(route.down!)} m`:''].filter(Boolean).join(' · ');
  for(const panel of [floating,inline]){
   panel.innerHTML=`<details${panel===inline||(floatingOpen??wide())?' open':''}><summary><span>${t('Na trasie')}</span><strong>${total}</strong></summary>${climb?`<p class="route-facts-climb">${climb}</p>`:''}<ol class="route-facts-list"></ol><p class="route-facts-hint">${t('Przeciągnij linię trasy na mapie, aby poprowadzić ją inną drogą.')}</p></details>`;
   const totalEl=panel.querySelector<HTMLElement>('summary strong')!;totalEl.dataset.rollValue=shownTotal;rollText(totalEl,total);
   const list=panel.querySelector('ol')!;
   for(const row of rows){
    const item=document.createElement('li');item.dataset.kind=row.kind;
    const button=document.createElement('button');button.type='button';button.dataset.km=String(row.km);
    const km=document.createElement('span');km.className='route-facts-km';km.textContent=formatKm(row.km,currentLocale());
    const name=document.createElement('span');name.className='route-facts-name';name.textContent=row.name||'—';name.setAttribute('translate','no');
    const label=document.createElement('small');label.textContent=t(row.label);
    button.setAttribute('aria-label',`${row.name||''} · ${formatKm(row.km,currentLocale())} · ${t('pokaż na mapie')}`);
    button.append(km,name,label);item.append(button);list.append(item);
   }
   if(panel===floating)panel.querySelector('details')!.addEventListener('toggle',event=>{floatingOpen=(event.target as HTMLDetailsElement).open;});
   panel.hidden=false;
  }
  shownTotal=total;
 }
 return {update};
}
