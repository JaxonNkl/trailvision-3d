import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const root=new URL('../',import.meta.url),base=new URL('regional-sources/',root);
const index=JSON.parse(readFileSync(new URL('index.json',base)));
const hash=b=>createHash('sha256').update(b).digest('hex');
if(index.format!=='regional-sources-v2'||index.regions.length!==2||new Set(index.regions.map(r=>r.id)).size!==2)throw Error('Invalid regional sources');
for(const region of index.regions){
 if(!['tatry','bieszczady'].includes(region.id)||!Number.isSafeInteger(region.expandedBytes)||region.expandedBytes<1||region.expandedBytes>200*1024**2||!Array.isArray(region.parts)||region.parts.length<1||region.parts.length>64)throw Error('Invalid source descriptor');
 const packed=Buffer.concat(region.parts.map((part,i)=>{
  if(part.file!==region.id+'.part-'+String(i).padStart(2,'0')+'.bin'||!Number.isSafeInteger(part.bytes)||part.bytes<1||part.bytes>2*1024**2)throw Error('Invalid source part');
  const bytes=readFileSync(new URL(part.file,base));
  if(bytes.length!==part.bytes||hash(bytes)!==part.hash)throw Error('Source part hash mismatch');return bytes;
 }));
 if(packed.length!==region.bytes||hash(packed)!==region.hash)throw Error('Regional source hash mismatch');
 const unpacked=gunzipSync(packed,{maxOutputLength:region.expandedBytes});
 if(unpacked.length!==region.expandedBytes)throw Error('Incomplete regional source');
 const entries=JSON.parse(unpacked);
 if(entries.length!==region.files||new Set(entries.map(e=>e.name)).size!==entries.length)throw Error('Duplicate regional assets');
 const target=new URL('public/data/'+region.id+'/',root);mkdirSync(target,{recursive:true});
 for(const entry of entries){
  if(!/^(?:[a-z0-9-]+\.json|routing-csr-elevation-[a-f0-9]{12}\.bin\.gz)$/.test(entry.name)||!['utf8','base64'].includes(entry.encoding)||entry.bytes>=25*1024**2)throw Error('Invalid regional asset');
  const bytes=Buffer.from(entry.data,entry.encoding);
  if(bytes.length!==entry.bytes||hash(bytes)!==entry.hash)throw Error('Regional asset hash mismatch');
  const path=new URL(entry.name,target);
  if(!existsSync(path)||hash(readFileSync(path))!==entry.hash)writeFileSync(path,bytes);
 }
 for(const tool of ['build_routing_binary.mjs','build_trail_display.mjs','build_surface_display.mjs']){
  const result=spawnSync(process.execPath,[fileURLToPath(new URL(tool,import.meta.url)),region.id],{cwd:new URL('..',import.meta.url),encoding:'utf8'});
  if(result.status!==0)throw Error(result.stderr||result.stdout||'Regional build failed');
 }
 console.log('Regional sources verified:',region.id,entries.length,'assets');
}
