"""Offline multi-tile GLO-30 heights, bound to sorted original routing node IDs.

python tools/prepare_region_elevations.py STAGING --dem-cache CACHE
Requires numpy and rasterio. Does not write to the application's public data.
"""
import argparse
import hashlib
import json
import math
import sqlite3
from contextlib import ExitStack
from pathlib import Path


def sha(path):
    digest = hashlib.sha256()
    with path.open('rb') as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b''):
            digest.update(block)
    return digest.hexdigest()


def sample_grid(image, transform, points):
    import numpy as np
    inverse = ~transform
    x = inverse.a * points[:, 0] + inverse.b * points[:, 1] + inverse.c - .5
    y = inverse.d * points[:, 0] + inverse.e * points[:, 1] + inverse.f - .5
    valid = (x >= -1e-7) & (y >= -1e-7) & (x <= image.shape[1] - 1 + 1e-7) & (y <= image.shape[0] - 1 + 1e-7)
    x, y = np.clip(x, 0, image.shape[1] - 1), np.clip(y, 0, image.shape[0] - 1)
    x0, y0 = np.floor(x).astype(int), np.floor(y).astype(int)
    x1, y1 = np.minimum(x0 + 1, image.shape[1] - 1), np.minimum(y0 + 1, image.shape[0] - 1)
    dx, dy = x - x0, y - y0
    values = [image[y0, x0], image[y0, x1], image[y1, x0], image[y1, x1]]
    for value in values:
        valid &= np.isfinite(value) & (value != -32767)
    result = values[0] * (1 - dx) * (1 - dy) + values[1] * dx * (1 - dy) + values[2] * (1 - dx) * dy + values[3] * dx * dy
    result[~valid] = np.nan
    return result


def mosaic_heights(paths, points):
    import numpy as np
    import rasterio
    from rasterio.merge import merge
    # Read a small halo around the requested region. Adjacent tiles provide
    # interpolation neighbours across degree seams; missing cells remain NaN.
    pad = 2 / 3600
    bounds = [float(points[:, 0].min() - pad), float(points[:, 1].min() - pad),
              float(points[:, 0].max() + pad), float(points[:, 1].max() + pad)]
    with ExitStack() as stack:
        rasters = [stack.enter_context(rasterio.open(path)) for path in paths]
        rasters = [src for src in rasters if src.bounds.left < bounds[2] and src.bounds.right > bounds[0] and src.bounds.bottom < bounds[3] and src.bounds.top > bounds[1]]
        if not rasters or any(src.crs.to_epsg() != 4326 for src in rasters):
            raise ValueError('Missing DEM tiles or unexpected CRS')
        image, transform = merge(rasters, bounds=bounds, dtype='float32', nodata=np.nan, target_aligned_pixels=True)
        heights = sample_grid(image[0], transform, points)
        used = [str(src.name) for src in rasters]
    return heights, used


def geoid_heights(path, points):
    import numpy as np
    import rasterio
    from rasterio.windows import Window, from_bounds
    with rasterio.open(path) as src:
        if src.crs.to_epsg() not in (4326, 4979):
            raise ValueError('Unexpected geoid CRS')
        pad = max(abs(src.transform.a), abs(src.transform.e)) * 2
        window = from_bounds(float(points[:, 0].min() - pad), float(points[:, 1].min() - pad),
                             float(points[:, 0].max() + pad), float(points[:, 1].max() + pad), src.transform)
        window = Window(math.floor(window.col_off), math.floor(window.row_off), math.ceil(window.width) + 2, math.ceil(window.height) + 2)
        image = src.read(1, window=window, masked=True).astype('float64').filled(np.nan)
        return sample_grid(image, src.window_transform(window), points)


def prepare(folder, cache):
    import numpy as np
    manifest = json.loads((folder / 'source-manifest.json').read_text())
    db = sqlite3.connect(f'file:{folder / "region.sqlite"}?mode=ro', uri=True)
    rows = np.fromiter(db.execute('SELECT id,lon,lat FROM nodes WHERE id IN (SELECT a FROM edges UNION SELECT b FROM edges) ORDER BY id'),
                       dtype=[('id', '<i8'), ('lon', '<f8'), ('lat', '<f8')])
    db.close()
    if not len(rows):
        raise ValueError('Empty routing network')
    points = np.column_stack([rows['lon'], rows['lat']])
    heights, used = mosaic_heights(sorted(cache.glob('Copernicus*.tif')), points)
    geoid = geoid_heights(cache / 'geoid.tif', points)
    if not np.all(np.isfinite(heights) & np.isfinite(geoid)):
        raise ValueError('Incomplete raster coverage; keep unknown heights unknown')
    if not np.all((heights > -100) & (heights < 3000) & (geoid > 25) & (geoid < 60)):
        raise ValueError('Unexpected Carpathian elevation/geoid range')
    packed = np.empty((len(rows), 2), dtype='<i2')
    packed[:, 0], packed[:, 1] = np.rint(heights * 10), np.rint(geoid * 100)
    raw = packed.tobytes()
    path = folder / 'node-elevations.bin'
    path.write_bytes(raw)
    sources = json.loads((cache / 'sources.json').read_text())
    names = {Path(path).name for path in used} | {'geoid.tif'}
    selected = [record for record in sources if record['file'] in names]
    for record in selected:
        if sha(cache / record['file']) != record['sha256']:
            raise ValueError('Raster source hash mismatch')
    result = {'format': 'osm-id-elevations-v1', 'regionId': manifest['regionId'],
              'sourceManifestHash': sha(folder / 'source-manifest.json'),
              'nodeIdsHash': hashlib.sha256(rows['id'].tobytes()).hexdigest(),
              'nodeCount': len(rows), 'bytes': len(raw), 'hash': hashlib.sha256(raw).hexdigest(),
              'encoding': 'int16-dm-geoid-cm', 'verticalDatum': 'EGM2008 (EPSG:3855)',
              'source': 'Copernicus GLO-30 Public (DSM), 2021 release', 'sources': selected,
              'coverage': {'valid': len(rows), 'missing': 0, 'heightRange': [float(heights.min()), float(heights.max())], 'geoidRange': [float(geoid.min()), float(geoid.max())]},
              'sampling': 'Bilinear at pixel centres, degree-seam halo. No missing-cell fill. Rounding to 0.1 m is not measurement accuracy.'}
    (folder / 'elevation-manifest.json').write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n')
    print(json.dumps({'regionId': result['regionId'], 'nodeCount': len(rows), 'coverage': result['coverage']}), flush=True)
    return result


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('folder', type=Path)
    parser.add_argument('--dem-cache', type=Path, required=True)
    args = parser.parse_args()
    prepare(args.folder.resolve(), args.dem_cache.resolve())
