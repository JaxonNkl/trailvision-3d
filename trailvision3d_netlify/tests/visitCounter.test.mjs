import test from 'node:test';
import assert from 'node:assert/strict';
import {onRequestGet,onRequestPost} from '../functions/api/visits.js';

function makeContext(initial=0){
 let total=initial;
 const daily=new Map();
 const env={VISITS_DB:{prepare(sql){let args=[];return {bind(...a){args=a;return this;},async first(){
  if(sql.startsWith('SELECT'))return total?{total}:null;
  if(sql.startsWith('INSERT INTO site_visit_counter'))return {total:++total};
  throw Error('Unexpected SQL');
 },async run(){
  if(sql.startsWith('INSERT INTO site_visit_daily')){daily.set(args[0],(daily.get(args[0])||0)+1);return {success:true};}
  throw Error('Unexpected SQL');
 }}}}};
 return {context:{env},count:()=>total,daily};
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

// The browser script with a working counter: writing the number is itself a DOM
// change, which the script's MutationObserver sees. It must settle, not loop.
test('each visit also increments today\'s daily tally',async()=>{
 const {context,daily}=makeContext();
 await onRequestPost(context);
 await onRequestPost(context);
 const today=new Date().toISOString().slice(0,10);
 assert.equal(daily.get(today),2);
});

test('a failing daily tally does not break the total',async()=>{
 const context={env:{VISITS_DB:{prepare(sql){return {bind(){return this;},async first(){
  if(sql.startsWith('INSERT INTO site_visit_counter'))return {total:5};
  throw Error('Unexpected SQL');
 },async run(){throw Error('daily table missing');}}}}}};
 assert.deepEqual(await (await onRequestPost(context)).json(),{visits:5});
});

test('the page script paints the count once and does not repaint its own changes',async()=>{
 const {readFileSync}=await import('node:fs');const vm=await import('node:vm');
 const source=readFileSync(new URL('../public/visit-counter.js',import.meta.url),'utf8');
 const observers=[];let writes=0,callbacks=0;
 class Node{constructor(parent){this.nodeType=1;this.parentElement=parent;this._text='';this.counter=false;}
  get textContent(){return this._text;}
  set textContent(value){this._text=value;writes++;for(const o of observers)o.queue({target:this,type:'childList'});}
  closest(sel){let n=this;while(n){if(sel==='[data-visit-count]'&&n.counter)return n;n=n.parentElement;}return null;}}
 const root=new Node(null),footer=new Node(root),counter=new Node(footer);counter.counter=true;
 class MutationObserver{constructor(cb){this.cb=cb;this.pending=[];observers.push(this);}
  observe(){} queue(record){this.pending.push(record);if(this.pending.length===1)queueMicrotask(()=>{const records=this.pending;this.pending=[];callbacks++;if(callbacks>500)throw Error('repaint loop');this.cb(records);});}}
 const storage=new Map();
 const context=vm.createContext({MutationObserver,queueMicrotask,Intl,Number,Boolean,Error,
  sessionStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},
  fetch:async()=>({ok:true,json:async()=>({visits:1234})}),
  document:{readyState:'complete',documentElement:Object.assign(root,{lang:'pl'}),addEventListener(){},
   querySelector:sel=>sel==='[data-visit-count]'?counter:null,querySelectorAll:sel=>sel==='[data-visit-count]'?[counter]:[]}});
 vm.runInContext(source,context);
 for(let i=0;i<20;i++)await new Promise(r=>setTimeout(r,0));
 assert.equal(counter.textContent,'Odwiedziny: 1234'.replace('1234',new Intl.NumberFormat('pl').format(1234)));
 assert.equal(writes,1,'the number is written once');
 assert.ok(callbacks<=2,'the observer settles instead of looping ('+callbacks+' callbacks)');
 // Another part of the page changing must not rewrite an unchanged counter.
 for(const o of observers)o.queue({target:footer,type:'childList'});
 for(let i=0;i<5;i++)await new Promise(r=>setTimeout(r,0));
 assert.equal(writes,1);
});
