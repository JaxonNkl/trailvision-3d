import {readFileSync} from 'node:fs';
import {JOURNEY_MESSAGES} from './journey.mjs';
import {createTranslator,localeTag} from '../src/i18n/core.mjs';
const messages={...JSON.parse(readFileSync(new URL('../src/i18n/messages.json',import.meta.url),'utf8')),...JOURNEY_MESSAGES};
const ORIGIN='https://trailvision.pl';
const quote=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const decode=value=>value.replace(/&(amp|quot|#39|lt|gt);/g,(_,name)=>({amp:'&',quot:'"','#39':"'",lt:'<',gt:'>'}[name]));
export const languagePath=(path,language)=>language==='pl'?path:'/'+language+path;
export function localizedPage(html,path,language='pl'){
 const index=language==='de'?1:0,translator=createTranslator(messages,language,{translateSlots:true});
 const keys=Object.keys(messages).filter(key=>!key.includes('{{')).sort((a,b)=>b.length-a.length);
 const expression=new RegExp('(?<![\\p{L}])(?:'+keys.map(key=>key.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')(?![\\p{L}])','gu');
 // A template can translate its surrounding sentence while leaving an authored
 // catalogue description in a slot. Finish those known phrases too, once only.
 const text=value=>{if(language==='pl')return value;const source=decode(value),translated=translator.text(source);return quote(Object.hasOwn(messages,source.trim())?translated:translated.replace(expression,key=>messages[key][index]));};
 const href=value=>{
  if(value.startsWith('#'))return value;
  const url=new URL(decode(value),ORIGIN);
  if(url.origin!==ORIGIN)return value;
  if(url.pathname==='/mapa/'){if(language!=='pl')url.searchParams.set('lang',language);return quote(url.pathname+url.search+url.hash);}
  if(url.pathname==='/'||/^\/(?:trasy|karkonosze|izery|rudawy-janowickie|gory-sowie|gory-stolowe|masyw-snieznika|tatry|beskid-slaski|beskid-zywiecki|bieszczady|swiss-alps|swiss-oberland|swiss-engadin|poradnik|o-projekcie)\//.test(url.pathname))return quote(languagePath(url.pathname,language)+url.search+url.hash);
  return value;
 };
 let result=html.replace(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g,(_,source)=>{
  function visit(value,key=''){
   if(Array.isArray(value))return value.map(item=>visit(item,key));
   if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,visit(v,k)]));
   if(typeof value!=='string')return value;
   if(key==='inLanguage')return localeTag(language);
   if(['name','description'].includes(key))return decode(text(value));
   if(['url','@id','item'].includes(key)&&value.startsWith(ORIGIN)){const url=new URL(value);return ORIGIN+decode(href(url.pathname))+url.hash;}
   return value;
  }
  return '<script type="application/ld+json">'+JSON.stringify(visit(JSON.parse(source))).replace(/</g,'\\u003c')+'</script>';
 });
 const scripts=[];result=result.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/g,block=>'\u0001'+(scripts.push(block)-1)+'\u0001');
 result=result.split(/(<[^>]*>)/g).map(part=>{
  if(!part.startsWith('<'))return part.includes('\u0001')?part:text(part);
  let tag=part.replace(/\b(aria-label|title|placeholder|alt)="([^"]*)"/g,(_,name,value)=>name+'="'+text(value)+'"');
  if(tag.startsWith('<meta')&&!/property="(?:og:url|og:image|og:locale|og:type|og:site_name|og:image:width|og:image:height)"/.test(tag)&&/name="description"|property="og:(?:title|description|image:alt)"/.test(tag))tag=tag.replace(/content="([^"]*)"/,(_,v)=>'content="'+text(v)+'"');
  if(tag.startsWith('<a '))tag=tag.replace(/href="([^"]*)"/,(_,v)=>'href="'+href(v)+'"');
  return tag;
 }).join('').replace(/\u0001(\d+)\u0001/g,(_,id)=>scripts[id]);
 result=result.replace('<html lang="pl">','<html lang="'+language+'">').replace('content="pl_PL"','content="'+localeTag(language).replace('-','_')+'"');
 result=result.replace(/(<link rel="canonical" href=")[^"]+/, '$1'+ORIGIN+languagePath(path,language));
 result=result.replace(/(<meta property="og:url" content=")[^"]+/, '$1'+ORIGIN+languagePath(path,language));
 const alternates=path==='/404.html'?'':['pl','en','de'].map(lang=>'<link rel="alternate" hreflang="'+lang+'" href="'+ORIGIN+languagePath(path,lang)+'">').join('')+'<link rel="alternate" hreflang="x-default" href="'+ORIGIN+path+'">';
 const control='<nav class="language-nav" translate="no" aria-label="Język / Language / Sprache">'+[['pl','Polski'],['en','English'],['de','Deutsch']].map(([lang,name])=>'<a data-language="'+lang+'" href="'+languagePath(path==='/404.html'?'/':path,lang)+'" lang="'+lang+'" hreflang="'+lang+'" aria-label="'+name+'"'+(lang===language?' aria-current="true"':'')+'>'+lang.toUpperCase()+'</a>').join('')+'</nav>';
 if(language!=='pl')result=result.replace('href="/manifest.webmanifest"','href="/manifest-'+language+'.webmanifest"');
 result=result.replace('</head>',alternates+'<script src="/language-switch.js" defer></script></head>').replace('</header>',control+'</header>');
 return result;
}
