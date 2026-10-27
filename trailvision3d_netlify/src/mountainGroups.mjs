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
