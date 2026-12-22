#!/usr/bin/env python3
"""Rasterizza terre emerse e laghi di Natural Earth (1:50M, pubblico dominio) in src/data/landmask.ts.

  python3 tools/terre-emerse.py ne_50m_land.geojson ne_50m_lakes.geojson

Sorgente: https://github.com/nvkelso/natural-earth-vector (cartella geojson).
Griglia di 0,1° (3600 × 1800, da nord a sud), codificata a corse alternate acqua/terra per riga,
in varint a 7 bit, poi in base64.
"""
import base64, json, sys
from PIL import Image, ImageDraw

W, H = 3600, 1800
img = Image.new("1", (W, H), 0)
d = ImageDraw.Draw(img)

def rings(path):
    for f in json.load(open(path))["features"]:
        g = f["geometry"]
        for poly in [g["coordinates"]] if g["type"] == "Polygon" else g["coordinates"]:
            yield poly

xy = lambda ring: [((c[0] + 180) * 10 - 0.5, (90 - c[1]) * 10 - 0.5) for c in ring]
for poly in rings(sys.argv[1]):
    d.polygon(xy(poly[0]), fill=1)
    for hole in poly[1:]:
        d.polygon(xy(hole), fill=0)
for poly in rings(sys.argv[2]):
    d.polygon(xy(poly[0]), fill=0)
    for hole in poly[1:]:
        d.polygon(xy(hole), fill=1)

px = img.load()
out = bytearray()
def varint(n):
    while n > 127:
        out.append(n & 127 | 128); n >>= 7
    out.append(n)
land = 0
for y in range(H):
    cur, run, runs = 0, 0, []
    for x in range(W):
        v = 1 if px[x, y] else 0
        land += v
        if v == cur: run += 1
        else: runs.append(run); cur, run = v, 1
    runs.append(run)
    for r in runs: varint(r)
b64 = base64.b64encode(bytes(out)).decode()
open("src/data/landmask.ts", "w").write(
    "// Generato da tools/terre-emerse.py da Natural Earth 1:50M (pubblico dominio). Non modificare a mano.\n"
    f"export const LAND_W = {W};\nexport const LAND_H = {H};\nexport const LAND_RLE =\n  \"{b64}\";\n")
print(f"terra {land/(W*H):.1%} delle celle, {len(b64)//1024} KB")
