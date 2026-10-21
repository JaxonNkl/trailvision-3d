import {readFileSync,readdirSync} from 'node:fs';
import ts from 'typescript';
import {naturalText} from './localize_source.mjs';
import {normalizedMessage} from '../src/i18n/core.mjs';
const root=new URL('../',import.meta.url),messages=new Set();
function collect(value){
 const add=text=>{text=text.trim();if(naturalText(text)&&!/^\{\{\d+\}\}$/.test(text)&&!text.includes('\n')&&!text.includes('://'))messages.add(normalizedMessage(text).key);};
 if(/<[a-z!/]/i.test(value)){
  const source=value.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi,'');
  for(const part of source.split(/(<[^>]*>)/g))if(!part.startsWith('<'))add(part);else for(const match of part.matchAll(/\b(?:aria-label|title|placeholder|alt|label)=("[^"]*"|'[^']*')/g))add(match[1].slice(1,-1));
 }else add(value);
}
function scan(folder){for(const entry of readdirSync(folder,{withFileTypes:true})){const url=new URL(entry.name+(entry.isDirectory()?'/':''),folder);if(entry.isDirectory()){if(entry.name!=='i18n')scan(url);continue;}if(!/\.(?:ts|mjs)$/.test(entry.name))continue;
 const code=readFileSync(url,'utf8'),source=ts.createSourceFile(url.pathname,code,ts.ScriptTarget.Latest,true);
 function visit(node){if(ts.isStringLiteral(node)||ts.isNoSubstitutionTemplateLiteral(node))collect(node.text);if(ts.isTemplateExpression(node))collect(node.head.text+node.templateSpans.map((span,i)=>'{{'+i+'}}'+span.literal.text).join(''));ts.forEachChild(node,visit);}visit(source);
}}
scan(new URL('src/',root));scan(new URL('site/',root));
// Candidate list for review; this never overwrites the hand-reviewed dictionary.
process.stdout.write(JSON.stringify([...messages].sort(),null,2)+'\n');
