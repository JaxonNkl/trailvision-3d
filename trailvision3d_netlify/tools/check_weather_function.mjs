// Compile both real Pages entries without calling providers.
import {build} from 'esbuild';
import {fileURLToPath} from 'node:url';
import {readFileSync} from 'node:fs';
const routes=JSON.parse(readFileSync(new URL('../public/_routes.json',import.meta.url),'utf8'));

for(const name of ['weather','trail-status','trail-restrictions','visits','kpn-weather','weather-warnings']){
 if(!routes.include.includes('/api/'+name)&&!routes.include.includes('/api/*'))throw Error('Missing Cloudflare route: '+name);
 const result=await build({entryPoints:[fileURLToPath(new URL('../functions/api/'+name+'.js',import.meta.url))],bundle:true,write:false,metafile:true,format:'esm',platform:'browser',target:'es2022'});
 if(Object.keys(result.metafile.inputs).some(path=>/src\/(?:appVersion|routing|compactGraph)\.mjs$/.test(path)))throw Error('Pages Function depends on UI or route graph modules');
 if(!result.outputFiles[0]?.text.includes('onRequest'))throw Error('Missing Pages handler');
 console.log(`${name} Pages Function: bundled ${result.outputFiles[0].contents.length} B — OK`);
}
