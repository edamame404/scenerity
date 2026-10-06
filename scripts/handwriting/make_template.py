#!/usr/bin/env python3
"""Generate printable handwriting template sheets plus a manifest for the slicer.

Usage: .venv/bin/python scripts/handwriting/make_template.py [--paper a4|letter] [--out fonts/templates]

Each cell is CELL mm square with light-blue guides (they vanish when the scan is
thresholded) and a tiny blue label. Four solid black squares at the page corners
let the slicer straighten a slightly skewed or phone-shot scan.
"""
import argparse
import json
import string
from pathlib import Path

from reportlab.lib.pagesizes import A4, letter
from reportlab.lib.units import mm
from reportlab.pdfgen import canvas

CELL = 25.0          # mm
COLS = 7
ROWS = 9
MARK = 8.0           # registration square size, mm
MARK_INSET = 9.0     # distance of mark outer edge from the page edge, mm
HEADER = 22.0        # mm reserved under the top marks for the title

BLUE = (0.72, 0.83, 0.94)
BLUE_DARK = (0.55, 0.70, 0.88)

PUNCT = list(".,!?:;'\"-()&@/#+=*_~$%") + ["’", "“", "”", "…"]

# (char, number_of_slots). Slots after the first are alternates used for calt cycling.
SLOTS = (
    [(c, 3) for c in string.ascii_lowercase]
    + [(c, 2) for c in string.ascii_uppercase]
    + [(c, 1) for c in string.digits]
    + [(c, 1) for c in PUNCT]
)


def uni(ch):
    return f"U+{ord(ch):04X}"


def build(paper, outdir):
    page_w, page_h = (A4 if paper == "a4" else letter)
    page_w_mm, page_h_mm = page_w / mm, page_h / mm

    cells = [(ch, i) for ch, n in SLOTS for i in range(n)]
    per_page = COLS * ROWS
    pages = [cells[i:i + per_page] for i in range(0, len(cells), per_page)]

    grid_w = COLS * CELL
    grid_h = ROWS * CELL
    x0 = (page_w_mm - grid_w) / 2
    y_top = page_h_mm - MARK_INSET - MARK - 3 - HEADER + 8  # top edge of grid, mm from bottom
    y_top = min(y_top, page_h_mm - MARK_INSET - MARK - 4)
    assert y_top - grid_h > MARK_INSET + MARK + 2, "grid does not fit on this paper"

    marks = {
        "tl": (MARK_INSET + MARK / 2, page_h_mm - MARK_INSET - MARK / 2),
        "tr": (page_w_mm - MARK_INSET - MARK / 2, page_h_mm - MARK_INSET - MARK / 2),
        "bl": (MARK_INSET + MARK / 2, MARK_INSET + MARK / 2),
        "br": (page_w_mm - MARK_INSET - MARK / 2, MARK_INSET + MARK / 2),
    }

    outdir.mkdir(parents=True, exist_ok=True)
    pdf_path = outdir / f"handwriting-template-{paper}.pdf"
    c = canvas.Canvas(str(pdf_path), pagesize=(page_w, page_h))
    c.setTitle("Scenerity handwriting template")

    manifest = {
        "paper": paper,
        "page_mm": [page_w_mm, page_h_mm],
        "cell_mm": CELL,
        "cols": COLS,
        "rows": ROWS,
        "grid_origin_mm": [x0, y_top],  # top-left of grid, y measured up from page bottom
        "marks_mm": marks,
        "mark_size_mm": MARK,
        "guides": {"baseline": 0.34, "xheight": 0.62, "capheight": 0.84},  # fraction of cell height from cell bottom
        "pages": [],
    }

    for pi, page_cells in enumerate(pages, start=1):
        # registration marks
        c.setFillGray(0)
        for cx, cy in marks.values():
            c.rect((cx - MARK / 2) * mm, (cy - MARK / 2) * mm, MARK * mm, MARK * mm, stroke=0, fill=1)

        # title and instructions (dark text sits between the top marks)
        c.setFillGray(0.15)
        c.setFont("Helvetica-Bold", 11)
        c.drawString(x0 * mm, (y_top + 9) * mm, f"Scenerity handwriting  -  sheet {pi} of {len(pages)}")
        c.setFont("Helvetica", 7.5)
        c.drawString(
            x0 * mm, (y_top + 4.5) * mm,
            "One character per cell, dark pen. Sit letters on the solid line; small letters reach the first dotted line, capitals the second. Stay off the box edges.",
        )

        page_entry = []
        for idx, (ch, alt) in enumerate(page_cells):
            r, col = divmod(idx, COLS)
            cx = x0 + col * CELL
            cy = y_top - (r + 1) * CELL  # bottom-left of the cell
            # cell box
            c.setStrokeColorRGB(*BLUE_DARK)
            c.setLineWidth(0.6)
            c.rect(cx * mm, cy * mm, CELL * mm, CELL * mm, stroke=1, fill=0)
            # guides
            c.setStrokeColorRGB(*BLUE)
            c.setLineWidth(0.4)
            for frac, dash in ((0.34, None), (0.62, (1.2, 1.2)), (0.84, (1.2, 1.2))):
                gy = cy + CELL * frac
                if dash:
                    c.setDash(*dash)
                c.line((cx + 1.2) * mm, gy * mm, (cx + CELL - 1.2) * mm, gy * mm)
                c.setDash()
            # label (light blue so it drops out)
            label = ch if alt == 0 else f"{ch}  v{alt + 1}"
            c.setFillColorRGB(*BLUE_DARK)
            c.setFont("Helvetica", 6)
            c.drawString((cx + 1.2) * mm, (cy + CELL - 3.2) * mm, label)
            page_entry.append({"row": r, "col": col, "char": ch, "unicode": uni(ch), "alt": alt})
        manifest["pages"].append({"page": pi, "cells": page_entry})
        c.showPage()

    c.save()
    (outdir / f"manifest-{paper}.json").write_text(json.dumps(manifest, indent=2, ensure_ascii=False))
    return pdf_path, len(pages), len(cells)


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--paper", choices=["a4", "letter", "both"], default="both")
    ap.add_argument("--out", default="fonts/templates")
    args = ap.parse_args()
    for p in (["a4", "letter"] if args.paper == "both" else [args.paper]):
        pdf, n_pages, n_cells = build(p, Path(args.out))
        print(f"{pdf}: {n_pages} pages, {n_cells} cells")
