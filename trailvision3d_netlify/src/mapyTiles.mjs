// Mapy.com raster tiles: the tourist map (Retina 512 px) for the flat planning
// map and aerial photos for 3D. Attribution: clickable logo above the map and
// "© Seznam.cz a.s. a další" linking to the copyright page (developer.mapy.com).
export const MAPY_LOGO='https://api.mapy.com/img/api/logo.svg';
export const MAPY_HOME='https://mapy.com/';
export const MAPY_COPYRIGHT='https://api.mapy.com/copyright';

// A missing or malformed key means the map stays on OSM.
export function mapyKey(raw){
 const key=String(raw??'').trim();
 return /^[A-Za-z0-9._~-]{8,}$/.test(key)?key:'';
}

const RETINA=new Set(['basic','outdoor']);
// Retina images only on screens that can show them (device pixel ratio 1.5 and up):
// on an ordinary 1x monitor a 512 px tile is scaled down anyway and costs ~3x the bytes.
export function mapyTiles(mapset,key,{dpr=2}={}){
 const retina=RETINA.has(mapset)&&Number(dpr)>=1.5;
 return {
  url:`https://api.mapy.com/v1/maptiles/${mapset}/${retina?'256@2x':'256'}/{z}/{x}/{y}?apikey=${encodeURIComponent(key)}&lang=pl`,
  // Declared as 256 px even for 512 px Retina images: Cesium then picks the zoom
  // level as for an ordinary web map, so printed names keep their designed size,
  // and the extra pixels make them sharp (like Leaflet's detectRetina).
  tileSize:256,retina,maximumLevel:mapset==='aerial'?20:19,
 };
}

// The tourist map is for planning from above. Tilted into 3D (or in the 3D route
// preview) it switches to photos, since printed names smear across slopes.
export function effectiveBase(choice,{view3d}){
 return choice==='outdoor'&&view3d?'satellite':choice;
}

// Key refused, not allowed for this site, or out of credits: fall back to OSM.
export const mapyUnavailable=statusCode=>[401,403,429].includes(statusCode);
