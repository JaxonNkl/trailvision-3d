// Minimal PNG reader for 8-bit RGB/RGBA screenshots (Playwright's format).
import zlib from 'node:zlib';
export function readPng(buffer){
 let pos=8,width=0,height=0,channels=4;const data=[];
 while(pos<buffer.length){
  const length=buffer.readUInt32BE(pos),type=buffer.toString('ascii',pos+4,pos+8),chunk=buffer.subarray(pos+8,pos+8+length);
  if(type==='IHDR'){width=chunk.readUInt32BE(0);height=chunk.readUInt32BE(4);channels=chunk[9]===2?3:4;}
  if(type==='IDAT')data.push(chunk);
  pos+=12+length;
 }
 const raw=zlib.inflateSync(Buffer.concat(data)),stride=width*channels,out=Buffer.alloc(stride*height);
 for(let y=0;y<height;y++){
  const filter=raw[y*(stride+1)],line=raw.subarray(y*(stride+1)+1,(y+1)*(stride+1));
  for(let x=0;x<stride;x++){
   const left=x>=channels?out[y*stride+x-channels]:0,up=y?out[(y-1)*stride+x]:0,ul=y&&x>=channels?out[(y-1)*stride+x-channels]:0;
   const p=left+up-ul,pa=Math.abs(p-left),pb=Math.abs(p-up),pc=Math.abs(p-ul);
   const pred=[0,left,up,(left+up)>>1,pa<=pb&&pa<=pc?left:pb<=pc?up:ul][filter];
   out[y*stride+x]=(line[x]+pred)&255;
  }
 }
 return {width,height,channels,pixel:(x,y)=>{const i=y*stride+x*channels;return [out[i],out[i+1],out[i+2]];}};
}
