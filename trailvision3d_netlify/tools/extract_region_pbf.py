"""Read public OSM PBF extracts using the standard protobuf wire format (no dependencies).
Only zlib/raw Blob payloads, DenseNodes/Nodes/Ways/Relations are supported.
Keeps original OSM coordinates and access tags. Usage: python3 tools/extract_region_pbf.py file.pbf ...
"""
import sys,struct,zlib,json,datetime,hashlib
from pathlib import Path
from collections import defaultdict
BASE=Path(__file__).resolve().parents[1]
BBOX=(15.0,50.6,15.9,51.0)
def varint(b,i):
 n=0;s=0
 while True:
  v=b[i];i+=1;n|=(v&127)<<s
  if v<128:return n,i
  s+=7
  if s>70:raise ValueError('invalid varint')
def fields(b):
 i=0
 while i<len(b):
  k,i=varint(b,i);w=k&7;k>>=3
  if w==0:v,i=varint(b,i)
  elif w==2:n,i=varint(b,i);v=b[i:i+n];i+=n
  elif w in (1,5):n=8 if w==1 else 4;v=b[i:i+n];i+=n
  else:raise ValueError('unsupported protobuf wire type')
  yield k,v

def packed(b,signed=False):
 i=0
 while i<len(b):
  n,i=varint(b,i);yield ((n>>1)^-(n&1)) if signed else n

def signed(n):return (n>>1)^-(n&1)
def tags(f,strings):return {strings[k]:strings[v] for k,v in zip(packed(f.get(2,b'')),packed(f.get(3,b'')))}
def blocks(path):
 with open(path,'rb') as stream:
  while True:
   n=stream.read(4)
   if not n:return
   header=dict(fields(stream.read(struct.unpack('>I',n)[0])))
   blob=dict(fields(stream.read(header[3])))
   data=blob.get(1)
   if data is None:data=zlib.decompress(blob[3])
   if 2 in blob and len(data)!=blob[2]:raise ValueError('bad blob size')
   yield header[1].decode(),data

def inside(lon,lat,pad=0):return BBOX[0]-pad<=lon<=BBOX[2]+pad and BBOX[1]-pad<=lat<=BBOX[3]+pad
coords={};pois={};ways={};routes=[];sources=[]
for file in sys.argv[1:]:
 path=Path(file);source={'file':path.name,'sha256':hashlib.sha256(path.read_bytes()).hexdigest()}
 count=0
 for kind,block in blocks(path):
  if kind=='OSMHeader':
   f=dict(fields(block));source['osm_timestamp']=datetime.datetime.fromtimestamp(f[32],datetime.timezone.utc).isoformat() if 32 in f else None;continue
  f=list(fields(block));st=next(v for k,v in f if k==1);strings=[v.decode() for k,v in fields(st) if k==1]
  gran=next((v for k,v in f if k==17),100);latOff=next((v for k,v in f if k==19),0);lonOff=next((v for k,v in f if k==20),0)
  for k,group in f:
   if k!=2:continue
   for typ,obj in fields(group):
    o=dict(fields(obj))
    if typ==2:
     ids=packed(o.get(1,b''),True);lats=packed(o.get(8,b''),True);lons=packed(o.get(9,b''),True);kv=iter(packed(o.get(10,b'')))
     nid=lat=lon=0
     for di,dy,dx in zip(ids,lats,lons):
      nid+=di;lat+=dy;lon+=dx
      la=round((latOff+gran*lat)*1e-9,7);lo=round((lonOff+gran*lon)*1e-9,7)
      in_region=inside(lo,la,.025);t={}
      for key in kv:
       if key==0:break
       value=next(kv)
       if in_region:t[strings[key]]=strings[value]
      if in_region:
       coords[nid]=(lo,la)
       if t and inside(lo,la):pois[nid]={'type':'node','id':nid,'lon':lo,'lat':la,'tags':t}
    elif typ==1:
     nid=signed(o[1]);la=round((latOff+gran*signed(o[8]))*1e-9,7);lo=round((lonOff+gran*signed(o[9]))*1e-9,7)
     if inside(lo,la,.025):
      coords[nid]=(lo,la);t=tags(o,strings)
      if t and inside(lo,la):pois[nid]={'type':'node','id':nid,'lon':lo,'lat':la,'tags':t}
    elif typ==3:
     t=tags(o,strings)
     if 'highway' not in t:continue
     refs=[];ref=0
     for delta in packed(o.get(8,b''),True):ref+=delta;refs.append(ref)
     if any(n in coords for n in refs):ways[o[1]]={'type':'way','id':o[1],'nodes':refs,'tags':t}
    elif typ==4:
     t=tags(o,strings)
     if t.get('route') not in ('hiking','foot'):continue
     ids=[];ref=0
     for delta in packed(o.get(9,b''),True):ref+=delta;ids.append(ref)
     members=[n for n,kind in zip(ids,packed(o.get(10,b''))) if kind==1 and n in ways]
     if members:routes.append({'id':o[1],'tags':t,'ways':members})
  count+=1
  if count%500==0:print(path.name,count,'blocks;',len(coords),'regional nodes;',len(ways),'ways',flush=True)
 sources.append(source);print('Parsed',path.name,len(ways),'ways',flush=True)
# Node identities shared across sources keep the border network connected.
colours=defaultdict(set)
for r in routes:
 t=r['tags'];c=t.get('colour') or t.get('color') or t.get('osmc:symbol','').split(':')[0]
 if c in ('red','blue','green','yellow','black','white','orange','purple') or c.startswith('#'):
  for wid in r['ways']:colours[wid].add(c)
new=[];trails=[]
for wid,w in ways.items():
 parts=[];part=[]
 for nid in w['nodes']:
  if nid in coords:part.append({'lon':coords[nid][0],'lat':coords[nid][1]})
  elif part:
   if len(part)>=2:parts.append(part)
   part=[]
 if len(part)>=2:parts.append(part)
 for i,g in enumerate(parts):
  if not any(inside(p['lon'],p['lat']) for p in g):continue
  way={**w,'id':wid if len(parts)==1 else f'{wid}:{i}','source_id':wid,'geometry':g};way.pop('nodes',None);new.append(way)
  for c in colours.get(wid,[]):trails.append({**way,'id':f'{way["id"]}:{c}','tags':{**w['tags'],'colour':c}})
metadata={'bbox':BBOX,'attribution':'© OpenStreetMap contributors','license':'ODbL-1.0','license_url':'https://opendatacommons.org/licenses/odbl/1-0/','downloaded':'2026-10-16','sources':sources,'processing':'Original PBF node geometry and pedestrian access tags. Geometry split at missing nodes, never joined across a missing node. Old snapshot merged outside new extract coverage.'}
data=BASE/'public/data'
# Preserve previous Czech Karkonosze data outside the downloaded Liberec region.
def write(name,elements,key=lambda e:(e['type'],str(e['id']))):
 old_data=json.loads((data/f'{name}.json').read_text());old=[e for file in old_data['files'] for e in json.loads((data/file).read_text())] if 'files' in old_data else old_data['elements'];merged={key(e):e for e in old}
 for e in elements:merged[key(e)]=e
 result=list(merged.values());(data/f'{name}.json').write_text(json.dumps({**metadata,'elements':result},separators=(',',':'),ensure_ascii=False));return result
surface=write('surface',new)
write('trails',trails,key=lambda e:(e['type'],str(e['id'])))
for category in ('towns','rocks','nature','huts'):
 selected=[]
 for p in pois.values():
  t=p['tags'];place=t.get('place');natural=t.get('natural');tourism=t.get('tourism')
  include=(place in ('city','town','village','hamlet','suburb') if category=='towns' else natural in ('rock','stone','cliff') if category=='rocks' else tourism in ('alpine_hut','wilderness_hut','hotel','hostel','guest_house') or 'aerialway' in t if category=='huts' else natural in ('peak','saddle','spring','cave_entrance') or tourism in ('viewpoint','attraction') or 'historic' in t)
  if include:selected.append(p)
 write(category,selected)
# Inline only small orientation catalogue, not full OSM metadata.
towns=json.loads((data/'towns.json').read_text())['elements']
orientation=[{'type':'node','id':p['id'],'lon':p['lon'],'lat':p['lat'],'tags':{k:v for k,v in p.get('tags',{}).items() if k in ('name','name:pl','place')}} for p in towns if p['type']=='node' and p.get('tags',{}).get('place') in ('city','town','village')]
(BASE/'src/orientation-towns.json').write_text(json.dumps(orientation,separators=(',',':'),ensure_ascii=False))
counts={c:len(json.loads((data/f'{c}.json').read_text())['elements']) for c in ('towns','surface','trails','rocks','nature','huts')}
(data/'manifest.json').write_text(json.dumps({**metadata,'counts':counts},indent=2,ensure_ascii=False))
print('DONE',counts,'route relations',len(routes),flush=True)
