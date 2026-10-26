// Offline-only, integrity-checked candidate packages. No runtime registration.
import {readFileSync,writeFileSync,readdirSync,mkdirSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {gzipSync,gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const validName=name=>/^(?:[a-z0-9-]+\.json|routing-csr-[a-z]+-[a-f0-9]{12}\.bin\.gz|NOTICE\.txt)$/.test(name);
export function readCandidate(folder){
 const index=JSON.parse(readFileSync(join(folder,'index.json')));
 if(index.format!=='region-candidate-v1'||index.runtimeReady!==false||index.file!=='sources.bin.gz'||!Number.isSafeInteger(index.expandedBytes)||index.expandedBytes<1||index.expandedBytes>64*1024**2||!Number.isSafeInteger(index.files)||index.files<1||index.files>1000)throw Error('Invalid candidate descriptor');
 const packed=readFileSync(join(folder,index.file));
 if(packed.length>=25*1024**2||packed.length!==index.bytes||hash(packed)!==index.hash)throw Error('Candidate hash mismatch');
 const expanded=gunzipSync(packed,{maxOutputLength:index.expandedBytes});
 if(expanded.length!==index.expandedBytes)throw Error('Incomplete candidate');
 const entries=JSON.parse(expanded),files=new Map();
 if(!Array.isArray(entries)||entries.length!==index.files)throw Error('Invalid candidate entries');
 for(const entry of entries){
  if(typeof entry.name!=='string'||!validName(entry.name)||files.has(entry.name)||!['utf8','base64'].includes(entry.encoding)||!Number.isSafeInteger(entry.bytes)||entry.bytes<0||entry.bytes>=25*1024**2)throw Error('Invalid candidate asset');
  const bytes=Buffer.from(entry.data,entry.encoding);
  if(bytes.length!==entry.bytes||hash(bytes)!==entry.hash)throw Error('Candidate asset hash mismatch');
  files.set(entry.name,bytes);
 }
 return {index,files};
}
export function packCandidate(data,output,region){
 if(region.status!=='preparation-only')throw Error('Only preparation candidates may be packed');
 const entries=readdirSync(data).sort().map(name=>{
  if(!validName(name))throw Error('Unexpected candidate asset: '+name);
  const bytes=readFileSync(join(data,name)),encoding=name.endsWith('.gz')?'base64':'utf8';
  return {name,encoding,data:bytes.toString(encoding),bytes:bytes.length,hash:hash(bytes)};
 });
 const expanded=Buffer.from(JSON.stringify(entries)),packed=gzipSync(expanded,{level:9,mtime:0});
 const index={format:'region-candidate-v1',regionId:region.id,runtimeReady:false,file:'sources.bin.gz',files:entries.length,bytes:packed.length,hash:hash(packed),expandedBytes:expanded.length};
 if(packed.length>=25*1024**2||expanded.length>64*1024**2)throw Error('Candidate exceeds budget');
 mkdirSync(output,{recursive:false});
 writeFileSync(join(output,index.file),packed);writeFileSync(join(output,'index.json'),JSON.stringify(index,null,2)+'\n');
 readCandidate(output);return index;
}
if(process.argv[1]&&resolve(process.argv[1])===resolve(import.meta.filename)){
 const [data,output,config]=process.argv.slice(2);
 if(!data||!output||!config)throw Error('Usage: node tools/region_candidate.mjs DATA_DIRECTORY NEW_OUTPUT REGION_CONFIG');
 console.log(packCandidate(resolve(data),resolve(output),JSON.parse(readFileSync(config))));
}
