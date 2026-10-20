// Manual preparation only. npm builds unpack these versioned, verified sources.
import {readFileSync,writeFileSync,readdirSync,mkdirSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
const root=new URL('../',import.meta.url),out=new URL('regional-sources/',root);
mkdirSync(out,{recursive:true});
const hash=b=>createHash('sha256').update(b).digest('hex');
const manifest={format:'regional-sources-v2',regions:[]};
for(const id of ['tatry','bieszczady']){
 const base=new URL('public/data/'+id+'/',root),entries=[];
 const names=readdirSync(base).filter(name=>!/^routing-binary\.json$|^routing-csr-(coordinates|offsets|targets|component)-|^(trail|surface)-display|^trail-viewpoints-/.test(name)).sort();
 for(const name of names){
  const bytes=readFileSync(new URL(name,base)),encoding=name.endsWith('.json')?'utf8':'base64';
  entries.push({name,encoding,data:bytes.toString(encoding),bytes:bytes.length,hash:hash(bytes)});
 }
 const bytes=Buffer.from(JSON.stringify(entries)),packed=gzipSync(bytes,{level:9}),parts=[];
 for(let offset=0;offset<packed.length;offset+=2*1024**2){
  const part=packed.subarray(offset,offset+2*1024**2),file=id+'.part-'+String(parts.length).padStart(2,'0')+'.bin';
  writeFileSync(new URL(file,out),part);parts.push({file,bytes:part.length,hash:hash(part)});
 }
 manifest.regions.push({id,parts,hash:hash(packed),bytes:packed.length,expandedBytes:bytes.length,files:entries.length});
 console.log(id,bytes.length,'source bytes →',packed.length,'packed bytes');
}
writeFileSync(new URL('index.json',out),JSON.stringify(manifest,null,2)+'\n');
