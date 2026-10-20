"""Offline, ID-preserving OSM preparation. Never writes to public/data.

python tools/prepare_region_osm.py --config tools/regions/sudety.json \
  --inputs /path/to/pbf --output /path/to/new-staging-directory

PBF import needs osmium==4.3.0 (BSD-2-Clause). SQLite preparation and tests use
only Python's standard library. Keep large source and staging files outside Git.
"""
import argparse
import datetime
import hashlib
import json
import math
import sqlite3
from pathlib import Path

LOW_ROADS = {'path', 'footway', 'pedestrian', 'steps', 'track', 'service',
             'residential', 'living_street', 'unclassified', 'tertiary', 'tertiary_link'}
EXPLICIT_ROADS = {'tertiary', 'tertiary_link', 'secondary', 'secondary_link', 'primary', 'primary_link', 'road', 'cycleway', 'bridleway'}
YES = {'yes', 'designated', 'permissive'}
NO = {'no', 'private', 'use_sidepath'}
COLOURS = {'red', 'blue', 'green', 'yellow', 'black', 'white', 'orange', 'purple'}


def denied(tags):
    return (tags.get('foot') in NO or
            (tags.get('access') in {'no', 'private'} and tags.get('foot') not in YES) or
            any(key in tags for key in ('foot:conditional', 'access:conditional', 'oneway:foot:conditional')) or
            tags.get('highway') == 'construction' or tags.get('motorroad') == 'yes')


def walkable(tags):
    road = tags.get('highway')
    return not denied(tags) and (road in LOW_ROADS or (road in EXPLICIT_ROADS and tags.get('foot') in YES))


def direction(tags):
    # Vehicle oneway does not govern pedestrians.
    value = tags.get('oneway:foot', 'no')
    if value in {'yes', '1', 'true'}:
        return 1
    if value == '-1':
        return -1
    if value in {'no', '0', 'false'}:
        return 0
    return None  # Unknown pedestrian direction is not guessed.


def colour(tags):
    value = tags.get('colour') or tags.get('color') or tags.get('osmc:symbol', '').split(':')[0]
    return value if value in COLOURS else None


def digest(path):
    result = hashlib.sha256()
    with path.open('rb') as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b''):
            result.update(block)
    return result.hexdigest()


def validate_snapshots(stamps):
    if not stamps or any(not stamp for stamp in stamps) or len(set(stamps)) != 1:
        raise ValueError('Source extracts must have the same known OSM replication timestamp')
    return stamps[0]


class RegionStore:
    def __init__(self, path, bbox):
        if len(bbox) != 4 or not all(isinstance(v, (int, float)) and math.isfinite(v) for v in bbox) or not (-180 <= bbox[0] < bbox[2] <= 180 and -90 <= bbox[1] < bbox[3] <= 90):
            raise ValueError('Invalid region bounding box')
        self.bbox = bbox
        self.db = sqlite3.connect(path)
        self.db.executescript('''
        PRAGMA journal_mode=OFF;
        PRAGMA synchronous=OFF;
        CREATE TABLE nodes(id INTEGER PRIMARY KEY, lon REAL NOT NULL, lat REAL NOT NULL);
        CREATE TABLE node_tags(id INTEGER PRIMARY KEY, version INTEGER NOT NULL, tags TEXT NOT NULL);
        CREATE TABLE ways(id INTEGER PRIMARY KEY, version INTEGER NOT NULL, tags TEXT NOT NULL, refs TEXT NOT NULL);
        CREATE TABLE relations(id INTEGER PRIMARY KEY, version INTEGER NOT NULL, tags TEXT NOT NULL, members TEXT NOT NULL);
        CREATE TABLE edges(a INTEGER NOT NULL, b INTEGER NOT NULL, PRIMARY KEY(a,b)) WITHOUT ROWID;
        CREATE TABLE way_colours(way INTEGER NOT NULL, colour TEXT NOT NULL, relation INTEGER NOT NULL, PRIMARY KEY(way,colour,relation)) WITHOUT ROWID;
        ''')

    def inside(self, lon, lat):
        w, s, e, n = self.bbox
        return w <= lon <= e and s <= lat <= n

    def put_node(self, node_id, lon, lat):
        if not self.inside(lon, lat):
            return False
        # Coordinates are exact OSM E7 values, not a spatial join key.
        old = self.db.execute('SELECT lon,lat FROM nodes WHERE id=?', (node_id,)).fetchone()
        if old and old != (lon, lat):
            raise ValueError(f'Conflicting coordinates for OSM node {node_id}; align source snapshots')
        if not old:
            self.db.execute('INSERT INTO nodes VALUES(?,?,?)', (node_id, lon, lat))
        return True

    def tagged_node(self, node_id, version, tags):
        self.db.execute('INSERT INTO node_tags VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET version=excluded.version,tags=excluded.tags WHERE excluded.version>node_tags.version',
                        (node_id, version, json.dumps(tags, sort_keys=True)))

    def way(self, way_id, version, tags, refs):
        self.db.execute('INSERT INTO ways VALUES(?,?,?,?) ON CONFLICT(id) DO UPDATE SET version=excluded.version,tags=excluded.tags,refs=excluded.refs WHERE excluded.version>ways.version',
                        (way_id, version, json.dumps(tags, sort_keys=True), json.dumps(refs)))

    def relation(self, relation_id, version, tags, members):
        self.db.execute('INSERT INTO relations VALUES(?,?,?,?) ON CONFLICT(id) DO UPDATE SET version=excluded.version,tags=excluded.tags,members=excluded.members WHERE excluded.version>relations.version',
                        (relation_id, version, json.dumps(tags, sort_keys=True), json.dumps(members)))

    def build(self):
        # Build once after merging all sources, never reconnect across missing nodes.
        self.db.execute('DELETE FROM edges')
        self.db.execute('DELETE FROM way_colours')
        restricted = {node_id for node_id, tags in self.db.execute('SELECT id,tags FROM node_tags') if denied(json.loads(tags))}
        counts = {'excludedWays': 0, 'missingEndpointSegments': 0, 'restrictedNodeSegments': 0, 'unknownDirectionWays': 0}
        for _, tags_json, refs_json in self.db.execute('SELECT id,tags,refs FROM ways ORDER BY id'):
            tags, refs = json.loads(tags_json), json.loads(refs_json)
            if not walkable(tags):
                counts['excludedWays'] += 1
                continue
            way_direction = direction(tags)
            if way_direction is None:
                counts['unknownDirectionWays'] += 1
                continue
            for a, b in zip(refs, refs[1:]):
                if a == b:
                    continue
                if a in restricted or b in restricted:
                    counts['restrictedNodeSegments'] += 1
                    continue
                if self.db.execute('SELECT count(*) FROM nodes WHERE id IN (?,?)', (a, b)).fetchone()[0] != 2:
                    counts['missingEndpointSegments'] += 1
                    continue
                edges = [(a, b)] if way_direction == 1 else [(b, a)] if way_direction == -1 else [(a, b), (b, a)]
                self.db.executemany('INSERT OR IGNORE INTO edges VALUES(?,?)', edges)
        relations = {rid: (json.loads(tags), json.loads(members)) for rid, tags, members in self.db.execute('SELECT id,tags,members FROM relations')}
        counts['unresolvedRelations'] = 0
        def member_ways(rid, visiting):
            if rid in visiting or rid not in relations:
                counts['unresolvedRelations'] += 1
                return set()
            _, members = relations[rid]
            result = set()
            for kind, ref in members:
                if kind == 'w':
                    result.add(ref)
                elif kind == 'r':
                    result.update(member_ways(ref, visiting | {rid}))
            return result
        for rid, (tags, _) in relations.items():
            c = colour(tags)
            if c:
                self.db.executemany('INSERT OR IGNORE INTO way_colours VALUES(?,?,?)', ((wid, c, rid) for wid in member_ways(rid, set()) if self.db.execute('SELECT 1 FROM ways WHERE id=?', (wid,)).fetchone()))
        self.db.commit()
        counts.update({key: self.db.execute(f'SELECT count(*) FROM {key}').fetchone()[0] for key in ('nodes', 'ways', 'relations', 'edges', 'way_colours')})
        return counts


def load_pbf(store, path):
    import osmium
    class Handler(osmium.SimpleHandler):
        def node(self, node):
            if not node.location.valid() or not store.inside(node.location.lon, node.location.lat):
                return
            tags = {tag.k: tag.v for tag in node.tags}
            if tags:
                store.tagged_node(node.id, node.version, tags)
                if any(key in tags for key in ('place', 'natural', 'tourism', 'historic', 'aerialway')):
                    store.put_node(node.id, node.location.lon, node.location.lat)

        def way(self, way):
            tags = {tag.k: tag.v for tag in way.tags}
            if 'highway' not in tags:
                return
            refs, regional = [], []
            for node in way.nodes:
                refs.append(node.ref)
                if node.location.valid() and store.inside(node.location.lon, node.location.lat):
                    regional.append((node.ref, node.location.lon, node.location.lat))
            if regional:
                for node_id, lon, lat in regional:
                    store.put_node(node_id, lon, lat)
                store.way(way.id, way.version, tags, refs)

        def relation(self, relation):
            tags = {tag.k: tag.v for tag in relation.tags}
            if tags.get('route') in {'hiking', 'foot'}:
                store.relation(relation.id, relation.version, tags, [(m.type, m.ref) for m in relation.members if m.type in {'w', 'r'}])

    with osmium.io.Reader(str(path)) as reader:
        snapshot = reader.header().get('osmosis_replication_timestamp')
    # Location caching precedes filters, so untagged geometry nodes remain
    # available to ways without invoking Python for every single OSM node.
    keys = ('highway', 'route', 'place', 'natural', 'tourism', 'historic', 'aerialway',
            'access', 'foot', 'foot:conditional', 'access:conditional')
    Handler().apply_file(str(path), locations=True, idx='flex_mem', filters=[osmium.filter.KeyFilter(*keys)])
    store.db.commit()
    return snapshot


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--config', type=Path, required=True)
    parser.add_argument('--inputs', type=Path, required=True)
    parser.add_argument('--output', type=Path, required=True)
    args = parser.parse_args()
    config = json.loads(args.config.read_text())
    # Never overwrite an old dataset or the production data directory.
    public = Path(__file__).resolve().parents[1] / 'public'
    output = args.output.resolve()
    if output == public or public in output.parents:
        raise ValueError('Staging output must be outside public/')
    paths = [args.inputs / url.rsplit('/', 1)[1] for url in config['sources']]
    if len(set(paths)) != len(paths) or not all(path.is_file() for path in paths):
        raise ValueError('Missing or duplicate input sources')
    import osmium
    stamps = []
    for path in paths:
        with osmium.io.Reader(str(path)) as reader:
            stamps.append(reader.header().get('osmosis_replication_timestamp'))
    validate_snapshots(stamps)
    output.mkdir(parents=True, exist_ok=False)
    store = RegionStore(output / 'region.sqlite', config['bbox'])
    sources = []
    for path, url in zip(paths, config['sources']):
        stamp = load_pbf(store, path)
        sources.append({'file': path.name, 'url': url, 'sha256': digest(path), 'bytes': path.stat().st_size, 'osmTimestamp': stamp})
        print('Imported', path.name, stamp, flush=True)
    counts = store.build()
    manifest = {'format': 'osm-region-staging-v1', 'regionId': config['id'], 'bbox': config['bbox'],
                'preparedAt': datetime.datetime.now(datetime.timezone.utc).isoformat(),
                'attribution': '© OpenStreetMap contributors', 'license': 'ODbL-1.0',
                'licenseUrl': 'https://opendatacommons.org/licenses/odbl/1-0/',
                'sources': sources, 'counts': counts, 'runtimeReady': False, 'pedestrianPolicyVersion': 2,
                **{key: config[key] for key in ('auditSamples', 'auditPairs') if key in config},
                'limitations': ['Not a live closure database', 'Conditional access excluded conservatively',
                                'Bounding box includes surrounding lowlands; coverage needs review',
                                'No elevation or runtime package generated at this stage']}
    (output / 'source-manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n')
    store.db.close()
    print(json.dumps(counts), flush=True)


if __name__ == '__main__':
    main()
