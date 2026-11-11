import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {globeScreenSpaceError} from '../src/mapDetail.mjs';
import {mapResolution,MAP_PIXEL_BUDGET,DESKTOP_PIXEL_BUDGET} from '../src/mapPresentation.mjs';

test('the flat planning map loads sharper tiles than the tilted 3D view',()=>{
 assert.equal(globeScreenSpaceError({tilted:false,mobile:false}),1);
 assert.equal(globeScreenSpaceError({tilted:false,mobile:true}),1.5);
 assert.equal(globeScreenSpaceError({tilted:true,mobile:false}),2,'3D keeps the previous desktop setting');
 assert.equal(globeScreenSpaceError({tilted:true,mobile:true}),3,'3D keeps the previous phone setting');
});

test('desktop windows render at full Retina resolution up to the desktop budget',()=>{
 assert.equal(mapResolution(1440,900,2,DESKTOP_PIXEL_BUDGET).ratio,2);
 assert.equal(mapResolution(1920,1080,2,DESKTOP_PIXEL_BUDGET).ratio,2);
 assert.ok(mapResolution(1440,900,2).ratio<2,'the phone budget alone would blur a large Retina window');
 const huge=mapResolution(3840,2160,2,DESKTOP_PIXEL_BUDGET);assert.ok(huge.ratio>=1&&3840*2160*huge.ratio**2<=DESKTOP_PIXEL_BUDGET+1);
 assert.equal(mapResolution(390,844,3,MAP_PIXEL_BUDGET).ratio,2,'phones are unchanged');
});

test('the map applies the detail setting on tilt, mode and terrain changes, and the desktop budget only with a fine pointer',()=>{
 const main=fs.readFileSync(new URL('../src/main.ts',import.meta.url),'utf8');
 assert.match(main,/globeScreenSpaceError\(\{tilted:mapTilted\|\|workspaceMode==="playback",mobile:/);
 assert.match(main,/function refreshTiltButtons\(\)\{\n  applyMapDetail\(\);/);
 assert.match(main,/onMode:next=>\{workspaceMode=next;if\(next==="playback"\)void ensureTerrain\(\);refreshCameraReturn\(\);applyMapDetail\(\);/);
 assert.doesNotMatch(main,/globe\.maximumScreenSpaceError=matchMedia/);
 assert.match(main,/desktop=matchMedia\('\(pointer:fine\) and \(min-width:701px\)'\)\.matches;[\s\S]{0,200}desktop\?DESKTOP_PIXEL_BUDGET:MAP_PIXEL_BUDGET/);
});
