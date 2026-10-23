"""Reproduce the preview-only graph. Requires pyproj 3.6.1 and shapely 2.0.7.
Inputs are the official verified archives; they are never shipped to clients.
No geometry simplification, planar crossing joins or nearest-endpoint bridging.
"""
import argparse, collections, gzip, hashlib, json, math, pathlib, sqlite3, zipfile, sys
from pyproj import Transformer
from shapely import from_wkb, box
from shapely.prepared import prep
from shapely.ops import unary_union

DEFAULT_BOUNDS=[7.45,46.35,8.45,46.82]
DEFAULT_VERSION='bernese-oberland-swisstlm3d-2026-07-28-v1'
SOURCE_SHA='fb87b78c3b169fbd7655fa47dd8fb7985bf27abc01471c99e9ceba377b7c4f57'
ICE_SHA='ecef353d4b70f760eda83c6131e5345a2fd999527ea560b0bda4b7c27823f9fb'

def geom(blob):
    if blob[:2]!=b'GP': raise ValueError('Not GeoPackage')
    return from_wkb(blob[8+[0,32,48,48,64][(blob[3]>>1)&7]:])

def exclusions(row):
    if row['wanderwege'] not in ['Wanderweg','Bergwanderweg']: return 'alpine-or-unknown'
    if row['verkehrsbeschraenkung']!='Keine': return 'restricted-or-unknown'
    if row['objektart'] not in ['1m Weg','2m Weg','3m Strasse','4m Strasse','6m Strasse','8m Strasse','10m Strasse','Platz','Verbindung']: return 'unreviewed-path-type'
    if row['eroeffnungsdatum']: return 'under-construction'
    return None

def build(source_dir, root, bounds=DEFAULT_BOUNDS, version=DEFAULT_VERSION):
    for name,sha in [('wanderwege.gpkg.zip',SOURCE_SHA),('sgi2023.zip',ICE_SHA)]:
        if hashlib.sha256((source_dir/name).read_bytes()).hexdigest()!=sha: raise ValueError('Source hash mismatch: '+name)
    c=sqlite3.connect(source_dir/'SWISSTLM3D_WANDERWEGE.gpkg');c.row_factory=sqlite3.Row
    ice_db=sqlite3.connect(source_dir/'SGI_2023.gpkg')
    forward=Transformer.from_crs(4326,2056,always_xy=True);inverse=Transformer.from_crs(2056,4326,always_xy=True)
    w,s,e,n=forward.transform_bounds(*bounds,densify_pts=21)
    extent=box(w-1000,s-1000,e+1000,n+1000)
    polygons=[geom(r[0]) for r in ice_db.execute('select geom from sgi_2023_glaciers')]
    ice=prep(unary_union([g for g in polygons if g.intersects(extent)]).buffer(20))
    query='select t.* from tlm_strassen_strasse t join rtree_tlm_strassen_strasse_geom r on t.id=r.id where r.maxx>=? and r.minx<=? and r.maxy>=? and r.miny<=? order by t.id'
    row_count=c.execute('select count(*) from tlm_strassen_strasse t join rtree_tlm_strassen_strasse_geom r on t.id=r.id where r.maxx>=? and r.minx<=? and r.maxy>=? and r.miny<=?',(w,e,s,n)).fetchone()[0]
    print(f'Processing {row_count} source features in bounds {bounds}',flush=True)
    rows=c.execute(query,(w,e,s,n))
    nodes=[];paths=[];endpoint_ids={};excluded=collections.Counter();counts=collections.Counter()
    for row_number,row in enumerate(rows,1):
        if row_number%5000==0:print(f'Processed {row_number}/{row_count} features; {len(paths)} eligible paths',flush=True)
        reason=exclusions(row)
        if reason:excluded[reason]+=1;continue
        line=geom(row['geom'])
        if ice.intersects(line):excluded['glacier-buffer']+=1;continue
        xyz=list(line.coords)
        if len(xyz)<2 or any(len(p)<3 or not all(math.isfinite(v) for v in p) or not -100<p[2]<5000 for p in xyz):excluded['invalid-geometry']+=1;continue
        ll=[inverse.transform(*p[:2]) for p in xyz]
        if any(not(bounds[0]<=p[0]<=bounds[2] and bounds[1]<=p[1]<=bounds[3]) for p in ll):excluded['boundary']+=1;continue
        ids=[]
        for i,(p,q) in enumerate(zip(xyz,ll)):
            key=tuple(round(v*1000) for v in p)
            # Only explicit source endpoints join features. Bridge crossings do
            # not become junctions; z is part of the key. No gap stitching.
            endpoint=i in [0,len(xyz)-1]
            if endpoint and key in endpoint_ids: node=endpoint_ids[key]
            else:
                node=len(nodes);nodes.append([round(q[0],8),round(q[1],8),round(p[2],3)])
                if endpoint:endpoint_ids[key]=node
            if not ids or ids[-1]!=node:ids.append(node)
        if len(ids)>1:
            category=0 if row['wanderwege']=='Wanderweg' else 1
            paths.append([category,ids,row['uuid']]);counts[str(category)]+=1
    data={'format':'swiss-pilot-v1','version':version,'bbox':bounds,'verticalDatum':'LN02 (EPSG:5728)','nodes':nodes,'paths':paths}
    raw=json.dumps(data,separators=(',',':'),ensure_ascii=False).encode();sha=hashlib.sha256(raw).hexdigest()
    # One bounded local asset. Parsing is isolated in a Worker and hash checked.
    asset='swiss-graph-'+sha[:12]+'.json.gz';packed=gzip.compress(raw,mtime=0)
    out=root/'public/data/swiss-pilot';out.mkdir(parents=True,exist_ok=True)
    (out/asset).write_bytes(packed)
    manifest={'format':data['format'],'version':version,'bbox':bounds,'verticalDatum':data['verticalDatum'],'file':asset,'hash':sha,'bytes':len(raw),'compressedBytes':len(packed),'nodeCount':len(nodes),'pathCount':len(paths),'sourceSha256':SOURCE_SHA,'glacierSha256':ICE_SHA}
    (root/'pilot-szwajcaria/graph-manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
    report={**manifest,'categories':counts,'excluded':excluded,'topology':'Only source XYZ endpoints, millimetre key; no crossing or gap joins','directions':'Bidirectional walking assumption; vehicle richtungsgetrennt is not pedestrian direction','mask':'GLAMOS SGI2023 2021–2024 outlines buffered by 20 m; derived exclusion mask, not current ice/snow status','sources':['https://data.geo.admin.ch/ch.swisstopo.swisstlm3d-wanderwege/swisstlm3d-wanderwege/swisstlm3d-wanderwege_2056_5728.gpkg.zip','https://doi.glamos.ch/data/inventory/inventory_sgi2023_r2026.html'],'attribution':['©swisstopo; FEDRO, Schweizer Wanderwege, SchweizMobil, cantons','GLAMOS (2026). Swiss Glacier Inventory 2023, release 2026, Glacier Monitoring Switzerland. CC BY 4.0; outlines processed into a 20 m exclusion buffer.']}
    (root/'docs/SWISS-GRAPH-AUDIT.json').write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n')
    print(json.dumps(report,ensure_ascii=False))
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('sources',type=pathlib.Path);p.add_argument('--root',type=pathlib.Path,default=pathlib.Path(__file__).resolve().parents[1]);p.add_argument('--bounds',type=float,nargs=4,default=DEFAULT_BOUNDS,metavar=('WEST','SOUTH','EAST','NORTH'));p.add_argument('--version',default=DEFAULT_VERSION);a=p.parse_args();build(a.sources,a.root,a.bounds,a.version)
