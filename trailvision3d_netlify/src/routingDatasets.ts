// Explicit bundle-bound imports: no user-supplied URL or stale remote index.
// A new region gets its own module and is loaded only by its Worker session.
export const routingDatasets:Record<string,()=>Promise<any>>={
 'karkonosze-izery':()=>import('./datasets/karkonoszeIzery'),
 'rudawy-janowickie':()=>import('./datasets/rudawy'),
 'gory-sowie':()=>import('./datasets/sowie'),
 'gory-stolowe':()=>import('./datasets/stolowe'),
 'masyw-snieznika':()=>import('./datasets/snieznik'),
 'tatry':()=>import('./datasets/tatry'),
 'beskid-slaski':()=>import('./datasets/slaski'),
 'beskid-zywiecki':()=>import('./datasets/zywiecki'),
 'bieszczady':()=>import('./datasets/bieszczady'),
};
