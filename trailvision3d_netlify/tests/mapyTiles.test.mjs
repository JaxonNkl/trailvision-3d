import test from 'node:test';
import assert from 'node:assert/strict';
import {mapyKey,mapyTiles,effectiveBase,mapyUnavailable,MAPY_LOGO,MAPY_HOME,MAPY_COPYRIGHT} from '../src/mapyTiles.mjs';

test('without a usable key the map stays on OSM',()=>{
 for(const raw of [undefined,null,'',' ','short','with space inside','<script>'])assert.equal(mapyKey(raw),'');
 assert.equal(mapyKey('  abcDEF123_-xyz  '),'abcDEF123_-xyz');
});

test('the tourist map uses Retina images; aerial photos come at 256 px',()=>{
 const outdoor=mapyTiles('outdoor','KEY123456');
 assert.equal(outdoor.url,'https://api.mapy.com/v1/maptiles/outdoor/256@2x/{z}/{x}/{y}?apikey=KEY123456&lang=pl');
 assert.equal(outdoor.tileSize,256,'declared at 256 px so names keep their designed size');assert.equal(outdoor.retina,true);
 const aerial=mapyTiles('aerial','KEY123456');
 assert.equal(aerial.url,'https://api.mapy.com/v1/maptiles/aerial/256/{z}/{x}/{y}?apikey=KEY123456&lang=pl');
 assert.equal(aerial.tileSize,256);assert.equal(aerial.retina,false);assert.equal(aerial.maximumLevel,20);
 assert.match(mapyTiles('outdoor','a&b=c12345').url,/apikey=a%26b%3Dc12345&/,'the key cannot break the URL');
});

test('1x screens get ordinary 256 px tourist tiles, Retina screens 512 px',()=>{
 assert.match(mapyTiles('outdoor','KEY123456',{dpr:1}).url,/\/outdoor\/256\/\{z\}/);
 assert.equal(mapyTiles('outdoor','KEY123456',{dpr:1}).retina,false);
 assert.match(mapyTiles('outdoor','KEY123456',{dpr:1.25}).url,/\/outdoor\/256\//);
 for(const dpr of [1.5,2,3])assert.match(mapyTiles('outdoor','KEY123456',{dpr}).url,/\/outdoor\/256@2x\//);
 for(const dpr of [1,3])assert.equal(mapyTiles('outdoor','KEY123456',{dpr}).tileSize,256);
});

test('the tourist map turns into photos in 3D; explicit choices are kept',()=>{
 assert.equal(effectiveBase('outdoor',{view3d:false}),'outdoor');
 assert.equal(effectiveBase('outdoor',{view3d:true}),'satellite');
 for(const choice of ['map','satellite','hybrid'])for(const view3d of [false,true])assert.equal(effectiveBase(choice,{view3d}),choice);
});

test('refused keys and exhausted credits fall back; other errors do not',()=>{
 for(const code of [401,403,429])assert.equal(mapyUnavailable(code),true);
 for(const code of [undefined,404,500,503])assert.equal(mapyUnavailable(code),false);
});

test('attribution points where Mapy.com asks',()=>{
 assert.equal(MAPY_LOGO,'https://api.mapy.com/img/api/logo.svg');
 assert.equal(MAPY_HOME,'https://mapy.com/');assert.equal(MAPY_COPYRIGHT,'https://api.mapy.com/copyright');
});

test('the map uses the tourist map only with a key, switches it in 3D and falls back to OSM',async()=>{
 const {readFileSync}=await import('node:fs');
 const main=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8');
 assert.match(main,/const MAPY_KEY=mapyKey\(import\.meta\.env\.VITE_MAPY_KEY\);/);
 assert.match(main,/if\(MAPY_KEY\)\{select\.value="outdoor";\(el\("osm-trails"\) as HTMLInputElement\)\.checked=false;\}else outdoor\.remove\(\);/);
 assert.match(main,/effectiveBase\(\(el\("layer"\) as HTMLSelectElement\)\.value,\{view3d:mapTilted\|\|workspaceMode==="playback"\}\)/);
 assert.match(main,/function applyMapDetail\(\)\{\n  applyBaseLayers\(\);/,'tilting or entering the 3D preview swaps map and photos');
 const fallback=main.slice(main.indexOf('if(!mapyUnavailable(code))return;'),main.indexOf('select.value="map";select.dispatchEvent(new Event("change"));',main.indexOf('if(!mapyUnavailable(code))return;')));
 assert.match(fallback,/error\.retry=false;/);assert.match(fallback,/checked=true;/,'our trail layer comes back with OSM');
 assert.match(main,/mapyLogo\.hidden=!mapy;/);
 assert.match(main,/© Seznam\.cz a\.s\. a další/);
 assert.match(main,/tileWidth:tiles\.tileSize,tileHeight:tiles\.tileSize/,'Retina tiles are declared as 512 px');
});
