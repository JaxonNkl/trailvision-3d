import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {SPRING,stepSpring,rubberBand,nearestSnap,springTo} from '../src/motion.mjs';

test('one spring for the site and the map: springF(14, 0.68), exact per frame',()=>{
 const {omega:w,zeta:z}=SPRING,wd=w*Math.sqrt(1-z*z);
 const analytic=t=>1-Math.exp(-z*w*t)*(Math.cos(wd*t)+(z*w/wd)*Math.sin(wd*t));
 const s={x:0,v:0};for(let i=1;i<=90;i++){stepSpring(s,1,1/60);assert.ok(Math.abs(s.x-analytic(i/60))<1e-9);}
 const slider=readFileSync(new URL('../public/nav-slider.js',import.meta.url),'utf8');
 assert.match(slider,/OMEGA=14,ZETA=0\.68/,'the header slider uses the same spring');
});

test('past its limits a dragged sheet moves less and less, never beyond the limit',()=>{
 assert.equal(rubberBand(0),0);
 let previous=0;for(const x of [10,50,100,300,1000,5000]){const y=rubberBand(x,80);assert.ok(y>previous&&y<80);previous=y;}
 assert.equal(rubberBand(-100,80),-rubberBand(100,80));
});

test('a released sheet settles on the nearest height, or the next one after a flick',()=>{
 const snaps=[112,520];
 assert.equal(nearestSnap(200,snaps),112);assert.equal(nearestSnap(400,snaps),520);
 assert.equal(nearestSnap(200,snaps,-900),520,'fast flick up opens');
 assert.equal(nearestSnap(450,snaps,900),112,'fast flick down closes');
 assert.equal(nearestSnap(450,snaps,-300),520,'slow movement uses the nearest');
 assert.equal(nearestSnap(530,snaps,-900),520,'nothing further up');
});

test('with reduced motion an animation jumps straight to its end',async()=>{
 globalThis.matchMedia=()=>({matches:true});
 const frames=[];await springTo('t',0,100,v=>frames.push(v));
 assert.deepEqual(frames,[100]);delete globalThis.matchMedia;
});

test('the map wires the motion pack where people act',()=>{
 const read=path=>readFileSync(new URL('../src/'+path,import.meta.url),'utf8');
 const planner=read('planner.ts');
 for(const id of ['plan-distance','plan-up','plan-down'])assert.match(planner,new RegExp(`rollText\\(el\\("${id}"\\)`));
 assert.match(planner,/anchor\.click\(\);\n\s*showToast\("Plik GPX pobrany\."\);/);
 assert.match(read('savedRoutesUi.ts'),/showToast\(replace\?'Zapis trasy zaktualizowany\.':'Trasa zapisana w Moich trasach\.'\)/);
 assert.match(read('routeShareUi.ts'),/copy\.classList\.add\('button-done'\)/);
 assert.match(read('routeFactsUi.ts'),/rollText\(totalEl,total\)/);
 const atlas=read('atlasUi.ts');
 assert.match(atlas,/nearestSnap\(from,\[done\.peek,done\.open\],done\.v\)/);
 assert.doesNotMatch(atlas,/sheetToggle\.addEventListener\('touchend'/,'the old swipe toggle is replaced by the drag');
 const css=read('style.css');
 assert.match(css,/@media\(prefers-reduced-motion:reduce\)\{\.roll-char\.is-rolling/);
 for(const token of ['var(--accent)','var(--text)','var(--font)','var(--line-strong)'])assert.ok(css.slice(css.indexOf('/* Motion: shared timing')).includes(token),token+' reused, no new colours');
});
