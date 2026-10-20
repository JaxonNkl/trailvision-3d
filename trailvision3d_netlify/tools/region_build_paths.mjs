export function regionBuildPaths(id=process.argv[2]){
 if(id!==undefined&&!['tatry','bieszczady'].includes(id))throw Error('Unknown prepared region');
 return {data:new URL('../public/data/'+(id?id+'/':''),import.meta.url),
  config:new URL(id?'./regions/'+id+'.json':'../src/region.json',import.meta.url)};
}
