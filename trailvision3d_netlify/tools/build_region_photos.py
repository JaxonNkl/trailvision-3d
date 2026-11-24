"""Encode licensed originals from a local directory; never downloads at build time.

Usage: python tools/build_region_photos.py /path/to/originals [region ...]
Pillow is required only when regenerating photos, not for npm builds.
Originals are named <region>.jpg (default: izery, tatry, bieszczady). Entries of
other ranges in site/photo-assets.json are kept.
See docs/ZDJECIA-PASM.md for provenance and licences.
"""
import hashlib
import json
import sys
from pathlib import Path
from PIL import Image, ImageOps

root = Path(__file__).resolve().parents[1]
source = Path(sys.argv[1])
manifest_path = root / 'site/photo-assets.json'
report = json.loads(manifest_path.read_text()) if manifest_path.exists() else {}
for region in (sys.argv[2:] or ('izery', 'tatry', 'bieszczady')):
    original = source / (region + '.jpg')
    image = ImageOps.exif_transpose(Image.open(original)).convert('RGB')
    original_size = image.size
    if region == 'bieszczady':
        # Remove excess sky so the ridge remains visible behind mobile text.
        image = image.crop((0, round(image.height * .32), image.width, image.height))
    # Keep the full landscape; the browser crops with object-fit. Mobile gets a
    # dedicated portrait crop rather than downloading the desktop photograph.
    variants = {}
    for width in (1920, 3840):
        resized = image.resize((width, round(image.height * width / image.width)), Image.Resampling.LANCZOS)
        variants[f'{region}-landscape-{width}.webp'] = resized
    variants[f'{region}-portrait-960.webp'] = ImageOps.fit(image, (960, 1440), Image.Resampling.LANCZOS, centering=(.55, .6))
    report[region] = {'sourceSha256': hashlib.sha256(original.read_bytes()).hexdigest(), 'originalSize': original_size, 'landscapeSize': image.size, 'files': {}}
    for filename, variant in variants.items():
        destination = root / 'public/images' / filename
        variant.save(destination, 'WEBP', quality=85, method=6)
        content = destination.read_bytes()
        report[region]['files'][filename] = {'bytes': len(content), 'sha256': hashlib.sha256(content).hexdigest()}
    print(region, sum(item['bytes'] for item in report[region]['files'].values()), 'bytes (all variants)')
manifest_path.write_text(json.dumps(report, indent=2) + '\n')
