import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {MOUNTAIN_CHOICES,needsMountainChoice,mountainUrl,entryOpening} from '../src/mapEntry.mjs';
import {regionFromSearch} from '../src/activeRegion.mjs';

test('generic entry asks for a range; explicit regions and legacy route links open directly',()=>{
 for(const search of ['', '?foo=bar','?region=unknown','?region=unknown&trasa=karpacz-samotnia'])assert.equal(needsMountainChoice(search),true);
 for(const search of ['?region=karkonosze-izery','?region=tatry','?region=bieszczady','?trasa=karpacz-samotnia','?saved=legacy-id'])assert.equal(needsMountainChoice(search),false);
});
test('seven mountain choices select the correct graph without dropping links or anchors',()=>{
 assert.equal(MOUNTAIN_CHOICES.length,7);
 for(const choice of MOUNTAIN_CHOICES){
  const url=new URL(mountainUrl(choice.id,'?saved=my-id&region=bad','#details'),'https://trailvision.pl');
  assert.equal(regionFromSearch(url.search).id,choice.regionId);
  assert.equal(url.searchParams.get('pasmo'),choice.id);assert.equal(url.searchParams.get('saved'),'my-id');assert.equal(url.hash,'#details');
  assert.equal(needsMountainChoice(url.search),false);
 }
 assert.throws(()=>mountainUrl('__proto__'));
});
test('Izery have a dedicated opening camera only within their shared regional graph',()=>{
 const izery=entryOpening(new URL(mountainUrl('izery'),'https://trailvision.pl').search);
 assert.ok(izery.longitude>15&&izery.longitude<15.4);assert.ok(izery.latitude>50.85);
 assert.equal(entryOpening('?region=tatry&pasmo=izery'),undefined);
 assert.equal(entryOpening('?region=karkonosze-izery&pasmo=karkonosze'),undefined);
});
test('Karkonosze and Izery stay separate map choices while sharing their verified graph',async()=>{
 const {activeMountainId,activeMountainName}=await import('../src/activeRegion.mjs');
 assert.equal(activeMountainId('?region=karkonosze-izery&pasmo=karkonosze'),'karkonosze');
 assert.equal(activeMountainId('?region=karkonosze-izery&pasmo=izery'),'izery');
 assert.equal(activeMountainId('?region=karkonosze-izery'),'karkonosze');
 assert.equal(activeMountainName('?region=karkonosze-izery&pasmo=izery'),'Góry Izerskie');
 const previous=Object.getOwnPropertyDescriptor(globalThis,'location');
 try{
  Object.defineProperty(globalThis,'location',{configurable:true,value:{search:'?region=karkonosze-izery&pasmo=izery'}});
  assert.equal(activeMountainId(),'izery');assert.equal(activeMountainName(),'Góry Izerskie');
 }finally{
  if(previous)Object.defineProperty(globalThis,'location',previous);else delete globalThis.location;
 }
 const atlas=readFileSync(new URL('../src/atlasUi.ts',import.meta.url),'utf8');
 assert.ok(atlas.includes('MOUNTAIN_CHOICES.map(choice=>'));
 assert.ok(atlas.includes("choice.id===ACTIVE_MOUNTAIN_ID?"));
});
