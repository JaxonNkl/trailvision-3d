// Coordinate the first visible map with route preparation, with a bounded escape
// hatch on slow networks. A timeout reveals the usable map, never a fake result.
export function createRouteOpening({pending=false,now,maxWaitMs=18000}){
 const started=now();let waiting=pending;
 return {settle(){waiting=false;},get pending(){return waiting;},canReveal(){return !waiting||now()-started>=maxWaitMs;}};
}
