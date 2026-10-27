import {PLACES} from '../pilot-szwajcaria/route-copy.mjs';
const engadinPlaces=[{"id": "st-moritz", "name": "St. Moritz", "point": [9.83533859, 46.48878479]}, {"id": "pontresina", "name": "Pontresina", "point": [9.90154743, 46.49477768]}, {"id": "samedan", "name": "Samedan", "point": [9.87217712, 46.5347023]}, {"id": "silvaplana", "name": "Silvaplana", "point": [9.79501629, 46.45911026]}, {"id": "sils", "name": "Sils Maria · Furtschellasbahn", "point": [9.7740078, 46.43273544]}];
export const isSwissRegion=id=>id==='swiss-alps'||id==='swiss-engadin';
export const swissPlaces=id=>id==='swiss-engadin'?engadinPlaces:PLACES;
export const swissQuickIds=id=>id==='swiss-engadin'?engadinPlaces.map(p=>p.id):['grindelwald','lauterbrunnen','wengen','kandersteg','adelboden','meiringen'];
export const swissArea=(id,language='pl')=>id==='swiss-engadin'?({pl:'Engadyna',en:'Engadin',de:'Engadin'}[language]||'Engadyna'):({pl:'Berneński Oberland',en:'Bernese Oberland',de:'Berner Oberland'}[language]||'Berneński Oberland');
