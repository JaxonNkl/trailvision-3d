import swissHuts from '../swissHuts.json';
import {swissPlaces} from '../swissRegions.mjs';
import * as swiss from '../../pilot-szwajcaria/config.mjs';
export const orientation=swissPlaces('swiss-engadin').map((place:any,i:number)=>({type:'node',id:-19000-i,lat:place.point[1],lon:place.point[0],tags:{name:place.name,place:'town'},source:'swisstopo gazetteer'}));
export const catalog={huts:swissHuts['swiss-engadin'],towns:orientation,nature:[],rocks:[],poi:[],surface:[],trails:[],peaks:[]};
export const trail={viewpoints:{file:''}},surface={};export {swiss};
