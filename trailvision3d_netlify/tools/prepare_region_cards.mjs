// Offline image preparation, not a build-time dependency. Run with sharp installed
// or TRAILVISION_SHARP_MODULE pointing to its module; commit the resulting images.
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const {default:sharp}=await import(process.env.TRAILVISION_SHARP_MODULE||'sharp');
const ids=['karkonosze','izery','rudawy-janowickie','gory-sowie','gory-stolowe','masyw-snieznika','tatry','beskid-slaski','beskid-zywiecki','bieszczady','swiss-alps'];
const manifest={version:1,images:{}};
for(const id of ids){
 const source=id==='karkonosze'?'kotly-valley-2560.webp':id+'-landscape-1920.webp';
 const buffer=readFileSync(new URL('../public/images/'+source,import.meta.url));
 const files=[];
 for(const width of [480,960,1440]){
  const filename=id+'-card-'+width+'.webp';
  const bytes=await sharp(buffer).resize(width,Math.round(width*5/8),{fit:'cover'}).webp({quality:width===1440?68:80,effort:6}).toBuffer();
  writeFileSync(new URL('../public/images/'+filename,import.meta.url),bytes);
  files.push({filename,width,height:Math.round(width*5/8),bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')});
 }
 manifest.images[id]={source,files};
}
writeFileSync(new URL('../site/region-card-assets.json',import.meta.url),JSON.stringify(manifest,null,2)+'\n');
console.log('Prepared responsive cards:',ids.length);
