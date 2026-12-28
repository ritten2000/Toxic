"""Cuts the lettering of the family brands out of public/boards/art.webp, for use on car paint.

Usage: python3 tools/bake_decals.py
Writes public/boards/decals.webp, 1024 x 1536: six logos of 1024 x 256 on black. Red is the part that takes the ink that
stands out against the paint, green the part that keeps the brand's own colour. Needs Pillow and numpy.
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent / 'public/boards'
ART = Image.open(ROOT / 'art.webp').convert('RGB')
CELL = (1024, 256)


def ramp(v, lo, hi):
    return np.clip((v - lo) / (hi - lo), 0, 1)


def planes(box):
    c = np.asarray(ART.crop(box), float) / 255
    return c, c.max(2), c.min(2)


def on_dark(box):
    """White letters and coloured details on a dark ground."""
    _, high, low = planes(box)
    white = ramp(low, 0.3, 0.62)
    return white, ramp(high, 0.34, 0.6) * (1 - white)


def kimchi():
    """Red letters and a red bowl on cream; the flames are the coloured part."""
    c, _, _ = planes((1112, 8, 1964, 246))
    red = ramp(0.72 - c[..., 1], 0.05, 0.3)
    flame = ramp(c[..., 0] - c[..., 2], 0.3, 0.5) * ramp(c[..., 1], 0.3, 0.45)
    corner = Image.new('L', (red.shape[1], red.shape[0]), 255)
    ImageDraw.Draw(corner).polygon([(700, 238), (720, 212), (852, 196), (852, 238)], fill=0)
    corner = np.asarray(corner, float) / 255
    return red * (1 - flame) * corner, flame * corner


def flavie():
    box = (1540, 266, 1950, 512)
    c, _, low = planes(box)
    dark = ramp(0.6 - c.mean(2), 0.05, 0.3)
    red = ramp(c[..., 0] - c[..., 1], 0.25, 0.45)
    white = ramp(low, 0.45, 0.7)
    word = Image.new('L', (box[2] - box[0], box[3] - box[1]), 0)
    ImageDraw.Draw(word).rectangle((40, 0, 409, 62), fill=255)
    plate = Image.new('L', word.size, 0)
    ImageDraw.Draw(plate).polygon([(76, 70), (366, 70), (336, 204), (298, 238), (12, 238), (20, 190), (48, 100)], fill=255)
    word, plate = (np.asarray(m, float) / 255 for m in (word, plate))
    return dark * word * (np.arange(dark.shape[0])[:, None] < 60) + white * plate, red * plate


def millbrooks():
    box = (280, 540, 1002, 690)
    keep = Image.new('L', (box[2] - box[0], box[3] - box[1]), 0)
    ImageDraw.Draw(keep).polygon([(26, 8), (690, 8), (716, 14), (716, 60), (704, 140), (0, 142), (4, 120)], fill=255)
    keep = np.asarray(keep, float) / 255
    white, colour = on_dark(box)
    return white * keep, colour * keep


def cell(white, colour):
    logo = np.dstack([white, colour, np.zeros_like(white)])
    rows = np.where((white + colour).max(1) > 0.4)[0]
    cols = np.where((white + colour).max(0) > 0.4)[0]
    logo = logo[rows[0]:rows[-1] + 1, cols[0]:cols[-1] + 1]
    image = Image.fromarray((logo * 255).astype('uint8'))
    scale = min((CELL[0] - 16) / image.width, (CELL[1] - 16) / image.height)
    image = image.resize((round(image.width * scale), round(image.height * scale)), Image.LANCZOS)
    out = Image.new('RGB', CELL)
    out.paste(image, ((CELL[0] - image.width) // 2, (CELL[1] - image.height) // 2))
    return out


# The order of ART_RAILS in src/track/SponsorBoards.ts.
logos = [on_dark((424, 10, 950, 244)), kimchi(), on_dark((76, 300, 948, 466)), flavie(), millbrooks(), on_dark((1456, 522, 1952, 722))]
sheet = Image.new('RGB', (CELL[0], CELL[1] * len(logos)))
for i, parts in enumerate(logos):
    sheet.paste(cell(*parts), (0, i * CELL[1]))
sheet.save(ROOT / 'decals.webp', quality=88, method=6)
