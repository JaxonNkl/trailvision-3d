// The index stays small; all graph assets remain below the Pages per-file limit.
export async function loadRoutingData(read,index){
 const data=index||await read('routing.json');
 const load=async(names,fallback)=>names?(await Promise.all(names.map(name=>read(name,data.fileHashes?.[name])))).flat():fallback;
 const [nodes,links]=await Promise.all([load(data.nodeFiles,data.nodes),load(data.linkFiles,data.links)]);
 return {...data,nodes,links};
}
