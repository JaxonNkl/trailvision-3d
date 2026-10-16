// Fail the build rather than publishing a new UI with an old/incomplete regional graph.
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {validateRoutingManifest} from '../src/routingManifest.mjs';
const base=new URL('../public/data/',import.meta.url),indexURL=new URL('routing.json',base);
const data=JSON.parse(readFileSync(indexURL)),region=JSON.parse(readFileSync(new URL('../src/region.json',import.meta.url)));
if(process.argv.includes('--stamp')){
 if(data.version!==region.routingVersion||JSON.stringify(data.bbox)!==JSON.stringify(region.bbox))throw Error('Rebuild the expanded regional graph first.');
 data.fileHashes={};
 for(const name of [...data.nodeFiles,...data.linkFiles])data.fileHashes[name]=createHash('sha256').update(readFileSync(new URL(name,base))).digest('hex');
 writeFileSync(indexURL,JSON.stringify(data));
}
validateRoutingManifest(data,region);
let nodes=0,links=0;
for(const name of [...data.nodeFiles,...data.linkFiles]){
 const bytes=readFileSync(new URL(name,base));
 if(bytes.length>=25*1024**2)throw Error('Data asset exceeds Pages limit: '+name);
 if(createHash('sha256').update(bytes).digest('hex')!==data.fileHashes[name])throw Error('Wrong routing data version: '+name);
 const part=JSON.parse(bytes);if(!Array.isArray(part)||!part.length)throw Error('Empty graph part: '+name);
 if(name.includes('-nodes-'))nodes+=part.length;else links+=part.length;
}
console.log('Regional data verified:',data.version,nodes,'nodes,',links,'directed links');
