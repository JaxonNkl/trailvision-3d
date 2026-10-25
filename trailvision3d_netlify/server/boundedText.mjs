export async function boundedText(response,limit=1024*1024){
 if(Number(response.headers.get('Content-Length'))>limit)throw Error('Upstream response too large');
 const reader=response.body?.getReader();if(!reader)throw Error('Missing upstream body');
 const decoder=new TextDecoder();let size=0,result='';
 try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>limit)throw Error('Upstream response too large');result+=decoder.decode(value,{stream:true});}return result+decoder.decode();}
 finally{await reader.cancel().catch(()=>{});reader.releaseLock();}
}
