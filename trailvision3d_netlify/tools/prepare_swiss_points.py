"""Extract named planning candidates from official swissNAMES3D 2026 CSV.
Then run prepare_swiss_points.mjs to filter against the shipped routing graphs.
Requires pyproj (same environment as prepare_swiss_pilot.py).
"""
import argparse,csv,io,zipfile,json,hashlib,pathlib
from pyproj import Transformer
SOURCE_SHA='e488e19f10a392e75aec35f7dc0a915dde1fe859b16e86eb36756854424f96dd'
KINDS={'Ort':'town','Ortsteil':'town','Hauptgipfel':'peak','Gipfel':'peak','Alpiner Gipfel':'peak','Pass':'pass','Strassenpass':'pass','Haltestelle Bahn':'station','Uebrige Bahnen':'station','Aussichtspunkt':'viewpoint','Wasserfall':'waterfall'}
p=argparse.ArgumentParser();p.add_argument('archive',type=pathlib.Path);p.add_argument('output',type=pathlib.Path);a=p.parse_args()
if hashlib.sha256(a.archive.read_bytes()).hexdigest()!=SOURCE_SHA:raise ValueError('swissNAMES3D source hash mismatch')
root=pathlib.Path(__file__).resolve().parents[1];bounds={region:json.loads((root/'pilot-szwajcaria'/manifest).read_text())['bbox'] for region,manifest in [('swiss-alps','graph-manifest.json'),('swiss-engadin','engadin-manifest.json')]}
result={region:[] for region in bounds};tr=Transformer.from_crs(2056,4326,always_xy=True)
with zipfile.ZipFile(a.archive) as z:
 rows=csv.DictReader(io.StringIO(z.read('swissNAMES3D_PKT.csv').decode('utf-8-sig')),delimiter=';')
 for row in rows:
  kind=KINDS.get(row['OBJEKTART'])
  if not kind or not row['NAME'].strip():continue
  lon,lat=tr.transform(float(row['E']),float(row['N']))
  for region,(w,s,e,n) in bounds.items():
   if not(w<=lon<=e and s<=lat<=n):continue
   tags={'name':row['NAME'],'ele':row['Z']}
   tags.update({'place':'village'} if kind=='town' else {'natural':'peak'} if kind=='peak' else {'mountain_pass':'yes'} if kind=='pass' else {'public_transport':'station'} if kind=='station' else {'tourism':'viewpoint'} if kind=='viewpoint' else {'waterway':'waterfall'})
   id=-int(hashlib.sha256(row['UUID'].encode()).hexdigest()[:12],16)
   result[region].append({'type':'node','id':id,'sourceId':row['UUID'],'lon':round(lon,8),'lat':round(lat,8),'kind':kind,'tags':tags,'source':'©swisstopo · swissNAMES3D 2026'})
a.output.write_text(json.dumps(result,ensure_ascii=False,separators=(',',':'))+'\n')
print({k:len(v) for k,v in result.items()})
