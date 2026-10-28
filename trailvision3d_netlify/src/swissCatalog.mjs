import {metres} from './geoDistance.mjs';
// Prefer named, classified source features over older generic gazetteer pins.
// Retain distinct prepared categories (summit, station, viewpoint) at a place.
export function preferPreparedSwissPlaces(legacy,prepared){
 return [...legacy.filter(place=>!prepared.some(candidate=>candidate.tags.name===place.tags.name&&metres([candidate.lon,candidate.lat],[place.lon,place.lat])<250)),...prepared];
}
