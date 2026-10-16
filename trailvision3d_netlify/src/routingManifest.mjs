export function validateRoutingManifest(data,region){
 const invalid=()=>{throw Error('Sieć tras jest niezgodna z obszarem aplikacji. Wgraj kompletną aktualną paczkę.');};
 if(data.version!==region.routingVersion||!Array.isArray(data.bbox)||data.bbox.length!==4||data.bbox.some((n,i)=>n!==region.bbox[i]))invalid();
 for(const [key,kind] of [['nodeFiles','nodes'],['linkFiles','links']]){
  if(!Array.isArray(data[key])||!data[key].length)invalid();
  if(new Set(data[key]).size!==data[key].length)invalid();
  for(const name of data[key])if(!new RegExp(`^routing-${kind}-[0-9]{3}\\.json$`).test(name)||!/^[0-9a-f]{64}$/.test(data.fileHashes?.[name]||''))invalid();
 }
 return data;
}
