import test from 'node:test';import assert from 'node:assert/strict';
import {createWorkerRpc} from '../src/workerRpc.mjs';
function fixture(){
 const sent=[],timers=new Map();let counter=0,terminations=0;
 const worker={postMessage:value=>sent.push(value),terminate:()=>terminations++};
 const rpc=createWorkerRpc(worker,{setTimer:(fn,ms)=>{const id=++counter;timers.set(id,{fn,ms});return id;},clearTimer:id=>timers.delete(id)});
 return {rpc,worker,sent,timers,terminations:()=>terminations,reply:(id,result,error)=>worker.onmessage({data:{id,result,error}})};
}
test('Worker RPC matches concurrent replies and releases completed request timers',async()=>{
 const f=fixture(),a=f.rpc.call('nearest',[15,50]),b=f.rpc.call('plan',[1,2]);
 f.reply(f.sent[1].id,'route');f.reply(f.sent[0].id,'point');assert.equal(await a,'point');assert.equal(await b,'route');assert.equal(f.timers.size,0);assert.equal(f.rpc.isAvailable(),true);
});
test('Worker crash rejects all current and future requests without leaving pending timers',async()=>{
 const f=fixture(),a=f.rpc.call('nearest'),b=f.rpc.call('plan');const checks=[assert.rejects(a,/przerwane/),assert.rejects(b,/przerwane/)];
 let prevented=false;f.worker.onerror({preventDefault(){prevented=true;}});await Promise.all(checks);assert.equal(prevented,true);assert.equal(f.rpc.isAvailable(),false);assert.equal(f.terminations(),1);assert.equal(f.timers.size,0);await assert.rejects(f.rpc.call('plan'),/przerwane/);assert.equal(f.sent.length,2);
});
test('silent loading and route work time out and terminate their Worker',async()=>{
 for(const [method,ms,message] of [['load',90000,/Wczytywanie szlaków/],['nearest',30000,/Planowanie trwa/],['plan',45000,/Planowanie trwa/]]){
  const f=fixture(),p=f.rpc.call(method),check=assert.rejects(p,message);const timer=[...f.timers.values()][0];assert.equal(timer.ms,ms);timer.fn();await check;assert.equal(f.terminations(),1);assert.equal(f.timers.size,0);f.reply(f.sent[0].id,'late');assert.equal(f.rpc.isAvailable(),false);
 }
});
test('a normal routing error keeps the healthy Worker usable',async()=>{
 const f=fixture(),a=f.rpc.call('plan'),check=assert.rejects(a,/Brak połączenia/);f.reply(f.sent[0].id,null,'Brak połączenia szlakami');await check;
 const b=f.rpc.call('nearest');f.reply(f.sent[1].id,{id:2});assert.deepEqual(await b,{id:2});assert.equal(f.rpc.isAvailable(),true);
});
test('postMessage and decoding failures release pending work immediately',async()=>{
 const f=fixture();f.worker.postMessage=()=>{throw Error('clone');};await assert.rejects(f.rpc.call('load'),/Nie uruchomiono/);assert.equal(f.timers.size,0);
 const g=fixture(),p=g.rpc.call('plan'),check=assert.rejects(p,/odczytać odpowiedzi/);g.worker.onmessageerror();await check;assert.equal(g.rpc.isAvailable(),false);
});
