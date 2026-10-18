// Compile the actual Pages entry as a web worker; this does not call providers.
import {build} from 'esbuild';
import {fileURLToPath} from 'node:url';
const result=await build({entryPoints:[fileURLToPath(new URL('../functions/api/weather.js',import.meta.url))],bundle:true,write:false,format:'esm',platform:'browser',target:'es2022'});
if(!result.outputFiles[0]?.text.includes('onRequest'))throw Error('Missing Pages handler');
console.log(`Weather Pages Function: bundled ${result.outputFiles[0].contents.length} B — OK`);
