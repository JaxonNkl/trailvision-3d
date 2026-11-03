// How sharp the map's tiles are: Cesium picks the imagery zoom level from the
// globe's screen-space error, so a lower value means sharper place names on the
// raster map. The flat planning map gets the sharpest setting; the tilted 3D view
// keeps a coarser one because it shows far more ground towards the horizon.
export function globeScreenSpaceError({tilted,mobile}){
 if(tilted)return mobile?3:2;
 return mobile?1.5:1;
}
