import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runtimeDataHeaders} from '../tools/runtime_data_headers.mjs';
test('local gzip headers apply only to encoded graph assets in dev and preview',()=>{
 const plugin=runtimeDataHeaders();
 for(const configure of [plugin.configureServer,plugin.configurePreviewServer]){
  let middleware;configure({middlewares:{use:fn=>{middleware=fn;}}});
  for(const url of ['/data/routing-csr-coordinates-123456789abc.bin.gz','/data/routing-csr-targets-123456789abc.bin.gz?x=1','/assets/main.js','/data/routing-nodes-001.json']){
   const headers=new Map();let next=false;middleware({url},{setHeader:(name,value)=>headers.set(name,value)},()=>{next=true;});
   assert.equal(next,true);assert.equal(headers.get('Content-Encoding'),url.includes('.bin.gz')?'gzip':undefined);
  }
 }
});
test('Cloudflare keeps compression scoped and sets a minimal policy compatible with map workers',()=>{
 const headers=readFileSync(new URL('../public/_headers',import.meta.url),'utf8');
 assert.match(headers,/\/data\/routing-csr-\*\.bin\.gz\n  Content-Type: application\/octet-stream\n  Content-Encoding: gzip/);
 assert.match(headers,/Referrer-Policy: strict-origin-when-cross-origin/);assert.match(headers,/X-Content-Type-Options: nosniff/);
 assert.match(headers,/Content-Security-Policy: object-src 'none'; base-uri 'self'; frame-ancestors 'self'/);
});

test('every page forces HTTPS and only the location permission stays available to the site',()=>{
 const headers=readFileSync(new URL('../public/_headers',import.meta.url),'utf8');
 const site=headers.slice(headers.indexOf('/*\n'));
 assert.match(site,/Strict-Transport-Security: max-age=31536000\n/);
 assert.doesNotMatch(site,/includeSubDomains|preload/,'subdomains are not covered until each one is confirmed on HTTPS');
 const policy=site.match(/Permissions-Policy: (.+)/)?.[1]||'';
 assert.match(policy,/geolocation=\(self\)/,'expedition mode reads the position');
 for(const feature of ['camera','microphone','payment','usb'])assert.match(policy,new RegExp(feature+'=\\(\\)'));
});

test('Cesium workers and assets sit in a versioned folder cached for a year',()=>{
 const headers=readFileSync(new URL('../public/_headers',import.meta.url),'utf8');
 assert.match(headers,/\/cesium-\*\n  Cache-Control: public, max-age=31536000, immutable/);
 const config=readFileSync(new URL('../vite.config.ts',import.meta.url),'utf8');
 assert.match(config,/const CESIUM_DIR=`cesium-\$\{CESIUM_VERSION\}`;/);
 assert.match(config,/CESIUM_BASE_URL: JSON\.stringify\(`\/\$\{CESIUM_DIR\}`\)/);
 assert.doesNotMatch(config,/"cesiumStatic"/,'no unversioned copy is left behind');
});
