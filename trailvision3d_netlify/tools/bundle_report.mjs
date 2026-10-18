import {readFileSync,writeFileSync,statSync,readdirSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {fileURLToPath} from 'node:url';
const base=fileURLToPath(new URL('../dist/',import.meta.url));
const manifest=JSON.parse(readFileSync(base+'.vite/manifest.json','utf8'));
function closure(key,seen=new Set()){
 if(seen.has(key))return seen;const item=manifest[key];if(!item)throw Error('Missing manifest entry: '+key);seen.add(key);
 for(const dependency of item.imports||[])closure(dependency,seen);return seen;
}
const measure=file=>{const bytes=readFileSync(base+file);return {file,bytes:bytes.length,gzipBytes:gzipSync(bytes).length};};
const files=keys=>[...new Set([...keys].map(key=>manifest[key].file))].map(measure);
const sum=items=>({files:items.map(item=>item.file),bytes:items.reduce((n,i)=>n+i.bytes,0),gzipBytes:items.reduce((n,i)=>n+i.gzipBytes,0)});
const shell=closure('mapa/index.html'),appKey=(manifest['mapa/index.html'].dynamicImports||[]).find(key=>manifest[key]?.name==='main');
if(!appKey)throw Error('Main application must remain a deferred module');
const map=new Set([...shell,...closure(appKey)]);
for(const key of map)if(/src\/(?:trailRenderer|performancePanel)\.ts$/.test(key))throw Error('Optional UI must not be a static map dependency: '+key);
if(sum(files(shell)).bytes>32000)throw Error('Startup shell exceeds the 32 kB JavaScript budget');
const chunks=readdirSync(base+'assets').filter(n=>n.endsWith('.js')&&statSync(base+'assets/'+n).isFile()).map(n=>measure('assets/'+n)).sort((a,b)=>b.bytes-a.bytes);
const report={description:'Raw and per-file gzip sizes; not a timing, FPS or memory benchmark. Shell excludes deferred 3D app; map includes its static dependencies, not runtime workers/assets.',shell:sum(files(shell)),map:sum(files(map)),largestChunk:chunks[0],chunks};
writeFileSync(base+'bundle-report.json',JSON.stringify(report,null,2)+'\n');
console.log('Bundle report: shell',report.shell.bytes,'B; map JS',report.map.bytes,'B; largest',report.largestChunk.file,report.largestChunk.bytes,'B');
