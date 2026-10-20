import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {gzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
const hash=b=>createHash('sha256').update(b).digest('hex');
function fixture(){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'trailvision regional sources '));
 fs.mkdirSync(path.join(root,'tools'));fs.mkdirSync(path.join(root,'regional-sources'));
 fs.copyFileSync(new URL('../tools/unpack_regional_sources.mjs',import.meta.url),path.join(root,'tools/unpack_regional_sources.mjs'));
 for(const name of ['build_routing_binary.mjs','build_trail_display.mjs','build_surface_display.mjs'])fs.writeFileSync(path.join(root,'tools',name),'// The real builders are tested separately.');
 const index={format:'regional-sources-v2',regions:[]};
 for(const id of ['tatry','bieszczady']){
  const data='{"elements":[]}',bytes=Buffer.from(data),entries=[{name:'towns.json',encoding:'utf8',data,bytes:bytes.length,hash:hash(bytes)}];
  const raw=Buffer.from(JSON.stringify(entries)),packed=gzipSync(raw),file=id+'.part-00.bin';
  fs.writeFileSync(path.join(root,'regional-sources',file),packed);
  index.regions.push({id,parts:[{file,bytes:packed.length,hash:hash(packed)}],hash:hash(packed),bytes:packed.length,expandedBytes:raw.length,files:1});
 }
 const save=()=>fs.writeFileSync(path.join(root,'regional-sources/index.json'),JSON.stringify(index));save();
 return {root,index,save,run:()=>spawnSync(process.execPath,[path.join(root,'tools/unpack_regional_sources.mjs')],{encoding:'utf8'}),close:()=>fs.rmSync(root,{recursive:true,force:true})};
}
test('versioned regional sources unpack with verified bytes and work in paths containing spaces',()=>{
 const f=fixture();try{const result=f.run();assert.equal(result.status,0,result.stderr);for(const id of ['tatry','bieszczady'])assert.equal(fs.readFileSync(path.join(f.root,'public/data',id,'towns.json'),'utf8'),'{"elements":[]}');assert.equal(f.run().status,0);}finally{f.close();}
});
test('damaged source parts, path traversal, duplicate regions and excessive output are rejected',()=>{
 for(const change of [f=>{const p=path.join(f.root,'regional-sources/tatry.part-00.bin'),b=fs.readFileSync(p);b[5]^=1;fs.writeFileSync(p,b);},f=>{f.index.regions[0].parts[0].file='../outside.bin';},f=>{f.index.regions[1].id='tatry';},f=>{f.index.regions[0].expandedBytes=201*1024**2;}]){
  const f=fixture();try{change(f);f.save();const result=f.run();assert.notEqual(result.status,0);assert.equal(fs.existsSync(path.join(f.root,'public')),false);}finally{f.close();}
 }
});
