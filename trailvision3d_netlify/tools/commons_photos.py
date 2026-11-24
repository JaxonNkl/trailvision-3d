"""Offline helper for range photos from Wikimedia Commons (run in CI, never at build).

search CONFIG OUT: CONFIG = {"region": ["search term", ...]}; writes OUT/<region>.json
  with openly licensed landscape candidates and a 640 px thumbnail of each.
fetch CHOICE OUT: CHOICE = {"region": {"title": "File:..."}}; downloads each original
  to OUT/<region>.jpg and records its licence, author and SHA-256 in OUT/sources.json.
"""
import hashlib
import html
import json
import re
import sys
from pathlib import Path

import requests

API = 'https://commons.wikimedia.org/w/api.php'
HEADERS = {'User-Agent': 'TRAILVISION-region-photos/1.0 (https://trailvision.pl)'}
OPEN = re.compile(r'^(CC BY(-SA)? [0-9.]+|CC0|Public domain)', re.I)


def plain(value):
    return html.unescape(re.sub(r'<[^>]+>', '', value or '')).strip()


def info(params):
    response = requests.get(API, params={'action': 'query', 'format': 'json', 'prop': 'imageinfo',
                                         'iiprop': 'url|size|extmetadata|sha1', **params}, headers=HEADERS, timeout=60)
    response.raise_for_status()
    return response.json().get('query', {}).get('pages', {}).values()


def describe(page):
    image = page['imageinfo'][0]
    meta = image.get('extmetadata', {})
    return {'title': page['title'], 'author': plain(meta.get('Artist', {}).get('value')),
            'license': plain(meta.get('LicenseShortName', {}).get('value')),
            'licenseUrl': plain(meta.get('LicenseUrl', {}).get('value')),
            'description': plain(meta.get('ImageDescription', {}).get('value'))[:300],
            'width': image['width'], 'height': image['height'], 'url': image['url'],
            'thumb': image.get('thumburl'), 'page': image.get('descriptionurl')}


def search(config, out):
    out.mkdir(parents=True, exist_ok=True)
    for region, terms in json.loads(Path(config).read_text()).items():
        found, seen = [], set()
        for term in terms:
            pages = info({'generator': 'search', 'gsrsearch': term + ' filetype:bitmap', 'gsrnamespace': 6,
                          'gsrlimit': 30, 'iiurlwidth': 640})
            for page in pages:
                if page['title'] in seen or 'imageinfo' not in page:
                    continue
                seen.add(page['title'])
                item = describe(page)
                if item['width'] < 3000 or item['width'] / item['height'] < 1.3 or not OPEN.match(item['license']):
                    continue
                found.append(item)
        found = found[:12]
        for number, item in enumerate(found, 1):
            name = f'{region}-{number:02d}.jpg'
            (out / name).write_bytes(requests.get(item['thumb'], headers=HEADERS, timeout=60).content)
            item['file'] = name
        (out / f'{region}.json').write_text(json.dumps(found, ensure_ascii=False, indent=2) + '\n')
        print(region, len(found), 'candidates')


def fetch(choice, out):
    out.mkdir(parents=True, exist_ok=True)
    sources = {}
    for region, chosen in json.loads(Path(choice).read_text()).items():
        page = next(iter(info({'titles': chosen['title']})))
        item = describe(page)
        if not OPEN.match(item['license']):
            raise ValueError('Not an open licence: ' + chosen['title'])
        data = requests.get(item['url'], headers=HEADERS, timeout=120).content
        (out / f'{region}.jpg').write_bytes(data)
        sources[region] = {**item, 'sha256': hashlib.sha256(data).hexdigest(), 'bytes': len(data)}
        print(region, item['title'], item['license'], item['author'])
    (out / 'sources.json').write_text(json.dumps(sources, ensure_ascii=False, indent=2) + '\n')
    Path('tools/regions/photo-sources.json').write_text(json.dumps(sources, ensure_ascii=False, indent=2) + '\n')


if __name__ == '__main__':
    {'search': search, 'fetch': fetch}[sys.argv[1]](sys.argv[2], Path(sys.argv[3]))
