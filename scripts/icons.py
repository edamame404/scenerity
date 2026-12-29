"""The site's icon: "Left open", the icon of the photo editor, on a black square (picked for the whole site on 29 December 2026).

The same drawing as src/components/AnalyserLogo.astro. Run: uv run --with pillow python scripts/icons.py
- public/favicon.svg and the 32 and 48 px pictures of favicon.ico: larger on the square, with a bolder line, because the lines are thin in a browser tab
- the 16 px picture of favicon.ico: set point by point
- public/icon-180.png (iPhone and iPad), icon-192.png and icon-512.png (Android, from site.webmanifest): the line of the logo, with room for rounded corners
"""
from pathlib import Path

from PIL import Image, ImageDraw

PUBLIC = Path(__file__).resolve().parent.parent / "public"
LIME, BLOCK = "#c6ff00", "#f4ffd6"
# the brackets { [ ( as start points, then straight lines (one point) and curves (three points); the drawing spans 4..40 by 4..28
PATHS = [
    [(10, 4), [(7.8, 4), (7, 5.1), (7, 7)], [(7, 13)], [(7, 15), (6.1, 16), (4, 16)], [(6.1, 16), (7, 17), (7, 19)], [(7, 25)], [(7, 26.9), (7.8, 28), (10, 28)]],
    [(18, 7), [(13, 7)], [(13, 25)], [(18, 25)]],
    [(25, 9), [(20.2, 13), (20.2, 19), (25, 23)]],
]
SQUARE = (34, 13, 40, 19)
SMALL = """
................
................
................
................
..##.###..#.....
.##..##..##.....
.##..##..#......
##...##..#...ooo
##...##..#...ooo
.##..##..#...ooo
.##..##..##.....
..##.###..#.....
................
................
................
................
"""


def points(path):
    out = [path[0]]
    for part in path[1:]:
        if len(part) == 1:
            out += part
            continue
        a, (b, c, d) = out[-1], part
        for i in range(1, 25):
            t = i / 24
            out.append(tuple((1 - t) ** 3 * a[k] + 3 * (1 - t) ** 2 * t * b[k] + 3 * (1 - t) * t * t * c[k] + t ** 3 * d[k] for k in (0, 1)))
    return out


def tile(size, scale, line):
    """scale: pixels of a 64 px square for one unit of the drawing; line: width of the line in units."""
    big = size * 8
    unit = big / 64 * scale
    at = lambda x, y: (big / 2 + (x - 22) * unit, big / 2 + (y - 16) * unit)
    image = Image.new("RGB", (big, big), "black")
    draw = ImageDraw.Draw(image)
    for n, path in enumerate(PATHS):
        if n == 1:  # sharp corners
            h = line / 2
            for box in [(13 - h, 7 - h, 18, 7 + h), (13 - h, 7 - h, 13 + h, 25 + h), (13 - h, 25 - h, 18, 25 + h)]:
                draw.rectangle([*at(*box[:2]), *at(*box[2:])], fill=LIME)
        else:
            dots, h = points(path), line * unit / 2
            draw.line([at(*p) for p in dots], fill=LIME, width=round(2 * h))
            for x, y in dots:  # fills the notches between the short pieces of a curve; the ends and the tip stay flat
                if min(abs(x - e[0]) + abs(y - e[1]) for e in (dots[0], dots[-1], (4, 16))) > line / 2:
                    cx, cy = at(x, y)
                    draw.ellipse([cx - h, cy - h, cx + h, cy + h], fill=LIME)
    draw.rectangle([*at(*SQUARE[:2]), *at(*SQUARE[2:])], fill=BLOCK)
    return image.resize((size, size), Image.LANCZOS)


def small():
    image = Image.new("RGB", (16, 16), "black")
    for y, row in enumerate(SMALL.split()):
        for x, mark in enumerate(row):
            if mark != ".":
                image.putpixel((x, y), (198, 255, 0) if mark == "#" else (244, 255, 214))
    return image


def d(path):
    return f"M{path[0][0]} {path[0][1]}" + "".join(("L" if len(p) == 1 else "C") + " ".join(f"{x} {y}" for x, y in p) for p in path[1:])


(PUBLIC / "favicon.svg").write_text(f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
	<rect width="64" height="64" rx="8"/>
	<g transform="translate(-1 8) scale(1.5)">
		<path fill="none" stroke="{LIME}" stroke-width="2.8" d="{''.join(d(p) for p in PATHS)}"/>
		<path fill="{BLOCK}" d="M34 13h6v6h-6z"/>
	</g>
</svg>
""")
ico = [small(), tile(32, 1.5, 2.8), tile(48, 1.5, 2.6)]
ico[-1].save(PUBLIC / "favicon.ico", sizes=[(n.width, n.width) for n in ico], append_images=ico[:-1])
for size in (180, 192, 512):
    tile(size, 1.2, 2).save(PUBLIC / f"icon-{size}.png", optimize=True)
