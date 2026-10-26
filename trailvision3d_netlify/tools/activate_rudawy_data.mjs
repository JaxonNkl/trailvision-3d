// Build-time only: unpack the verified candidate; never download at map startup.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {readCandidate} from './region_candidate.mjs';
import {getRegion} from '../src/regionCatalog.mjs';
import {validateRoutingManifest} from '../src/routingManifest.mjs';
import {fileURLToPath} from 'node:url';
const root=new URL('../',import.meta.url),region=getRegion('rudawy-janowickie');
const {index,files}=readCandidate(fileURLToPath(new URL('prepared-regions/rudawy-janowickie/',root)));
if(index.regionId!==region.id)throw Error('Wrong candidate region');
validateRoutingManifest(JSON.parse(files.get('routing.json')),region);
const target=new URL('public'+region.dataPath,root);mkdirSync(target,{recursive:true});
for(const [name,bytes] of files)writeFileSync(new URL(name,target),bytes);
console.log('Rudawy candidate activated:',files.size,'verified assets');
