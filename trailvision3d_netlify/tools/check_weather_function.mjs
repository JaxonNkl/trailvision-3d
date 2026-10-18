// Compile both real Pages entries without calling providers.
import {build} from 'esbuild';
import {fileURLToPath} from 'node:url';
import {readFileSync} from 'node:fs';
const routes=JSON.parse(readFileSync(new URL('../public/_routes.json',import.meta.url),'utf8'));

for(const name of ['weather','trail-status']){
 if(!routes.include.includes('/api/'+name)&&!routes.include.includes('/api/*'))throw Error('Missing Cloudflare route: '+name);
 const result=await build({entryPoints:[fileURLToPath(new URL('../functions/api/'+name+'.js',import.meta.url))],bundle:true,write:false,format:'esm',platform:'browser',target:'es2022'});
 if(!result.outputFiles[0]?.text.includes('onRequest'))throw Error('Missing Pages handler');
 console.log(`${name} Pages Function: bundled ${result.outputFiles[0].contents.length} B — OK`);
}
