import test from 'node:test';
import assert from 'node:assert/strict';
import {MOUNTAIN_CHOICES,needsMountainChoice,mountainUrl,entryOpening} from '../src/mapEntry.mjs';
import {regionFromSearch} from '../src/activeRegion.mjs';

test('generic entry asks for a range; explicit regions and legacy route links open directly',()=>{
 for(const search of ['', '?foo=bar','?region=unknown','?region=unknown&trasa=karpacz-samotnia'])assert.equal(needsMountainChoice(search),true);
 for(const search of ['?region=karkonosze-izery','?region=tatry','?region=bieszczady','?trasa=karpacz-samotnia','?saved=legacy-id'])assert.equal(needsMountainChoice(search),false);
});
test('four mountain choices select the correct graph without dropping links or anchors',()=>{
 assert.equal(MOUNTAIN_CHOICES.length,5);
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
