"""Offline connectivity and memory audit of staging data; not a runtime exporter.

Needs numpy==2.0.2 and scipy==1.13.1. Run after prepare_region_osm.py:
python tools/audit_region_osm.py /path/to/staging-directory
"""
import argparse
import json
import sqlite3
import time
from pathlib import Path

SAMPLES = {
    'Świeradów-Zdrój': [15.336, 50.909],
    'Stóg Izerski': [15.31, 50.891],
    'Szrenica': [15.513, 50.792],
    'Śnieżka': [15.7397, 50.7364],
    'Wielka Sowa': [16.485, 50.68],
    'Szczeliniec Wielki': [16.341, 50.484],
    'Śnieżnik': [16.848, 50.207],
    'Praděd': [17.231, 50.083],
    'Biskupia Kopa': [17.429, 50.256],
    'Prudnik': [17.575, 50.32],
    'Oybin': [14.742, 50.842],
}
PAIRS = [
    ('Świeradów-Zdrój', 'Stóg Izerski'), ('Szrenica', 'Śnieżka'),
    ('Śnieżka', 'Wielka Sowa'), ('Szczeliniec Wielki', 'Śnieżnik'),
    ('Śnieżnik', 'Praděd'), ('Praděd', 'Biskupia Kopa'),
    ('Oybin', 'Świeradów-Zdrój'), ('Świeradów-Zdrój', 'Prudnik'),
]


def current_array_budget(node_count, edge_count, max_degree=0):
    arrays = {'coordinatesEncoded': node_count * 8,
              'offsetsEncoded': node_count * 2 if max_degree <= 65535 else (node_count + 1) * 4,
              'targets': edge_count * 4, 'component': node_count * 4, 'derivedLengths': edge_count * 8}
    return arrays, [key for key, size in arrays.items() if size >= 25 * 1024 ** 2]


def audit_cases(manifest):
    samples = manifest.get('auditSamples', SAMPLES if manifest['regionId'] == 'sudety' else None)
    pairs = manifest.get('auditPairs', PAIRS if manifest['regionId'] == 'sudety' else None)
    if not isinstance(samples, dict) or not samples or not isinstance(pairs, list) or not pairs:
        raise ValueError('Missing audit cases for this region')
    import math
    w, s, e, n = manifest['bbox']
    for name, point in samples.items():
        if not isinstance(name, str) or not isinstance(point, list) or len(point) != 2 or not all(isinstance(v, (int, float)) and math.isfinite(v) for v in point) or not (w <= point[0] <= e and s <= point[1] <= n):
            raise ValueError('Audit sample is outside its region')
    if any(not isinstance(pair, (list, tuple)) or len(pair) != 2 or any(name not in samples for name in pair) for pair in pairs):
        raise ValueError('Invalid audit route endpoints')
    return samples, pairs


def partition_preview(np, coords, targets, offsets, bbox):
    # Each directed edge belongs to its source node's cell. Boundary target
    # nodes are counted as ghosts; the original global OSM IDs must be retained.
    size = 0.5
    w, s, e, n = bbox
    nx, ny = int(np.ceil((e - w) / size)), int(np.ceil((n - s) / size))
    x = np.minimum(nx - 1, np.floor((coords[:, 0] - w) / size)).astype(np.int32)
    y = np.minimum(ny - 1, np.floor((coords[:, 1] - s) / size)).astype(np.int32)
    tiles = y * nx + x
    owner = np.repeat(tiles, np.diff(offsets))
    cross = owner != tiles[targets]
    ghost_pairs = np.unique(owner[cross].astype(np.int64) * len(coords) + targets[cross])
    ghosts = np.bincount(ghost_pairs // len(coords), minlength=nx * ny)
    nodes = np.bincount(tiles, minlength=nx * ny)
    edges = np.bincount(owner, minlength=nx * ny)
    result = []
    for tile in range(nx * ny):
        if not nodes[tile]:
            continue
        col, row = tile % nx, tile // nx
        count = int(nodes[tile] + ghosts[tile])
        arrays, exceeded = current_array_budget(count, int(edges[tile]))
        result.append({'id': f'{col}-{row}', 'bbox': [w + col * size, s + row * size, min(e, w + (col + 1) * size), min(n, s + (row + 1) * size)],
                       'ownedNodes': int(nodes[tile]), 'boundaryTargetNodes': int(ghosts[tile]), 'directedEdges': int(edges[tile]),
                       'encodedArrayBytes': arrays, 'originalOsmIdBytes': count * 8, 'arraysOverLimit': exceeded})
    if sum(tile['directedEdges'] for tile in result) != len(targets):
        raise ValueError('Partition lost an edge')
    return {'cellDegrees': size, 'crossCellDirectedEdges': int(np.count_nonzero(cross)), 'tiles': result,
            'stage': 'Ownership and boundary-size audit only. No tile files or cross-tile runtime router yet.'}


def audit(folder):
    import numpy as np
    from scipy.sparse import csr_matrix
    from scipy.sparse.csgraph import connected_components, dijkstra
    started = time.perf_counter()
    db = sqlite3.connect(f'file:{folder / "region.sqlite"}?mode=ro', uri=True)
    manifest = json.loads((folder / 'source-manifest.json').read_text())
    samples, pairs = audit_cases(manifest)
    edges = np.fromiter((v for row in db.execute('SELECT a,b FROM edges ORDER BY a,b') for v in row), dtype=np.int64).reshape(-1, 2)
    ids = np.unique(edges)
    if not len(ids):
        raise ValueError('No routable network to audit')
    records = np.fromiter(db.execute('SELECT id,lon,lat FROM nodes ORDER BY id'), dtype=[('id', '<i8'), ('lon', '<f8'), ('lat', '<f8')])
    at = np.searchsorted(records['id'], ids)
    if not np.array_equal(records['id'][at], ids):
        raise ValueError('Edges refer to missing OSM nodes')
    coords = np.column_stack([records['lon'][at], records['lat'][at]])
    del records
    a = np.searchsorted(ids, edges[:, 0]).astype(np.uint32)
    b = np.searchsorted(ids, edges[:, 1]).astype(np.uint32)
    del edges
    offsets = np.zeros(len(ids) + 1, dtype=np.uint32)
    np.cumsum(np.bincount(a, minlength=len(ids)), out=offsets[1:])
    p, q = np.radians(coords[a]), np.radians(coords[b])
    delta = q - p
    h = np.sin(delta[:, 1] / 2) ** 2 + np.cos(p[:, 1]) * np.cos(q[:, 1]) * np.sin(delta[:, 0] / 2) ** 2
    lengths = 12742000 * np.arcsin(np.minimum(1, np.sqrt(h)))
    del p, q, delta, h, a
    matrix = csr_matrix((lengths, b, offsets), shape=(len(ids), len(ids)))
    components, labels = connected_components(matrix, directed=True, connection='weak')
    sizes = np.bincount(labels)
    main = int(np.argmax(sizes))
    partitions = partition_preview(np, coords, b, offsets, manifest['bbox'])
    selected = {}
    c = np.radians(coords)
    for name, point in samples.items():
        lon, lat = np.radians(point)
        h = np.sin((c[:, 1] - lat) / 2) ** 2 + np.cos(lat) * np.cos(c[:, 1]) * np.sin((c[:, 0] - lon) / 2) ** 2
        distances = 12742000 * np.arcsin(np.minimum(1, np.sqrt(h)))
        nearby = np.where((distances < 250) & (labels == main))[0]
        if not len(nearby):
            nearby = np.where(distances < 250)[0]
        if len(nearby):
            node = int(nearby[np.argmin(distances[nearby])])
            selected[name] = {'index': node, 'osmNodeId': int(ids[node]), 'point': coords[node].tolist(), 'snapMetres': round(float(distances[node]), 2), 'mainComponent': bool(labels[node] == main)}
        else:
            selected[name] = {'error': 'No accessible node within 250 m of the approximate audit point'}
    routes = []
    for start, end in pairs:
        source, target = selected[start], selected[end]
        if 'index' not in source or 'index' not in target:
            routes.append({'start': start, 'end': end, 'connected': False, 'reason': 'Audit point did not snap'})
            continue
        t = time.perf_counter()
        distances, previous = dijkstra(matrix, directed=True, indices=source['index'], return_predecessors=True)
        distance = distances[target['index']]
        connected = bool(np.isfinite(distance))
        result = {'start': start, 'end': end, 'connected': connected, 'auditSeconds': round(time.perf_counter() - t, 3)}
        if connected:
            path = [target['index']]
            while path[-1] != source['index']:
                node = int(previous[path[-1]])
                if node < 0 or len(path) > len(ids):
                    raise ValueError('Invalid shortest path')
                path.append(node)
            result.update({'distanceMetres': round(float(distance), 1), 'originalPoints': len(path), 'withinCurrent12000PointLimit': len(path) <= 12000})
        routes.append(result)
    arrays, too_large = current_array_budget(len(ids), len(b), int(np.max(np.diff(offsets))))
    result = {'regionId': manifest['regionId'], 'routableNodes': len(ids), 'directedEdges': len(b),
              'weakComponents': int(components), 'largestComponentNodes': int(sizes[main]),
              'estimatedRuntimeArrayBytes': len(ids) * (16 + 4 + 4 + 8) + 4 + len(b) * (4 + 8),
              'memoryNote': 'Typed arrays only; excludes grid, heap, temporary loading buffers, Cesium and UI. Not a browser RAM measurement.',
              'encodedArrayBytes': arrays, 'arraysOverCurrentValidationLimit': too_large,
              'fitsCurrentArraySizeLimits': not bool(too_large),
              'zeroLengthDirectedEdges': int(np.count_nonzero(lengths == 0)),
              'partitionPreview': partitions,
              'samples': selected, 'routes': routes, 'seconds': round(time.perf_counter() - started, 2),
              'limitations': ['Connectivity audit of mapped pedestrian network, not field verification or recommended hiking itineraries',
                              'Approximate test coordinates, no altitude audit at this stage',
                              'Dijkstra timing is offline SciPy, not browser Worker timing']}
    db.close()
    (folder / 'connectivity-audit.json').write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n')
    print(json.dumps({k: v for k, v in result.items() if k not in ('samples', 'routes', 'partitionPreview')}, ensure_ascii=False, indent=2), flush=True)
    print(json.dumps(routes, ensure_ascii=False, indent=2), flush=True)
    return result


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('folder', type=Path)
    audit(parser.parse_args().folder.resolve())
