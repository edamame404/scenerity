# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy", "opencv-python-headless", "pillow"]
# ///
"""Makes the edited sample pictures of the handbook: `uv run scripts/handbook/make_samples.py [name ...]` (no name: all).

Recipes: scripts/handbook/samples.json, "<article>/<sample>": {"photo": "<album>/<file>" or "shot:<name>", "ops": [[...], ...]}
Reads    public/photos/<album>/<file>-full.webp or public/photos/handbook/shots/<name>-full.webp (never written to)
Writes   public/photos/handbook/<article>/<sample>.webp (1600 px on the long side, no metadata)
         src/data/handbook-samples.json (size and source photo of each sample)

Steps, in the order given. They change the whole picture; nothing is added, removed or painted.
  ["crop", x, y, w, h]        parts of the width and height, 0 to 1
  ["turn", degrees]           clockwise, then the largest frame of the same shape without empty corners
  ["light", stops]            +1 is twice the light, worked out in linear light; what passes white is cut off
  ["contrast", factor, mid]   lightness moved away from (factor above 1) or towards `mid` (0 to 100, default 50)
  ["warmth", amount]          -1 to 1: more blue or more red, with the overall lightness kept close
  ["tint", amount]            -1 to 1: more green or more magenta
  ["colour", factor]          strength of colour; 0 is black and white
  ["blur", part]              Gaussian blur, its radius as a part of the long side (0.004 is mild)
  ["noise", amount]           random grain in lightness, in the units of lightness (4 is visible), always the same for one recipe
  ["sharpen", amount, part]   unsharp mask; part = radius as a part of the long side (default 0.001)
  ["tones", n]                n flat steps of grey, from equal bands of lightness
Photos with recognisable people (scripts/handbook/not-for-edits.json, and shots with "peopleChecked") are refused.
"""
import json, math, sys, zlib
from pathlib import Path
import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
PHOTOS, SIZES = ROOT / "public/photos", ROOT / "src/data/handbook-samples.json"
LONG = 1600


def lin(a): return np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4)
def gam(a):
    a = np.clip(a, 0, 1)
    return np.where(a <= 0.0031308, a * 12.92, 1.055 * a ** (1 / 2.4) - 0.055)
def lab(a): return cv2.cvtColor(a.astype(np.float32), cv2.COLOR_RGB2LAB)
def rgb(a): return np.clip(cv2.cvtColor(a.astype(np.float32), cv2.COLOR_LAB2RGB), 0, 1)


def turned(a, deg):
    h, w = a.shape[:2]
    t = math.radians(abs(deg))
    grow = math.cos(t) + math.sin(t) * max(w / h, h / w)
    m = cv2.getRotationMatrix2D((w / 2 - 0.5, h / 2 - 0.5), -deg, grow)
    return np.clip(cv2.warpAffine(a, m, (w, h), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE), 0, 1)


def gains(a, r, g, b):
    x = lin(a)
    y = x * np.array([r, g, b])
    lum = np.array([0.2126, 0.7152, 0.0722])
    return gam(y * ((x @ lum).mean() / (y @ lum).mean()))


def step(a, name, args, seed):
    side = max(a.shape[:2])
    if name == "crop":
        x, y, w, h = args
        assert min(x, y) >= 0 and x + w <= 1.0001 and y + h <= 1.0001, "the crop leaves the photo"
        H, W = a.shape[:2]
        return a[round(y * H):round((y + h) * H), round(x * W):round((x + w) * W)]
    if name == "turn": return turned(a, args[0])
    if name == "light": return gam(lin(a) * 2 ** args[0])
    if name == "warmth": return gains(a, 2 ** (args[0] / 2), 1, 2 ** (-args[0] / 2))
    if name == "tint": return gains(a, 1, 2 ** (-args[0] / 2), 1)
    if name == "blur": return cv2.GaussianBlur(a, (0, 0), args[0] * side)
    if name == "sharpen":
        soft = cv2.GaussianBlur(a, (0, 0), (args[1] if len(args) > 1 else 0.001) * side)
        return np.clip(a + args[0] * (a - soft), 0, 1)
    c = lab(a)
    if name == "contrast": mid = args[1] if len(args) > 1 else 50; c[..., 0] = np.clip(mid + (c[..., 0] - mid) * args[0], 0, 100)
    elif name == "colour": c[..., 1:] *= args[0]
    elif name == "noise": c[..., 0] = np.clip(c[..., 0] + np.random.default_rng(seed).normal(0, args[0], c.shape[:2]), 0, 100)
    elif name == "tones":
        n = int(args[0]); k = np.clip((c[..., 0] / 100 * n).astype(int), 0, n - 1)
        c[..., 0] = 8 + k * (84 / (n - 1)); c[..., 1:] = 0
    else: raise SystemExit(f"no step called {name}")
    return rgb(c)


recipes = json.loads((ROOT / "scripts/handbook/samples.json").read_text())
refused = set(json.loads((ROOT / "scripts/handbook/not-for-edits.json").read_text()))
refused |= {f"shot:{k}" for k, v in json.loads((ROOT / "scripts/handbook/shots.json").read_text()).items() if v.get("peopleChecked")}
wanted = sys.argv[1:] or list(recipes)
sizes = {k: v for k, v in (json.loads(SIZES.read_text()) if SIZES.exists() else {}).items() if k in recipes}
for name in wanted:
    r = recipes[name]
    if r["photo"] in refused: raise SystemExit(f"{name}: {r['photo']} shows a recognisable person and is not used for edits")
    ref = r["photo"].replace("shot:", "handbook/shots/")
    if (PHOTOS / f"handbook/kept/{ref}-full.webp").exists(): ref = f"handbook/kept/{ref}"  # the version the article was written about
    a = np.asarray(Image.open(PHOTOS / f"{ref}-full.webp").convert("RGB"), np.float32) / 255
    crops = [o for o in r["ops"] if o[0] in ("crop", "turn")]
    if r["ops"][:len(crops)] != crops: raise SystemExit(f"{name}: put crop and turn first")
    for op in crops: a = step(a, op[0], op[1:], 0)
    # to its final size before the rest, so that blur, noise and sharpness are what the reader sees
    s = LONG / max(a.shape[:2])
    if s < 1: a = np.clip(cv2.resize(a, None, fx=s, fy=s, interpolation=cv2.INTER_AREA), 0, 1)
    for op in r["ops"][len(crops):]: a = np.asarray(step(a, op[0], op[1:], zlib.crc32(name.encode())), np.float32)
    out = PHOTOS / "handbook" / f"{name}.webp"
    out.parent.mkdir(parents=True, exist_ok=True)
    im = Image.fromarray((a * 255 + 0.5).astype(np.uint8))
    im.save(out, quality=84, method=6)
    sizes[name] = {"size": list(im.size), "photo": r["photo"]}
    print(name, im.size, f"{out.stat().st_size // 1024} KB")
SIZES.write_text(json.dumps(dict(sorted(sizes.items())), indent="\t") + "\n")
