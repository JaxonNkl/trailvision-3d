"""Offline HD comparison for Sniezne Kotly. Downloads a bounded mosaic from native GUGiK WMTS tiles,
not an enlarged copy of the first pilot. Same licensed sources and extent.
python tools/prepare_map_pilot_hd.py --cache /tmp/trailvision-pilot-hd
Requires the GIS dependencies documented in prepare_map_pilot.py.
"""
import argparse
import gzip
import hashlib
import json
import math
import struct
import subprocess
import xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from pathlib import Path

import numpy as np
import rasterio
from rasterio.fill import fillnodata
from PIL import Image
from pyproj import Transformer
from rasterio.transform import from_origin,from_bounds
from rasterio.warp import reproject,Resampling,transform_bounds
from urllib.parse import urlencode
from prepare_map_pilot import ROOT, ORTHO, DTM, GEOID, fetch, coverage_url, sha

WMTS='https://mapy.geoportal.gov.pl/wss/service/PZGIK/ORTO/WMTS/StandardResolution'

def prepare_orthophoto(cache,bbox):
    capabilities=cache/'wmts.xml';fetch(WMTS+'?SERVICE=WMTS&REQUEST=GetCapabilities',capabilities)
    ns={'w':'http://www.opengis.net/wmts/1.0','o':'http://www.opengis.net/ows/1.1'}
    root=ET.fromstring(capabilities.read_bytes())
    matrix_set=next(m for m in root.findall('.//w:TileMatrixSet',ns) if m.findtext('o:Identifier',namespaces=ns)=='EPSG:2180')
    matrix=next(m for m in matrix_set.findall('w:TileMatrix',ns) if m.findtext('o:Identifier',namespaces=ns)=='EPSG:2180:14')
    scale=float(matrix.findtext('w:ScaleDenominator',namespaces=ns));top,left=map(float,matrix.findtext('w:TopLeftCorner',namespaces=ns).split())
    pixel=scale*.00028;tile_span=512*pixel
    west,south,east,north=transform_bounds('EPSG:4326','EPSG:2180',*bbox,densify_pts=21)
    col0=math.floor((west-left)/tile_span);col1=math.floor((east-left)/tile_span)
    row0=math.floor((top-north)/tile_span);row1=math.floor((top-south)/tile_span)
    positions=[(y,x) for y in range(row0,row1+1) for x in range(col0,col1+1)]
    if len(positions)>500:raise ValueError('Unexpected WMTS extent')
    mosaic=Image.new('RGB',((col1-col0+1)*512,(row1-row0+1)*512));sources=[]
    def download(position):
        row,col=position
        url=WMTS+'?'+urlencode(dict(SERVICE='WMTS',VERSION='1.0.0',REQUEST='GetTile',LAYER='ORTOFOTOMAPA',STYLE='default',FORMAT='image/jpeg',TILEMATRIXSET='EPSG:2180',TILEMATRIX='EPSG:2180:14',TILEROW=row,TILECOL=col))
        path=cache/f'wmts2180-14-{row}-{col}.jpg'
        metadata_path=cache/f'wmts2180-14-{row}-{col}.source.json'
        try:
            if not path.exists():
                if (cache/f'fallback2180-14-{row}-{col}.tif').exists():raise OSError('Use validated WCS fallback')
                subprocess.run(['curl','-sSfL','--max-time','30','--retry','1','--retry-all-errors','--retry-delay','1','--max-filesize','1200000',url,'-o',str(path)+'.part'],check=True)
                Path(str(path)+'.part').replace(path)
            with Image.open(path) as tile:
                if tile.size!=(512,512):raise ValueError('Unexpected WMTS tile size')
                image=tile.convert('RGB')
            metadata=json.loads(metadata_path.read_text()) if metadata_path.exists() else dict(kind='ortho-wmts',url=url,sha256=sha(path))
        except (OSError,ValueError,subprocess.CalledProcessError):
            tile_bbox=[left+col*tile_span,top-(row+1)*tile_span,left+(col+1)*tile_span,top-row*tile_span]
            fallback=cache/f'fallback2180-14-{row}-{col}.tif'
            fallback_url=coverage_url(ORTHO,'Orthoimagery_StandardResolution',tile_bbox,512).replace('EPSG%3A4326','EPSG%3A2180')
            fetch(fallback_url,fallback)
            with rasterio.open(fallback) as raster:
                if (raster.width,raster.height,raster.count)!=(512,512,3) or raster.crs.to_epsg()!=2180:raise ValueError('Unexpected fallback raster')
                if not np.allclose(list(raster.bounds),tile_bbox,rtol=0,atol=1e-8):raise ValueError('Incorrect fallback extent')
                image=Image.fromarray(raster.read().transpose(1,2,0))
            image.save(path,quality=98,subsampling=0)
            metadata=dict(kind='ortho-wcs-fallback',url=fallback_url,sha256=sha(fallback),unavailableWmts=url)
            metadata_path.write_text(json.dumps(metadata))
        return row,col,image,metadata
    with ThreadPoolExecutor(max_workers=2) as pool:
        for count,(row,col,image,metadata) in enumerate(pool.map(download,positions),1):
            mosaic.paste(image,((col-col0)*512,(row-row0)*512));sources.append(metadata)
            if count%32==0 or count==len(positions):print(f'WMTS {count}/{len(positions)} prepared',flush=True)
    image=np.asarray(mosaic).transpose(2,0,1);destination=np.empty((3,8192,8192),dtype='uint8')
    src_transform=from_origin(left+col0*tile_span,top-row0*tile_span,pixel,pixel)
    for band in range(3):reproject(source=image[band],destination=destination[band],src_transform=src_transform,src_crs='EPSG:2180',dst_transform=from_bounds(*bbox,8192,8192),dst_crs='EPSG:4326',resampling=Resampling.bilinear)
    pixels=destination.transpose(1,2,0)
    Image.fromarray(pixels).resize((1200,1200),Image.Resampling.LANCZOS).save(cache/'preview.jpg',quality=94)
    print('Black pixel fraction:',float(np.mean(np.all(pixels==0,axis=2))),flush=True)
    if np.mean(np.all(pixels==0,axis=2))>.005:raise ValueError('Missing HD orthophoto coverage')
    return Image.fromarray(pixels),sources

def prepare(cache):
    cache.mkdir(parents=True,exist_ok=True)
    old=json.loads((ROOT/'public/pilot-data/manifest.json').read_text())
    source=next(r for r in old['regions'] if r['id']=='kotly')
    west,south,east,north=source['bbox']
    output=ROOT/'public/pilot-data-v2';out=output/'kotly';out.mkdir(parents=True,exist_ok=True)
    mosaic,sources=prepare_orthophoto(cache,source['bbox'])
    path=cache/'terrain-1025.tif';terrain_url=coverage_url(DTM,'DTM_PL-KRON86-NH_TIFF',source['bbox'],1025);fetch(terrain_url,path)
    geoid=cache/'geoid.tif';fetch(GEOID,geoid)
    with rasterio.open(path) as raster:
        if raster.crs.to_epsg()!=4326 or (raster.width,raster.height)!=(1025,1025):raise ValueError('Unexpected terrain grid')
        if not np.allclose(list(raster.bounds),source['bbox'],atol=1e-8,rtol=0):raise ValueError('Incorrect terrain extent')
        heights=raster.read(1).astype('float32')
    good=np.isfinite(heights)&(heights>500)&(heights<3000);holes=int((~good).sum())
    if holes/heights.size>.001:raise ValueError(f'Too many missing heights: {holes}')
    if holes:heights=fillnodata(heights,mask=good.astype('uint8'),max_search_distance=12,smoothing_iterations=0)
    if not np.all(np.isfinite(heights)&(heights>500)&(heights<3000)):raise ValueError('Unresolved missing heights')
    xs=west+(np.arange(1025)+.5)*(east-west)/1025;ys=north-(np.arange(1025)+.5)*(north-south)/1025
    lon,lat=np.meshgrid(xs,ys)
    vertical=Transformer.from_pipeline(f'+proj=pipeline +step +proj=vgridshift +grids={geoid} +multiplier=1')
    _,_,ellipsoid=vertical.transform(lon,lat,heights);offset=ellipsoid-heights
    if not np.all((offset>30)&(offset<50)):raise ValueError('Incorrect height datum conversion')
    (out/'height-dm.bin').write_bytes(np.round(ellipsoid*10).astype('<i2').tobytes(order='C'))
    sources.append(dict(kind='terrain',url=terrain_url,sha256=sha(path),bbox=source['bbox']))
    for level in range(4):
        count=2**level;size=1024*count
        image=mosaic if size==8192 else mosaic.resize((size,size),Image.Resampling.LANCZOS)
        for row in range(count):
            folder=out/'ortho'/str(level)/str(row);folder.mkdir(parents=True,exist_ok=True)
            for col in range(count):image.crop((col*1024,row*1024,(col+1)*1024,(row+1)*1024)).save(folder/f'{col}.webp',quality=92,method=6)
        print(f'LOD {level} prepared',flush=True)
    files=[dict(path=str(p.relative_to(ROOT/'public')),bytes=p.stat().st_size,sha256=sha(p)) for p in sorted(out.rglob('*')) if p.is_file()]
    # Preserve exact old coverage and imagery as a selectable A/B baseline.
    baseline={**source,'assetRoot':'pilot-data/kotly','focus':[15.560,50.7835],'range':2400,'heading':180}
    hd={**baseline,'assetRoot':'pilot-data-v2/kotly','gridSize':1025,'imagerySize':8192,'maxImageLevel':3,'tileSize':1024,'interpolatedGapCells':holes,'gridCells':int(heights.size),'sourceNormalHeightRange':[round(float(heights.min()),1),round(float(heights.max()),1)],'verticalOffsetRange':[round(float(offset.min()),3),round(float(offset.max()),3)],'files':files,'totalBytes':sum(p['bytes'] for p in files),'sources':sources,'baseline':baseline}
    giewont={**next(r for r in old['regions'] if r['id']=='giewont'),'assetRoot':'pilot-data/giewont'}
    manifest={**old,'version':2,'preparedAt':datetime.now(timezone.utc).isoformat(),'regions':[hd,giewont],'notes':'HD covers Sniezne Kotly only. Original Giewont remains as the first pilot. No Google or OpenTopography API access.'}
    (output/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
    # Ship compact build inputs, not hundreds of individually committed tiles.
    # The checked-in pack index verifies each compressed pack and output file.
    paths=[p for p in sorted(output.rglob('*')) if p.is_file()]
    packs=ROOT/'pilot-sources/hd-v2';packs.mkdir(parents=True,exist_ok=True)
    batches=[];batch=[];batch_bytes=0
    for p in paths:
        if batch and batch_bytes+p.stat().st_size>4_000_000:batches.append(batch);batch=[];batch_bytes=0
        batch.append(p);batch_bytes+=p.stat().st_size
    if batch:batches.append(batch)
    index=[]
    for number,batch in enumerate(batches):
        descriptions=[dict(path=str(p.relative_to(ROOT/'public')),bytes=p.stat().st_size,sha256=sha(p)) for p in batch]
        header=json.dumps(descriptions,separators=(',',':')).encode()
        payload=b'TVP2'+struct.pack('<I',len(header))+header+b''.join(p.read_bytes() for p in batch)
        packed=gzip.compress(payload,compresslevel=6,mtime=0)
        name=f'part-{number:02d}.tvpack.gz';file=packs/name;file.write_bytes(packed)
        index.append(dict(file=name,bytes=len(packed),sha256=sha(file),unpackedBytes=len(payload),files=descriptions))
    (packs/'index.json').write_text(json.dumps(dict(version=2,packs=index),ensure_ascii=False,indent=2)+'\n')
    print(json.dumps(dict(packs=len(index),outputFiles=len(paths),dataBytes=hd['totalBytes'],missingCells=holes,sourceHeightRange=hd['sourceNormalHeightRange']),ensure_ascii=False),flush=True)

if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('--cache',type=Path,required=True)
    prepare(parser.parse_args().cache)
