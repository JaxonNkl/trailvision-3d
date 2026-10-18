"""Render the existing TRAILVISION mountain mark; standard library only."""
from pathlib import Path
import math
import struct
import zlib

OUT = Path(__file__).resolve().parents[1] / 'public' / 'icons'
SEGMENTS = [((2, 19), (9, 6)), ((9, 6), (14, 14)), ((14, 14), (17, 9)),
            ((17, 9), (22, 19)), ((22, 19), (2, 19)),
            ((6, 11), (9, 13)), ((9, 13), (11, 10))]

def distance(x, y, a, b):
    dx, dy = b[0] - a[0], b[1] - a[1]
    t = max(0, min(1, ((x-a[0])*dx + (y-a[1])*dy)/(dx*dx+dy*dy)))
    return math.hypot(x-a[0]-t*dx, y-a[1]-t*dy)

def chunk(kind, data):
    return struct.pack('>I', len(data)) + kind + data + struct.pack('>I', zlib.crc32(kind+data))

def render(size):
    # Keep the complete mark inside the maskable icon's central safe circle.
    scale = size * .64 / 24
    offset = size * .18
    raw = bytearray()
    background, foreground = (25, 30, 33), (145, 224, 202)
    for y in range(size):
        raw.append(0)
        for x in range(size):
            px, py = (x+.5-offset)/scale, (y+.5-offset)/scale
            d = min(distance(px, py, a, b) for a, b in SEGMENTS)
            alpha = max(0, min(1, (.8-d)*scale+.5))
            raw.extend(round(b+(f-b)*alpha) for b, f in zip(background, foreground))
    header = struct.pack('>IIBBBBB', size, size, 8, 2, 0, 0, 0)
    return b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR', header)+chunk(b'IDAT', zlib.compress(raw, 9))+chunk(b'IEND', b'')

if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    for name, size in [('icon-192.png', 192), ('icon-512.png', 512),
                       ('icon-maskable-512.png', 512), ('apple-touch-icon.png', 180)]:
        (OUT/name).write_bytes(render(size))
