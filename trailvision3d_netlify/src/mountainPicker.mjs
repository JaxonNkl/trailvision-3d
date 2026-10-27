import {groupMountainFamilies} from './mountainGroups.mjs';
import {MOUNTAIN_CHOICES,mountainUrl} from './mapEntry.mjs';
const escape=value=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
// Names are translated from canonical source data, never reverse-inferred from
// translated text (several Polish grammatical forms share one German name).
export function mountainGroupLinks({search='',hash='',activeId='',translate=value=>value,variant='list'}={}){
 const link=choice=>`<a class="${variant==='cards'?'mountain-choice mountain-choice-'+choice.id:'mountain-pick-link'}" href="${escape(mountainUrl(choice.id,search,hash))}"${choice.id===activeId?' aria-current="page"':''}><span class="mountain-pick-copy"><strong>${escape(translate(choice.name))}</strong><small>${escape(translate(choice.detail))}</small></span><b aria-hidden="true">↗</b></a>`;
 return groupMountainFamilies(MOUNTAIN_CHOICES).map(group=>`<section class="mountain-pick-group" aria-labelledby="mountain-pick-${group.id}"><h3 id="mountain-pick-${group.id}">${escape(translate(group.name))}</h3><div class="mountain-pick-links">${group.mountains.map(choice=>choice.children?`<details class="mountain-family"${choice.children.some(area=>area.id===activeId)?' open':''}><summary>${escape(translate(choice.name))}<span>${escape(translate('Wybierz obszar'))}</span></summary><div class="mountain-family-areas">${choice.children.map(link).join('')}</div></details>`:link(choice)).join('')}</div></section>`).join('');
}
