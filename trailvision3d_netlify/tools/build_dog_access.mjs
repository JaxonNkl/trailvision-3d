import {readFileSync,readdirSync,writeFileSync} from 'node:fs';
// Derive a small, on-demand view of explicit dog tags from existing OSM data.
// No Overpass calls and no changes to the walking network.
for(const [id,folder] of [['karkonosze-izery',''],['rudawy-janowickie','rudawy-janowickie/'],['gory-sowie','gory-sowie/'],['gory-stolowe','gory-stolowe/'],['masyw-snieznika','masyw-snieznika/'],['beskid-slaski','beskid-slaski/'],['beskid-zywiecki','beskid-zywiecki/'],['tatry','tatry/'],['bieszczady','bieszczady/']]){
 const dir=new URL('../public/data/'+folder,import.meta.url),routing=JSON.parse(readFileSync(new URL('routing.json',dir),'utf8'));
 const records=[];
 for(const file of readdirSync(dir).filter(name=>/^surface-elements-\d+\.json$/.test(name)))for(const way of JSON.parse(readFileSync(new URL(file,dir),'utf8'))){
  if(way.tags?.dog!=='no'||!way.geometry?.length)continue;
  records.push({id:String(way.id),name:String(way.tags.name||'Odcinek OSM').replace(/<[^>]*>/g,'').slice(0,200),kind:'closed',reason:'OSM: dog=no',from:null,to:null,paths:[way.geometry.map(p=>[p.lon,p.lat])],scheduleKnown:true});
 }
 const value={format:'osm-dog-v1',regionId:id,routingVersion:routing.version,source:'OpenStreetMap contributors · ODbL',url:'https://www.openstreetmap.org/copyright',records};
 writeFileSync(new URL('dog-access.json',dir),JSON.stringify(value)+'\n');console.log('Explicit OSM dog restrictions:',id,records.length);
}
