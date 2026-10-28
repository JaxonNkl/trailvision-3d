import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {groupMountains} from '../site/mountainGroups.mjs';
import {REGIONS as publicRegions} from '../site/catalog.mjs';
import {MOUNTAIN_CHOICES} from '../src/mapEntry.mjs';
import {sitePages} from '../site/render.mjs';

test('grouped navigation preserves every available range exactly once and rejects unassigned additions',()=>{
 const groups=groupMountains(publicRegions),ids=groups.flatMap(group=>group.mountains.map(region=>region.id));
 assert.equal(new Set(ids).size,ids.length);
 assert.deepEqual([...ids].sort(),publicRegions.map(region=>region.id).sort());
 assert.deepEqual(groupMountains(publicRegions.filter(r=>r.id==='izery')).map(g=>g.id),['sudety']);
 assert.throws(()=>groupMountains([...publicRegions,{id:'unprepared'}]),/Assign new public mountains/);
});

test('group headings and all destination links follow each public page language',()=>{
 for(const [path,html] of sitePages()){
  const language=path.startsWith('/en/')?'en':path.startsWith('/de/')?'de':'pl';
  const titles={pl:['Sudety','Karpaty','Alpy Szwajcarskie'],en:['Sudetes','Carpathians','Swiss Alps'],de:['Sudeten','Karpaten','Schweizer Alpen']}[language];
  const panel=html.match(/<div class="mountain-menu-panel">([\s\S]*?)<a class="mountain-menu-all"/)?.[1];
  assert.ok(panel,path);
  for(const title of titles)assert.ok(panel.includes('>'+title+'</h2>'),path+' '+title);
  const links=[...panel.matchAll(/href="([^"]+)"/g)].map(match=>new URL(match[1],'https://trailvision.pl').pathname);for(const region of publicRegions)assert.ok(links.includes((language==='pl'?'':'/'+language)+'/'+(region.id==='swiss-alps'?'swiss-oberland':region.id)+'/'),path+' '+region.id);
 }
});

test('prepared Sudetes sources retain audits and are activated only through explicit registry entries',()=>{
 const read=name=>JSON.parse(readFileSync(new URL('../tools/regions/'+name,import.meta.url)));
 for(const id of ['rudawy-janowickie','gory-sowie','gory-stolowe','masyw-snieznika']){
  const config=read(id+'.json'),source=read(id+'-sources-2026-10-26.json'),audit=read(id+'-audit-2026-10-26.json');
  assert.equal(config.status,'preparation-only');
  assert.equal(source.runtimeReady,false);
  assert.equal(source.pedestrianPolicyVersion,2);
  assert.deepEqual(source.bbox,config.bbox);
  assert.equal(audit.regionId,id);
  assert.ok(audit.routableNodes>0&&audit.directedEdges>0);
  assert.equal(audit.directedEdges,source.counts.edges);
  assert.equal(audit.fitsCurrentArraySizeLimits,true);
  assert.ok(audit.routes.length>=3&&audit.routes.every(route=>route.connected&&route.withinCurrent12000PointLimit));
  assert.ok(Object.values(audit.samples).every(point=>point.snapMetres<250));
  assert.equal(new Set(source.sources.map(s=>s.osmTimestamp)).size,1);
  assert.equal(MOUNTAIN_CHOICES.some(choice=>choice.id===id),['rudawy-janowickie','gory-sowie','gory-stolowe','masyw-snieznika'].includes(id));
 }
});
