import ts from 'typescript';
import {readFileSync} from 'node:fs';
const messages=JSON.parse(readFileSync(new URL('../src/i18n/messages.json',import.meta.url),'utf8'));
const known=value=>Object.hasOwn(messages,value.trim());
export const naturalText=value=>/[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]/.test(value)||/<[a-z][\s\S]*>/i.test(value)||/^(?:Start|Meta|Reset|Dron|Mapa|Region|Cel|Pauza|Stop|Profil|Kamera|Tempo|Plan|Trasa|BETA|Kontakt|Eksport GPX)$/.test(value)||/^[A-Z][a-z]+ [a-z]+/.test(value);
export function localizeSource(code,filename){
 const file=ts.createSourceFile(filename,code,ts.ScriptTarget.Latest,true,filename.endsWith('.ts')?ts.ScriptKind.TS:ts.ScriptKind.JS);let count=0;
 const protectedFields=new Set(['id','type','category','name','source','routingVersion','dataPath','title']);
 const transformed=ts.transform(file,[context=>{
  const f=context.factory;
  function visit(node){
   if(ts.isImportDeclaration(node)||ts.isExportDeclaration(node)||ts.isTypeNode(node))return node;
   if(ts.isPropertyAssignment(node)&&protectedFields.has(node.name.getText(file).replace(/["']/g,'')))return node;
   if(ts.isStringLiteral(node)||ts.isNoSubstitutionTemplateLiteral(node)){
    // Names used for entity identity and control flow remain canonical Polish.
    if(ts.isBinaryExpression(node.parent)&&[ts.SyntaxKind.EqualsEqualsEqualsToken,ts.SyntaxKind.ExclamationEqualsEqualsToken,ts.SyntaxKind.EqualsEqualsToken,ts.SyntaxKind.ExclamationEqualsToken].includes(node.parent.operatorToken.kind))return node;

    if(ts.isPropertyAssignment(node.parent)&&node.parent.name===node)return node;
    if(node.text.length<2)return node;
    // Lowercase ASCII tokens are program values (roles, states, storage keys),
    // even when the dictionary also contains the same word as visible copy.
    // Display text can still use explicit t() or the DOM translation observer.
    if(/^[a-z][a-z0-9_-]*$/.test(node.text))return node;
    if(messages[node.text]?.every(value=>value===node.text))return node;
    if(node.text==='pl-PL'){count++;return f.createCallExpression(f.createIdentifier('__tvLocale'),undefined,[]);}
    if(!known(node.text)&&!naturalText(node.text))return node;
    count++;return f.createCallExpression(f.createIdentifier('__tvT'),undefined,[f.createStringLiteral(node.text)]);
   }
   let visited=ts.visitEachChild(node,visit,context);
   if(ts.isTemplateExpression(node)&&node.head.text.includes('<option')){visited=f.updateTemplateExpression(visited,visited.head,visited.templateSpans.map(span=>ts.isPropertyAccessExpression(span.expression)&&span.expression.name.text==='name'?f.updateTemplateSpan(span,f.createCallExpression(f.createIdentifier('__tvT'),undefined,[span.expression]),span.literal):span));}
   // Translate display values from built-in catalogues, never user route/point names.
   if(ts.isPropertyAccessExpression(node)&&/^(?:ACTIVE_REGION|region|choice)\.(?:name|detail)$|^trip\.(?:title|description)$/.test(node.getText(file))){count++;return f.createCallExpression(f.createIdentifier('__tvT'),undefined,[visited]);}
   if(ts.isBinaryExpression(node)&&node.operatorToken.kind===ts.SyntaxKind.EqualsToken&&ts.isPropertyAccessExpression(node.left)&&node.left.name.text==='textContent'&&/^(?:text|message)$/.test(node.right.getText(file))){count++;return f.updateBinaryExpression(visited,visited.left,visited.operatorToken,f.createCallExpression(f.createIdentifier('__tvT'),undefined,[visited.right]));}

   if(ts.isTemplateExpression(node)&&(naturalText(node.head.text+node.templateSpans.map(span=>span.literal.text).join(''))||known(node.head.text+node.templateSpans.map((span,i)=>'{{'+i+'}}'+span.literal.text).join('')))){count++;return f.createTaggedTemplateExpression(f.createIdentifier('__tvTT'),undefined,visited);}
   return visited;
  }
  return root=>ts.visitNode(root,visit);
 }]);
 const output=ts.createPrinter({newLine:ts.NewLineKind.LineFeed}).printFile(transformed.transformed[0]);transformed.dispose();
 return {code:count?'import {t as __tvT,tt as __tvTT,currentLocale as __tvLocale} from "/src/i18n/runtime.mjs";\n'+output:code,count};
}
/** @returns {import("vite").Plugin} */
export function localizationPlugin(){return {name:'trailvision-source-messages',enforce:'pre',transform(code,id){if(!/\/src\/.*\.(?:ts|mjs)$/.test(id)||id.includes('/i18n/')||/regionCatalog|planningCatalog|routingWorker/.test(id))return;const result=localizeSource(code,id);return result.count?{code:result.code,map:null}:undefined;}};}
