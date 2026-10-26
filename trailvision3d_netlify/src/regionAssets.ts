const loaders:Record<string,()=>Promise<any>>={
 'karkonosze-izery':()=>import('./datasets/assetsKarkonosze'),
 'swiss-alps':()=>import('./datasets/assetsSwiss'),
 'rudawy-janowickie':()=>import('./datasets/assetsRudawy'),
 'gory-sowie':()=>import('./datasets/assetsSowie'),
 'tatry':()=>import('./datasets/assetsTatry'),
 'bieszczady':()=>import('./datasets/assetsBieszczady'),
};
export function loadRegionAssets(id:string){const load=loaders[id];if(!load)throw Error('Brak katalogu regionu.');return load();}
