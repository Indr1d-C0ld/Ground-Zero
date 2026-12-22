#!/usr/bin/env python3
"""Miniature WebP e dimensioni di tutte le immagini in public/media.

  python3 tools/miniature.py

Scrive public/media/mini/<nome>.webp (larghezza massima 560 px) e src/data/images.json,
con larghezza e altezza degli originali: servono a riservare lo spazio prima del caricamento.
"""
import json
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
MEDIA = ROOT / "public/media"
MINI = MEDIA / "mini"
MINI.mkdir(exist_ok=True)

sizes, before, after, keep = {}, 0, 0, set()
for p in sorted([*MEDIA.glob("*.jpg"), *MEDIA.glob("archive/*.*")]):
    im = Image.open(p)
    sizes["/" + str(p.relative_to(ROOT / "public"))] = [im.width, im.height]
    out = MINI / f"{p.stem}.webp"
    if out.name in keep:
        raise SystemExit(f"nome ripetuto: {out.name}")
    keep.add(out.name)
    im = im.convert("RGB")
    if im.width > 560:
        im = im.resize((560, round(im.height * 560 / im.width)), Image.LANCZOS)
    im.save(out, "WEBP", quality=76, method=6)
    before += p.stat().st_size
    after += out.stat().st_size
for old in MINI.glob("*.webp"):
    if old.name not in keep:
        old.unlink()
(ROOT / "src/data/images.json").write_text(json.dumps(sizes, indent=0) + "\n")
print(f"{len(sizes)} immagini: {before/1e6:.1f} MB, miniature {after/1e6:.1f} MB")
