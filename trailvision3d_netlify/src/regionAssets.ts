const loaders:Record<string,()=>Promise<any>>={
 'karkonosze-izery':()=>import('./datasets/assetsKarkonosze'),
 'swiss-engadin':()=>import('./datasets/assetsEngadin'),
 'swiss-alps':()=>import('./datasets/assetsSwiss'),
 'rudawy-janowickie':()=>import('./datasets/assetsRudawy'),
 'gory-sowie':()=>import('./datasets/assetsSowie'),
 'gory-stolowe':()=>import('./datasets/assetsStolowe'),
 'masyw-snieznika':()=>import('./datasets/assetsSnieznik'),
 'tatry':()=>import('./datasets/assetsTatry'),
 'beskid-slaski':()=>import('./datasets/assetsSlaski'),
 'beskid-zywiecki':()=>import('./datasets/assetsZywiecki'),
 'bieszczady':()=>import('./datasets/assetsBieszczady'),
};
export function loadRegionAssets(id:string){const load=loaders[id];if(!load)throw Error('Brak katalogu regionu.');return load();}
