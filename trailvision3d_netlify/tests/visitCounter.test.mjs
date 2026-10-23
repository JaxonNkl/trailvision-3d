import test from 'node:test';
import assert from 'node:assert/strict';
import {onRequestGet,onRequestPost} from '../functions/api/visits.js';

function makeContext(initial=0){
 let total=initial;
 const env={VISITS_DB:{prepare(sql){return {bind(){return this;},async first(){
  if(sql.startsWith('SELECT'))return total?{total}:null;
  if(sql.startsWith('INSERT'))return {total:++total};
  throw Error('Unexpected SQL');
 }}}}};
 return {context:{env},count:()=>total};
}

test('visit count fails safely while the D1 binding is missing',async()=>{
 const response=await onRequestGet({env:{}});
 assert.equal(response.status,503);
 assert.deepEqual(await response.json(),{error:'counter_unavailable'});
});

test('visit count returns aggregate and increments atomically through D1',async()=>{
 const {context,count}=makeContext();
 assert.deepEqual(await (await onRequestGet(context)).json(),{visits:0});
 assert.deepEqual(await (await onRequestPost(context)).json(),{visits:1});
 assert.deepEqual(await (await onRequestPost(context)).json(),{visits:2});
 assert.deepEqual(await (await onRequestGet(context)).json(),{visits:2});
 assert.equal(count(),2);
});
