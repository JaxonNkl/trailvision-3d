import {GRAPH_FORMAT,GRAPH_ARRAYS,validateCompactGraph} from './compactGraph.mjs';
import {decodeGraphArray,encodedArrayBytes} from './graphEncoding.mjs';
import {metres} from './geoDistance.mjs';

export function validateBinaryManifest(manifest,index){
 const fail=()=>{throw Error('Sieć tras jest niezgodna z obszarem aplikacji. Odśwież stronę.');};
 if(manifest.format!==GRAPH_FORMAT||manifest.endianness!=='LE'||new Uint8Array(new Uint16Array([1]).buffer)[0]!==1||manifest.version!==index.version||JSON.stringify(manifest.bbox)!==JSON.stringify(index.bbox)||!manifest.sourceHashes||Object.keys(manifest.sourceHashes).length!==Object.keys(index.fileHashes||{}).length||Object.entries(index.fileHashes||{}).some(([key,hash])=>manifest.sourceHashes[key]!==hash))fail();
 if(!Number.isInteger(manifest.nodeCount)||manifest.nodeCount<0||!Number.isInteger(manifest.edgeCount)||manifest.edgeCount<0)fail();
 for(const key of Object.keys(GRAPH_ARRAYS)){
  const entry=manifest.arrays?.[key];
  const size=entry&&encodedArrayBytes(key,entry.encoding,manifest.nodeCount,manifest.edgeCount);
  if(!entry||size<0||!/^[a-f0-9]{64}$/.test(entry.hash)||entry.bytes!==size||entry.bytes>=25*1024**2)fail();
  if(key==='lengths'){if(entry.file!==undefined)fail();}
  else if(!new RegExp(`^routing-csr-${key}-[a-f0-9]{12}\\.bin\\.gz$`).test(entry.file))fail();
 }
 return manifest;
}
export async function sha256(bytes){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('');}

// Some CDNs compress the .gz asset again for HTTP delivery. Fetch removes the
// transport layer but can leave the original gzip file. Limit expansion to the
// bundle-bound size and verify the decoded hash before caching or using it.
export async function decodeResponse(bytes,expectedBytes){
 const prefix=new Uint8Array(bytes,0,Math.min(2,bytes.byteLength));
 if(prefix[0]!==31||prefix[1]!==139)return bytes;
 const reader=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();
 const chunks=[];let size=0;
 try{
  while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;
   if(size>expectedBytes)throw Error('Dane tras przekraczają oczekiwany rozmiar.');chunks.push(value);
  }
 }finally{await reader.cancel().catch(()=>{});}
 const decoded=new Uint8Array(size);let offset=0;for(const chunk of chunks){decoded.set(chunk,offset);offset+=chunk.byteLength;}
 return decoded.buffer;
}

// File hashes are bound to the bundle. Cache hits avoid JSON parsing, but are
// still checked against the expected source version and content hash.
export async function loadBinaryRouting(read,manifest,index,cache){
 validateBinaryManifest(manifest,index);
 const data={format:GRAPH_FORMAT,version:manifest.version,bbox:manifest.bbox,mainComponent:manifest.mainComponent};
 const valid=async(bytes,entry)=>bytes instanceof ArrayBuffer&&bytes.byteLength===entry.bytes&&await sha256(bytes)===entry.hash;
 const load=async(key,readBytes)=>{
  const entry=manifest.arrays[key];let bytes;
  try{bytes=await cache?.get(entry.hash);}catch{}
  if(!await valid(bytes,entry)){
   try{await cache?.delete(entry.hash);}catch{}
   bytes=await readBytes();
   if(!await valid(bytes,entry))bytes=await decodeResponse(bytes,entry.bytes);
   if(!await valid(bytes,entry))throw Error('Dane tras są niekompletne lub nieaktualne. Odśwież stronę lub zgłoś problem.');
   try{await cache?.put(entry.hash,bytes);}catch{}
  }
  data[key]=decodeGraphArray(key,bytes,entry.encoding,manifest.nodeCount);
 };
 await Promise.all(Object.keys(GRAPH_ARRAYS).filter(key=>key!=='lengths').map(key=>load(key,()=>read(manifest.arrays[key].file))));
 const lengthEntry=manifest.arrays.lengths;
 let cachedLengths;try{cachedLengths=await cache?.get(lengthEntry.hash);}catch{}
 let lengthBytes=cachedLengths?.bytes;
 const cachedValid=lengthBytes instanceof ArrayBuffer&&lengthBytes.byteLength===lengthEntry.bytes&&await sha256(lengthBytes)===cachedLengths.checksum;
 if(!cachedValid){
  const lengths=new Float64Array(manifest.edgeCount);
  for(let a=0;a<manifest.nodeCount;a++){
   const point=[data.coordinates[a*2],data.coordinates[a*2+1]];
   for(let i=data.offsets[a];i<data.offsets[a+1];i++){
    const b=data.targets[i];lengths[i]=metres(point,[data.coordinates[b*2],data.coordinates[b*2+1]]);
   }
  }
  lengthBytes=lengths.buffer;
  // Math.sin/cos may differ by an ULP between JS engines. The source files
  // have authoritative hashes; locally derived weights have their own local
  // checksum, rather than requiring bit-identical Node/Safari arithmetic.
  try{await cache?.put(lengthEntry.hash,{bytes:lengthBytes,checksum:await sha256(lengthBytes)});}catch{}
 }
 data.lengths=new Float64Array(lengthBytes);
 validateCompactGraph(data);
 try{await cache?.prune(new Set(Object.values(manifest.arrays).map(e=>e.hash)));}catch{}
 return data;
}
