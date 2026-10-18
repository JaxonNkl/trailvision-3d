import test from 'node:test';
import assert from 'node:assert/strict';
import {createMapStartup} from '../src/mapStartup.mjs';

test('first reveal waits for providers and a quiet period of rendered tiles',()=>{
 let time=0,calls=0;
 const startup=createMapStartup({now:()=>time,afterReveal:()=>{calls++;}});
 const tick=(elapsed,resourcesSettled,tilesLoaded)=>{time=elapsed;return startup.update({resourcesSettled,tilesLoaded});};
 assert.equal(tick(100,false,true),false);
 assert.equal(tick(1000,true,false),false);
 assert.equal(tick(1100,true,true),false);
 assert.equal(tick(1400,true,false),false); // Another terrain/imagery wave resets settling.
 assert.equal(tick(1500,true,true),false);
 assert.equal(tick(1949,true,true),false);
 assert.equal(calls,0);assert.equal(tick(1950,true,true),true);assert.equal(calls,1);
 assert.equal(tick(2000,false,false),true);assert.equal(calls,1); // Later requests never hide the map again.
});

test('slow or failed requests cannot leave the map hidden forever',()=>{
 let time=0,calls=0;
 const startup=createMapStartup({now:()=>time,afterReveal:()=>{calls++;}});
 time=11999;assert.equal(startup.update({resourcesSettled:false,tilesLoaded:false}),false);
 assert.equal(calls,0);time=12000;assert.equal(startup.update({resourcesSettled:false,tilesLoaded:false}),true);assert.equal(calls,1);
 time=16000;assert.equal(startup.update({resourcesSettled:true,tilesLoaded:true}),true);assert.equal(calls,1);
});
