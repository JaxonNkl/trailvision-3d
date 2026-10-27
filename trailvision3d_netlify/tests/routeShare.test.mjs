import test from 'node:test';
import assert from 'node:assert/strict';
import qrcode from 'qrcode-generator';
import jsQR from 'jsqr';
import {createRouteShare,readRouteShare,SHARE_LIMIT} from '../src/routeShare.mjs';
import {MOUNTAIN_CHOICES} from '../src/mapEntry.mjs';
import {getRegion} from '../src/regionCatalog.mjs';
import {readFileSync} from 'node:fs';

function sample(choice){const [w,s,e,n]=getRegion(choice.regionId).bbox;return {ready:true,regionId:choice.regionId,points:[{point:[(w+e)/2,(s+n)/2],name:'Świeradów — początek'},{point:[(w+e)/2+.01,(s+n)/2+.01],name:'Cel 🏔'}],schedule:{departure:'07:15',breakMinutes:45,pace:'slow'},...(choice.regionId==='swiss-alps'?{routingOptions:{swissCategory:'hiking'}}:{})};}
test('links round-trip every mountain, language, Unicode name, schedule and Swiss category',()=>{
 for(const choice of MOUNTAIN_CHOICES)for(const language of ['pl','en','de']){
  const draft=sample(choice),url=new URL(createRouteShare(draft,{mountainId:choice.id,language})),plan=readRouteShare(url.hash,url.search);
  assert.equal(url.origin,'https://trailvision.pl');assert.equal(url.searchParams.get('lang'),language);assert.equal(plan.regionId,draft.regionId);assert.equal(plan.mountainId,choice.id);assert.deepEqual(plan.points,draft.points);assert.deepEqual(plan.schedule,draft.schedule);assert.deepEqual(plan.routingOptions,draft.routingOptions);
 }
});
test('invalid, cross-region and excessive shared plans are rejected without persistence',()=>{
 const choice=MOUNTAIN_CHOICES[0],draft=sample(choice),url=new URL(createRouteShare(draft,{mountainId:choice.id}));
 assert.equal(readRouteShare('#other',url.search),undefined);
 for(const hash of ['#plan=not-json','#plan=<script>','#plan='+ 'a'.repeat(SHARE_LIMIT)])assert.throws(()=>readRouteShare(hash,url.search));
 assert.throws(()=>readRouteShare(url.hash,'?region=tatry&pasmo=tatry'));
 const encode=value=>'#plan='+Buffer.from(JSON.stringify(value)).toString('base64url');
 const base={v:1,m:choice.id,p:draft.points.map(p=>[...p.point,p.name]),s:draft.schedule};
 for(const value of [{...base,v:2},{...base,p:[]},{...base,p:[[0,0,'a'],[1,1,'b']]},{...base,s:{departure:'99:00',breakMinutes:0}},{...base,o:{swissCategory:'hiking'}}])assert.throws(()=>readRouteShare(encode(value),url.search));
 assert.throws(()=>createRouteShare({...draft,kind:'gpx'},{mountainId:choice.id}));assert.throws(()=>createRouteShare({...draft,ready:false},{mountainId:choice.id}));
});
test('generated QR decodes to the exact route URL',()=>{
 const choice=MOUNTAIN_CHOICES[0],url=createRouteShare(sample(choice),{mountainId:choice.id,language:'de'}),qr=qrcode(0,'L');qr.addData(url);qr.make();
 const count=qr.getModuleCount(),scale=5,margin=4,width=(count+margin*2)*scale,pixels=new Uint8ClampedArray(width*width*4).fill(255);
 for(let y=0;y<count;y++)for(let x=0;x<count;x++)if(qr.isDark(y,x))for(let j=0;j<scale;j++)for(let i=0;i<scale;i++){const offset=(((y+margin)*scale+j)*width+(x+margin)*scale+i)*4;pixels[offset]=pixels[offset+1]=pixels[offset+2]=0;}
 assert.equal(jsQR(pixels,width,width)?.data,url);
});
test('receiver requires confirmation and sharing/QR stays lazy with translated UI',()=>{
 const main=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8'),ui=readFileSync(new URL('../src/routeShareUi.ts',import.meta.url),'utf8');
 assert.match(main,/confirmSharedRoute\(async/);assert.match(main,/planner\.snapshot\(\)\.points\)!==before/);assert.match(ui,/import\('qrcode-generator'\)/);assert.match(ui,/dialog\.showModal\(\)/);
});
