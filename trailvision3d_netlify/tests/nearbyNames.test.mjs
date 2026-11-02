import test from 'node:test';
import assert from 'node:assert/strict';
import {createNearbyNames,foldName} from '../src/nearbyNames.mjs';

// The former inline scan, kept here as the reference behaviour.
function reference(items,{latDelta,lonDelta,sameKind=false}){
 const kept=[],named=[];
 for(const item of items){
  if(named.some(p=>(!sameKind||p.kind===item.kind)&&p.name===item.name&&Math.abs(p.lat-item.lat)<latDelta&&Math.abs(p.lon-item.lon)<lonDelta))continue;
  named.push(item);kept.push(item);
 }
 return kept;
}
function indexed(items,options){
 const names=createNearbyNames(options),kept=[];
 for(const item of items){if(names.has(item.name,item.lat,item.lon,item.kind))continue;names.add(item.name,item.lat,item.lon,item.kind);kept.push(item);}
 return kept;
}

test('same name close by is a duplicate; same name far away or another name is not',()=>{
 const names=createNearbyNames({latDelta:0.0018,lonDelta:0.0028});
 names.add('wodogrzmoty mickiewicza',49.2337,20.1066);
 assert.equal(names.has('wodogrzmoty mickiewicza',49.2340,20.1080),true);
 assert.equal(names.has('wodogrzmoty mickiewicza',49.2337+0.0018,20.1066),false); // limits stay exclusive
 assert.equal(names.has('wodogrzmoty mickiewicza',49.2337,20.1066+0.0028),false);
 assert.equal(names.has('siklawa',49.2337,20.1066),false);
});

test('kind is compared only when requested, as for Swiss catalogs',()=>{
 const plain=createNearbyNames({latDelta:0.0018,lonDelta:0.0028});
 const swiss=createNearbyNames({latDelta:0.0018,lonDelta:0.0028,sameKind:true});
 for(const names of [plain,swiss])names.add('grindelwald',46.624,8.041,'station');
 assert.equal(plain.has('grindelwald',46.624,8.041,'other'),true);
 assert.equal(swiss.has('grindelwald',46.624,8.041,'other'),false);
 assert.equal(swiss.has('grindelwald',46.624,8.041,'station'),true);
});

test('indexed de-duplication keeps exactly the entries the linear scan kept',()=>{
 let seed=7;const random=()=>(seed=(seed*16807)%2147483647)/2147483647;
 const kinds=['peak','pass','station','viewpoint','other'];
 const items=Array.from({length:3000},()=>({name:'n'+Math.floor(random()*400),lat:49.2+random()*0.05,lon:20+random()*0.08,kind:kinds[Math.floor(random()*kinds.length)]}));
 for(const options of [{latDelta:0.0018,lonDelta:0.0028},{latDelta:0.0018,lonDelta:0.0028,sameKind:true},{latDelta:0.004,lonDelta:0.004}])
  assert.deepEqual(indexed(items,options),reference(items,options));
});

test('folded hut names ignore case and diacritics like the previous comparison',()=>{
 assert.equal(foldName('Schronisko PTTK „Murowaniec”'),'schronisko pttk „murowaniec”');
 assert.equal(foldName('Chata pod Rysmi'),foldName('CHATA POD RYSMI'));
 assert.equal(foldName('Śnieżka'),'snieżka'.normalize('NFD').replace(/[̀-ͯ]/g,''));
 assert.equal(foldName('Śnieżka'),foldName('SNIEZKA'));
});
