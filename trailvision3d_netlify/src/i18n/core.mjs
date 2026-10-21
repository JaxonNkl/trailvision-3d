export const LANGUAGES=['pl','en','de'];
export const localeTag=(language='pl')=>({pl:'pl-PL',en:'en-GB',de:'de-DE'}[language]||'pl-PL');
export function normalizedMessage(text){
 const slots=[];
 const key=text.replace(/\{\{(\d+)\}\}/g,(_,id)=>{let index=slots.indexOf(id);if(index<0){index=slots.length;slots.push(id);}return '{{'+index+'}}';});
 return {key,restore:value=>value.replace(/\{\{(\d+)\}\}/g,(all,id)=>slots[id]===undefined?all:'{{'+slots[id]+'}}')};
}
const escapeRegex=value=>value.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
export function createTranslator(messages={},language='pl',options={translateSlots:false}){
 const reverse=new Map(),patterns=[];
 for(const [key,pair]of Object.entries(messages)){
  for(const value of pair)if(value&&!reverse.has(value))reverse.set(value,key);
  if(key.includes('{{')){const ids=[];const expression=key.split(/(\{\{\d+\}\})/g).map(part=>{const match=part.match(/^\{\{(\d+)\}\}$/);if(!match)return escapeRegex(part);ids.push(match[1]);return '([\\s\\S]*?)';}).join('');patterns.push({key,ids,regex:new RegExp('^'+expression+'$')});}
 }
 const index=language==='de'?1:0;
 const reversePatterns=[];
 for(const [key,pair]of Object.entries(messages))if(key.includes('{{'))for(const translated of pair){
  const ids=[];const expression=translated.split(/(\{\{\d+\}\})/g).map(part=>{const m=part.match(/^\{\{(\d+)\}\}$/);if(!m)return escapeRegex(part);ids.push(m[1]);return '([\\s\\S]*?)';}).join('');
  reversePatterns.push({key,ids,regex:new RegExp('^'+expression+'$')});
 }
 function canonical(value){
  const raw=String(value??''),source=raw.trim(),direct=reverse.get(source);if(direct)return raw.replace(source,()=>direct);
  for(const pattern of reversePatterns){const match=source.match(pattern.regex);if(match)return raw.replace(source,()=>pattern.key.replace(/\{\{(\d+)\}\}/g,(all,id)=>{const i=pattern.ids.indexOf(id);return i<0?all:match[i+1];}));}
  return raw;
 }
 function text(value){
  const raw=String(value??'');if(language==='pl')return raw;
  const leading=raw.match(/^\s*/)[0],trailing=raw.match(/\s*$/)[0],source=raw.trim();if(!source)return raw;
  const normalized=normalizedMessage(source),key=messages[normalized.key]?normalized.key:reverse.get(source);
  if(key&&messages[key]?.[index])return leading+normalized.restore(messages[key][index])+trailing;
  for(const pattern of patterns){const match=source.match(pattern.regex);if(match&&messages[pattern.key]?.[index])return leading+messages[pattern.key][index].replace(/\{\{(\d+)\}\}/g,(all,id)=>{const position=pattern.ids.indexOf(id);return position<0?all:options.translateSlots?text(match[position+1]):match[position+1];})+trailing;}
  return raw;
 }
 function html(value){
  // Translate authored literal markup before interpolating user values. Script
  // and style contents, IDs, URLs, values and data attributes are never messages.
  const protectedBlocks=[];
  let source=String(value).replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi,block=>'\u0001'+(protectedBlocks.push(block)-1)+'\u0001');
  source=source.split(/(<[^>]*>)/g).map(part=>part.startsWith('<')?part.replace(/\b(aria-label|title|placeholder|alt|label)=("[^"]*"|'[^']*')/g,(_,name,quoted)=>name+'='+quoted[0]+text(quoted.slice(1,-1)).replaceAll(quoted[0],quoted[0]==='"'?'&quot;':'&#39;')+quoted[0]):text(part)).join('');
  return source.replace(/\u0001(\d+)\u0001/g,(_,id)=>protectedBlocks[id]);
 }
 return {text,html,canonical,tag(strings,...values){const key=strings.reduce((out,part,i)=>out+(i?'{{'+(i-1)+'}}':'')+part,'');return (/<[a-z!/]/i.test(key)?html(key):text(key)).replace(/\{\{(\d+)\}\}/g,(all,id)=>id<values.length?String(values[id]):all);}};
}
