import {readFileSync,writeFileSync} from 'node:fs';
import {REGIONS} from '../src/regionCatalog.mjs';
import {planningPlaces} from '../src/planningCatalog.mjs';
for(const region of REGIONS.filter(r=>!r.id.startsWith('swiss-'))){
 const root=new URL('../public'+region.dataPath,import.meta.url),catalog={};
 for(const kind of ['huts','towns','rocks','nature']){
  const data=JSON.parse(readFileSync(new URL(kind+'.json',root),'utf8'));
  catalog[kind]=data.elements||[];
  if(data.files)for(const file of data.files){
   if(!/^surface-elements-[0-9]+\.json$/.test(file))throw Error('Invalid catalogue part');
   catalog[kind].push(...JSON.parse(readFileSync(new URL(file,root),'utf8')));
  }
 }
 const places=planningPlaces(catalog);
 writeFileSync(new URL('planning-places.json',root),JSON.stringify({version:1,regionId:region.id,places}));
 console.log('Planning search:',region.id,places.length,'places');
}
