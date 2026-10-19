export const GRAPH_FORMAT='csr-v1';
export const GRAPH_ARRAYS={coordinates:Float64Array,offsets:Uint32Array,targets:Uint32Array,lengths:Float64Array,component:Int32Array};

// Compact, directed CSR graph. Coordinates and edge lengths remain Float64;
// the representation never simplifies geometry or adds reverse connections.
export function compactGraph(data,metres){
 const count=data.nodes.length,coordinates=new Float64Array(count*2);
 for(let i=0;i<count;i++){
  const p=data.nodes[i];
  if(!Array.isArray(p)||p.length<2||!p.every(Number.isFinite))throw Error('Nieprawidłowa sieć szlaków.');
  coordinates[i*2]=p[0];coordinates[i*2+1]=p[1];
 }
 const parent=new Int32Array(count),sizes=new Uint32Array(count).fill(1),offsets=new Uint32Array(count+1);
 for(let i=0;i<count;i++)parent[i]=i;
 const find=x=>{while(parent[x]!==x){parent[x]=parent[parent[x]];x=parent[x];}return x;};
 const distances=new Float64Array(data.links.length);
 for(let i=0;i<data.links.length;i++){
  const [a,b]=data.links[i];
  if(!Number.isInteger(a)||!Number.isInteger(b)||a<0||b<0||a>=count||b>=count)throw Error('Nieprawidłowe połączenie sieci.');
  const distance=metres(data.nodes[a],data.nodes[b]);if(!Number.isFinite(distance))throw Error('Nieprawidłowe połączenie sieci.');distances[i]=distance;
  if(distance<=0)continue;
  offsets[a+1]++;
  let ra=find(a),rb=find(b);
  if(ra!==rb){if(sizes[ra]<sizes[rb])[ra,rb]=[rb,ra];parent[rb]=ra;sizes[ra]+=sizes[rb];}
 }
 for(let i=1;i<offsets.length;i++)offsets[i]+=offsets[i-1];
 const targets=new Uint32Array(offsets[count]),lengths=new Float64Array(targets.length),cursor=offsets.slice(0,count);
 for(let i=0;i<data.links.length;i++)if(distances[i]>0){const [a,b]=data.links[i],at=cursor[a]++;targets[at]=b;lengths[at]=distances[i];}
 for(let i=0;i<count;i++)parent[i]=find(i);
 let mainComponent=-1,mainSize=0;
 for(let i=0;i<count;i++)if(parent[i]===i&&sizes[i]>mainSize){mainComponent=i;mainSize=sizes[i];}
 return {format:GRAPH_FORMAT,version:data.version,bbox:data.bbox,coordinates,offsets,targets,lengths,component:parent,mainComponent};
}

export function validateCompactGraph(data){
 const fail=()=>{throw Error('Nieprawidłowa skompaktowana sieć szlaków.');};
 if(data.format!==GRAPH_FORMAT)fail();
 for(const [key,Type] of Object.entries(GRAPH_ARRAYS))if(!(data[key] instanceof Type))fail();
 const count=data.coordinates.length/2;
 if(!Number.isInteger(count)||data.offsets.length!==count+1||data.offsets[0]!==0||data.component.length!==count||data.lengths.length!==data.targets.length||data.offsets[count]!==data.targets.length)fail();
 if(!Number.isInteger(data.mainComponent)||(count?data.mainComponent<0||data.mainComponent>=count:data.mainComponent!==-1))fail();
 if(count&&data.component[data.mainComponent]!==data.mainComponent)fail();
 for(let i=0;i<count;i++){
  if(!Number.isFinite(data.coordinates[i*2])||!Number.isFinite(data.coordinates[i*2+1])||data.offsets[i]>data.offsets[i+1]||data.component[i]<0||data.component[i]>=count)fail();
 }
 for(let i=0;i<data.targets.length;i++)if(data.targets[i]>=count||!Number.isFinite(data.lengths[i])||data.lengths[i]<=0)fail();
 return data;
}
