import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

test('PWA manifest resolves real PNG icons with installable sizes and opaque maskable artwork',()=>{
 const base=new URL('../public/',import.meta.url);
 const manifest=JSON.parse(readFileSync(new URL('manifest.webmanifest',base),'utf8'));
 assert.equal(manifest.id,'/');assert.equal(manifest.start_url,'/mapa/');assert.equal(manifest.scope,'/');
 assert.equal(manifest.display,'standalone');assert.equal(manifest.lang,'pl');
 for(const size of ['192x192','512x512'])assert.ok(manifest.icons.some(icon=>icon.sizes===size&&icon.purpose==='any'));
 assert.ok(manifest.icons.some(icon=>icon.purpose==='maskable'));
 for(const icon of [...manifest.icons,{src:'/icons/apple-touch-icon.png',sizes:'180x180'}]){
  const bytes=readFileSync(new URL(icon.src.slice(1),base));
  assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  assert.equal(`${bytes.readUInt32BE(16)}x${bytes.readUInt32BE(20)}`,icon.sizes);
  assert.equal(bytes[25],2,'RGB icon must have an opaque background');
 }
 const html=readFileSync(new URL('../mapa/index.html',import.meta.url),'utf8');
 assert.match(html,/rel="manifest" href="\/manifest.webmanifest"/);
 assert.match(html,/rel="apple-touch-icon" href="\/icons\/apple-touch-icon.png"/);
});

test('PWA manifests and the map page describe every mountain family the atlas offers',()=>{
 const base=new URL('../public/',import.meta.url);
 const expected={
  'manifest.webmanifest':['Sudety','Beskidy','Tatry','Bieszczady','Alpy Szwajcarskie'],
  'manifest-en.webmanifest':['Sudetes','Beskids','Tatras','Bieszczady','Swiss Alps'],
  'manifest-de.webmanifest':['Sudeten','Beskiden','Tatra','Bieszczady','Schweizer Alpen'],
 };
 for(const [file,names] of Object.entries(expected)){
  const {description}=JSON.parse(readFileSync(new URL(file,base),'utf8'));
  for(const name of names)assert.ok(description.includes(name),`${file} description misses ${name}`);
 }
 const html=readFileSync(new URL('../mapa/index.html',import.meta.url),'utf8');
 const description=html.match(/<meta name="description" content="([^"]+)"/)?.[1]||'';
 for(const name of ['Sudetach','Beskidach','Tatrach','Bieszczadach','Alpach Szwajcarskich'])assert.ok(description.includes(name),'map page description misses '+name);
});
