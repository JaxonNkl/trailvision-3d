import {readFileSync,writeFileSync,existsSync,readdirSync,unlinkSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gzipSync,gunzipSync} from 'node:zlib';
import {encodeGraphArray} from '../src/graphEncoding.mjs';
import {validateBinaryManifest} from '../src/binaryRouting.mjs';
import {WalkingGraph} from '../src/routing.mjs';
import {GRAPH_FORMAT,GRAPH_ARRAYS} from '../src/compactGraph.mjs';
import {validateRoutingManifest} from '../src/routingManifest.mjs';
import {endianness} from 'node:os';
import {regionBuildPaths} from './region_build_paths.mjs';
if(endianness()!=='LE')throw Error('Generate the LE graph on a little-endian build host');
const paths=regionBuildPaths(),base=paths.data,index=JSON.parse(readFileSync(new URL('routing.json',base)));
validateRoutingManifest(index,JSON.parse(readFileSync(paths.config)));
const hash=b=>createHash('sha256').update(b).digest('hex'),path=new URL('routing-binary.json',base);
for(const file of [...index.nodeFiles,...index.linkFiles])if(hash(readFileSync(new URL(file,base)))!==index.fileHashes[file])throw Error('Invalid routing source: '+file);
let existing;try{existing=JSON.parse(readFileSync(path));validateBinaryManifest(existing,index);}catch{existing=undefined;}
if(existing?.format===GRAPH_FORMAT&&existing.buildVersion===3&&JSON.stringify(existing.sourceHashes)===JSON.stringify(index.fileHashes)&&Object.values(existing.arrays).every(e=>e.encoding==='derived'||existsSync(new URL(e.file,base))&&hash(gunzipSync(readFileSync(new URL(e.file,base))))===e.hash)){
 console.log('Compact routing already verified:',existing.nodeCount,'nodes,',existing.edgeCount,'directed links');
}else{
 const nodes=index.nodeFiles.flatMap(file=>JSON.parse(readFileSync(new URL(file,base)))),links=index.linkFiles.flatMap(file=>JSON.parse(readFileSync(new URL(file,base))));
 const graph=new WalkingGraph({...index,nodes,links});
 const manifest={format:GRAPH_FORMAT,endianness:'LE',buildVersion:3,version:index.version,bbox:index.bbox,sourceHashes:index.fileHashes,nodeCount:graph.nodeCount,edgeCount:graph.targets.length,mainComponent:graph.mainComponent,attribution:index.attribution,license:index.license||'ODbL-1.0',arrays:{}};
 const generated=new Set();
 for(const key of Object.keys(GRAPH_ARRAYS)){
  const {array,encoding}=encodeGraphArray(key,graph),bytes=Buffer.from(array.buffer,array.byteOffset,array.byteLength),digest=hash(bytes);
  if(bytes.length>=25*1024**2)throw Error('Routing asset exceeds hosting limit');
  if(encoding==='derived'){manifest.arrays[key]={hash:digest,bytes:bytes.length,encoding};continue;}
  const compressed=gzipSync(bytes),file=`routing-csr-${key}-${digest.slice(0,12)}.bin.gz`;
  writeFileSync(new URL(file,base),compressed);generated.add(file);manifest.arrays[key]={file,hash:digest,bytes:bytes.length,encoding,gzipBytes:compressed.length};
 }
 writeFileSync(path,JSON.stringify(manifest,null,2)+'\n');
 for(const file of readdirSync(base))if(/^routing-csr-(?:coordinates|offsets|targets|component)-[a-f0-9]{12}\.bin(?:\.gz)?$/.test(file)&&!generated.has(file))unlinkSync(new URL(file,base));
 console.log('Compact routing prepared:',manifest.nodeCount,'nodes,',manifest.edgeCount,'directed links');
}
