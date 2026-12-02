import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync}from'node:fs';import vm from'node:vm';
import {mobileTabForMode,walkingStat,mobileZoomStep,mobileLocationHeight}from'../src/mobileAtlasState.mjs';import {playbackViewport}from'../src/playbackView.mjs';
test('mobile navigation maps discovery, planning and playback onto three stable destinations',()=>{assert.equal(mobileTabForMode('discover'),'map');assert.equal(mobileTabForMode('plan'),'plan');assert.equal(mobileTabForMode('playback'),'plan');});
test('walking summary reads the existing estimate in PL EN DE without using total with breaks',()=>{
 for(const text of ['Marsz: ok. 2 h 35 min · bez przerw','Walking: about 2 h 35 min · excluding breaks','Gehzeit: ca. 2 h 35 min · ohne Pausen'])assert.equal(walkingStat(text),'2 h 35 min');
 assert.equal(walkingStat('Marsz: ok. — · niepełne wysokości'),'—');assert.equal(walkingStat(null),'—');
});
test('zoom buttons remain bounded above ground and do not move on unknown values',()=>{
 for(const h of [0,5,20,21,100,1000,1000000]){const step=mobileZoomStep(h,1);assert.ok(step>=0&&step<=25000);assert.ok(step<=Math.max(0,h-20));assert.ok(mobileZoomStep(h,-1)<0);}
 for(const h of [NaN,Infinity,-20])assert.equal(mobileZoomStep(h,1),0);
});
test('tracking framing reserves the mobile navigation and collapsed preview card',()=>{
 const frame=playbackViewport({width:390,height:844,mobile:true,toolsBottom:84,bottomInset:232});assert.ok(frame.y>100&&frame.y<612);assert.equal(frame.y,(100+612)/2);
 const desktop=playbackViewport({width:1440,height:900});assert.equal(desktop.y,(16+876)/2);
});
test('switching mobile tabs ends picking without discarding queued or calculating points',()=>{
 const source=readFileSync(new URL('../src/planner.ts',import.meta.url),'utf8'),body=source.match(/pausePicking:\(\)=>\{([^}]+)\}/)[1];let closed=0,stopped=0;
 vm.runInNewContext(body,{closeEditor:()=>closed++,mapSelection:{stop:()=>stopped++},pointQueue:{cancel(){throw Error('must preserve pending choices');}}});assert.equal(closed,1);assert.equal(stopped,1);
});

test('one-shot location stays above alpine terrain and uses a safe unknown-height overview',()=>{
 for(const h of [0,1800,3500,4800])assert.ok(mobileLocationHeight(h,30)>=h+1500);
 assert.ok(mobileLocationHeight(undefined,30)>8849);assert.ok(Number.isFinite(mobileLocationHeight(NaN,NaN)));assert.ok(mobileLocationHeight(4000,10000000)<=104000);
});

test('desktop map bar keeps everyday tools and moves opening view, guide and install into "More"',async()=>{
 const {readFileSync}=await import('node:fs');
 const atlas=readFileSync(new URL('../src/atlasUi.ts',import.meta.url),'utf8');
 assert.match(atlas,/moreMenu\.append\(el\('map-region'\),helpLink,installButton\)/);
 assert.match(atlas,/installPopoverDismiss\(moreMenu,moreButton,/,'Escape and outside clicks close the menu');
 assert.match(atlas,/moreButton\.setAttribute\('aria-expanded','false'\)/);
 const css=readFileSync(new URL('../src/style.css',import.meta.url),'utf8');
 assert.match(css,/\.map-more-menu\[hidden\]\{display:none\}/);
 assert.match(css,/body\[data-contrast=high\]\{--surface:#000/);
 assert.match(atlas,/localStorage\.getItem\('trailvision-contrast'\)==='high'/,'contrast choice is remembered and storage may fail');
 const facts=readFileSync(new URL('../src/routeFactsUi.ts',import.meta.url),'utf8');
 assert.match(facts,/matchMedia\('\(min-width:1500px\)'\)/);assert.match(facts,/floatingOpen=\(event\.target as HTMLDetailsElement\)\.open/);
});
