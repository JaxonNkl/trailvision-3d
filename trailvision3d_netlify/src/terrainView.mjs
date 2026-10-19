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
 // Approximate ellipsoidal height: summit ~1603 m + local EGM2008 geoid ~43 m.
 // This anchor does not fetch the routing graph or reset when terrain arrives.
 return {longitude:15.7397,latitude:50.7364,height:1646,heading:330,
  pitch:mobile?-24:-15,range:mobile?19000:16000};
}

// Position the summit within the usable map, outside the planner and controls.
export function openingScreenPoint({width,height,panelRight=0,panelTop=height,mobile=false}){
 const x=mobile?width/2:(Math.min(width*.7,Math.max(0,panelRight))+width)/2;
 const top=Math.min(182,height*.32),bottom=Math.max(top,Math.min(height-30,panelTop-24));
 return {x,y:mobile?(top+bottom)/2:height*.6};
}
