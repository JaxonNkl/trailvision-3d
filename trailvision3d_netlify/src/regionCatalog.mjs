// Only prepared, deployable regions belong here. Keep unbuilt regions out of UI.
export const DEFAULT_REGION_ID='karkonosze-izery';
export const REGIONS=Object.freeze([Object.freeze({
 id:DEFAULT_REGION_ID,name:'Karkonosze i Góry Izerskie',
 bbox:Object.freeze([15.0,50.6,15.9,51.0]),
 routingVersion:'sudety-zachodnie-2026-10-16-v2',dataPath:'/data/',
 // Preserve the existing verified cache on upgrades.
 routingCache:'trailvision-routing-cache',elevationCache:'trailvision-elevation-cache',
})]);
export function getRegion(id=DEFAULT_REGION_ID){
 const region=REGIONS.find(region=>region.id===id);
 if(!region)throw Error('Ten region nie jest jeszcze dostępny w tej wersji aplikacji. Zapis trasy zachowano.');
 return region;
}
// Backups can contain regions added by a newer app. Preserve, but do not route
// them on another graph. Missing metadata in old backups means the old region.
export function savedRegionId(value){
 if(value===undefined)return DEFAULT_REGION_ID;
 if(typeof value!=='string'||! /^[a-z][a-z0-9-]{0,63}$/.test(value))throw Error('Nieprawidłowa kopia zapisanych tras.');
 return value;
}
export function assertPlanRegion(record,activeId=DEFAULT_REGION_ID){
 const region=getRegion(savedRegionId(record.regionId));
 if(region.id!==activeId)throw Error(`Ta trasa należy do regionu ${region.name}. Najpierw wybierz ten region.`);
 return region;
}
