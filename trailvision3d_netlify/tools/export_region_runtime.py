"""Export a reviewed staging graph to a NEW local data directory.

This preserves every directed edge and node coordinate. Display LODs are built
separately. No source downloads, elevation interpolation or automatic deployment.
"""
import argparse
import gzip
import hashlib
import json
import sqlite3
from pathlib import Path


def encoded(value):
    return json.dumps(value, ensure_ascii=False, separators=(',', ':')).encode()


def sha(data):
    return hashlib.sha256(data).hexdigest()


def extra_huts(paths, bbox):
    import osmium
    result = {}
    class Handler(osmium.SimpleHandler):
        def way(self, way):
            tags = {tag.k: tag.v for tag in way.tags}
            if not tags.get('name') or tags.get('tourism') not in {'alpine_hut', 'wilderness_hut', 'hotel', 'hostel', 'guest_house', 'chalet'}:
                return
            points = [(n.location.lon, n.location.lat) for n in way.nodes if n.location.valid()]
            if len(points) < 2:
                return
            if points[0] == points[-1]:
                points.pop()
            lon, lat = [sum(p[i] for p in points) / len(points) for i in (0, 1)]
            if bbox[0] <= lon <= bbox[2] and bbox[1] <= lat <= bbox[3]:
                result[way.id] = {'type': 'way', 'id': way.id, 'center': {'lon': lon, 'lat': lat}, 'tags': tags}
    for path in paths:
        Handler().apply_file(str(path), locations=True, idx='flex_mem', filters=[osmium.filter.KeyFilter('tourism')])
    return list(result.values())


def export(folder, config, inputs, output):
    import numpy as np
    source = json.loads((folder / 'source-manifest.json').read_text())
    elevations = json.loads((folder / 'elevation-manifest.json').read_text())
    if config['id'] != source['regionId'] or config['bbox'] != source['bbox'] or elevations['sourceManifestHash'] != sha((folder / 'source-manifest.json').read_bytes()):
        raise ValueError('Mismatched region/elevation sources')
    output.mkdir(parents=True, exist_ok=False)
    db = sqlite3.connect(f'file:{folder / "region.sqlite"}?mode=ro', uri=True)
    rows = db.execute('SELECT id,lon,lat FROM nodes WHERE id IN (SELECT a FROM edges UNION SELECT b FROM edges) ORDER BY id').fetchall()
    ids = [row[0] for row in rows]
    if sha(np.asarray(ids, dtype='<i8').tobytes()) != elevations['nodeIdsHash']:
        raise ValueError('Elevation node order mismatch')
    mapping = {node: index for index, node in enumerate(ids)}
    nodes = [[lon, lat] for _, lon, lat in rows]
    coords = {node: (lon, lat) for node, lon, lat in db.execute('SELECT id,lon,lat FROM nodes')}
    metadata = {'bbox': config['bbox'], 'attribution': '© OpenStreetMap contributors', 'license': 'ODbL-1.0',
                'license_url': 'https://opendatacommons.org/licenses/odbl/1-0/', 'sources': source['sources']}
    index = {**metadata, 'version': config['routingVersion'], 'nodes': [], 'links': [], 'nodeFiles': [], 'linkFiles': [], 'fileHashes': {}}
    def write(name, value):
        data = encoded(value)
        if len(data) >= 25 * 1024 ** 2:
            raise ValueError('Asset exceeds hosting limit: ' + name)
        (output / name).write_bytes(data)
        return sha(data)
    for start in range(0, len(nodes), 100000):
        name = f'routing-nodes-{start // 100000 + 1:03}.json'
        index['nodeFiles'].append(name)
        index['fileHashes'][name] = write(name, nodes[start:start + 100000])
    links = []
    for a, b in db.execute('SELECT a,b FROM edges ORDER BY a,b'):
        links.append([mapping[a], mapping[b]])
        if len(links) == 100000:
            name = f'routing-links-{len(index["linkFiles"]) + 1:03}.json'
            index['linkFiles'].append(name)
            index['fileHashes'][name] = write(name, links)
            links = []
    if links:
        name = f'routing-links-{len(index["linkFiles"]) + 1:03}.json'
        index['linkFiles'].append(name)
        index['fileHashes'][name] = write(name, links)
    write('routing.json', index)
    raw = (folder / 'node-elevations.bin').read_bytes()
    if sha(raw) != elevations['hash'] or len(raw) != len(nodes) * 4:
        raise ValueError('Invalid elevation buffer')
    compressed = gzip.compress(raw, mtime=0)
    height_name = f'routing-csr-elevation-{sha(raw)[:12]}.bin.gz'
    (output / height_name).write_bytes(compressed)
    write('routing-elevations.json', {**elevations, 'format': 'node-elevation-v1', 'version': index['version'],
          'bbox': index['bbox'], 'sourceHashes': index['fileHashes'], 'missing': -32768, 'file': height_name})
    categories = {name: [] for name in ('towns', 'rocks', 'nature', 'huts')}
    for nid, lon, lat, raw_tags in db.execute('SELECT n.id,n.lon,n.lat,t.tags FROM node_tags t JOIN nodes n ON n.id=t.id ORDER BY n.id'):
        tags = json.loads(raw_tags)
        if not (tags.get('name') or tags.get('name:pl')):
            continue
        point = {'type': 'node', 'id': nid, 'lon': lon, 'lat': lat, 'tags': tags}
        if tags.get('place') in {'city', 'town', 'village', 'hamlet', 'suburb'}:
            categories['towns'].append(point)
        if tags.get('natural') in {'rock', 'stone', 'cliff'}:
            categories['rocks'].append(point)
        if tags.get('natural') in {'peak', 'saddle', 'spring', 'cave_entrance'} or tags.get('tourism') in {'viewpoint', 'attraction'} or 'historic' in tags:
            categories['nature'].append(point)
        if tags.get('tourism') in {'alpine_hut', 'wilderness_hut', 'hotel', 'hostel', 'guest_house', 'chalet'} or 'aerialway' in tags:
            categories['huts'].append(point)
    categories['huts'].extend(extra_huts([inputs / url.rsplit('/', 1)[1] for url in config['sources']], config['bbox']))
    for name, features in categories.items():
        write(name + '.json', {**metadata, 'elements': features})
    orientation = [p for p in categories['towns'] if p['tags'].get('place') in {'city', 'town', 'village'}]
    write('orientation-towns.json', orientation)
    colours = {}
    for wid, c in db.execute('SELECT DISTINCT way,colour FROM way_colours ORDER BY way,colour'):
        colours.setdefault(wid, set()).add(c)
    surface, trails, parts = [], [], []
    from prepare_region_osm import walkable
    def flush_surface():
        if not surface:
            return
        name = f'surface-elements-{len(parts) + 1:03}.json'
        write(name, surface)
        parts.append(name)
        surface.clear()
    for wid, raw_tags, raw_refs in db.execute('SELECT id,tags,refs FROM ways ORDER BY id'):
        tags = json.loads(raw_tags)
        if not walkable(tags):
            continue
        segments, segment = [], []
        for node in json.loads(raw_refs):
            if node in coords:
                lon, lat = coords[node]
                segment.append({'lon': lon, 'lat': lat})
            elif segment:
                if len(segment) >= 2:
                    segments.append(segment)
                segment = []
        if len(segment) >= 2:
            segments.append(segment)
        for number, geometry in enumerate(segments):
            way = {'type': 'way', 'id': f'{wid}:{number}', 'source_id': wid, 'tags': tags, 'geometry': geometry}
            surface.append(way)
            for c in sorted(colours.get(wid, [])):
                trails.append({**way, 'tags': {**tags, 'colour': c}})
            if len(surface) >= 4000:
                flush_surface()
    flush_surface()
    write('surface.json', {**metadata, 'elements': [], 'files': parts})
    trails.extend(p for p in categories['nature'] if p['tags'].get('tourism') == 'viewpoint')
    write('trails.json', {**metadata, 'elements': trails})
    write('manifest.json', {**metadata, 'routingVersion': index['version'], 'counts': {k: len(v) for k, v in categories.items()}, 'sourceSnapshot': source['sources'][0]['osmTimestamp']})
    db.close()
    print(json.dumps({'region': config['id'], 'nodes': len(nodes), 'files': len(list(output.iterdir())), 'catalogues': {k: len(v) for k, v in categories.items()}}), flush=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('folder', type=Path)
    parser.add_argument('--config', type=Path, required=True)
    parser.add_argument('--inputs', type=Path, required=True)
    parser.add_argument('--output', type=Path, required=True)
    args = parser.parse_args()
    export(args.folder.resolve(), json.loads(args.config.read_text()), args.inputs.resolve(), args.output.resolve())
