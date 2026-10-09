#!/usr/bin/env python3
"""Refined one-ink photo treatments for comparison.

Each function takes a grayscale array g (0 black .. 1 white) and returns an array
where 1.0 = bare paper and 0.0 = full ink. Values in between are allowed, so lines
and dots can be anti-aliased.

Usage: .venv/bin/python scripts/dither/effects.py IN.jpg OUT_PREFIX [--width 900]
"""
import argparse
import math
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageOps

sys.path.insert(0, str(Path(__file__).resolve().parent))
from dither import halftone, scan  # noqa: E402

PAPER = (0xF3, 0xE6, 0xCF)
INK = (0x1C, 0x16, 0x0E)


def prep(path, width):
    im = ImageOps.exif_transpose(Image.open(path)).convert("L")
    h = round(im.height * width / im.width)
    im = ImageOps.autocontrast(im.resize((width, h), Image.LANCZOS), cutoff=0.3)
    return np.asarray(im, dtype=np.float32) / 255.0


def down(a, s):
    return cv2.resize(a, (a.shape[1] // s, a.shape[0] // s), interpolation=cv2.INTER_AREA)


def up(g, s):
    return cv2.resize(g, (g.shape[1] * s, g.shape[0] * s), interpolation=cv2.INTER_CUBIC)


# E1 - Atkinson dither: light, airy error diffusion that keeps highlights clean
def atkinson(g):
    h, w = g.shape
    buf = np.zeros((h + 3, w + 4), np.float32)
    buf[:h, 2:w + 2] = g
    out = np.ones((h, w), np.float32)
    for y in range(h):
        row = buf[y]
        for x in range(2, w + 2):
            old = row[x]
            if old > 0.5:
                err = (old - 1.0) / 8.0
            else:
                out[y, x - 2] = 0.0
                err = old / 8.0
            row[x + 1] += err
            row[x + 2] += err
            nxt = buf[y + 1]
            nxt[x - 1] += err
            nxt[x] += err
            nxt[x + 1] += err
            buf[y + 2][x] += err
    return out


# E2 - Stipple: random fine dots, denser in the shadows (pointillist print)
def stipple(g, scale=3, seed=7):
    rng = np.random.default_rng(seed)
    h, w = g.shape
    canvas = np.full((h * scale, w * scale), 255, np.uint8)
    n = int(w * h * 1.6)
    xs = rng.random(n) * w
    ys = rng.random(n) * h
    gi = g[np.clip(ys.astype(int), 0, h - 1), np.clip(xs.astype(int), 0, w - 1)]
    keep = rng.random(n) < (1 - gi) ** 1.25 * 0.78
    r = max(1, int(round(0.55 * scale)))
    for x, y in zip(xs[keep], ys[keep]):
        cv2.circle(canvas, (int(x * scale), int(y * scale)), r, 0, -1, cv2.LINE_AA)
    return down(canvas.astype(np.float32) / 255.0, scale)


# E3 - Engraving: cross-hatched lines whose thickness follows tone, more layers in shadow
def engraving(g, pitch=5.0, scale=2):
    gb = up(cv2.GaussianBlur(g, (0, 0), 0.8), scale)
    d = 1.0 - gb
    h, w = d.shape
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    ink = np.zeros_like(d, dtype=bool)
    for k, ang in enumerate((45, 135, 0, 90)):
        dk = np.clip((d - 0.10 - k * 0.20) / 0.38, 0, 1)
        a = math.radians(ang)
        u = (xx * math.cos(a) + yy * math.sin(a)) / (pitch * scale)
        tri = 1.0 - np.abs(2.0 * (u % 1.0) - 1.0)
        ink |= tri < dk * 0.82
    return down(np.where(ink, 0.0, 1.0).astype(np.float32), scale)


# E4 - Contour: topographic isolines of brightness, hairline thin
def contour(g, levels=9):
    gb = cv2.GaussianBlur(g, (0, 0), 4.0)
    f = gb * levels
    gy, gx = np.gradient(f)
    mag = np.sqrt(gx * gx + gy * gy) + 1e-3
    dist = np.abs(f - np.round(f)) / mag          # pixels to the nearest isoline
    alpha = np.clip(1.0 - (dist - 0.35) / 0.75, 0, 1)
    alpha[mag < 0.03] = 0                         # no lines in flat areas
    return 1.0 - alpha * 0.92


# E5 - Wave lines: horizontal lines lifted by brightness, front lines hide back lines
def waves(g, pitch=7, scale=2):
    h, w = g.shape
    gb = cv2.GaussianBlur(g, (0, 0), 2.2)
    canvas = np.full((h * scale, w * scale), 255, np.uint8)
    amp = pitch * 4.6
    xs = np.arange(0, w, 1.5)
    for y0 in range(pitch, h + pitch, pitch):
        gy = np.clip(y0, 0, h - 1)
        vals = np.interp(xs, np.arange(w), gb[gy])
        ys = y0 - ((1.0 - vals) ** 1.1) * amp
        pts = np.stack([xs * scale, ys * scale], 1).astype(np.int32)
        poly = np.concatenate([pts, [[pts[-1][0], h * scale + 5], [pts[0][0], h * scale + 5]]])
        cv2.fillPoly(canvas, [poly], 255, cv2.LINE_AA)
        cv2.polylines(canvas, [pts], False, 0, max(1, int(1.1 * scale)), cv2.LINE_AA)
    return down(canvas.astype(np.float32) / 255.0, scale)


# E6 - Grain duotone: continuous tone with fine film grain, soft and print-like
def grain(g, seed=3):
    rng = np.random.default_rng(seed)
    noise = rng.normal(0, 1, g.shape).astype(np.float32)
    noise = cv2.GaussianBlur(noise, (0, 0), 0.65)
    noise /= noise.std() + 1e-6
    tone = (1.0 - g) ** 1.15
    alpha = np.clip(tone * 0.86 + noise * 0.075, 0, 1)
    return 1.0 - alpha


# E7 - Ink sketch: a drawn outline of the scene with a faint tonal wash
def sketch(g):
    a = cv2.GaussianBlur(g, (0, 0), 0.9)
    b = cv2.GaussianBlur(g, (0, 0), 1.45)
    d = a - 0.98 * b
    e = np.where(d >= 0.0, 1.0, 1.0 + np.tanh(55.0 * d)).astype(np.float32)
    wash = 0.55 + 0.45 * cv2.GaussianBlur(g, (0, 0), 2.0)
    return np.clip(e * wash, 0, 1)


EFFECTS = {
    "h": ("Halftone dots (current)", lambda g: halftone(g)),
    "l": ("Scan lines (current)", lambda g: scan(g)),
    "e1": ("Atkinson dither", atkinson),
    "e2": ("Stipple", stipple),
    "e3": ("Engraving", engraving),
    "e4": ("Contour lines", contour),
    "e5": ("Wave lines", waves),
    "e6": ("Grain duotone", grain),
    "e7": ("Ink sketch", sketch),
}


def to_rgb(arr):
    arr = np.clip(arr, 0, 1)[..., None]
    rgb = arr * np.array(PAPER, np.float32) + (1 - arr) * np.array(INK, np.float32)
    return Image.fromarray(rgb.astype(np.uint8))


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("src")
    ap.add_argument("out")
    ap.add_argument("--width", type=int, default=900)
    ap.add_argument("--only", default="")
    a = ap.parse_args()
    g = prep(a.src, a.width)
    for key, (name, fn) in EFFECTS.items():
        if a.only and key not in a.only.split(","):
            continue
        to_rgb(fn(g)).save(f"{a.out}-{key}.jpg", quality=92)
        print("  ", key, name)
