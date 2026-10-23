import {createTranslator,LANGUAGES,localeTag} from './core.mjs';
const PREFERENCE='trailvision-language-v1';
let language='pl',messages={},translator=createTranslator(),loading;
export function languageFromUrl(url,preference='pl'){
 const value=url.searchParams.get('lang');
 if(value!==null)return LANGUAGES.includes(value)?value:'pl';
 const prefix=url.pathname.split('/')[1];
 return LANGUAGES.includes(prefix)?prefix:LANGUAGES.includes(preference)?preference:'pl';
}
export const currentLanguage=()=>language;
export const currentLocale=()=>localeTag(language);
export const t=value=>/<[a-z!/]/i.test(String(value))?translator.html(value):translator.text(value);
export const tt=(strings,...values)=>translator.tag(strings,...values);
async function dictionary(){if(!loading)loading=import('./messages.json').then(module=>{messages=module.default;}).catch(error=>{loading=undefined;throw error;});await loading;}
export async function initializeLanguage(){
 let saved='pl';try{saved=localStorage.getItem(PREFERENCE)||'pl';}catch{}
 language=languageFromUrl(new URL(location.href),saved);
 if(language!=='pl')try{await dictionary();}catch{language='pl';}
 translator=createTranslator(messages,language);document.documentElement.lang=language;
 try{localStorage.setItem(PREFERENCE,language);}catch{}
 updateLinks();observeDynamicContent();
}
const protectedNodes='script,style,code,textarea,[translate="no"],.cesium-viewer,.saved-route-name,#poi-name,#object-results,#trip-endpoints,.waypoint-name';
function translateTextNode(node){
 const parent=node.parentElement;if(!parent||parent.closest(protectedNodes))return;
 const source=translator.canonical(node.nodeValue),next=translator.text(source);
 if(next!==node.nodeValue)node.nodeValue=next;
}
function translateElement(element){
 if(element.matches('.waypoint-name')){
  const match=element.textContent.match(/^(Start|Cel|Przez|Destination|Ziel|Via|Über): (.*)$/s);
  if(match){const label=translator.text(translator.canonical(match[1]));if(label!==match[1])element.textContent=label+': '+match[2];}
 }
 if(element.closest(protectedNodes))return;
 for(const name of ['title','aria-label','placeholder','alt'])if(element.hasAttribute(name)){
  const source=translator.canonical(element.getAttribute(name)),next=translator.text(source);
  if(next!==element.getAttribute(name))element.setAttribute(name,next);
 }
}
function translateSubtree(root){
 if(root.nodeType===Node.TEXT_NODE){translateTextNode(root);return;}
 if(root.nodeType!==Node.ELEMENT_NODE)return;
 if(root.closest(protectedNodes))return;
 translateElement(root);
 const walker=document.createTreeWalker(root,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT);
 while(walker.nextNode()){
  const node=walker.currentNode;
  if(node.nodeType===Node.TEXT_NODE)translateTextNode(node);
  else translateElement(node);
 }
}
function observeDynamicContent(){
 const observer=new MutationObserver(records=>{
  for(const record of records){
   if(record.type==='characterData')translateTextNode(record.target);
   else if(record.type==='attributes')translateElement(record.target);
   else for(const node of record.addedNodes)translateSubtree(node);
  }
 });
 observer.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['title','aria-label','placeholder','alt']});
 translateSubtree(document.body);
}
function translateCurrentDom(previous){
 // Only the authored role prefix changes; the point name remains byte-for-byte.
 for(const button of document.querySelectorAll('.waypoint-name')){
  const match=button.textContent.match(/^(Start|Cel|Przez|Destination|Ziel|Via|Über): (.*)$/s);
  if(match)button.textContent=translator.text(previous.canonical(match[1]))+': '+match[2];
  for(const name of ['title','aria-label'])if(button.hasAttribute(name))button.setAttribute(name,translator.text(previous.canonical(button.getAttribute(name))));
 }
 const filename=document.querySelector('#gpx-filename');
 if(filename?.hasAttribute('translate')&&filename.textContent.includes(' · '))filename.textContent=translator.text(previous.canonical(filename.textContent));

 const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT),nodes=[];
 while(walker.nextNode())nodes.push(walker.currentNode);
 for(const node of nodes){if(node.parentElement?.closest(protectedNodes))continue;const source=previous.canonical(node.nodeValue);const next=translator.text(source);if(next!==node.nodeValue)node.nodeValue=next;}
 for(const element of document.querySelectorAll('[title],[aria-label],[placeholder],option')){
  if(element.closest(protectedNodes))continue;
  for(const name of ['title','aria-label','placeholder'])if(element.hasAttribute(name))element.setAttribute(name,translator.text(previous.canonical(element.getAttribute(name))));
 }
}
function updateLinks(){
 const manifest=document.querySelector('link[rel="manifest"]');if(manifest)manifest.setAttribute('href',language==='pl'?'/manifest.webmanifest':'/manifest-'+language+'.webmanifest');
 for(const anchor of document.querySelectorAll('a[href^="/"]')){
  const url=new URL(anchor.getAttribute('href'),location.origin);
  if(url.pathname==='/mapa/')url.searchParams.set('lang',language);
  else if(url.pathname==='/'||/^\/(?:en|de)\/$/.test(url.pathname))url.pathname=language==='pl'?'/':'/'+language+'/';
  else continue;
  anchor.setAttribute('href',url.pathname+url.search+url.hash);
 }
}
export async function changeLanguage(next){
 if(!LANGUAGES.includes(next)||next===language)return;
 await dictionary();const previous=createTranslator(messages,language);
 language=next;translator=createTranslator(messages,language);
 try{localStorage.setItem(PREFERENCE,language);}catch{}
 const url=new URL(location.href);url.searchParams.set('lang',language);history.replaceState(history.state,'',url);
 document.documentElement.lang=language;
 translateCurrentDom(previous);updateLinks();
 document.querySelectorAll('[data-language-switch]').forEach(select=>{select.value=language;});
 document.dispatchEvent(new CustomEvent('trailvision:language',{detail:language}));
}
export function languageControl(parent){
 const label=document.createElement('label');label.className='language-control';label.setAttribute('translate','no');
 const caption=document.createElement('span');caption.className='sr-only';caption.textContent='Język / Language / Sprache';
 const select=document.createElement('select');select.dataset.languageSwitch='';select.setAttribute('aria-label','Język / Language / Sprache');
 for(const [value,name] of [['pl','PL · Polski'],['en','EN · English'],['de','DE · Deutsch']]){const option=document.createElement('option');option.value=value;option.textContent=value.toUpperCase();option.setAttribute('aria-label',name);option.lang=value;select.append(option);}
 select.value=language;select.onchange=()=>{select.disabled=true;void changeLanguage(select.value).catch(()=>{select.value=language;}).finally(()=>{select.disabled=false;});};
 label.append(caption,select);parent.append(label);updateLinks();return label;
}
