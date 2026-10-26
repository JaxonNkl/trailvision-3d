// Labels only: original waypoint order, names and route geometry are untouched.
export function routeWaypointSummary(points,compact=false){
 const names=points.map(point=>String(point.name||'')).filter(Boolean);
 const shown=compact&&names.length>4?[...names.slice(0,2),'…',names.at(-1)]:names;
 return shown.join(' → ');
}
