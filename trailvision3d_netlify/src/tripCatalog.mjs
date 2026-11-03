import {REGIONAL_CATALOG} from './regionalTrips.mjs';
// Anchors from the bundled OSM catalogue. These are proposed itineraries, not field audits.
const p=(name,lon,lat)=>({name,point:[lon,lat]});
const wang=p('Karpacz · Świątynia Wang',15.724154,50.7773825),polana=p('Polana',15.7045971,50.7649306),samotnia=p('Samotnia',15.702695,50.7490537),strzecha=p('Strzecha Akademicka',15.7083696,50.7507892),sniezka=p('Śnieżka',15.7397,50.7364);
const szklarska=p('Szklarska Poręba · centrum',15.5221,50.8268),kamien=p('Wodospad Kamieńczyka',15.4964708,50.8143574),szrenica=p('Szrenica',15.5136508,50.7920351),hala=p('Hala Szrenicka',15.5009896,50.7940798),szklarki=p('Wodospad Szklarki',15.5548695,50.829593),chybotek=p('Chybotek',15.556448,50.835455);
const swieradow=p('Świeradów-Zdrój · centrum',15.3332153,50.9093388),stog=p('Stóg Izerski',15.3038222,50.8910033),sepia=p('Sępia Góra',15.3674865,50.9090924),smrek=p('Smrek',15.2797222,50.8897222);
export const TRIP_BASES=[{id:'karpacz',name:'Karpacz'},{id:'szklarska',name:'Szklarska Poręba'},{id:'swieradow',name:'Świeradów-Zdrój'}];
export const TRIP_CATALOG=[
 {id:'karpacz-polana',base:'karpacz',title:'Z Wang na Polanę',description:'Krótszy wariant z powrotem tą samą drogą. Start w górnej części Karpacza.',highlights:1,points:[wang,polana,wang]},
 {id:'karpacz-samotnia',base:'karpacz',title:'Samotnia i Strzecha Akademicka',description:'Dwa schroniska i okolice Małego Stawu. Start przy Wang.',highlights:2,points:[wang,polana,samotnia,strzecha,wang]},
 {id:'karpacz-sniezka',base:'karpacz',title:'Śnieżka przez Strzechę',description:'Dłuższe wyjście na najwyższy szczyt regionu. Start przy Wang; powrót przez Samotnię.',highlights:3,points:[wang,strzecha,sniezka,samotnia,wang]},
 {id:'szklarska-kamienczyk',base:'szklarska',title:'Z centrum do Kamieńczyka',description:'Wodospad i powrót tą samą drogą. Zejście do wąwozu może wymagać osobnego biletu i sprawdzenia godzin.',highlights:1,points:[szklarska,kamien,szklarska]},
 {id:'szklarska-szklarki',base:'szklarska',title:'Szklarka i Chybotek',description:'Wodospad i formacja skalna, z powrotem do centrum.',highlights:2,points:[szklarska,szklarki,chybotek,szklarska]},
 {id:'szklarska-szrenica',base:'szklarska',title:'Szrenica i Hala Szrenicka',description:'Dłuższe podejście przez Kamieńczyk; wariant obejmuje szczyt i halę.',highlights:3,points:[szklarska,kamien,hala,szrenica,szklarska]},
 {id:'swieradow-sepia',base:'swieradow',title:'Wyjście na Sępią Górę',description:'Podejście ze Świeradowa-Zdroju i powrót tą samą drogą.',highlights:1,points:[swieradow,sepia,swieradow]},
 {id:'swieradow-stog',base:'swieradow',title:'Stóg Izerski pieszo',description:'Podejście z centrum bez korzystania z gondoli; powrót do startu.',highlights:2,points:[swieradow,stog,swieradow]},
 {id:'swieradow-smrek',base:'swieradow',title:'Stóg Izerski i Smrek',description:'Dłuższy wariant przez granicę polsko-czeską. Powrót przez Stóg Izerski.',highlights:3,points:[swieradow,stog,smrek,stog,swieradow]},
];

const odrodzenie=p('Odrodzenie',15.6395908,50.7634073),slonecznik=p('Słonecznik',15.6833737,50.7595345),orle=p('Orle',15.3833639,50.8148979);
export const REGIONAL_TRIPS=[
 {id:'regional-stog-szrenica',base:'swieradow',title:'Stóg Izerski → Szrenica',description:'Przez Izery, Orle i Halę Szrenicką. Start i meta na szczytach: dojście na Stóg oraz zejście ze Szrenicy nie są wliczone.',highlights:4,points:[stog,orle,hala,szrenica]},
 {id:'regional-swieradow-szklarska',base:'swieradow',title:'Świeradów → Szklarska przez Stóg',description:'Długi wariant z centrum do centrum przez Stóg Izerski i Orle. Potrzebny osobny plan powrotu do Świeradowa.',highlights:4,points:[swieradow,stog,orle,szklarska]},
 {id:'regional-swieradow-karpacz',base:'swieradow',title:'Świeradów → Karpacz przez Szrenicę',description:'Bardzo długa trasa przez Izery i Grzbiet Główny Karkonoszy. Meta przy Wang w górnym Karpaczu; rozważ podział na etapy.',highlights:6,points:[swieradow,stog,orle,szrenica,odrodzenie,slonecznik,wang]},
 {id:'regional-szklarska-swieradow',base:'szklarska',title:'Szklarska → Świeradów przez Izery',description:'Przez Orle i Stóg Izerski, z zakończeniem w centrum Świeradowa-Zdroju.',highlights:4,points:[szklarska,orle,stog,swieradow]},
 {id:'regional-szklarska-karpacz',base:'szklarska',title:'Szklarska → Karpacz przez grań',description:'Przez Szrenicę, Odrodzenie i Słonecznik do Wang. Długi wariant wymagający zaplanowania powrotu.',highlights:5,points:[szklarska,szrenica,odrodzenie,slonecznik,wang]},
 {id:'regional-szrenica-sniezka',base:'szklarska',title:'Szrenica → Śnieżka',description:'Przez główną grań i Odrodzenie. Start i meta na szczytach: podejście na Szrenicę i zejście ze Śnieżki nie są wliczone.',highlights:5,points:[szrenica,odrodzenie,slonecznik,sniezka]},
 {id:'regional-karpacz-szklarska',base:'karpacz',title:'Karpacz → Szklarska przez Szrenicę',description:'Z Wang przez Słonecznik, Odrodzenie i Szrenicę do centrum Szklarskiej Poręby.',highlights:5,points:[wang,slonecznik,odrodzenie,szrenica,szklarska]},
 {id:'regional-karpacz-swieradow',base:'karpacz',title:'Karpacz → Świeradów przez Izery',description:'Bardzo długie przejście od Wang przez Szrenicę, Orle i Stóg. Rozważ podział na etapy; transport powrotny poza planem.',highlights:6,points:[wang,slonecznik,odrodzenie,szrenica,orle,stog,swieradow]},
 {id:'regional-sniezka-szrenica',base:'karpacz',title:'Śnieżka → Szrenica',description:'Przejście Grzbietem Głównym przez Słonecznik i Odrodzenie. Podejście na Śnieżkę i zejście ze Szrenicy nie są wliczone.',highlights:5,points:[sniezka,slonecznik,odrodzenie,szrenica]},
];
/** @returns {{bases:typeof TRIP_BASES,local:typeof TRIP_CATALOG,regional:typeof REGIONAL_TRIPS}} */
export function getTripCatalog(regionId='karkonosze-izery'){
 if(regionId==='karkonosze-izery')return {bases:TRIP_BASES,local:TRIP_CATALOG,regional:REGIONAL_TRIPS};
 if(!Object.hasOwn(REGIONAL_CATALOG,regionId))throw Error('Nieznany region propozycji.');
 return REGIONAL_CATALOG[regionId];
}
export function tripCandidates(base,hours,type='any',regionId='karkonosze-izery',category){
 const {local:localTrips,regional:regionalTrips}=getTripCatalog(regionId);
 const matchesCategory=t=>!category||!t.categories||t.categories.includes(category);
 const local=type==='oneway'?[]:localTrips.filter(t=>t.base===base&&matchesCategory(t));
 const regional=type==='return'||hours<10?[]:regionalTrips.filter(t=>t.base===base&&matchesCategory(t)).map(t=>({...t,oneWay:true}));
 return [...local,...regional];
}
