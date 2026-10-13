#!/usr/bin/env python3
"""Turn originals into web assets for every series folder.

originals/<series>/<name>.jpg  ->  public/photos/<series>/<name>-{full,tile,halftone}.webp

  full      original colors, 2800px long edge, lossy webp (lightbox and essay use)
  tile      original colors, 900px wide, lossy webp (hover reveal in grids)
  halftone  one-ink dot screen, 900px wide, lossless webp (grid default)

Ink is black on transparent so the CSS can set paper/ink and invert in dark mode.
Usage: .venv/bin/python scripts/photos/build_photos.py [series ...]
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageOps

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "dither"))
from dither import halftone  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "originals"
OUT = ROOT / "public" / "photos"
SIZES = ROOT / "src" / "data" / "photo-sizes.json"
EXTS = {".jpg", ".jpeg", ".png", ".tif", ".tiff", ".webp"}


def gray(im, width, cutoff=1):
    g = ImageOps.exif_transpose(im).convert("L")
    h = round(g.height * width / g.width)
    g = ImageOps.autocontrast(g.resize((width, h), Image.LANCZOS), cutoff=cutoff)
    return np.asarray(g, dtype=np.float32) / 255.0


def ink_png(arr):
    """arr: 1.0 = paper, 0.0 = ink  ->  RGBA with black ink, transparent paper."""
    h, w = arr.shape
    rgba = np.zeros((h, w, 4), np.uint8)
    rgba[..., 3] = ((1.0 - arr) * 255).astype(np.uint8)
    return Image.fromarray(rgba, "RGBA")


OWNER = "shkriabina"
RIGHTS = "\u00a9 shkriabina. All rights reserved. Not to be copied, downloaded or used without written permission. scenerity.org"
_exif = Image.Exif()
_exif[0x013B] = OWNER      # Artist
_exif[0x8298] = RIGHTS     # Copyright
EXIF = _exif.tobytes()
XMP = (
    '<?xpacket begin="\ufeff" id="W5M0MpCehiHzreSzNTczkc9d"?>'
    '<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">'
    '<rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/" '
    'xmlns:xmpRights="http://ns.adobe.com/xap/1.0/rights/" xmlns:plus="http://ns.useplus.org/ldf/xmp/1.0/" '
    'xmpRights:Marked="True" xmpRights:WebStatement="https://scenerity.org/">'
    f'<dc:creator><rdf:Seq><rdf:li>{OWNER}</rdf:li></rdf:Seq></dc:creator>'
    f'<dc:rights><rdf:Alt><rdf:li xml:lang="x-default">{RIGHTS}</rdf:li></rdf:Alt></dc:rights>'
    '</rdf:Description></rdf:RDF></x:xmpmeta><?xpacket end="w"?>'
).encode("utf-8")
META = {"exif": EXIF, "xmp": XMP}


def resize_long(im, long_edge):
    im = ImageOps.exif_transpose(im).convert("RGB")
    s = long_edge / max(im.size)
    if s < 1:
        im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    return im


def process(series_dir, sizes):
    out = OUT / series_dir.name
    out.mkdir(parents=True, exist_ok=True)
    n = 0
    for f in sorted(series_dir.iterdir()):
        if f.suffix.lower() not in EXTS:
            continue
        im = Image.open(f)
        stem = f.stem
        oriented = ImageOps.exif_transpose(im)
        sizes[f"{series_dir.name}/{stem}"] = [oriented.width, oriented.height]
        resize_long(im, 2800).save(out / f"{stem}-full.webp", quality=82, method=6, **META)
        t = ImageOps.exif_transpose(im).convert("RGB")
        t = t.resize((900, round(t.height * 900 / t.width)), Image.LANCZOS)
        t.save(out / f"{stem}-tile.webp", quality=80, method=6, **META)
        ink_png(halftone(gray(im, 900))).save(out / f"{stem}-halftone.webp", lossless=True, method=6, **META)
        n += 1
        print(f"  {series_dir.name}/{stem}")
    return n


if __name__ == "__main__":
    wanted = set(sys.argv[1:])
    total = 0
    SIZES.parent.mkdir(parents=True, exist_ok=True)
    sizes = json.loads(SIZES.read_text()) if SIZES.exists() else {}
    for d in sorted(p for p in SRC.iterdir() if p.is_dir()):
        if wanted and d.name not in wanted:
            continue
        total += process(d, sizes)
    SIZES.write_text(json.dumps(sizes, indent=1, sort_keys=True))
    print(f"{total} photos processed -> {OUT}")
