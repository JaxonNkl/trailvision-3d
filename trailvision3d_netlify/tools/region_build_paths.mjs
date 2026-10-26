import {readFileSync,realpathSync} from 'node:fs';
import {resolve,relative,isAbsolute,sep} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
// Explicit offline CLI mode. Never overwrite the application's public assets.
export function stagingBuildPaths(folder,config){
 if(!folder||!config)throw Error('Usage: --staging DATA_DIRECTORY --config REGION_CONFIG');
 const data=realpathSync(resolve(folder)),publicPath=realpathSync(fileURLToPath(new URL('../public',import.meta.url)));
 const inside=relative(publicPath,data);
 if(!inside||(!inside.startsWith('..'+sep)&&inside!=='..'&&!isAbsolute(inside)))throw Error('Staging must be outside public/');
 const configPath=realpathSync(resolve(config)),region=JSON.parse(readFileSync(configPath));
 if(region.status!=='preparation-only')throw Error('Staging requires a preparation-only region');
 return {data:pathToFileURL(data+sep),config:pathToFileURL(configPath)};
}
export function regionBuildPaths(id=process.argv[2]){
 if(id==='--staging'){
  if(process.argv.length!==6||process.argv[4]!=='--config')throw Error('Usage: --staging DATA_DIRECTORY --config REGION_CONFIG');
  return stagingBuildPaths(process.argv[3],process.argv[5]);
 }
 if(id!==undefined&&!['tatry','bieszczady'].includes(id))throw Error('Unknown prepared region');
 return {data:new URL('../public/data/'+(id?id+'/':''),import.meta.url),
  config:new URL(id?'./regions/'+id+'.json':'../src/region.json',import.meta.url)};
}
