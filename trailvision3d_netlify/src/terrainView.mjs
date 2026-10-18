// Real terrain scale. A slanted camera reveals relief without exaggerating elevation.
export const TERRAIN_PITCH=-48;
export function regionView({bbox,width,height,panelRight=0,panelTop=height,mobile=false}){
 const [west,south,east,north]=bbox;
 const padLeft=!mobile?Math.min(.8,panelRight/Math.max(1,width-panelRight)):0;
 const bottom=mobile?Math.max(0,height-panelTop):0;
 const padBottom=Math.min(.7,bottom/Math.max(1,height-bottom));
 return {west:west-(east-west)*padLeft,south:south-(north-south)*padBottom,east,north:north+.04,pitch:TERRAIN_PITCH};
}

// Scenic entry is separate from the Region button, which still fits both ranges.
// A higher mobile angle keeps useful terrain visible above the bottom panel.
export function openingView(mobile=false){
 return mobile
  ? {longitude:15.68,latitude:50.68,height:1000,heading:0,pitch:-30,range:34000}
  : {longitude:15.68,latitude:50.78,height:1000,heading:0,pitch:-12,range:22000};
}
