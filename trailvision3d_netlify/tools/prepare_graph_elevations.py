"""Offline preparation, never run by Pages. Requires numpy and rasterio.
python tools/prepare_graph_elevations.py --cache /tmp/trailvision-routing-elevation
The caller downloads the two public source files to dem.tif and geoid.tif.
No interpolation across missing cells, no replacement of unknown heights by 0.
"""
import argparse, base64, gzip, hashlib, json
from datetime import date
from pathlib import Path
import numpy as np
import rasterio

ROOT = Path(__file__).resolve().parents[1]
DEM_URL = 'https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_N50_00_E015_00_DEM/Copernicus_DSM_COG_10_N50_00_E015_00_DEM.tif'
GEOID_URL = 'https://cdn.proj.org/us_nga_egm08_25.tif'
def sha(data): return hashlib.sha256(data).hexdigest()

def bilinear(path, points):
    with rasterio.open(path) as src:
        if src.crs.to_epsg() not in (4326,4979): raise ValueError('Unexpected raster CRS')
        image = src.read(1, masked=True)
        transform = ~src.transform
        x = transform.a * points[:,0] + transform.b * points[:,1] + transform.c - .5
        y = transform.d * points[:,0] + transform.e * points[:,1] + transform.f - .5
        inside = (x >= -1e-7)&(y >= -1e-7)&(x <= src.width-1+1e-7)&(y <= src.height-1+1e-7)
        x=np.clip(x,0,src.width-1); y=np.clip(y,0,src.height-1)
        x0=np.floor(x).astype(int); y0=np.floor(y).astype(int)
        x1=np.minimum(x0+1,src.width-1);y1=np.minimum(y0+1,src.height-1)
        dx=x-x0;dy=y-y0
        values=[image[y0,x0],image[y0,x1],image[y1,x0],image[y1,x1]]
        valid=inside.copy()
        for v in values: valid &= ~np.ma.getmaskarray(v)&np.isfinite(v.data)&(v.data != -32767)
        result=(values[0]*(1-dx)*(1-dy)+values[1]*dx*(1-dy)+values[2]*(1-dx)*dy+values[3]*dx*dy).filled(np.nan)
        result[~valid]=np.nan
        return result, dict(width=src.width,height=src.height,transform=list(src.transform),bounds=list(src.bounds))

def prepare(cache):
    index=json.loads((ROOT/'public/data/routing.json').read_text())
    nodes=[]
    for name in index['nodeFiles']:
        data=(ROOT/'public/data'/name).read_bytes()
        if sha(data)!=index['fileHashes'][name]:raise ValueError('Graph source hash mismatch')
        nodes.extend(json.loads(data))
    points=np.array(nodes,dtype=np.float64)
    heights,dem_meta=bilinear(cache/'dem.tif',points)
    offsets,geoid_meta=bilinear(cache/'geoid.tif',points)
    if not np.all(np.isfinite(heights)&np.isfinite(offsets)):raise ValueError('Incomplete coverage — do not ship')
    if not np.all((heights>-100)&(heights<2500)&(offsets>25)&(offsets<60)):raise ValueError('Unexpected regional height/geoid range')
    # Interleaved physical EGM2008 heights in dm and geoid undulations in cm.
    packed=np.empty((len(nodes),2),dtype='<i2');packed[:,0]=np.rint(heights*10).astype('<i2');packed[:,1]=np.rint(offsets*100).astype('<i2')
    raw=packed.tobytes();compressed=gzip.compress(raw,compresslevel=9,mtime=0)
    folder=ROOT/'elevation-sources';folder.mkdir(exist_ok=True)
    encoded=base64.b64encode(compressed).decode();parts=[]
    for number,start in enumerate(range(0,len(encoded),120000)):
        name=f'part-{number:02d}.b64';content=encoded[start:start+120000]+'\n';(folder/name).write_text(content)
        parts.append(dict(file=name,sha256=sha(content.encode())))
    manifest=dict(format='node-elevation-v1',version=index['version'],bbox=index['bbox'],sourceHashes=index['fileHashes'],nodeCount=len(nodes),bytes=len(raw),hash=sha(raw),gzipBytes=len(compressed),gzipHash=sha(compressed),file=f'routing-csr-elevation-{sha(raw)[:12]}.bin.gz',missing=-32768,encoding='int16-dm-geoid-cm',verticalDatum='EGM2008 (EPSG:3855)',source='Copernicus GLO-30 Public (DSM), 2021 release',sampling='Bilinear from raster pixel centres; no missing-cell fill. Values rounded to 0.1 m, not 0.1 m accuracy.',preparedAt=date.today().isoformat(),coverage=dict(valid=len(nodes),missing=0,heightRange=[float(heights.min()),float(heights.max())],geoidRange=[float(offsets.min()),float(offsets.max())]),sources=[dict(url=DEM_URL,sha256=sha((cache/'dem.tif').read_bytes()),**dem_meta),dict(url=GEOID_URL,sha256=sha((cache/'geoid.tif').read_bytes()),**geoid_meta)],parts=parts)
    (folder/'index.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
    print(json.dumps(dict(nodes=len(nodes),bytes=len(raw),gzipBytes=len(compressed),parts=len(parts),coverage=manifest['coverage'])),flush=True)
if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('--cache',required=True,type=Path);prepare(parser.parse_args().cache)
