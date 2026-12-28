"""Cuts the lettering of the family brands out of public/boards/art.webp, for use on car paint.

Usage: python3 tools/bake_decals.py STANCE FLAVIE
STANCE and FLAVIE are the sheets with four designs each (863 x 1152).
Writes public/boards/decals.webp, 1024 wide: thirteen logos of 1024 x 256 on black. Red is the part that takes the ink that
stands out against the paint, green the part that keeps the brand's own colour,
blue the part that is racing red. Needs Pillow and numpy.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent / 'public/boards'
ART = Image.open(ROOT / 'art.webp').convert('RGB')
STANCE, FLAVIE = (Image.open(path).convert('RGB') for path in sys.argv[1:3])
CELL = (1024, 256)


def ramp(v, lo, hi):
    return np.clip((v - lo) / (hi - lo), 0, 1)


def planes(box, source=None):
    c = np.asarray((source or ART).crop(box), float) / 255
    return c, c.max(2), c.min(2)


def on_dark(box, source=None):
    """White letters and coloured details on a dark ground."""
    _, high, low = planes(box, source)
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
    return red * 0, flame * corner, red * (1 - flame) * corner


def mask(box, *shapes, keep=True):
    """1 inside the shapes, or outside them when `keep` is off; in the coordinates of the whole picture."""
    area = Image.new('L', (box[2] - box[0], box[3] - box[1]), 0 if keep else 255)
    for points in shapes:
        ImageDraw.Draw(area).polygon([(x - box[0], y - box[1]) for x, y in points], fill=255 if keep else 0)
    return np.asarray(area, float) / 255


def racing(source, box, *cut):
    """White lettering and flag; `cut` are the corner stripes that do not belong to the logo."""
    white, colour = on_dark(box, source)
    clear = mask(box, *cut, keep=False) if cut else 1
    return white * clear, colour * 0


def plate(source):
    """A name in dark letters above a red number plate."""
    box = (425, 392, 780, 622)
    c, _, low = planes(box, source)
    word = ramp(0.6 - c.mean(2), 0.05, 0.3) * mask(box, [(480, 392), (780, 392), (776, 452), (480, 452)])
    inside = mask(box, [(506, 463), (763, 463), (729, 574), (684, 610), (439, 610), (474, 495)])
    return word + ramp(low, 0.45, 0.7) * inside, ramp(c[..., 0] - c[..., 1], 0.25, 0.45) * inside


def works(source, stripe):
    """Red lettering and a burning tyre on cream: black, yellow and red each keep to their own plane."""
    box = (150, 690, 800, 862)
    c, _, _ = planes(box, source)
    flame = ramp(c[..., 0] - c[..., 2], 0.3, 0.5) * ramp(c[..., 1], 0.38, 0.52)
    red = ramp(c[..., 0] - c[..., 1], 0.25, 0.45) * (1 - flame)
    ink = ramp(0.6 - c.max(2), 0.05, 0.3) * (1 - flame) * (1 - red)
    clear = mask(box, stripe, keep=False)
    return ink * clear, flame * clear, red * clear


def millbrooks():
    box = (280, 540, 1002, 690)
    keep = Image.new('L', (box[2] - box[0], box[3] - box[1]), 0)
    ImageDraw.Draw(keep).polygon([(26, 8), (690, 8), (716, 14), (716, 60), (704, 140), (0, 142), (4, 120)], fill=255)
    keep = np.asarray(keep, float) / 255
    white, colour = on_dark(box)
    return white * keep, colour * keep


def cell(white, colour, red=None):
    logo = np.dstack([white, colour, np.zeros_like(white) if red is None else red])
    rows = np.where(logo.max(2).max(1) > 0.4)[0]
    cols = np.where(logo.max(2).max(0) > 0.4)[0]
    logo = logo[rows[0]:rows[-1] + 1, cols[0]:cols[-1] + 1]
    image = Image.fromarray((logo * 255).astype('uint8'))
    scale = min((CELL[0] - 16) / image.width, (CELL[1] - 16) / image.height)
    image = image.resize((round(image.width * scale), round(image.height * scale)), Image.LANCZOS)
    out = Image.new('RGB', CELL)
    out.paste(image, ((CELL[0] - image.width) // 2, (CELL[1] - image.height) // 2))
    return out


# First the order of ART_RAILS in src/track/SponsorBoards.ts, then that of PAINT_ONLY in src/cars/Decals.ts.
logos = [
    on_dark((424, 10, 950, 244)), kimchi(), on_dark((76, 300, 948, 466)), plate(FLAVIE), millbrooks(), on_dark((1456, 522, 1952, 722)),
    racing(STANCE, (140, 60, 745, 326), [(690, 330), (745, 270), (745, 330)]),
    plate(STANCE),
    works(STANCE, [(716, 822), (800, 838), (800, 862), (684, 862), (697, 843)]),
    on_dark((80, 955, 785, 1092), STANCE),
    racing(FLAVIE, (150, 70, 795, 321)),
    works(FLAVIE, [(733, 838), (800, 838), (800, 862), (725, 862)]),
    on_dark((80, 955, 785, 1092), FLAVIE),
]
sheet = Image.new('RGB', (CELL[0], CELL[1] * len(logos)))
for i, parts in enumerate(logos):
    sheet.paste(cell(*parts), (0, i * CELL[1]))
sheet.save(ROOT / 'decals.webp', quality=88, method=6)
