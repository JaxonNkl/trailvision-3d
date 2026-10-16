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
// The display catalogue is versioned separately from the precise route network.
const display=JSON.parse(readFileSync(new URL('trail-display.json',base)));
if(createHash('sha256').update(readFileSync(new URL('trails.json',base))).digest('hex')!==display.sourceHash)throw Error('Rebuild trail display data after changing source trails.');
if(JSON.stringify(display.bbox)!==JSON.stringify(region.bbox))throw Error('Wrong trail display region.');
for(const [level,entry] of Object.entries(display.levels)){
 if(!/^trail-display-(detail|region|overview)-[a-f0-9]{12}\.json$/.test(entry.file))throw Error('Invalid display data filename.');
 const bytes=readFileSync(new URL(entry.file,base));
 if(createHash('sha256').update(bytes).digest('hex')!==entry.hash)throw Error('Wrong trail display data: '+entry.file);
 const catalogue=JSON.parse(bytes);
 if(catalogue.level!==level||catalogue.lines.reduce((sum,line)=>sum+line.points.length,0)!==entry.vertices)throw Error('Invalid trail display metadata.');
 if(level==='overview'&&entry.vertices>12000)throw Error('Trail overview exceeds display budget.');
}
const vp=display.viewpoints;
if(!/^trail-viewpoints-[a-f0-9]{12}\.json$/.test(vp.file)||createHash('sha256').update(readFileSync(new URL(vp.file,base))).digest('hex')!==vp.hash)throw Error('Invalid viewpoint catalogue.');
console.log('Trail display verified:',display.sourceVertices,'source vertices →',display.levels.overview.vertices,'overview vertices');
