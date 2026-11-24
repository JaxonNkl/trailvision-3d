// Optimized derivatives retain each photograph's original licence.
export const REGION_PHOTOS={
 'swiss-engadin':{author:'Tiia Monto',file:'Silvaplana 4.jpg',location:'Silvaplana i jezioro Silvaplana · Engadyna',width:4907,height:3308,license:'4.0'},
 'gory-stolowe':{author:'Arkadiusz Martyniak',file:'Szczeliniec Panorama na Karłów.jpg',location:'Widok ze Szczelińca na Karłów · Góry Stołowe',width:6772,height:3809,license:'3.0',licenseType:'by'},
 'beskid-slaski':{author:'Jakub Hałun',file:'Widok na Skrzyczne ze szlaku na Klimczok w Beskidzie Śląskim, 20251004 1015 4818.jpg',location:'Skrzyczne ze szlaku na Klimczok · Beskid Śląski',width:5336,height:3544,license:'4.0',licenseType:'by'},
 'beskid-zywiecki':{author:'Jakub Hałun',file:'Babia Góra, 20230304 0651 3162.jpg',location:'Szczyt Babiej Góry o wschodzie słońca · Beskid Żywiecki',width:5253,height:3507,license:'4.0'},
 'masyw-snieznika':{author:'Jacek Halicki',file:'2016 Panorama ze Śnieżnika.jpg',location:'Panorama ze Śnieżnika · Masyw Śnieżnika',width:5184,height:2187,license:'4.0'},
 'gory-sowie':{author:'Fallaner',file:'Przelecz Jugowska view 2016 P01 Wielka Sowa.jpg',location:'Widok z Przełęczy Jugowskiej · Góry Sowie',width:5184,height:1728,license:'4.0'},
 'rudawy-janowickie':{author:'Pudelek',file:'Rudawy Janowickie, widok z Sokolika 01.jpg',location:'Widok z Sokolika · Rudawy Janowickie',width:3456,height:2304,license:'3.0',licenseType:'by'},
 'swiss-alps':{author:'Oleg.o.lyamin',file:'Lauterbrunnen valley from Wengen.jpg',location:'Dolina Lauterbrunnen z Wengen · Alpy Szwajcarskie',width:4272,height:2403,license:'4.0'},
 izery:{author:'Mars 2002',file:'Jizerka-Panorama-2008.jpg',location:'Jizerka · Góry Izerskie',width:4524,height:1954},
 tatry:{author:'Michal Klajban',file:'Vysoké Tatry, výhled z vrcholu Rysy, září 2011 (30).JPG',location:'Widok z Rysów · Tatry',width:4000,height:3000},
 bieszczady:{author:'Lech_Darski',file:'Bieszczady. Widok na Połoninę Caryńską z Połoniny Małej Rawki. - panoramio.jpg',location:'Połonina Caryńska z Małej Rawki · Bieszczady',width:5184,height:2350},
};
export function photoScene(id){
 const photo=REGION_PHOTOS[id];
 if(!photo)return '';
 return `<div class="mountain-scene" aria-hidden="true"><picture><source media="(max-width:700px)" srcset="/images/${id}-portrait-960.webp"><img class="mountain-photo" src="/images/${id}-landscape-1920.webp" srcset="/images/${id}-landscape-1920.webp 1920w, /images/${id}-landscape-3840.webp 3840w" sizes="125vw" width="${photo.width}" height="${photo.height}" alt="" fetchpriority="high"></picture><div class="mountain-shade"></div></div>`;
}
export function photoCredit(id){
 const photo=REGION_PHOTOS[id];
 if(!photo)return '';
 return `<p class="photo-credit">Zdjęcie tła: <a href="https://commons.wikimedia.org/wiki/File:${encodeURIComponent(photo.file.replaceAll(' ','_'))}" target="_blank" rel="noopener noreferrer">${photo.author} / Wikimedia Commons</a> · <a href="https://creativecommons.org/licenses/${photo.licenseType||'by-sa'}/${photo.license||'3.0'}/" target="_blank" rel="noopener noreferrer">CC ${photo.licenseType==='by'?'BY':'BY-SA'} ${photo.license||'3.0'}</a> · kompresja i kadrowanie; wersje po zmianach na tej samej licencji. <a href="/images/${id}-landscape-3840.webp">Pobierz zdjęcie</a></p>`;
}
