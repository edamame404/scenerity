#!/usr/bin/env python3
"""One-ink image treatments: floyd (error diffusion), halftone (45 deg dot screen), scan (line screen).

Usage: .venv/bin/python scripts/dither/dither.py IN.jpg OUT_PREFIX [--width 900] [--ink 000000] [--paper f7f5f0]
Writes OUT_PREFIX-floyd.png, -halftone.png, -scan.png
"""
import argparse
import math

import numpy as np
from PIL import Image, ImageOps


def prep(path, width):
    im = ImageOps.exif_transpose(Image.open(path)).convert("L")
    h = round(im.height * width / im.width)
    im = im.resize((width, h), Image.LANCZOS)
    im = ImageOps.autocontrast(im, cutoff=1)
    return np.asarray(im, dtype=np.float32) / 255.0


def floyd(g):
    g = g.copy()
    h, w = g.shape
    out = np.zeros_like(g)
    for y in range(h):
        for x in range(w):
            old = g[y, x]
            new = 1.0 if old >= 0.5 else 0.0
            out[y, x] = new
            err = old - new
            if x + 1 < w: g[y, x + 1] += err * 7 / 16
            if y + 1 < h:
                if x > 0: g[y + 1, x - 1] += err * 3 / 16
                g[y + 1, x] += err * 5 / 16
                if x + 1 < w: g[y + 1, x + 1] += err * 1 / 16
    return out


def halftone(g, cell=4.0, angle=45, gamma=0.78):
    g = np.clip(g, 0, 1) ** gamma  # lift tones so the dots stay light and airy
    h, w = g.shape
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    a = math.radians(angle)
    u = (xx * math.cos(a) + yy * math.sin(a)) / cell
    v = (-xx * math.sin(a) + yy * math.cos(a)) / cell
    screen = (np.cos(2 * math.pi * u) + np.cos(2 * math.pi * v)) / 4 + 0.5  # 0..1 dot field
    return (g > (1 - screen) * 0.98 + 0.01).astype(np.float32) * 1.0


def scan(g, pitch=6, blur=1.0, gamma=0.7, max_cover=0.78):
    """Line screen: horizontal lines whose thickness follows tone (engraving look).

    A triangle wave across each pitch sets the threshold, so thickness is linear in
    darkness. max_cover keeps a hairline gap even in the deepest shadows.
    """
    from PIL import ImageFilter
    h, w = g.shape
    im = Image.fromarray((np.clip(g, 0, 1) * 255).astype(np.uint8))
    if blur:
        im = im.filter(ImageFilter.GaussianBlur(blur))
    g = (np.asarray(im, dtype=np.float32) / 255.0) ** gamma
    yy = np.arange(h, dtype=np.float32)[:, None]
    frac = (yy / pitch) % 1.0
    tri = 1.0 - np.abs(2.0 * frac - 1.0)          # 0 at line edge, 1 at line center
    ink = g < tri * max_cover + (1 - max_cover) * 0.0
    return np.where(ink, 0.0, 1.0).astype(np.float32) * np.ones((1, w), np.float32)


def save(arr, path, ink, paper):
    ink_rgb = tuple(int(ink[i:i + 2], 16) for i in (0, 2, 4))
    paper_rgb = tuple(int(paper[i:i + 2], 16) for i in (0, 2, 4))
    rgb = np.zeros(arr.shape + (3,), np.uint8)
    for c in range(3):
        rgb[..., c] = (arr * paper_rgb[c] + (1 - arr) * ink_rgb[c]).astype(np.uint8)
    Image.fromarray(rgb).save(path, optimize=True)


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("src")
    ap.add_argument("out")
    ap.add_argument("--width", type=int, default=900)
    ap.add_argument("--ink", default="000000")
    ap.add_argument("--paper", default="f7f5f0")
    a = ap.parse_args()
    g = prep(a.src, a.width)
    save(floyd(g), f"{a.out}-floyd.png", a.ink, a.paper)
    save(halftone(g), f"{a.out}-halftone.png", a.ink, a.paper)
    save(scan(g), f"{a.out}-scan.png", a.ink, a.paper)
