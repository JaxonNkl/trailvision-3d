import test from 'node:test';
import assert from 'node:assert/strict';
import {onRequestGet,onRequestPost,isAutomated,MAX_DAYS} from '../functions/api/visits.js';

const BROWSER='Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
function visitRequest({agent=BROWSER,ip,url='https://trailvision.pl/api/visits'}={}){
 const headers=new Headers();if(agent)headers.set('User-Agent',agent);if(ip)headers.set('CF-Connecting-IP',ip);
 return new Request(url,{method:'POST',headers});
}
function memoryCache(){
 const store=new Map();
 return {store,async match(request){return store.has(request.url)?new Response(store.get(request.url)):undefined;},async put(request,response){store.set(request.url,await response.text());}};
}

function makeContext(initial=0,{request=visitRequest(),cache=null}={}){
 let total=initial;
 const daily=new Map();
 const env={VISITS_DB:{prepare(sql){let args=[];return {bind(...a){args=a;return this;},async all(){
  if(sql.startsWith('SELECT day, total FROM site_visit_daily'))return {results:[...daily].filter(([day])=>day>=args[0]).sort().map(([day,total])=>({day,total}))};
  throw Error('Unexpected SQL');
 },async first(){
  if(sql.startsWith('SELECT'))return total?{total}:null;
  if(sql.startsWith('INSERT INTO site_visit_counter'))return {total:++total};
  throw Error('Unexpected SQL');
 },async run(){
  if(sql.startsWith('INSERT INTO site_visit_daily')){daily.set(args[0],(daily.get(args[0])||0)+1);return {success:true};}
  throw Error('Unexpected SQL');
 }}}}};
 return {context:{env,request,cache},count:()=>total,daily};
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
 const context={request:visitRequest(),cache:null,env:{VISITS_DB:{prepare(sql){return {bind(){return this;},async first(){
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

test('crawlers, previews, scripts and requests without a user agent read the total without counting it',async()=>{
 for(const agent of ['Googlebot/2.1 (+http://www.google.com/bot.html)','Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0 Safari/537.36','curl/8.5.0','python-requests/2.32','facebookexternalhit/1.1','']){
  const {context,count}=makeContext(7,{request:visitRequest({agent})});
  assert.deepEqual(await (await onRequestPost(context)).json(),{visits:7,counted:false},agent||'empty agent');
  assert.equal(count(),7);
 }
 assert.equal(isAutomated(visitRequest()),false,'a normal phone browser is counted');
});

test('repeated posts from one address are counted once per window, other addresses still count',async()=>{
 const cache=memoryCache();
 const first=makeContext(0,{request:visitRequest({ip:'203.0.113.5'}),cache});
 assert.deepEqual(await (await onRequestPost(first.context)).json(),{visits:1});
 for(let i=0;i<5;i++)assert.deepEqual(await (await onRequestPost(first.context)).json(),{visits:1,counted:false});
 assert.equal(first.count(),1);
 assert.equal(first.daily.get(new Date().toISOString().slice(0,10)),1,'the daily tally is not inflated either');
 const other={...first.context,request:visitRequest({ip:'198.51.100.9'})};
 assert.deepEqual(await (await onRequestPost(other)).json(),{visits:2});
 for(const key of cache.store.keys())assert.doesNotMatch(key,/203\.0\.113\.5|198\.51\.100\.9/,'addresses are stored only as hashes');
});

test('an unavailable edge cache does not block counting',async()=>{
 const broken={async match(){throw Error('cache down');},async put(){throw Error('cache down');}};
 const {context,count}=makeContext(0,{request:visitRequest({ip:'203.0.113.5'}),cache:broken});
 assert.deepEqual(await (await onRequestPost(context)).json(),{visits:1});
 assert.equal(count(),1);
});

test('GET with days returns the daily tally, bounded to the allowed range',async()=>{
 const {context}=makeContext();
 await onRequestPost(context);await onRequestPost(context);
 const today=new Date().toISOString().slice(0,10);
 const body=await (await onRequestGet({...context,request:new Request('https://trailvision.pl/api/visits?days=7')})).json();
 assert.deepEqual(body,{visits:2,days:7,daily:[{day:today,visits:2}]});
 const capped=await (await onRequestGet({...context,request:new Request('https://trailvision.pl/api/visits?days=100000')})).json();
 assert.equal(capped.days,MAX_DAYS);
 for(const days of ['0','-3','abc','2.5'])assert.deepEqual(await (await onRequestGet({...context,request:new Request('https://trailvision.pl/api/visits?days='+days)})).json(),{visits:2});
});

test('an automated browser reads the count without posting a visit',async()=>{
 const {readFileSync}=await import('node:fs');const vm=await import('node:vm');
 const source=readFileSync(new URL('../public/visit-counter.js',import.meta.url),'utf8');
 const methods=[];const counter={textContent:'',closest(){return this;},nodeType:1};
 const context=vm.createContext({Intl,Number,Boolean,Error,queueMicrotask,
  MutationObserver:class{observe(){}},navigator:{webdriver:true},
  sessionStorage:{getItem:()=>null,setItem(){},removeItem(){}},
  fetch:async(url,options={})=>{methods.push(options.method||'GET');return {ok:true,json:async()=>({visits:42})};},
  document:{readyState:'complete',documentElement:{lang:'pl'},addEventListener(){},querySelector:()=>counter,querySelectorAll:()=>[counter]}});
 vm.runInContext(source,context);
 for(let i=0;i<10;i++)await new Promise(r=>setTimeout(r,0));
 assert.deepEqual(methods,['GET']);
 assert.match(counter.textContent,/42/);
});
