import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
import ts from 'typescript';
const source=fs.readFileSync(new URL('../src/trailRenderer.ts',import.meta.url),'utf8');
const fn=source.slice(source.indexOf('  render:async(')+'  render:'.length,source.indexOf('\n  },\n });')+'\n  }'.length);
// Exercise production renderer with a Cesium lifecycle adapter; no GPU/browser.
function fixture(){
 const primitives=[],listeners=new Set();let removed=0,requests=0;
 class Primitive{constructor(options){Object.assign(this,options);this.show=true;this.ready=false;}getGeometryInstanceAttributes(id){return this.geometryInstances[id].attributes;}}
 class Geometry{constructor(options){Object.assign(this,options);}}
 class Show{constructor(on){this.value=new Uint8Array([on?1:0]);}static toValue(on){return new Uint8Array([on?1:0]);}}
 const scene={groundPrimitives:{add(p,index){assert.equal(index,0);primitives.push(p);return p;},remove(p){removed++;}},postRender:{addEventListener(fn){listeners.add(fn);return ()=>listeners.delete(fn);}},requestRender(){requests++;}};
 const Cesium={GroundPolylinePrimitive:Primitive,GeometryInstance:Geometry,GroundPolylineGeometry:Geometry,PolylineColorAppearance:Geometry,Cartesian3:{fromDegreesArray:p=>p},Color:{fromCssColorString:s=>s},ColorGeometryInstanceAttribute:{fromColor:s=>s},ShowGeometryInstanceAttribute:Show,ClassificationType:{TERRAIN:1}};
 const ctx=vm.createContext({scene,Cesium,setTimeout,clearTimeout,DOMException});
 const render=vm.runInContext(ts.transpileModule(`const render=${fn};render`,{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText,ctx);
 return {render,primitives,listeners,get removed(){return removed;},ready(){for(const p of primitives)p.ready=true;for(const fn of [...listeners])fn();}};
}
const lines=[{points:[[15.3,50.9],[15.31,50.91]],color:'#e53935'}];
test('GPU batch disables picking and is hidden until ready; swap exposes it and removal is idempotent',async()=>{
 const f=fixture(),controller=new AbortController();const result=f.render(lines,controller.signal);
 assert.equal(f.primitives.length,1);const p=f.primitives[0];assert.equal(p.allowPicking,false);assert.equal(p.asynchronous,true);assert.equal(p.releaseGeometryInstances,true);
 assert.equal(p.geometryInstances[0].attributes.show.value[0],0);assert.equal(f.listeners.size,1);
 f.ready();const handle=await result;assert.equal(f.listeners.size,0);assert.equal(p.show,false);
 handle.show();assert.equal(p.show,true);assert.equal(p.geometryInstances[0].attributes.show[0],1);
 handle.destroy();handle.destroy();assert.equal(f.removed,1);
});
test('cancelling a preparing GPU batch removes it and its frame listener',async()=>{
 const f=fixture(),controller=new AbortController();const result=f.render(lines,controller.signal);
 controller.abort();await assert.rejects(result,{name:'AbortError'});assert.equal(f.removed,1);assert.equal(f.listeners.size,0);
});
test('cancellation before preparation creates no GPU resource',async()=>{
 const f=fixture(),controller=new AbortController();controller.abort();await assert.rejects(f.render(lines,controller.signal),{name:'AbortError'});assert.equal(f.primitives.length,0);
});
