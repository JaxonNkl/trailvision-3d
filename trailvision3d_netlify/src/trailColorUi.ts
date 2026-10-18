const COLORS=[['red','Czerwony','#e53935'],['blue','Niebieski','#1976d2'],['green','Zielony','#27994a'],['yellow','Żółty','#f4d03f'],['black','Czarny','#222222']];
export function installTrailColorUi(master:HTMLInputElement){
 const field=document.createElement('fieldset');field.className='trail-color-filter';
 field.innerHTML='<legend>Widoczne kolory szlaków</legend><div class="trail-color-options"></div><div class="trail-color-actions"><button type="button" data-all>Wszystkie</button><button type="button" data-none>Żaden</button></div><small>Filtr widoczności — planowanie korzysta ze wszystkich szlaków.</small>';
 for(const [key,name,color] of COLORS){
  const label=document.createElement('label');label.className='trail-color-choice';
  const input=document.createElement('input');input.type='checkbox';input.id='trail-color-'+key;input.dataset.trailColor=key;input.checked=true;
  const dot=document.createElement('span');dot.className='trail-color-dot';dot.style.background=color;dot.setAttribute('aria-hidden','true');
  label.append(input,dot,document.createTextNode(name));field.querySelector('.trail-color-options')!.append(label);
 }
 const change=()=>document.dispatchEvent(new Event('trail-colors-change'));
 field.addEventListener('change',change);
 for(const [selector,value] of [['[data-all]',true],['[data-none]',false]] as const){
  field.querySelector<HTMLButtonElement>(selector)!.onclick=()=>{field.querySelectorAll<HTMLInputElement>('input').forEach(input=>input.checked=value);change();};
 }
 master.closest('label')!.after(field);
 const sync=()=>field.hidden=!master.checked;master.addEventListener('change',sync);sync();
}
