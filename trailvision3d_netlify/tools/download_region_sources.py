"""Download configured public Geofabrik PBFs to an explicit local staging folder.

Uses requests (installed with osmium). No download runs during npm build.
"""
import argparse
import concurrent.futures
import datetime
import hashlib
import json
import re
from pathlib import Path
from urllib.parse import urlparse


def sha256(path):
    digest = hashlib.sha256()
    with path.open('rb') as source:
        for block in iter(lambda: source.read(1024 * 1024), b''):
            digest.update(block)
    return digest.hexdigest()


def source_name(url):
    parsed = urlparse(url)
    name = parsed.path.rsplit('/', 1)[-1]
    if parsed.scheme != 'https' or parsed.netloc != 'download.geofabrik.de' or parsed.query or parsed.fragment or not re.fullmatch(r'[a-z0-9-]+\.osm\.pbf', name):
        raise ValueError('Expected an HTTPS Geofabrik PBF source')
    return name


def download(url, root):
    import requests
    name = source_name(url)
    path = root / name
    metadata = root / (name + '.download.json')
    if path.exists() or metadata.exists():
        if path.is_file() and metadata.is_file():
            record = json.loads(metadata.read_text())
            if record.get('url') == url and record.get('sha256') == sha256(path) and record.get('bytes') == path.stat().st_size:
                return record
        raise ValueError(f'Existing source is not verified: {name}; choose a new output directory')
    partial = root / (name + '.partial')
    digest, size = hashlib.sha256(), 0
    with requests.get(url, stream=True, timeout=(20, 60)) as response:
        response.raise_for_status()
        # x mode also prevents concurrent jobs overwriting an unfinished source.
        with partial.open('xb') as output:
            for block in response.iter_content(1024 * 1024):
                output.write(block)
                digest.update(block)
                size += len(block)
        if not size or (not response.headers.get('Content-Encoding') and response.headers.get('Content-Length') and size != int(response.headers['Content-Length'])):
            raise ValueError(f'Incomplete download: {name}')
        record = {'url': url, 'file': name, 'sha256': digest.hexdigest(), 'bytes': size,
                  'lastModified': response.headers.get('Last-Modified'),
                  'downloadedAt': datetime.datetime.now(datetime.timezone.utc).isoformat()}
    partial.rename(path)
    metadata.write_text(json.dumps(record, indent=2) + '\n')
    print(name, size, flush=True)
    return record


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--config', type=Path, required=True)
    parser.add_argument('--output', type=Path, required=True)
    args = parser.parse_args()
    urls = json.loads(args.config.read_text())['sources']
    names = [source_name(url) for url in urls]
    if len(set(names)) != len(names):
        raise ValueError('Duplicate source filenames')
    public = Path(__file__).resolve().parents[1] / 'public'
    root = args.output.resolve()
    if root == public or public in root.parents:
        raise ValueError('Raw sources must remain outside public/')
    root.mkdir(parents=True, exist_ok=True)
    with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:
        records = list(pool.map(lambda url: download(url, root), urls))
    (root / 'downloads.json').write_text(json.dumps(records, indent=2) + '\n')


if __name__ == '__main__':
    main()
