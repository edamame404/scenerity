# /// script
# requires-python = ">=3.11"
# dependencies = ["pillow"]
# ///
"""Reads the camera settings kept in the originals: `uv run scripts/handbook/settings.py [folder with the originals]`.

Writes src/data/handbook-settings.json with aperture, shutter speed, ISO, focal length and "full": true
for a file with as many pixels as its camera records, which is the only case where a text may say "as shot" about the frame.
Dates, places, serial numbers and everything else in the files are never copied, because this repository is public.
An empty entry: the original was read and holds no settings, the site says "not recorded".
No entry: no original was here to read, the site says "not known".
"""
import json, sys
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
SRC = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT.parent / "scenerity/originals"
known = json.loads((ROOT / "src/data/photo-sizes.json").read_text())
short = lambda v: f"{float(v):.1f}".removesuffix(".0")
out = {}
SENSOR = {"X-T3": (6240, 4160)}  # pixels of the uncropped frame, by the camera name in the file
for f in sorted(SRC.glob("*/*.jpg")):
    name = f"{f.parent.name}/{f.stem}"
    im = Image.open(f); top = im.getexif(); e = top.get_ifd(0x8769)
    t, n, iso, mm, mm35 = (e.get(k) for k in (0x829A, 0x829D, 0x8827, 0x920A, 0xA405))
    if name not in known: continue
    out[name] = {}
    if (max(im.size), min(im.size)) == SENSOR.get(str(top.get(272, "")).strip()): out[name]["full"] = True
    if not (t and n): continue
    out[name] |= {"aperture": f"f/{short(n)}", "shutter": f"1/{round(1 / float(t))}" if t < 0.5 else short(t)}
    if iso: out[name]["iso"] = int(iso if isinstance(iso, int) else iso[0])
    if mm: out[name]["focal"] = short(mm)
    if mm35: out[name]["focal35"] = int(mm35)
(ROOT / "src/data/handbook-settings.json").write_text(json.dumps(out, indent="\t") + "\n")
print(sum("aperture" in v for v in out.values()), "photos with recorded settings,", sum("aperture" not in v for v in out.values()), "read without any,", sum("full" in v for v in out.values()), "uncropped")
