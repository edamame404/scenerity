# /// script
# requires-python = ">=3.11"
# dependencies = ["pillow"]
# ///
"""Makes the handbook's pictures from camera files that are in no album: `uv run scripts/handbook/make_shots.py [name ...]` (no name: all).

scripts/handbook/shots.json   "<name>": {"alt": {"en": ..., "uk": ...}, "develop": {...}}   (public; the name becomes a file name)
handbook-originals.json       "<name>": "<folder>/<file without its ending>"   (private, outside this repository: HB_MAP,
                              default ../photo-analyser/handbook-originals.json)
The originals lie in HB_ORIGINALS (default ~/Desktop) and are only read.

Writes public/photos/handbook/shots/<name>-tile.webp (900 px wide) and <name>-full.webp (2000 px on the long side), upright, sRGB, no metadata
       src/data/handbook-shots.json: size, recorded settings, "full" for an uncropped file from the camera, "raw" for a developed raw file
Dates, serial numbers, file numbers and folder names are never written or copied.

"develop" is for raw files. Leave out what should stay as the camera set it; two entries may use the same original.
  "temperature"  kelvin, 2000 to 25000: the light that is to look neutral; a higher number gives a warmer picture
  "tint"         -150 to 150: more green or more magenta
  "exposure"     stops, -4 to 4
A picture in which macOS finds a face or a figure is refused. Only the owner of the photos may allow one, with "peopleChecked": true.
The search can miss somebody: look at every picture before it is used.
"""
import fcntl, hashlib, json, os, re, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from PIL import Image

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
OUT, DATA = ROOT / "public/photos/handbook/shots", ROOT / "src/data/handbook-shots.json"
ORIGINALS = Path(os.environ.get("HB_ORIGINALS", "~/Desktop")).expanduser()
MAP = Path(os.environ.get("HB_MAP", ROOT.parent / "photo-analyser/handbook-originals.json")).expanduser()
LIMITS = {"temperature": (2000, 25000), "tint": (-150, 150), "exposure": (-4, 4)}
SENSOR = {"X-T3": (6240, 4160)}  # pixels of the uncropped frame, by the camera name in the file
short = lambda v: f"{float(v):.1f}".removesuffix(".0")
load = lambda p: json.loads(p.read_text()) if p.exists() else {}


class Refused(ValueError): pass


def tool():
    """scripts/handbook/shot.swift, compiled once into the temporary folder"""
    code = HERE / "shot.swift"
    exe = Path(tempfile.gettempdir()) / f"handbook-shot-{hashlib.sha256(code.read_bytes()).hexdigest()[:12]}"
    if not exe.exists():
        new = exe.with_name(f"{exe.name}-{os.getpid()}")
        subprocess.run(["swiftc", "-O", str(code), "-o", str(new)], check=True)
        new.rename(exe)
    return exe


def original(name, src):
    folder, _, stem = src.rpartition("/")
    found = [f for f in (ORIGINALS / folder).glob("*") if f.stem == stem and f.suffix.lower() in (".jpg", ".jpeg", ".raf")]
    if len(found) != 1: raise ValueError(f"{len(found)} originals found for this name, one is needed; look at its line in {MAP}")
    return found[0]


def make(name, entry, src, exe):
    if not re.fullmatch(r"[a-z]+(-[a-z0-9]+)*", name) or "dscf" in name: raise ValueError("a name is plain lower-case words with hyphens, it becomes public")
    if extra := set(entry) - {"alt", "develop", "peopleChecked"}: raise ValueError(f"shots.json is public and does not take {', '.join(sorted(extra))}")
    if not all((entry.get("alt") or {}).get(l) for l in ("en", "uk")): raise ValueError("alt is needed in en and uk")
    if not src: raise ValueError(f"no original is named in {MAP}")
    f, develop = original(name, src), entry.get("develop", {})
    if (number := re.search(r"\d{3,}", f.stem)) and number[0] in name: raise ValueError("the name holds the file number")
    if develop and f.suffix.lower() != ".raf": raise ValueError("only a raw file can be developed, this original is a JPEG")
    for k, v in develop.items():
        if k not in LIMITS or not isinstance(v, (int, float)) or not LIMITS[k][0] <= v <= LIMITS[k][1]: raise ValueError(f'develop: "{k}": {v} is not possible')
    with tempfile.TemporaryDirectory() as tmp:
        run = subprocess.run([exe, f, f"{tmp}/a.tiff", *(f"{k}={v}" for k, v in develop.items())], capture_output=True, text=True)
        if run.returncode: raise ValueError(run.stderr.strip() or "the picture could not be made")
        got = json.loads(run.stdout)
        if (got["faces"] or got["bodies"]) and entry.get("peopleChecked") is not True:
            raise Refused(f"refused, there may be a person in it (faces: {got['faces']}, figures: {got['bodies']}). Choose another photo, or ask the owner")
        im = Image.open(f"{tmp}/a.tiff").convert("RGB")
    full = not got.get("exported") and tuple(sorted(im.size, reverse=True)) == SENSOR.get((got.get("model") or "").strip())
    im = Image.frombytes("RGB", im.size, im.tobytes())  # the pixels alone, nothing else from the file
    big = min(1, 2000 / max(im.size))
    sizes = {"full": tuple(round(v * big) for v in im.size)}
    sizes["tile"] = (min(900, sizes["full"][0]), round(sizes["full"][1] * min(1, 900 / sizes["full"][0])))
    for kind, size in sizes.items():
        new = OUT / f".{name}-{kind}-{os.getpid()}"
        im.resize(size, Image.Resampling.LANCZOS).save(new, "WEBP", quality=84, method=5)
        new.rename(OUT / f"{name}-{kind}.webp")
    d = {"size": list(sizes["full"])}
    if got.get("aperture") and got.get("shutter"):
        t = got["shutter"]
        d |= {"aperture": f"f/{short(got['aperture'])}", "shutter": f"1/{round(1 / t)}" if t < 0.5 else short(t)}
        if got.get("iso"): d["iso"] = got["iso"]
        if got.get("focal"): d["focal"] = short(got["focal"])
        if got.get("focal35"): d["focal35"] = int(got["focal35"])
        if abs(got.get("ev") or 0) > 0.05: d["compensation"] = round(got["ev"], 1)
    if full: d["full"] = True
    if got["raw"]: d["raw"] = True
    note = f", developed at {got['temperature']:.0f} K, tint {got['tint']:.0f}, exposure {got['exposure']:+.1f} (camera: {got['cameraTemperature']:.0f} K, tint {got['cameraTint']:.0f})" if got["raw"] else ""
    print(f"{name} {sizes['full'][0]}x{sizes['full'][1]}{note}")
    return d


shots, places = load(HERE / "shots.json"), load(MAP)
wanted, done, refused, failed = sys.argv[1:] or list(shots), {}, set(), 0
if unknown := [n for n in wanted if n not in shots]: raise SystemExit(f"not in shots.json: {', '.join(unknown)}")
OUT.mkdir(parents=True, exist_ok=True)
exe = tool() if wanted else None
with ThreadPoolExecutor(3) as pool:
    jobs = {n: pool.submit(make, n, shots[n], places.get(n), exe) for n in wanted}
    for n, job in jobs.items():
        try: done[n] = job.result()
        except (ValueError, OSError) as e:
            failed += 1; print(f"{n}: {e}", file=sys.stderr)
            if isinstance(e, Refused):  # a picture made earlier under this name does not stay either
                refused.add(n)
                for kind in ("tile", "full"): (OUT / f"{n}-{kind}.webp").unlink(missing_ok=True)
# several people may run this at once: one at a time reads the list, adds to it and puts it back whole
with open(Path(tempfile.gettempdir()) / "handbook-shots.lock", "w") as lock:
    fcntl.flock(lock, fcntl.LOCK_EX)
    names = load(HERE / "shots.json")
    rest = {k: v for k, v in (load(DATA) | done).items() if k in names and k not in refused}
    new = DATA.with_name(f".{DATA.name}-{os.getpid()}")
    new.write_text(json.dumps(dict(sorted(rest.items())), indent="\t") + "\n")
    new.rename(DATA)
if spare := sorted({f.name.rsplit("-", 1)[0] for f in OUT.glob("[a-z]*.webp")} - set(names)): print("pictures without an entry in shots.json, delete them:", ", ".join(spare))
raise SystemExit(1 if failed else 0)
