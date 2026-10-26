import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
function fixture(){
 const handlers=new Map(),documentHandlers=new Map(),windowHandlers=new Map(),timers=new Map();let serial=0;
 const summary={focus(){document.activeElement=summary;},contains:node=>node===summary};
 const link={href:'/gory-sowie/',closest:selector=>selector==='a'?link:null};
 const text={closest:selector=>selector==='a'?link:null};
 const outside={closest:()=>null};
 const menu={open:true,querySelector:()=>summary,contains:node=>[summary,link,text].includes(node),addEventListener:(type,fn)=>handlers.set(type,fn)};
 const document={activeElement:summary,querySelectorAll:()=>[menu],addEventListener:(type,fn)=>documentHandlers.set(type,fn)};
 const window={addEventListener:(type,fn)=>windowHandlers.set(type,fn)};
 const context={document,window,matchMedia:()=>({matches:true}),setTimeout:fn=>{timers.set(++serial,fn);return serial;},clearTimeout:id=>timers.delete(id)};
 vm.runInNewContext(readFileSync(new URL('../public/mountain-menu.js',import.meta.url),'utf8'),context);
 return {menu,summary,link,text,outside,document,fire:(type,event={})=>handlers.get(type)?.(event),doc:(type,event)=>documentHandlers.get(type)?.(event),show:()=>windowHandlers.get('pageshow')(),flush:()=>{const pending=[...timers.values()];timers.clear();pending.forEach(fn=>fn());}};
}
test('pointer activation survives summary blur before click for every mountain link',()=>{
 for(const id of ['gory-sowie','gory-stolowe','masyw-snieznika'])for(const pointerType of ['mouse','touch','pen']){
  const f=fixture();f.link.href='/'+id+'/';
  f.fire('pointerdown',{target:f.text,pointerType});f.fire('focusout',{relatedTarget:null});
  assert.equal(f.menu.open,true,'Link must remain rendered through mouseup');
  f.doc('pointerup',{target:f.text});let prevented=false;
  f.fire('click',{target:f.text,detail:1,preventDefault(){prevented=true;}});
  assert.equal(prevented,false);assert.equal(f.menu.open,true,'Native href activation runs before deferred close');
  assert.equal(f.link.href,'/'+id+'/');f.flush();assert.equal(f.menu.open,false);
 }
});
test('keyboard link activation and modified clicks retain native navigation',()=>{
 for(const event of [{detail:0},{detail:1,metaKey:true},{detail:1,ctrlKey:true}]){
  const f=fixture();let prevented=false;
  f.fire('click',{...event,target:f.link,preventDefault(){prevented=true;}});
  assert.equal(prevented,false);assert.equal(f.menu.open,true);f.flush();assert.equal(f.menu.open,false);
 }
});
test('Tab away, outside click, cancelled pointer and restored pages close the disclosure',()=>{
 let f=fixture();f.fire('focusout',{relatedTarget:f.link});assert.equal(f.menu.open,true);
 f.fire('focusout',{relatedTarget:f.outside});assert.equal(f.menu.open,false);
 f=fixture();f.doc('pointerdown',{target:f.outside});assert.equal(f.menu.open,false);
 f=fixture();f.fire('pointerdown',{target:f.link});f.fire('pointercancel');assert.equal(f.menu.open,false);
 f=fixture();f.show();assert.equal(f.menu.open,false);
 f=fixture();f.fire('pointerdown',{target:f.link});f.doc('pointerup',{target:f.outside});assert.equal(f.menu.open,false);
});
test('Escape restores summary focus while hover leave cannot interrupt a held link',()=>{
 const f=fixture();let prevented=false;
 f.fire('keydown',{key:'Escape',preventDefault(){prevented=true;}});assert.equal(prevented,true);assert.equal(f.menu.open,false);assert.equal(f.document.activeElement,f.summary);
 f.menu.open=true;f.fire('pointerdown',{target:f.link});f.fire('pointerleave',{pointerType:'mouse'});f.flush();assert.equal(f.menu.open,true);
});
