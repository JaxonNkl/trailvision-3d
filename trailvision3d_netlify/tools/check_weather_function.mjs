// Compile both real Pages entries without calling providers.
import {build} from 'esbuild';
import {fileURLToPath} from 'node:url';
for(const name of ['weather','trail-status']){
 const result=await build({entryPoints:[fileURLToPath(new URL('../functions/api/'+name+'.js',import.meta.url))],bundle:true,write:false,format:'esm',platform:'browser',target:'es2022'});
 if(!result.outputFiles[0]?.text.includes('onRequest'))throw Error('Missing Pages handler');
 console.log(`${name} Pages Function: bundled ${result.outputFiles[0].contents.length} B — OK`);
}
