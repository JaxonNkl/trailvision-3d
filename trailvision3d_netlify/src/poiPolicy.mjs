// Keep the region overview quiet; reveal small POIs only when the map is close.
export function poiPolicy(category,cameraHeight,smart=true){
 const policies={peaks:{height:22000,distance:16000,limit:4},rocks:{height:10000,distance:6500,limit:4},nature:{height:6500,distance:4500,limit:3},towns:{height:18000,distance:18000,limit:4},huts:{height:16000,distance:10000,limit:4}};
 const p=policies[category];
 if(!p||!Number.isFinite(cameraHeight)||cameraHeight>p.height)return {distance:0,limit:0};
 return {distance:p.distance,limit:smart?p.limit:p.limit*2};
}

// Swiss datasets cover large high-altitude areas. More clickable dots, while
// the existing screen-space collision pass still limits overlapping text.
export function swissPoiPolicy(category,cameraHeight,smart=true){
 const policies={peaks:{height:60000,distance:90000,limit:12},nature:{height:45000,distance:60000,limit:18},huts:{height:45000,distance:60000,limit:12}};
 const p=policies[category];if(!p)return poiPolicy(category,cameraHeight,smart);
 if(!Number.isFinite(cameraHeight)||cameraHeight>p.height)return {distance:0,limit:0};
 return {distance:p.distance,limit:smart?p.limit:p.limit*2};
}
