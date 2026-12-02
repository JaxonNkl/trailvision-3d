import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const source=readFileSync(new URL('../public/nav-slider.js',import.meta.url),'utf8');
const context={Math,Number,String};vm.runInNewContext(source,context);
const {stepSpring,layout,clamp}=context.globalThis?.__navSlider??context.__navSlider;

test('the spring follows springF(14, 0.68): overshoots a little and settles on the target',()=>{
 const s={x:0,v:0},samples=[];
 for(let t=0;t<1.5;t+=1/60){stepSpring(s,1,1/60);samples.push(s.x);}
 const analytic=t=>{const w=14,z=0.68,wd=w*Math.sqrt(1-z*z);return 1-Math.exp(-z*w*t)*(Math.cos(wd*t)+(z*w/wd)*Math.sin(wd*t));};
 for(const [i,x] of samples.entries())assert.ok(Math.abs(x-analytic((i+1)/60))<0.01,'frame '+i);
 assert.ok(Math.max(...samples)>1.02&&Math.max(...samples)<1.08,'about 5% overshoot');
 assert.ok(Math.abs(samples.at(-1)-1)<0.002);
});

test('slots are 58 px idle and grow by the line length when active, centred, dot 29 px in',()=>{
 const slots=layout([0,1,0],90,200);
 assert.deepEqual(slots.map(s=>s.width),[58,148,58]);
 assert.equal(slots[0].left,200-264/2);assert.equal(slots[1].left,slots[0].left+58);
 assert.equal(slots[1].x,slots[1].left+29);
 const half=layout([0.5,0.5,0],90,200);assert.equal(half.reduce((a,s)=>a+s.width,0),58*3+90);
 assert.equal(clamp(-1),0);assert.equal(clamp(2),1);
});

test('every public page loads the slider with a content version, and stays within budget',()=>{
 const render=readFileSync(new URL('../site/render.mjs',import.meta.url),'utf8');
 assert.match(render,/<link rel="stylesheet" href="\/nav-slider\.css">/);assert.match(render,/<script src="\/nav-slider\.js" defer><\/script>/);
 const assets=readFileSync(new URL('../site/assets.mjs',import.meta.url),'utf8');
 assert.match(assets,/'nav-slider\.css'/);assert.match(assets,/'nav-slider\.js'/);
 assert.ok(source.length<9000);
});

test('the slider never observes DOM mutations and only animates while something moves',()=>{
 assert.doesNotMatch(source,/MutationObserver/,'a DOM observer froze the site once (visit counter)');
 assert.match(source,/if\(moving\|\|trailing\|\|taps\.length\)frame=requestAnimationFrame\(tick\);/);
 assert.match(source,/prefers-reduced-motion:reduce/);
 assert.match(source,/matchMedia\('\(min-width:781px\)'\)/,'phones keep the plain links');
});

test('inactive tabs keep a slot wide enough for their name, so no section is a bare dot',()=>{
 const slots=layout([1,0,0],90,300,[58,120,140]);
 assert.deepEqual(slots.map(s=>s.width),[148,120,140]);
 assert.match(source,/idle=labels\.map\(l=>Math\.max\(IDLE,Math\.ceil\(l\.text\.scrollWidth\)\+DOT\+12\)\)/);
 assert.match(source,/clip\.style\.opacity=String\(0\.62\+0\.38\*clamp/,'inactive names stay visible');
});
