import {GRAPH_ARRAYS} from './compactGraph.mjs';
export function encodeGraphArray(key,graph){
 const array=graph[key];
 if(key==='coordinates'){
  const compact=new Int32Array(array.length);let exact=true;
  for(let i=0;i<array.length;i++){
   const value=Math.round(array[i]*1e7);
   if(value<-2147483648||value>2147483647||!Object.is(value/1e7,array[i])){exact=false;break;}
   compact[i]=value;
  }
  // Only choose integer encoding if *every* coordinate round-trips exactly.
  // Higher-precision future sources retain their original Float64 encoding.
  if(exact)return {array:compact,encoding:'int32-e7'};
 }
 if(key==='offsets'){
  const counts=new Uint16Array(array.length-1);let fits=true;
  for(let i=0;i<counts.length;i++){const value=array[i+1]-array[i];if(value>65535){fits=false;break;}counts[i]=value;}
  if(fits)return {array:counts,encoding:'uint16-degrees'};
 }
 return {array,encoding:key==='lengths'?'derived':'native'};
}
export function decodeGraphArray(key,bytes,encoding,nodeCount){
 if(key==='coordinates'&&encoding==='int32-e7')return Float64Array.from(new Int32Array(bytes),n=>n/1e7);
 if(key==='offsets'&&encoding==='uint16-degrees'){
  const counts=new Uint16Array(bytes),offsets=new Uint32Array(nodeCount+1);
  for(let i=0;i<counts.length;i++)offsets[i+1]=offsets[i]+counts[i];
  return offsets;
 }
 return new GRAPH_ARRAYS[key](bytes);
}
export function encodedArrayBytes(key,encoding,nodeCount,edgeCount){
 if(key==='coordinates'&&encoding==='int32-e7')return nodeCount*2*4;
 if(key==='offsets'&&encoding==='uint16-degrees')return nodeCount*2;
 if(encoding!==(key==='lengths'?'derived':'native'))return -1;
 const counts={coordinates:nodeCount*2,offsets:nodeCount+1,targets:edgeCount,lengths:edgeCount,component:nodeCount};
 return counts[key]*GRAPH_ARRAYS[key].BYTES_PER_ELEMENT;
}
