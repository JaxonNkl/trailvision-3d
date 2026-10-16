"""Deduplicate coloured segments and join at degree-two nodes for fast optional rendering."""
from pathlib import Path
import json,collections
base=Path(__file__).resolve().parents[1]/'public/data';p=base/'trails.json';data=json.loads(p.read_text());nodes=[];groups=collections.defaultdict(set)
for e in data['elements']:
 if e.get('type')!='way':nodes.append(e);continue
 t=e.get('tags',{});c=t.get('colour') or t.get('color') or t.get('osmc:symbol','').split(':')[0]
 if not c:continue
 for a,b in zip(e.get('geometry',[]),e.get('geometry',[])[1:]):
  if not a or not b:continue
  a=(round(a['lon'],7),round(a['lat'],7));b=(round(b['lon'],7),round(b['lat'],7))
  if a!=b:groups[c].add(tuple(sorted((a,b))))
merged=[]
for c,edges in sorted(groups.items()):
 adj=collections.defaultdict(list)
 for a,b in sorted(edges):adj[a].append(b);adj[b].append(a)
 used=set()
 def chain(start,next):
  points=[start];a,b=start,next
  while True:
   edge=tuple(sorted((a,b)))
   if edge in used:break
   used.add(edge);points.append(b)
   if len(adj[b])!=2:break
   nxt=adj[b][0] if adj[b][1]==a else adj[b][1];a,b=b,nxt
  return points
 def append(points):
  if len(points)>1:merged.append({'type':'way','id':f'colour-chain-{len(merged)}','tags':{'colour':c},'geometry':[{'lon':a,'lat':b} for a,b in points]})
 for a in sorted(adj):
  if len(adj[a])!=2:
   for b in adj[a]:
    if tuple(sorted((a,b))) not in used:append(chain(a,b))
 for a,b in sorted(edges):
  if (a,b) not in used:append(chain(a,b))
data['elements']=nodes+merged;data['processing']='Segments deduplicated per colour, joined only at degree-two nodes; all original coordinates retained.';p.write_text(json.dumps(data,separators=(',',':'),ensure_ascii=False))
manifest=json.loads((base/'manifest.json').read_text());manifest['counts']['trails']=len(data['elements']);manifest['trail_processing']=data['processing'];(base/'manifest.json').write_text(json.dumps(manifest,indent=2,ensure_ascii=False))
print('Joined trail lines:',len(merged),'; viewpoints:',len(nodes))
