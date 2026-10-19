import test from 'node:test';import assert from 'node:assert/strict';
import fs from 'node:fs';import vm from 'node:vm';import ts from 'typescript';
import {PLAYBACK_BASE_SECONDS,PLAYBACK_DEFAULT_SPEED,PLAYBACK_SPEEDS,playbackRate,playbackTimeLabel} from '../src/playbackTiming.mjs';
test('preview defaults to 150 seconds and offers slow through 16x independently of hiking time',()=>{
 assert.equal(PLAYBACK_BASE_SECONDS/PLAYBACK_DEFAULT_SPEED,150);assert.deepEqual(PLAYBACK_SPEEDS,[1,2,4,8,16]);
 assert.equal(playbackRate('16'),16);for(const value of ['abc',0,-1,Infinity])assert.equal(playbackRate(value),2);
 assert.match(playbackTimeLabel(0,2),/całość: 2 min 30 s/);assert.match(playbackTimeLabel(.5,16),/Pozostało: 10 s/);assert.match(playbackTimeLabel(1,16),/Pozostało: 0 s/);
});
test('changing actual playback handler speed preserves current route position and validates the value',()=>{
 const source=fs.readFileSync(new URL('../src/main.ts',import.meta.url),'utf8'),els=new Map(),el=id=>{if(!els.has(id))els.set(id,{});return els.get(id);};
 const ctx=vm.createContext({PLAYBACK_BASE_SECONDS,PLAYBACK_DEFAULT_SPEED,playbackRate,playbackTimeLabel,el});
 const code=source.slice(source.indexOf('// Faster preview;'),source.indexOf('function sample(f: number)'));
 vm.runInContext(ts.transpileModule('let fraction=.35;'+code,{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText,ctx);
 el('speed').onchange({target:{value:'16'}});assert.equal(vm.runInContext('fraction',ctx),.35);assert.equal(vm.runInContext('playbackSpeed',ctx),16);assert.match(el('remaining').textContent,/całość: 19 s/);
 el('speed').onchange({target:{value:'bad'}});assert.equal(vm.runInContext('playbackSpeed',ctx),2);assert.equal(vm.runInContext('fraction',ctx),.35);
});
