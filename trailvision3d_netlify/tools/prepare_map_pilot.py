"""Prepare two bounded, self-hosted GUGiK pilot patches; never run at browser startup.

Python: rasterio 1.5.2 (BSD), pyproj 3.8.0 (MIT), Pillow 13.0.0 (HPND).
Usage: python tools/prepare_map_pilot.py --cache /tmp/trailvision-pilot-source
Downloads <= 2 x 2048px ortho + 257px DTM, plus one CC BY geoid grid.
No credentials, paid services, whole-country downloads or production changes.
"""
import argparse
import hashlib
import json
import math
import subprocess
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlencode

import numpy as np
import rasterio
from rasterio.fill import fillnodata
from pyproj import Transformer, Geod
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
REGIONS = [
    dict(id="giewont", name="Giewont · Tatry", bbox=[19.918,49.244,19.949,49.265], focus=[19.934,49.250], heading=175, range=3400),
    dict(id="kotly", name="Śnieżne Kotły · Karkonosze", bbox=[15.543,50.7783,15.577,50.794], focus=[15.560,50.783], heading=180, range=3200),
]
DTM = "https://mapy.geoportal.gov.pl/wss/service/PZGIK/NMT/GRID1/WCS/DigitalTerrainModelFormatTIFF"
ORTHO = "https://mapy.geoportal.gov.pl/wss/service/PZGIK/ORTO/WCS/StandardResolution"
GEOID = "https://cdn.proj.org/pl_gugik_geoid2011-PL-KRON86-NH.tif"

def fetch(url, path):
    if not path.exists():
        subprocess.run(["curl", "-sSfL", "--max-time", "60", "--max-filesize", "40000000", url, "-o", str(path)+".part"], check=True)
        Path(str(path)+".part").replace(path)

def coverage_url(endpoint, coverage, bbox, size):
    return endpoint+"?"+urlencode(dict(SERVICE="WCS", VERSION="1.0.0", REQUEST="GetCoverage", FORMAT="image/tiff" if endpoint==DTM else "GEOTIFF", COVERAGE=coverage, BBOX=",".join(map(str,bbox)), CRS="EPSG:4326", RESPONSE_CRS="EPSG:4326", WIDTH=size, HEIGHT=size))

def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def prepare(cache):
    cache.mkdir(parents=True, exist_ok=True)
    geoid = cache/"geoid.tif"
    fetch(GEOID, geoid)
    # Official grid encodes the geographic-to-vertical offset. multiplier=+1
    # adds its undulation to KRON86 normal heights to obtain ellipsoidal heights.
    vertical = Transformer.from_pipeline(f"+proj=pipeline +step +proj=vgridshift +grids={geoid} +multiplier=1")
    prepared=[]
    for region in REGIONS:
        key=region["id"]; bbox=region["bbox"]; west,south,east,north=bbox
        geod=Geod(ellps="WGS84")
        area=abs(geod.polygon_area_perimeter([west,east,east,west],[south,south,north,north])[0])
        if area>7_000_000: raise ValueError("Pilot exceeds bounded WCS area")
        out=ROOT/"public"/"pilot-data"/key; out.mkdir(parents=True,exist_ok=True)
        urls={"terrain":coverage_url(DTM,"DTM_PL-KRON86-NH_TIFF",bbox,257),"ortho":coverage_url(ORTHO,"Orthoimagery_StandardResolution",bbox,2048)}
        for kind,url in urls.items(): fetch(url,cache/f"{kind}-{key}.tif")
        with rasterio.open(cache/f"terrain-{key}.tif") as source:
            if source.crs.to_epsg()!=4326 or (source.width,source.height)!=(257,257): raise ValueError("Unexpected DTM grid")
            heights=source.read(1).astype("float32")
            good=np.isfinite(heights)&(heights>500)&(heights<3000)
            holes=int((~good).sum())
            if holes/heights.size>.001: raise ValueError("Too many source gaps; do not invent missing terrain")
            if holes:
                heights=fillnodata(heights,mask=good.astype("uint8"),max_search_distance=3,smoothing_iterations=0)
            if not np.all(np.isfinite(heights)&(heights>500)&(heights<3000)): raise ValueError("Unresolved source gaps")
            xs=west+(np.arange(257)+.5)*(east-west)/257
            ys=north-(np.arange(257)+.5)*(north-south)/257
            lon,lat=np.meshgrid(xs,ys)
            _,_,ellipsoid=vertical.transform(lon,lat,heights)
            correction=ellipsoid-heights
            if not np.all((correction>30)&(correction<50)): raise ValueError("Unexpected vertical datum correction")
            # Decimetres quantize data size, not source accuracy. Raster values
            # remain at pixel CENTRES; consumers must account for the half-cell.
            dm=np.round(ellipsoid*10).astype("<i2")
            terrain=out/"height-dm.bin"; terrain.write_bytes(dm.tobytes(order="C"))
        with rasterio.open(cache/f"ortho-{key}.tif") as source:
            if source.crs.to_epsg()!=4326 or (source.width,source.height,source.count)!=(2048,2048,3): raise ValueError("Unexpected ortho grid")
            image=Image.fromarray(source.read().transpose(1,2,0))
            # Reject empty imagery instead of silently presenting a blank map.
            if np.mean(np.all(np.asarray(image)==0,axis=2))>.005: raise ValueError("Missing ortho coverage")
            for level in range(3):
                count=2**level; size=512*count
                resized=image.resize((size,size),Image.Resampling.LANCZOS) if size!=2048 else image
                for y in range(count):
                    folder=out/"ortho"/str(level)/str(y); folder.mkdir(parents=True,exist_ok=True)
                    for x in range(count):
                        resized.crop((x*512,y*512,(x+1)*512,(y+1)*512)).save(folder/f"{x}.webp",quality=88,method=6)
        files=[dict(path=str(p.relative_to(ROOT/"public")),bytes=p.stat().st_size,sha256=sha(p)) for p in sorted(out.rglob("*")) if p.is_file()]
        region={**region,"areaKm2":round(area/1e6,2),"gridSize":257,"imagerySize":2048,"maxImageLevel":2,"tileSize":512,"sourceNormalHeightRange":[round(float(heights.min()),1),round(float(heights.max()),1)],"verticalOffsetRange":[round(float(correction.min()),3),round(float(correction.max()),3)],"interpolatedGapCells":holes,"gridCells":int(heights.size),"sourceUrls":urls,"sourceHashes":{k:sha(cache/f"{k}-{key}.tif") for k in urls},"files":files,"totalBytes":sum(f["bytes"] for f in files)}
        prepared.append(region)
    manifest=dict(version=1,preparedAt=datetime.now(timezone.utc).isoformat(),sourceAcquisitionDates="Niepotwierdzone; data przygotowania nie jest datą nalotu ani pomiaru.",terrainDatum="PL-KRON86-NH (EPSG:9650), converted to ETRF2000-PL ellipsoidal heights with GUGiK geoid2011 via PROJ; geographic coordinates WGS84 from WCS. No survey-grade epoch transformation.",geoid=dict(url=GEOID,sha256=sha(geoid),license="CC BY 4.0",credit="© Główny Urząd Geodezji i Kartografii; siatka przetworzona przez OSGeo PROJ-data",licenseUrl="https://github.com/OSGeo/PROJ-data/blob/master/pl_gugik/pl_gugik_README.txt"),regions=prepared)
    (ROOT/"public"/"pilot-data"/"manifest.json").write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+"\n")
    print(json.dumps({r["id"]:{"bytes":r["totalBytes"],"interpolated":r["interpolatedGapCells"],"heightRange":r["sourceNormalHeightRange"]} for r in prepared},ensure_ascii=False))

if __name__=="__main__":
    parser=argparse.ArgumentParser();parser.add_argument("--cache",type=Path,required=True)
    prepare(parser.parse_args().cache)
