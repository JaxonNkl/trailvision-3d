import test from 'node:test';
import assert from 'node:assert/strict';
import {createMapStartup} from '../src/mapStartup.mjs';

test('first reveal waits for providers and a quiet period of rendered tiles',()=>{
 let time=0;
 const startup=createMapStartup({now:()=>time});
 const tick=(elapsed,resourcesSettled,tilesLoaded)=>{time=elapsed;return startup.update({resourcesSettled,tilesLoaded});};
 assert.equal(tick(100,false,true),false);
 assert.equal(tick(1000,true,false),false);
 assert.equal(tick(1100,true,true),false);
 assert.equal(tick(1400,true,false),false); // Another terrain/imagery wave resets settling.
 assert.equal(tick(1500,true,true),false);
 assert.equal(tick(1949,true,true),false);
 assert.equal(tick(1950,true,true),true);
 assert.equal(tick(2000,false,false),true); // Later requests never hide the map again.
});

test('slow or failed requests cannot leave the map hidden forever',()=>{
 let time=0;
 const startup=createMapStartup({now:()=>time});
 time=11999;assert.equal(startup.update({resourcesSettled:false,tilesLoaded:false}),false);
 time=12000;assert.equal(startup.update({resourcesSettled:false,tilesLoaded:false}),true);
});
