// Offline-generated, hash-verified data packs; no network or credentials at build.
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
const root=resolve(import.meta.dirname,'..'),folder=resolve(root,'pilot-sources/hd-v2');
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
export function parsePilotPack(bytes,expected){
 if(bytes.length!==expected.bytes||sha(bytes)!==expected.sha256)throw Error('Pilot pack checksum mismatch');
 const raw=gunzipSync(bytes,{maxOutputLength:16*1024**2});
 if(raw.length!==expected.unpackedBytes||raw.subarray(0,4).toString()!=='TVP2')throw Error('Invalid pilot pack');
 const headerLength=raw.readUInt32LE(4);if(headerLength>200000||8+headerLength>raw.length)throw Error('Invalid pack header');
 const files=JSON.parse(raw.subarray(8,8+headerLength).toString());
 if(JSON.stringify(files)!==JSON.stringify(expected.files))throw Error('Unexpected files in pack');
 let offset=8+headerLength;const unpacked=[];
 for(const entry of files){
  if(!/^pilot-data-v2\/(?:manifest\.json|kotly\/(?:height-dm\.bin|ortho\/[0-3]\/[0-7]\/[0-7]\.webp))$/.test(entry.path)||!Number.isSafeInteger(entry.bytes)||entry.bytes<=0)throw Error('Unsafe pilot output path or size');
  const data=raw.subarray(offset,offset+entry.bytes);offset+=entry.bytes;
  if(data.length!==entry.bytes||sha(data)!==entry.sha256)throw Error('Pilot data checksum mismatch');
  unpacked.push({path:entry.path,data,sha256:entry.sha256});
 }
 if(offset!==raw.length)throw Error('Unexpected trailing pack data');
 return unpacked;
}
export function unpackPilot(){
 const index=JSON.parse(readFileSync(resolve(folder,'index.json'),'utf8'));
 if(index.version!==2||!Array.isArray(index.packs)||index.packs.length>32)throw Error('Invalid pilot pack index');
 const paths=new Set();let total=0;
 for(const entry of index.packs){
  if(!/^part-\d{2}\.tvpack\.gz$/.test(entry.file)||entry.bytes>5*1024**2)throw Error('Invalid pack filename or size');
  const files=parsePilotPack(readFileSync(resolve(folder,entry.file)),entry);
  for(const file of files){
   if(paths.has(file.path))throw Error('Duplicate output in pilot packs');paths.add(file.path);total+=file.data.length;
   const target=resolve(root,'public',file.path);
   if(existsSync(target)&&sha(readFileSync(target))===file.sha256)continue;
   mkdirSync(dirname(target),{recursive:true});writeFileSync(target,file.data);
  }
 }
 if(!paths.has('pilot-data-v2/manifest.json')||!paths.has('pilot-data-v2/kotly/height-dm.bin'))throw Error('Incomplete HD pilot');
 console.log('HD pilot verified:',paths.size,'files,',total,'bytes');
}
if(process.argv[1]&&resolve(process.argv[1])===resolve(import.meta.filename))unpackPilot();
