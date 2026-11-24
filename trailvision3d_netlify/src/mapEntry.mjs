import {REGIONS,DEFAULT_REGION_ID} from './regionCatalog.mjs';

// Visitor-facing ranges; Karkonosze and Izery share one connected graph.
export const MOUNTAIN_CHOICES=Object.freeze([
 {id:'karkonosze',regionId:DEFAULT_REGION_ID,name:'Karkonosze',detail:'Śnieżka · Szrenica · Karpacz'},
 {id:'izery',regionId:DEFAULT_REGION_ID,name:'Góry Izerskie',detail:'Stóg Izerski · Hala Izerska · Świeradów-Zdrój'},
 {id:'rudawy-janowickie',regionId:'rudawy-janowickie',name:'Rudawy Janowickie',detail:'Skalnik · Sokolik · Janowice Wielkie'},
 {id:'gory-sowie',regionId:'gory-sowie',name:'Góry Sowie',detail:'Wielka Sowa · Kalenica · Przełęcz Jugowska'},
 {id:'gory-stolowe',regionId:'gory-stolowe',name:'Góry Stołowe',detail:'Szczeliniec Wielki · Karłów · Pasterka'},
 {id:'masyw-snieznika',regionId:'masyw-snieznika',name:'Masyw Śnieżnika',detail:'Śnieżnik · Czarna Góra · Międzygórze'},
 {id:'tatry',regionId:'tatry',name:'Tatry',detail:'Dolina Kościeliska · Morskie Oko · Kasprowy Wierch'},
 {id:'beskid-slaski',regionId:'beskid-slaski',name:'Beskid Śląski',detail:'Skrzyczne · Barania Góra · Czantoria'},
 {id:'beskid-zywiecki',regionId:'beskid-zywiecki',name:'Beskid Żywiecki',detail:'Babia Góra · Pilsko · Hala Miziowa'},
 {id:'swiss-engadin',regionId:'swiss-engadin',name:'Alpy Retyckie',detail:'Dostępny obszar: Engadyna · St. Moritz'},
 {id:'swiss-alps',regionId:'swiss-alps',name:'Alpy Berneńskie',detail:'Dostępny obszar: Oberland Berneński'},
 {id:'bieszczady',regionId:'bieszczady',name:'Bieszczady',detail:'Tarnica · połoniny · Bukowe Berdo'},
]);

export function needsMountainChoice(search=''){
 const params=new URLSearchParams(search),region=params.get('region');
 if(region)return !REGIONS.some(item=>item.id===region);
 // Old route links predate region IDs and belong to the original graph.
 return !params.has('trasa')&&!params.has('saved');
}

export function mountainUrl(id,search='',hash=''){
 const choice=MOUNTAIN_CHOICES.find(item=>item.id===id);
 if(!choice)throw Error('Nieznane pasmo.');
 const params=new URLSearchParams(search);
 params.set('region',choice.regionId);
 params.set('pasmo',choice.id);
 return '/mapa/?'+params.toString()+hash;
}

export function entryOpening(search=''){
 const params=new URLSearchParams(search);
 if(params.get('region')===DEFAULT_REGION_ID&&params.get('pasmo')==='izery')
  return {longitude:15.3106,latitude:50.8908,height:1150,heading:325,pitch:-24,range:13000};
 return undefined;
}
