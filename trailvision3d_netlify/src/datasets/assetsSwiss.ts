import swissHuts from '../swissHuts.json';
import {PLACES} from '../../pilot-szwajcaria/route-copy.mjs';
import * as swiss from '../../pilot-szwajcaria/config.mjs';
const towns=new Set(['grindelwald','lauterbrunnen','wengen','muerren','kandersteg','adelboden','meiringen']);
const elements=PLACES.map((p,i)=>({type:'node',id:-9000-i,lon:p.point[0],lat:p.point[1],tags:{name:p.id==='grindelwald'?'Grindelwald':p.name,...(towns.has(p.id)?{place:'town'}:{tourism:'viewpoint'})},source:'swisstopo gazetteer'}));
export const orientation=elements.filter(e=>towns.has(PLACES[-9000-e.id].id));
export const catalog={huts:swissHuts['swiss-alps'],towns:orientation,nature:elements.filter(e=>!orientation.includes(e)),rocks:[],poi:[],surface:[],trails:[],peaks:[]};
export const trail={viewpoints:{file:''}},surface={};
export {swiss};
