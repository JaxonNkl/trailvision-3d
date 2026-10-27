// Shared geographic grouping for public navigation and both map pickers.
export const MOUNTAIN_GROUPS=Object.freeze([
 {id:'sudety',name:'Sudety',mountains:['karkonosze','izery','rudawy-janowickie','gory-sowie','gory-stolowe','masyw-snieznika']},
 {id:'karpaty',name:'Karpaty',mountains:['tatry','bieszczady']},
 {id:'alpy',name:'Alpy',mountains:['swiss-alps','swiss-engadin']},
]);
export function groupMountains(regions){
 const remaining=new Map(regions.map(region=>[region.id,region]));
 const groups=MOUNTAIN_GROUPS.map(group=>({...group,mountains:group.mountains.flatMap(id=>{
  const region=remaining.get(id);if(!region)return [];
  remaining.delete(id);return [region];
 })})).filter(group=>group.mountains.length);
 if(remaining.size)throw Error('Assign new public mountains to a navigation group: '+[...remaining.keys()].join(', '));
 return groups;
}

// Public hierarchy is independent of routing graphs and saved region IDs.
export const swissAreaName=id=>id==='swiss-alps'?'Oberland Berneński':'Engadyna';
export function groupMountainFamilies(regions){
 return groupMountains(regions).map(group=>group.id!=='alpy'?group:{...group,mountains:[{id:'swiss-family',name:'Alpy Szwajcarskie',children:group.mountains.map(area=>({...area,name:swissAreaName(area.id)}))}]});
}
export function publicMountains(regions){
 return regions.filter(region=>region.id!=='swiss-engadin').map(region=>region.id!=='swiss-alps'?region:{...region,lead:'Oberland Berneński i Engadyna. Wybierz obszar Alp Szwajcarskich i zaplanuj trasę w 3D.'});
}
