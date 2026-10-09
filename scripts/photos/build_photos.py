#!/usr/bin/env python3
"""Turn originals into web assets for every series folder.

originals/<series>/<name>.jpg  ->  public/photos/<series>/<name>-{full,tile,halftone,scan}.webp

  full      original colors, 2000px long edge, lossy webp (lightbox and essay use)
  tile      original colors, 900px wide, lossy webp (hover reveal in grids)
  halftone  one-ink dot screen, 900px wide, lossless webp (grid default)
  scan      one-ink line screen, 1000px wide, lossless webp (grid, alternates with halftone)

Ink is black on transparent so the CSS can set paper/ink and invert in dark mode.
Usage: .venv/bin/python scripts/photos/build_photos.py [series ...]
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageOps

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "dither"))
from dither import halftone, scan  # noqa: E402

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
        resize_long(im, 2000).save(out / f"{stem}-full.webp", quality=82, method=6)
        t = ImageOps.exif_transpose(im).convert("RGB")
        t = t.resize((900, round(t.height * 900 / t.width)), Image.LANCZOS)
        t.save(out / f"{stem}-tile.webp", quality=80, method=6)
        ink_png(halftone(gray(im, 900))).save(out / f"{stem}-halftone.webp", lossless=True, method=6)
        ink_png(scan(gray(im, 1000, cutoff=0.3))).save(out / f"{stem}-scan.webp", lossless=True, method=6)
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
