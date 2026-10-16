"""Build the regional pedestrian graph from the bundled OSM snapshot."""
from pathlib import Path
import json,math,collections
base=Path(__file__).resolve().parents[1]/'public/data'
manifest=json.loads((base/'manifest.json').read_text());bbox=manifest['bbox']
def elements(name):
 d=json.loads((base/f'{name}.json').read_text())
 return [e for file in d['files'] for e in json.loads((base/file).read_text())] if 'files' in d else d['elements']
surface=elements('surface');trails=json.loads((base/'trails.json').read_text())['elements']
def key(p):return (round(p['lon'],7),round(p['lat'],7))
def inside(p):return bbox[0]<=p['lon']<=bbox[2] and bbox[1]<=p['lat']<=bbox[3]
def pair(a,b):return tuple(sorted((a,b)))
def denied(t):
 return t.get('foot') in ['no','private','use_sidepath'] or (t.get('access') in ['no','private'] and t.get('foot') not in ['yes','designated','permissive']) or 'foot:conditional' in t or 'access:conditional' in t or t.get('highway')=='construction'
blocked=set();directions={};edges={};allowed={'path','footway','pedestrian','steps','track','service','residential','living_street','unclassified'}
for way in surface:
 t=way.get('tags',{});g=way.get('geometry',[])
 if not denied(t):continue
 for a,b in zip(g,g[1:]):
  if a and b:blocked.add(pair(key(a),key(b)))
def add_way(g,colour=None,t=None):
 t=t or {}
 for p,q in zip(g,g[1:]):
  if not p or not q or not inside(p) or not inside(q):continue
  a,b=key(p),key(q);k=pair(a,b)
  if a==b or k in blocked:continue
  # Only pedestrian-specific oneway tags govern walking direction.
  direction=t.get('oneway:foot','no')
  allowed_dirs=[(a,b)] if direction=='yes' else [(b,a)] if direction=='-1' else [(a,b),(b,a)]
  for start,end in allowed_dirs:
   existing=edges.setdefault((start,end),set())
   if colour:existing.add(colour)
for way in surface:
 t=way.get('tags',{})
 if denied(t) or t.get('highway') not in allowed:continue
 g=way.get('geometry',[])
 for p,q in zip(g,g[1:]):
  if p and q and t.get('oneway:foot') in ['yes','-1']:directions[pair(key(p),key(q))]=(key(p),key(q),t['oneway:foot'])
 add_way(g,t=t)
for way in trails:
 if way.get('type')!='way':continue
 g=way.get('geometry',[])
 for p,q in zip(g,g[1:]):
  if not p or not q:continue
  rule=directions.get(pair(key(p),key(q)))
  t={}
  if rule:
   forward=(key(p),key(q))==rule[:2];t={'oneway:foot':rule[2] if forward else ('-1' if rule[2]=='yes' else 'yes')}
  add_way([p,q],way.get('tags',{}).get('colour'),t)
vertices=sorted({p for e in edges for p in e});ids={p:i for i,p in enumerate(vertices)}
links=[[ids[a],ids[b]] for a,b in sorted(edges)]
d={'version':'sudety-zachodnie-2026-10-16-v2','bbox':bbox,'attribution':'© OpenStreetMap contributors','license':'ODbL-1.0','source':'Bundled surface.json and trails.json snapshots','limitations':'Only mapped shared vertices connect paths. Known foot/access restrictions excluded; conditional access excluded conservatively. Not a live closure database. Coloured trails without access metadata remain approximate. No straight-line fallback.','nodes':vertices,'links':links}
(base/'routing.json').write_text(json.dumps(d,separators=(',',':'),ensure_ascii=False))
print('Routing graph:',len(vertices),'nodes,',len(links),'directed links;',len(blocked),'known restricted segments excluded')

# Use tools/split_catalogues.py after rebuilding to keep every deploy asset below 25 MiB.
