import test from 'node:test';import assert from 'node:assert/strict';
import {createPointQueue} from '../src/pointQueue.mjs';import {plannerFixture,tick} from './plannerFixture.mjs';
function deferredGraph(){let ready;const coordinates=new Map();let next=0;const graph={version:'slow',nearest:async point=>{const id=++next;coordinates.set(id,point);return {id,point:[...point],distance:0};},plan:async ids=>({points:ids.map(id=>coordinates.get(id)),distance:1000,legs:ids.slice(1).map((_,i)=>({fromIndex:i,toIndex:i+1}))})};return {load:()=>new Promise(r=>{ready=()=>r(graph);}),ready:()=>ready()};}
test('accepted start survives typing and selecting destination while first graph load is pending',async()=>{
 const graph=deferredGraph(),f=plannerFixture({routingClient:graph.load});
 const start=f.search('start','Samotnia');await tick();
 f.el('plan-end-input').focus();const end=f.search('end','Śnieżka');await tick();
 assert.equal(f.el('plan-pending').hidden,false);assert.equal(f.el('plan-start-input').value,'Samotnia');assert.equal(f.el('plan-end-input').value,'Śnieżka');
 graph.ready();await Promise.all([start,end]);await tick();
 assert.deepEqual(f.stored().points.map(p=>p.name),['Samotnia','Śnieżka']);assert.equal(f.el('plan-use').disabled,false);assert.equal(f.el('plan-pending').hidden,true);
});
test('a pending endpoint cannot erase the other actively typed query when it commits',async()=>{
 const graph=deferredGraph(),f=plannerFixture({routingClient:graph.load});const start=f.search('start','Samotnia');await tick();
 const input=f.el('plan-end-input');input.focus();input.value='Śni';input.dispatchEvent({type:'input'});
 graph.ready();await start;await tick();assert.equal(input.value,'Śni');assert.equal(f.stored().points[0].name,'Samotnia');
});
test('rapid add-to-route choices retain order and clear cancels all queued choices',async()=>{
 const graph=deferredGraph(),f=plannerFixture({routingClient:graph.load});
 const a=f.add([15.3,50.9],'A','start'),b=f.add([15.4,50.8],'B','append'),c=f.add([15.5,50.7],'C','append');await tick();graph.ready();await Promise.all([a,b,c]);
 assert.deepEqual(f.stored().points.map(p=>p.name),['A','B','C']);
 const slow=deferredGraph(),g=plannerFixture({routingClient:slow.load});const x=g.add([15.3,50.9],'A','start'),y=g.add([15.4,50.8],'B','end');await tick();
 assert.equal(g.el('plan-clear').disabled,false);g.el('plan-clear').click();slow.ready();await Promise.all([x,y]);assert.equal(g.el('plan-point-count').textContent,'0 punktów');assert.equal(g.el('plan-use').disabled,true);
});
test('newer endpoint selection supersedes an older pending choice without dropping other roles',async()=>{
 const graph=deferredGraph(),f=plannerFixture({routingClient:graph.load});const a=f.add([15.3,50.9],'Old','start');await tick();
 const b=f.add([15.5,50.7],'Goal','end'),c=f.add([15.4,50.8],'New','start');graph.ready();await Promise.all([a,b,c]);
 assert.deepEqual(f.stored().points.map(p=>p.name),['New','Goal']);
});
test('cancelled and failed queue work cannot block future additions',async()=>{
 const counts=[],queue=createPointQueue(n=>counts.push(n));let finish;
 const a=queue.run('start',async current=>{await new Promise(r=>{finish=r;});return current();});await tick();queue.cancel();finish();assert.equal(await a,false);
 await assert.rejects(queue.run('end',async()=>{throw Error('test');}));assert.equal(await queue.run('end',async()=>true),true);assert.equal(queue.pending,0);assert.equal(counts.at(-1),0);
});

test('a query entered before the place catalogue loads refreshes automatically with a clear loading message',async()=>{
 let ready=false;const f=plannerFixture({searchReady:()=>ready,placeSearch:()=>ready?[{name:'Stóg Izerski',point:[15.3,50.9],detail:'Szczyt · okolice: Świeradów-Zdrój'}]:[]});
 const input=f.el('plan-start-input');input.focus();input.value='Stóg';input.dispatchEvent({type:'input'});
 assert.match(f.el('plan-start-results').children[0].textContent,/jeszcze się wczytuje/);
 ready=true;f.doc.dispatchEvent({type:'atlas:places-ready'});const item=f.el('plan-start-results').children[0];assert.equal(item.textContent,'Stóg Izerski');assert.match(item.children[0].textContent,/Świeradów/);
 await item.click();await tick();assert.equal(f.stored().points[0].name,'Stóg Izerski');
});

test('one tap on mobile search results accepts start and destination without scrolling the route card into view',async()=>{
 const places=[{name:'Karpacz',point:[15.76,50.77]},{name:'Szrenica',point:[15.51,50.79]}];
 const f=plannerFixture({placeSearch:q=>places.filter(place=>place.name.toLowerCase().includes(q.toLowerCase()))});
 await f.search('start','Karpacz');
 assert.deepEqual(f.stored().points.map(point=>point.name),['Karpacz']);
 await f.search('end','Szrenica');
 assert.deepEqual(f.stored().points.map(point=>point.name),['Karpacz','Szrenica']);
 assert.equal(f.el('plan-trip').scrolled,undefined);
 assert.equal(f.el('plan-use').disabled,false);
});

test('retry recovers a terminated planning Worker without losing chosen places',async()=>{
 let clients=0,healthy=true;
 const f=plannerFixture({routingClient:async()=>{const first=++clients===1;return {version:'test',isAvailable:()=>!first||healthy,nearest:async point=>({id:point[0]===15.3?1:2,point:[...point],distance:0}),plan:async()=>{if(first){healthy=false;throw Error('Planowanie zostało przerwane.');}return {distance:100,points:[[15.3,50.9],[15.4,50.9]],legs:[{fromIndex:0,toIndex:1}]};}};}});
 await f.add([15.3,50.9],'Stóg','start');await f.add([15.4,50.9],'Cel','end');assert.equal(f.el('plan-retry').hidden,false);assert.equal(f.el('plan-use').disabled,true);
 f.el('plan-retry').click();await tick();assert.equal(clients,2);assert.equal(f.el('plan-retry').hidden,true);assert.equal(f.el('plan-use').disabled,false);assert.equal(f.stored().points[0].name,'Stóg');
});
test('retry of a route error reuses a healthy Worker and hides the retry action on clear',async()=>{
 let clients=0,attempts=0;const f=plannerFixture({routingClient:async()=>{clients++;return {version:'test',isAvailable:()=>true,nearest:async point=>({id:1,point:[...point],distance:0}),plan:async()=>{if(++attempts===1)throw Error('Błąd trasy');return {distance:100,points:[[15.3,50.9],[15.4,50.9]],legs:[{fromIndex:0,toIndex:1}]};}};}});
 await f.add([15.3,50.9],'A','start');await f.add([15.4,50.9],'B','end');f.el('plan-retry').click();await tick();assert.equal(clients,1);assert.equal(f.el('plan-use').disabled,false);f.el('plan-clear').click();assert.equal(f.el('plan-retry').hidden,true);
});

test('reselecting the same destination retries a failed calculation without changing accepted endpoints',async()=>{
 let attempts=0;
 const f=plannerFixture({routingClient:async()=>({version:'test',isAvailable:()=>true,nearest:async point=>({id:point[0]===15.3?1:2,point:[...point],distance:0}),plan:async()=>{if(++attempts===1)throw Error('Tymczasowy błąd');return {distance:22000,points:[[15.3,50.9],[15.4,50.9]],legs:[{fromIndex:0,toIndex:1}]};}})});
 await f.add([15.3,50.9],'Karpacz','start');await f.add([15.4,50.9],'Szrenica','end');
 assert.equal(f.el('plan-use').disabled,true);assert.equal(f.el('plan-retry').hidden,false);
 await f.add([15.4,50.9],'Szrenica','end');await tick();
 assert.equal(attempts,2);assert.equal(f.el('plan-use').disabled,false);assert.equal(f.el('plan-use').attributes['aria-busy'],'false');
 assert.deepEqual(f.stored().points.map(p=>p.name),['Karpacz','Szrenica']);
});
test('preview distinguishes point loading from route calculation and enables immediately when the route is ready',async()=>{
 let releasePlan;
 const f=plannerFixture({routingClient:async()=>({version:'test',nearest:async point=>({id:point[0]===15.3?1:2,point:[...point],distance:0}),plan:()=>new Promise(resolve=>{releasePlan=resolve;})})});
 await f.add([15.3,50.9],'Karpacz','start');
 const addition=f.add([15.4,50.9],'Szrenica','end');
 assert.equal(f.el('plan-use').dataset.stateLabel,'Dodawanie punktów…');assert.equal(f.el('plan-use').attributes['aria-busy'],'true');
 await addition;await tick();assert.equal(f.el('plan-use').dataset.stateLabel,'Wyznaczanie trasy…');assert.equal(f.el('plan-use').disabled,true);
 releasePlan({distance:22000,points:[[15.3,50.9],[15.4,50.9]],legs:[{fromIndex:0,toIndex:1}]});await tick();
 assert.equal(f.el('plan-use').disabled,false);assert.equal(f.el('plan-use').dataset.stateLabel,'Zobacz trasę w 3D');assert.equal(f.el('plan-use').attributes['aria-busy'],'false');
});
