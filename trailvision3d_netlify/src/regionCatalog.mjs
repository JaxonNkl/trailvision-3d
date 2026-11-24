// Only prepared, deployable regions belong here. Keep unbuilt regions out of UI.
export const DEFAULT_REGION_ID='karkonosze-izery';
/** @typedef {{id:string,name:string,bbox:ReadonlyArray<number>,routingVersion:string,dataPath:string,routingCache:string,elevationCache:string,countries?:string,opening?:{longitude:number,latitude:number,height:number,heading:number,pitch:number,range:number},links?:Array<{name:string,url:string}>}} Region */
/** @type {ReadonlyArray<Readonly<Region>>} */
export const REGIONS=Object.freeze([Object.freeze({
 id:DEFAULT_REGION_ID,name:'Karkonosze i Góry Izerskie',
 bbox:Object.freeze([15.0,50.6,15.9,51.0]),
 routingVersion:'sudety-zachodnie-2026-10-16-v2',dataPath:'/data/',
 // Preserve the existing verified cache on upgrades.
 routingCache:'trailvision-routing-cache',elevationCache:'trailvision-elevation-cache',
}),...[
 {id:'gory-stolowe',name:'Góry Stołowe',bbox:[16.1,50.35,16.55,50.65],routingVersion:'gory-stolowe-osm-2026-10-18-v1',countries:'PL · CZ',opening:{longitude:16.341,latitude:50.4848,height:919,heading:325,pitch:-28,range:14000},links:[{name:'Komunikat PNGS',url:'https://pngs.gov.pl/komunikat-turystyczny'},{name:'Zasady wejścia z psem — PNGS',url:'https://pngs.gov.pl/pies-w-parku'}]},
 {id:'masyw-snieznika',name:'Masyw Śnieżnika',bbox:[16.65,50.1,17.03,50.36],routingVersion:'masyw-snieznika-osm-2026-10-18-v1',countries:'PL · CZ',opening:{longitude:16.848,latitude:50.207,height:1425,heading:325,pitch:-27,range:16000}},
 {id:'gory-sowie',name:'Góry Sowie',bbox:[16.3,50.53,16.72,50.8],routingVersion:'gory-sowie-osm-2026-10-18-v1',countries:'PL',opening:{longitude:16.48555,latitude:50.68027,height:1015,heading:320,pitch:-27,range:16000}},
 {id:'rudawy-janowickie',name:'Rudawy Janowickie',bbox:[15.78,50.74,16.05,50.94],routingVersion:'rudawy-janowickie-osm-2026-10-18-v1',countries:'PL',opening:{longitude:15.8905,latitude:50.844,height:800,heading:320,pitch:-28,range:16000}},
 {id:'swiss-engadin',name:'Alpy Retyckie',bbox:[9.55,46.32,10.12,46.98],routingVersion:'grisons-swisstlm3d-2026-07-28-v2',countries:'CH',opening:{longitude:9.84,latitude:46.48,height:2000,heading:315,pitch:-32,range:22000}},
 {id:'swiss-alps',name:'Alpy Berneńskie',bbox:[7.45,46.35,8.45,46.82],routingVersion:'bernese-oberland-swisstlm3d-2026-07-28-v1',countries:'CH',opening:{longitude:7.95,latitude:46.585,height:2400,heading:155,pitch:-30,range:52000}},
 {id:'tatry',name:'Tatry',bbox:[19.45,49.0,20.5,49.45],routingVersion:'tatry-2026-10-18-v1',countries:'PL · SK',
  opening:{longitude:19.9817,latitude:49.2319,height:2030,heading:330,pitch:-24,range:15000},
  links:[{name:'Komunikat TPN',url:'https://tpn.gov.pl/komunikat-turystyczny'},{name:'Zasady TANAP',url:'https://www.tanap.sk/pesia-turistika/'}]},
 {id:'beskid-slaski',name:'Beskid Śląski',bbox:[18.74,49.54,19.12,49.8],routingVersion:'beskid-slaski-osm-2026-11-23-v1',countries:'PL · CZ',opening:{longitude:19.03,latitude:49.6847,height:1257,heading:320,pitch:-27,range:18000}},
 {id:'beskid-zywiecki',name:'Beskid Żywiecki',bbox:[19.15,49.45,19.7,49.68],routingVersion:'beskid-zywiecki-osm-2026-11-23-v1',countries:'PL · SK',opening:{longitude:19.5293,latitude:49.5731,height:1725,heading:330,pitch:-26,range:20000},
  links:[{name:'Babiogórski Park Narodowy',url:'https://www.bgpn.pl/'}]},
 {id:'bieszczady',name:'Bieszczady',bbox:[22,49,22.95,49.6],routingVersion:'bieszczady-2026-10-18-v1',countries:'PL',
  opening:{longitude:22.7263,latitude:49.0747,height:1382,heading:320,pitch:-24,range:16000},
  links:[{name:'Komunikat BdPN',url:'https://bdpn.gov.pl/komunikat-turystyczny'}]},
].map(region=>Object.freeze({...region,bbox:Object.freeze(region.bbox),dataPath:'/data/'+region.id+'/',
 routingCache:'trailvision-routing-cache-'+region.id,elevationCache:'trailvision-elevation-cache-'+region.id}))]);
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
