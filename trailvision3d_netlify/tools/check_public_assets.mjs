// Public assets are copied as-is by Vite. Keep unused models out of deployments.
import {readdirSync,readFileSync,statSync} from 'node:fs';
import {resolve,relative,sep} from 'node:path';
import assert from 'node:assert/strict';
const root=resolve(import.meta.dirname,'..');
function files(folder){return readdirSync(folder,{withFileTypes:true}).flatMap(entry=>{
 const path=resolve(folder,entry.name);return entry.isDirectory()?files(path):[path];
});}
const modelUrls=new Set(files(root+'/src').filter(path=>/\.(?:ts|mjs)$/.test(path)).flatMap(path=>
 [...readFileSync(path,'utf8').matchAll(/["'`]\/models\/([a-zA-Z0-9._-]+\.glb)["'`]/g)].map(match=>match[1])));
assert.ok(modelUrls.size,'The application must retain its referenced model assets');
const modelFolder=root+'/public/models';
assert.deepEqual(readdirSync(modelFolder).sort(),[...modelUrls].sort(),'public/models contains an unused model, or a referenced model is missing');
for(const filename of modelUrls){
 const source=readFileSync(resolve(modelFolder,filename));
 assert.equal(source.subarray(0,4).toString(),'glTF','Invalid GLB: '+filename);
 assert.deepEqual(readFileSync(resolve(root,'dist/models',filename)),source,'Published model differs from source');
}
let total=0,count=0;
for(const path of files(root+'/dist')){
 const name=relative(root+'/dist',path).split(sep).join('/'),bytes=statSync(path).size;
 assert.ok(bytes<25*1024**2,'Cloudflare Pages file limit exceeded: '+name);
 assert.ok(!/(?:^|\/)(?:node_modules|docs|\.git)(?:\/|$)|(?:^|\/)\.env(?:\.|$)|\.log$/i.test(name),'Development-only file in deployment: '+name);
 total+=bytes;count++;
}
console.log('Public assets verified:',modelUrls.size,'referenced model(s),',count,'published files,',total,'bytes');
