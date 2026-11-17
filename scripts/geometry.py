# /// script
# requires-python = ">=3.11,<3.13"
# dependencies = ["opencv-python-headless", "numpy", "onnxruntime", "huggingface_hub"]
# ///
# Geometry and depth for every photo: `npm run geometry` (works out any photo that has none yet; `--all` redoes all).
# For each public/photos/<album>/<file>-full.webp it writes
#   - the photo's geometry -> public/photos/<album>/<file>-geo.json (fetched by the journey when that photo opens)
#     l  = long straight lines [x1, y1, x2, y2, toVp], vp = the vanishing point where enough of them meet, or null
#     s  = outline of the nearest subject (from the depth map), as runs of [x, y]
#     e  = every edge as a line [kind, x, y, x, y, ...]: kind 0 straight, 1 bent, 2 closed form; points 0..4000
#     o  = ellipses that bent and closed edges lie on [cx, cy, a, b, turn]; a = the photo's width over its height
#     (`--lines` redoes this file and keeps the depth maps); l, vp, s, o are 0..1 across and down the photo
#   - a small depth map (white = near) -> public/photos/<album>/<file>-depth.webp
# Lines: OpenCV's line segment detector. Depth: Depth Anything V2 small (Apache 2.0), run locally with onnxruntime;
# the model file is fetched once from Hugging Face into its cache. Nothing about the photos leaves this computer.
# `--sheet out.png album/file ...` saves a picture of the named photos with their lines and depth, for checking by eye.
import json, math, random, sys
from pathlib import Path
import cv2
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
PHOTOS = ROOT / "public/photos"
MAXL = 12          # lines kept per photo
MINLEN = 0.1      # shortest line kept, as a share of the photo's diagonal


def segments(gray):
    """Long straight segments, collinear pieces joined, longest first. Coordinates in pixels of `gray`."""
    h, w = gray.shape
    diag = math.hypot(w, h)
    lsd = cv2.createLineSegmentDetector(cv2.LSD_REFINE_STD)
    found = lsd.detect(cv2.GaussianBlur(gray, (0, 0), 1.2))[0]
    if found is None:
        return []
    found = np.asarray(found, np.float64).reshape(-1, 4)
    segs = [tuple(map(float, s)) for s in found if math.hypot(s[2] - s[0], s[3] - s[1]) > diag * 0.04]
    segs.sort(key=lambda s: -math.hypot(s[2] - s[0], s[3] - s[1]))
    # join pieces that lie on one line (same direction, close to it, not far apart along it)
    merged = []
    for s in segs:
        ang = math.atan2(s[3] - s[1], s[2] - s[0]) % math.pi
        for m in merged:
            d = abs(ang - m["a"]); d = min(d, math.pi - d)
            if d > math.radians(2.5):
                continue
            nx, ny = -math.sin(m["a"]), math.cos(m["a"])
            if max(abs((s[0] - m["x"]) * nx + (s[1] - m["y"]) * ny), abs((s[2] - m["x"]) * nx + (s[3] - m["y"]) * ny)) > diag * 0.006:
                continue
            dx, dy = math.cos(m["a"]), math.sin(m["a"])
            t = [(s[0] - m["x"]) * dx + (s[1] - m["y"]) * dy, (s[2] - m["x"]) * dx + (s[3] - m["y"]) * dy]
            if min(t) > m["t1"] + diag * 0.05 or max(t) < m["t0"] - diag * 0.05:
                continue
            m["t0"], m["t1"] = min(m["t0"], *t), max(m["t1"], *t)
            m["len"] += abs(t[1] - t[0])
            break
        else:
            merged.append({"a": ang, "x": s[0], "y": s[1], "t0": 0.0, "t1": math.hypot(s[2] - s[0], s[3] - s[1]), "len": math.hypot(s[2] - s[0], s[3] - s[1])})
    out = []
    for m in merged:
        span = m["t1"] - m["t0"]
        # a joined line must be mostly real edge, not two far pieces with a gap between
        if span < diag * MINLEN or m["len"] < span * 0.55:
            continue
        dx, dy = math.cos(m["a"]), math.sin(m["a"])
        out.append((m["x"] + dx * m["t0"], m["y"] + dy * m["t0"], m["x"] + dx * m["t1"], m["y"] + dy * m["t1"], span))
    out.sort(key=lambda s: -s[4])
    # of several near-parallel lines lying close together (a grille, a row of slats) only the longest stays
    kept = []
    for s in out:
        a = math.atan2(s[3] - s[1], s[2] - s[0]) % math.pi
        mx, my = (s[0] + s[2]) / 2, (s[1] + s[3]) / 2
        for q in kept:
            b = math.atan2(q[3] - q[1], q[2] - q[0]) % math.pi
            d = abs(a - b); d = min(d, math.pi - d)
            if d < math.radians(6) and abs((mx - q[0]) * -math.sin(b) + (my - q[1]) * math.cos(b)) < diag * 0.07:
                break
        else:
            kept.append(s)
    return kept


def vanishing(segs, w, h):
    """The point most slanted lines aim at, if at least four of them (and a third of all) agree. Returns (x, y, inlier indexes)."""
    diag = math.hypot(w, h)
    cand = []
    for i, s in enumerate(segs):
        a = math.degrees(math.atan2(s[3] - s[1], s[2] - s[0])) % 180
        if min(a, 180 - a) > 6 and abs(a - 90) > 6:   # level and upright lines say nothing about depth
            cand.append(i)
    if len(cand) < 4:
        return None

    def aims(i, px, py):
        s = segs[i]
        mx, my = (s[0] + s[2]) / 2, (s[1] + s[3]) / 2
        a1 = math.atan2(s[3] - s[1], s[2] - s[0]); a2 = math.atan2(py - my, px - mx)
        d = abs(a1 - a2) % math.pi
        return min(d, math.pi - d) < math.radians(2.2)

    rnd = random.Random(7)
    best = None
    pairs = [(a, b) for k, a in enumerate(cand) for b in cand[k + 1:]]
    rnd.shuffle(pairs)
    for a, b in pairs[:400]:
        x1, y1, x2, y2 = segs[a][:4]; x3, y3, x4, y4 = segs[b][:4]
        den = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4)
        if abs(den) < 1e-6:
            continue
        px = ((x1 * y2 - y1 * x2) * (x3 - x4) - (x1 - x2) * (x3 * y4 - y3 * x4)) / den
        py = ((x1 * y2 - y1 * x2) * (y3 - y4) - (y1 - y2) * (x3 * y4 - y3 * x4)) / den
        if not (-1.5 * w < px < 2.5 * w and -1.5 * h < py < 2.5 * h):
            continue
        inl = [i for i in cand if aims(i, px, py)]
        score = sum(segs[i][4] for i in inl)
        if len(inl) >= 4 and len(inl) >= len(cand) / 3 and (best is None or score > best[0]):
            best = (score, px, py, inl)
    return best[1:] if best else None


_depth = None
def depth(bgr):
    """Relative depth, 0..255, white = near, same shape as the photo's aspect, long side 256."""
    global _depth
    if _depth is None:
        import onnxruntime as ort
        from huggingface_hub import hf_hub_download
        _depth = ort.InferenceSession(hf_hub_download("onnx-community/depth-anything-v2-small", "onnx/model.onnx"), providers=["CPUExecutionProvider"])
    h, w = bgr.shape[:2]
    k = 518 / max(w, h)
    tw, th = max(14, round(w * k / 14) * 14), max(14, round(h * k / 14) * 14)
    x = cv2.cvtColor(cv2.resize(bgr, (tw, th), interpolation=cv2.INTER_CUBIC), cv2.COLOR_BGR2RGB).astype(np.float32) / 255
    x = ((x - [0.485, 0.456, 0.406]) / [0.229, 0.224, 0.225]).transpose(2, 0, 1)[None].astype(np.float32)
    d = _depth.run(None, {_depth.get_inputs()[0].name: x})[0].squeeze()
    lo, hi = np.percentile(d, 1), np.percentile(d, 99)
    d = np.clip((d - lo) / max(hi - lo, 1e-6), 0, 1)
    k = 256 / max(w, h)
    return cv2.resize((d * 255).astype(np.uint8), (max(1, round(w * k)), max(1, round(h * k))), interpolation=cv2.INTER_AREA)


def polys(cnts, w, h, eps, most, shut=False):
    """Contours as short lists of points 0..1; pieces running along the frame's edge are cut out."""
    out = []
    for c in cnts[:most]:
        pts = cv2.approxPolyDP(c, eps, shut).reshape(-1, 2).astype(float)
        if shut:
            pts = np.vstack([pts, pts[:1]])
        run = []
        for x, y in pts:
            if x <= 1 or y <= 1 or x >= w - 2 or y >= h - 2:
                if len(run) > 2:
                    out.append(run)
                run = []
            else:
                run.append([round(x / w, 4), round(y / h, 4)])
        if len(run) > 2:
            out.append(run)
    return out


def subject(dmap):
    """The outline of what stands nearest the camera, from the depth map."""
    h, w = dmap.shape
    # what stands out towards the camera from its own surroundings: the depth map less a very soft copy of itself
    # (that takes away the floor, the wall and the sky, which only slope)
    d = cv2.GaussianBlur(dmap, (0, 0), 1.5).astype(np.float32)
    mask = ((d - cv2.GaussianBlur(d, (0, 0), 38) > 13) * 255).astype(np.uint8)
    mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    cnts = [c for c in cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0] if 0.008 * w * h < cv2.contourArea(c) < 0.6 * w * h]
    cnts.sort(key=lambda c: -cv2.contourArea(c))
    return polys(cnts, w, h, 1.1, 3, True)


OFFS = [(0, 1), (1, 0), (0, -1), (-1, 0), (1, 1), (1, -1), (-1, 1), (-1, -1)]
def link(edge):
    """Thin edge pixels joined into chains of points (x, y), each edge once."""
    E = np.pad(edge > 0, 1)
    seen = np.zeros_like(E)
    def walk(y, x):
        run = []
        while True:
            for dy, dx in OFFS:
                ny, nx = y + dy, x + dx
                if E[ny, nx] and not seen[ny, nx]:
                    seen[ny, nx] = True; run.append((nx - 1, ny - 1)); y, x = ny, nx
                    break
            else:
                return run
    count = cv2.filter2D(E.astype(np.uint8), -1, np.ones((3, 3), np.float32), borderType=cv2.BORDER_CONSTANT)
    starts = [tuple(p) for p in np.argwhere(E & (count == 2))] + [tuple(p) for p in np.argwhere(E)]   # loose ends first
    out = []
    for y, x in starts:
        if seen[y, x]:
            continue
        seen[y, x] = True
        fwd = walk(y, x)
        back = walk(y, x)   # started in the middle: the other way too
        out.append(back[::-1] + [(x - 1, y - 1)] + fwd)
    return out


def forms(gray):
    """Every edge of the photo as a line: [kind, points], kind 0 straight, 1 bent, 2 closed form. Plus the ellipses that
    bent and closed edges lie on: [cx, cy, a, b, turn in degrees]. Points in pixels of `gray`."""
    h, w = gray.shape
    diag = math.hypot(w, h)
    soft = cv2.GaussianBlur(gray, (0, 0), 1.5)
    mag = cv2.magnitude(cv2.Sobel(soft, cv2.CV_32F, 1, 0), cv2.Sobel(soft, cv2.CV_32F, 0, 1))
    hi = float(np.percentile(mag, 91))
    edge = cv2.Canny(soft, hi * 0.4, hi, L2gradient=True)
    lines, rings = [], []
    for run in link(edge):
        if len(run) < diag * 0.03:
            continue
        c = np.array(run, np.int32).reshape(-1, 1, 2)
        length = cv2.arcLength(c, False)
        bx, by, bw, bh = cv2.boundingRect(c)
        if length > math.hypot(bw, bh) * 2.6 and length < diag * 0.12:   # a short line that doubles back on itself: grain, gravel, leaves
            continue
        gap = math.hypot(run[0][0] - run[-1][0], run[0][1] - run[-1][1])
        shut = gap < max(4, length * 0.04) and length > diag * 0.05
        kind = 2 if shut else 0 if gap / max(length, 1) > 0.965 else 1
        pts = cv2.approxPolyDP(c, 1.3, False).reshape(-1, 2)
        if shut:
            pts = np.vstack([pts, pts[:1]])
        lines.append((length, kind, pts))
        if kind and len(run) >= 24 and length > diag * 0.07:
            (cx, cy), (d1, d2), ang = cv2.fitEllipse(c)
            ra, rb = d1 / 2, d2 / 2
            if not (diag * 0.02 < min(ra, rb) and max(ra, rb) < diag * 0.9 and min(ra, rb) / max(ra, rb) > 0.22):
                continue
            t = math.radians(ang)
            q = np.array(run, np.float64) - [cx, cy]
            ex = (q[:, 0] * math.cos(t) + q[:, 1] * math.sin(t)) / ra
            ey = (-q[:, 0] * math.sin(t) + q[:, 1] * math.cos(t)) / rb
            if float(np.mean(np.abs(np.hypot(ex, ey) - 1))) > 0.03:
                continue
            arc = len(set((np.degrees(np.arctan2(ey, ex)) // 10).astype(int).tolist())) * 10
            if arc >= 100:
                rings.append((arc * max(ra, rb), cx, cy, ra, rb, ang))
    lines.sort(key=lambda t: -t[0])
    rings.sort(key=lambda t: -t[0])
    kept = []
    for r in rings:
        if all(math.hypot(r[1] - k[1], r[2] - k[2]) > diag * 0.03 or abs(r[3] - k[3]) > k[3] * 0.18 for k in kept):
            kept.append(r)
    return lines[:240], kept[:8]


def analyse(key, want_depth=True):
    src = PHOTOS / f"{key}-full.webp"
    bgr = cv2.imread(str(src))
    k = 1000 / max(bgr.shape[:2])
    small = cv2.resize(bgr, None, fx=k, fy=k, interpolation=cv2.INTER_AREA) if k < 1 else bgr
    h, w = small.shape[:2]
    gray = cv2.cvtColor(small, cv2.COLOR_BGR2GRAY)
    segs = segments(gray)
    vp = vanishing(segs, w, h)
    inl = set(vp[2]) if vp else set()
    # lines that aim at the vanishing point come first, then the longest of the rest
    order = sorted(range(len(segs)), key=lambda i: (i not in inl, -segs[i][4]))[:MAXL]
    lines = [[round(segs[i][0] / w, 4), round(segs[i][1] / h, 4), round(segs[i][2] / w, 4), round(segs[i][3] / h, 4), 1 if i in inl else 0] for i in order]
    dfile = PHOTOS / f"{key}-depth.webp"
    if want_depth or not dfile.exists():
        cv2.imwrite(str(dfile), depth(bgr), [cv2.IMWRITE_WEBP_QUALITY, 82])
    edges, rings = forms(gray)
    S = 4000   # edge points are whole numbers 0..4000 across and down, to keep the file small
    geo = {"l": lines, "vp": [round(vp[0] / w, 4), round(vp[1] / h, 4)] if vp else None,
           "s": subject(cv2.imread(str(dfile), cv2.IMREAD_GRAYSCALE)),
           "e": [[kind] + [int(round(v)) for x, y in pts for v in (x / w * S, y / h * S)] for _, kind, pts in edges],
           "o": [[round(cx / w, 4), round(cy / h, 4), round(ra / w, 4), round(rb / w, 4), round(ang, 1)] for _, cx, cy, ra, rb, ang in rings],
           "a": round(w / h, 4)}
    (PHOTOS / f"{key}-geo.json").write_text(json.dumps(geo, separators=(",", ":")) + "\n")
    return geo


def keys():
    return sorted(f"{a.name}/{f.name[:-len('-full.webp')]}" for a in PHOTOS.iterdir() if a.is_dir() for f in a.glob("*-full.webp"))


def sheet(out, names):
    T, tiles = 420, []
    for key in names:
        g = analyse(key, False)
        img = cv2.imread(str(PHOTOS / f"{key}-full.webp"))
        k = T / max(img.shape[:2]); img = cv2.resize(img, None, fx=k, fy=k)
        h, w = img.shape[:2]
        for x1, y1, x2, y2, v in g["l"]:
            cv2.line(img, (round(x1 * w), round(y1 * h)), (round(x2 * w), round(y2 * h)), (0, 255, 198) if v else (255, 255, 255), 2, cv2.LINE_AA)
        img = (img * 0.45).astype(np.uint8)
        for e in g["e"]:
            cv2.polylines(img, [np.array([[round(e[i] / 4000 * w), round(e[i + 1] / 4000 * h)] for i in range(1, len(e), 2)], np.int32)], False, [(255, 255, 255), (31, 138, 255), (255, 194, 211)][e[0]], 1, cv2.LINE_AA)
        for cx, cy, ra, rb, ang in g["o"]:
            cv2.ellipse(img, (round(cx * w), round(cy * h)), (round(ra * w), round(rb * w)), ang, 0, 360, (255, 194, 211), 1, cv2.LINE_AA)
        for run in g["s"]:
            cv2.polylines(img, [np.array([[round(x * w), round(y * h)] for x, y in run], np.int32)], False, (213, 106, 255), 2, cv2.LINE_AA)
        if g["vp"]:
            cv2.drawMarker(img, (round(g["vp"][0] * w), round(g["vp"][1] * h)), (213, 106, 255), cv2.MARKER_CROSS, 22, 2)
        d = cv2.cvtColor(cv2.resize(cv2.imread(str(PHOTOS / f"{key}-depth.webp"), cv2.IMREAD_GRAYSCALE), (w, h)), cv2.COLOR_GRAY2BGR)
        cell = np.full((T, T * 2, 3), 20, np.uint8)
        cell[:h, :w] = img; cell[:h, T:T + w] = d
        tiles.append(cell)
    cv2.imwrite(out, np.vstack(tiles))
    print("sheet:", out)


if __name__ == "__main__":
    args = sys.argv[1:]
    if args[:1] == ["--sheet"]:
        sheet(args[1], args[2:])
    else:
        redo = args[:1] in (["--all"], ["--lines"])
        todo = [k for k in keys() if redo or not (PHOTOS / f"{k}-geo.json").exists() or not (PHOTOS / f"{k}-depth.webp").exists()]
        for n, key in enumerate(todo, 1):
            analyse(key, args[:1] != ["--lines"])
            if n % 20 == 0 or n == len(todo):
                print(f"{n}/{len(todo)}", flush=True)
        print(f"{len(keys())} photos, {len(todo)} worked out -> public/photos/<album>/<file>-geo.json")
