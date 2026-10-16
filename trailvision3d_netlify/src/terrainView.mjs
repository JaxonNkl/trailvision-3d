// Real terrain scale. A slanted camera reveals relief without exaggerating elevation.
export const TERRAIN_PITCH=-48;
export function regionView({bbox,width,height,panelRight=0,panelTop=height,mobile=false}){
 const [west,south,east,north]=bbox;
 const padLeft=!mobile?Math.min(.8,panelRight/Math.max(1,width-panelRight)):0;
 const bottom=mobile?Math.max(0,height-panelTop):0;
 const padBottom=Math.min(.7,bottom/Math.max(1,height-bottom));
 return {west:west-(east-west)*padLeft,south:south-(north-south)*padBottom,east,north:north+.04,pitch:TERRAIN_PITCH};
}
