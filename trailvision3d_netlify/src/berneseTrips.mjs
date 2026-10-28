// Anchors from the verified swissNAMES3D catalogue and existing gazetteer.
const point=(name,lon,lat)=>({name,point:[lon,lat]});
const first=point('First',8.05374241,46.6595459),faulhorn=point('Faulhorn',7.99907471,46.67483765),kandersteg=point('Kandersteg',7.6756,46.495),oeschinen=point('Oeschinen (Bergstation)',7.69699556,46.50206276);
export const BERNESE_EXTRA_TRIPS=[
 {id:'swiss-first-faulhorn-loop',base:'first',title:'First – Faulhorn i powrót',description:'Start i koniec na First. Podejście na Faulhorn i pieszy powrót; dojście lub dojazd na First zaplanuj osobno.',highlights:2,categories:['mountain'],points:[first,faulhorn,first]},
 {id:'swiss-kandersteg-oeschinen-loop',base:'kandersteg',title:'Kandersteg – Oeschinen pieszo',description:'Piesze podejście do górnej stacji Oeschinen i powrót. Ten wariant nie obejmuje dojścia nad jezioro Oeschinensee.',highlights:1,categories:['mountain'],points:[kandersteg,oeschinen,kandersteg]}
];
