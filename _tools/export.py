"""Export the Higgsfield stills in _raw/key to web sizes in media/.

usage (from the site folder): python -I _tools/export.py
Writes media/rooms/<room>-<before|after>.webp (2400x1350) and media/rooms/sm/ (1280x720),
plus media/studio.webp and media/materials.webp (and sm/ versions).
"""
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
KEY = ROOT / "_raw" / "key"
OUT = ROOT / "media"
ROOMS = ["living", "kitchen", "bedroom", "bath", "study"]
SIZES = {"": (2400, 1350, 80), "sm": (1280, 720, 78)}


def crop169(im):
    w, h = im.size
    th = round(w * 9 / 16)
    if th < h:
        top = (h - th) // 2
        return im.crop((0, top, w, top + th))
    tw = round(h * 16 / 9)
    left = (w - tw) // 2
    return im.crop((left, 0, left + tw, h))


def save(src, folder, name):
    im = crop169(Image.open(src).convert("RGB"))
    for sub, (w, h, q) in SIZES.items():
        d = OUT / folder / sub if sub else OUT / folder
        d.mkdir(parents=True, exist_ok=True)
        p = d / f"{name}.webp"
        im.resize((w, h), Image.LANCZOS).save(p, quality=q, method=6)
        print(f"{p.relative_to(ROOT)}  {p.stat().st_size / 1024:.0f} KB")


for r in ROOMS:
    for state in ("before", "after"):
        save(KEY / f"{r}_{state}.png", "rooms", f"{r}-{state}")
save(KEY / "studio.png", "studio", "studio")
save(KEY / "materials.png", "studio", "materials")
