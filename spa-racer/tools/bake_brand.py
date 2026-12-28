"""Builds the Spa Brace mark from the line drawing of the driver.

Usage: python3 tools/bake_brand.py DRIVER FONT
DRIVER is the drawing in white on black (1491 x 1055), FONT the file of Alfa Slab One (SIL Open Font License).
Writes public/brand/logo.webp and strip.webp (white with transparency; the strip is 4:1, for boards and paint) and
icon.png. Needs Pillow and numpy.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

OUT = Path(__file__).resolve().parent.parent / 'public/brand'
OUT.mkdir(exist_ok=True)
ink = Image.open(sys.argv[1]).convert('L')
pen = ImageDraw.Draw(ink)


def word(text, height, lean=0.0):
    """One word cut to its ink, `height` pixels tall."""
    font = ImageFont.truetype(sys.argv[2], 900)
    x0, y0, x1, y1 = font.getbbox(text)
    image = Image.new('L', (x1 - x0 + 40, y1 - y0), 0)
    ImageDraw.Draw(image).text((-x0 + 20, -y0), text, font=font, fill=255)
    if lean:
        pad = round(lean * image.height)
        wide = Image.new('L', (image.width + pad, image.height), 0)
        wide.paste(image, (0, 0))
        image = wide.transform(wide.size, Image.AFFINE, (1, lean, -pad, 0, 1, 0), Image.BICUBIC)
    image = image.crop(image.getbbox())
    return image.resize((round(image.width * height / image.height), height), Image.LANCZOS)


def curve(*points, steps=24):
    """Smooth line through the points (Catmull-Rom)."""
    line = []
    p = [points[0], *points, points[-1]]
    for a, b, c, d in zip(p, p[1:], p[2:], p[3:]):
        for k in range(steps):
            t = k / steps
            line.append(tuple(0.5 * (2 * b[i] + (c[i] - a[i]) * t + (2 * a[i] - 5 * b[i] + 4 * c[i] - d[i]) * t * t
                                     + (3 * b[i] - a[i] - 3 * c[i] + d[i]) * t ** 3) for i in (0, 1)))
    return [*line, points[-1]]


def face():
    """Eager to go: one brow down, the other up, and a lopsided grin that shows some teeth."""
    x0, y0, x1, y1, k = 660, 200, 830, 320, 8
    image = ink.crop((x0, y0, x1, y1)).resize(((x1 - x0) * k, (y1 - y0) * k), Image.LANCZOS)
    g = ImageDraw.Draw(image)

    def shape(points, fill):
        g.polygon([((x - x0) * k, (y - y0) * k) for x, y in points], fill=fill)

    def dot(x, y, rx, ry, fill):
        g.ellipse(((x - rx - x0) * k, (y - ry - y0) * k, (x + rx - x0) * k, (y + ry - y0) * k), fill=fill)

    # Wipe the old features inside the opening of the balaclava; the fringe stays.
    shape([(684, 233), (704, 232), (735, 222), (765, 213), (806, 213), (808, 240), (800, 272), (783, 299), (708, 299), (694, 278), (686, 256)], 0)
    # Lowered brow and the eye half under it.
    dot(717, 249, 9.5, 11, 255)
    shape([(696, 227), (700, 238), (735, 254), (740, 243), (740, 225)], 0)
    shape(curve((697, 232), (712, 233), (727, 239), (737, 247)) + curve((734, 252), (722, 246), (709, 241), (696, 239)), 255)
    # Raised brow over a wide open eye.
    dot(779, 247, 10, 12.5, 255)
    shape(curve((760, 229), (768, 219), (782, 215), (795, 221), (802, 231)) + curve((799, 231), (791, 226), (781, 223), (771, 225), (762, 232)), 255)
    # Sparks in the eyes look the same way.
    dot(720, 251, 3.4, 4, 0)
    dot(782, 248, 3.8, 4.6, 0)
    # Nose.
    shape(curve((741, 262), (748, 265), (756, 261)) + curve((754, 266), (748, 269), (742, 266)), 255)
    # Grin, higher on the side of the raised brow: lips, dark mouth, a row of teeth.
    shape(curve((712, 272), (728, 277), (750, 277), (772, 272), (790, 261)) + curve((788, 275), (777, 291), (757, 299), (735, 296), (719, 285), (712, 272)), 255)
    shape(curve((718, 277), (732, 281), (750, 281), (772, 276), (785, 268)) + curve((782, 277), (773, 288), (756, 294.5), (737, 292), (724, 284), (718, 277)), 0)
    shape(curve((722, 279.5), (734, 282), (750, 282), (771, 277.5), (783, 271)) + curve((780, 278), (768, 285.5), (751, 289.5), (735, 287.5), (722, 279.5)), 255)
    for x, top, bottom in ((736, 280, 290), (748, 280, 291), (760, 278, 290), (771, 275, 287)):
        g.line([((x - x0) * k, (top - y0) * k), ((x + 0.6 - x0) * k, (bottom - y0) * k)], fill=0, width=10)
    ink.paste(image.resize((x1 - x0, y1 - y0), Image.LANCZOS), (x0, y0))


face()
# The steering wheel carries our own three letters.
pen.rectangle((676, 484, 806, 530), fill=255)
badge = word('SPA', 36, 0.2)
ink.paste(0, (743 - badge.width // 2, 488), badge)
driver = ink.point(lambda v: max(0, min(255, round((v - 60) * 255 / 135))))
driver = driver.crop(driver.getbbox())


def sheet(mask):
    out = Image.new('RGBA', mask.size, (255, 255, 255, 0))
    out.putalpha(mask)
    return out


def lockup():
    """The driver leaps over SPA; BRACE leans forward underneath, cut by its own tyre marks."""
    w = driver.width
    spa = word('SPA', 400)
    spa = spa.resize((round(w * 0.86), 400), Image.LANCZOS)
    brace = word('BRACE', 330, 0.16)
    brace = brace.resize((round(w * 1.0), 330), Image.LANCZOS)
    top = 690
    canvas = Image.new('L', (w, top + 400 + 46 + 330), 0)
    canvas.paste(spa, ((w - spa.width) // 2, top))
    # A gap keeps the figure clear of the letters.
    solid = driver.point(lambda v: 255 if v > 20 else 0)
    outer = ImageChops.invert(solid)
    # Outside is what can be reached from above and from between the legs.
    for start in ((5, 5), (w - 5, 5), (w // 2, driver.height - 5)):
        ImageDraw.floodfill(outer, start, 128)
    body = outer.point(lambda v: 0 if v == 128 else 255)
    body = ImageChops.lighter(body, solid)
    grown = body.resize((w // 8, driver.height // 8), Image.BILINEAR)
    grown = grown.filter(ImageFilter.MaxFilter(5)).resize(driver.size, Image.BICUBIC).point(lambda v: 255 if v > 110 else 0)
    canvas.paste(0, (0, 0), grown)
    canvas.paste(255, (0, 0), driver)
    # Three thin strokes through BRACE, as if it braked hard.
    cut = ImageDraw.Draw(brace)
    for i, (y, x) in enumerate([(120, 0.34), (160, 0.22), (200, 0.42)]):
        cut.polygon([(0, y), (round(w * x), y + 5), (0, y + 12)], fill=0)
    canvas.paste(brace, (0, top + 446))
    return canvas


def signed(mark):
    """The maker's name under the mark, between two speed lines that lean along with BRACE."""
    maker = word('47GAMES', 104, 0.16)
    top = mark.height + 48
    canvas = Image.new('L', (mark.width, top + maker.height), 0)
    canvas.paste(mark, (0, 0))
    left = (mark.width - maker.width) // 2
    canvas.paste(maker, (left, top))
    g = ImageDraw.Draw(canvas)
    for y in (30, 62):
        lean = round((104 - y) * 0.16)
        g.polygon([(lean, top + y), (left - 34 + lean - 16, top + y), (left - 34 + lean - 18, top + y + 12), (lean - 2, top + y + 12)], fill=255)
        g.polygon([(left + maker.width + 18 + lean, top + y), (mark.width - 20 + lean, top + y), (mark.width - 22 + lean, top + y + 12), (left + maker.width + 16 + lean, top + y + 12)], fill=255)
    return canvas


mark = lockup()
logo = signed(mark)
sheet(logo.resize((900, round(logo.height * 900 / logo.width)), Image.LANCZOS)).save(OUT / 'logo.webp', quality=90, method=6)
strip = Image.new('L', (1024, 256), 0)
figure = driver.resize((round(driver.width * 236 / driver.height), 236), Image.LANCZOS)
strip.paste(figure, (6, 10))
name = word('SPA BRACE', 132, 0.16)
name = name.resize((1010 - figure.width - 16, 132), Image.LANCZOS)
strip.paste(name, (figure.width + 20, 40))
maker = word('47GAMES', 46, 0.16)
strip.paste(maker, (1014 - maker.width - 12, 192))
sheet(strip).save(OUT / 'strip.webp', quality=90, method=6)


def mirrored(left):
    """A closed outline from its left half, top to bottom; the drawing is symmetric about x = 744.5."""
    return left + [(1489 - x, y) for x, y in reversed(left)]


def cut(outline, border=0):
    """One part of the drawing on its own, with a white border of so many pixels around it."""
    k = 4
    big = Image.new('L', (ink.width * k, ink.height * k), 0)
    ImageDraw.Draw(big).polygon([(x * k, y * k) for x, y in outline], fill=255)
    shape = big.resize(ink.size, Image.LANCZOS)
    part = Image.new('L', ink.size, 0)
    part.paste(ink, (0, 0), shape)
    if border:
        # Rounded and crisp; it starts a little inside the part, so no seam is left between the two.
        wide = shape.filter(ImageFilter.MaxFilter(border * 2 + 1)).filter(ImageFilter.GaussianBlur(3)).point(lambda v: max(0, min(255, (v - 90) * 3)))
        inside = shape.filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(0.8))
        part = ImageChops.lighter(part, ImageChops.subtract(wide, inside))
        shape = wide
    box = shape.getbbox()
    return part.crop(box), shape.crop(box)


def badge_icon():
    """Helmet and wheel only: large enough to read on a home screen, where the name stands under the icon."""
    helmet, helmet_shape = cut(mirrored(curve((744, 106), (705, 112), (668, 132), (638, 168), (623, 212), (624, 262), (632, 302), (641, 324)) + curve((641, 324), (655, 342), (676, 357), (706, 366), (744, 369))))
    wheel, wheel_shape = cut(mirrored([(744, 446), (683, 446)] + curve((683, 446), (650, 438), (625, 433), (602, 442), (584, 460), (577, 478)) + curve((577, 478), (558, 486), (551, 510), (552, 540), (558, 566), (572, 581), (584, 588))
                                      + curve((584, 588), (596, 606), (618, 613), (640, 602), (683, 591)) + [(744, 591)]), 7)
    # The wheel is held up in front of the chin, with a dark gap between the two.
    gap = wheel_shape.filter(ImageFilter.MaxFilter(17))
    top = helmet.height - 34
    art = Image.new('L', (wheel.width, top + wheel.height), 0)
    art.paste(helmet, ((art.width - helmet.width) // 2, 0), helmet_shape)
    art.paste(0, (0, top), gap)
    art.paste(wheel, (0, top), wheel_shape)
    return art


art = badge_icon()
scale = 448 / max(art.size)
art = art.resize((round(art.width * scale), round(art.height * scale)), Image.LANCZOS)
icon = Image.new('RGB', (512, 512), '#0b2239')
icon.paste('#f2efe6', ((512 - art.width) // 2, (512 - art.height) // 2), art)
icon.save(OUT / 'icon.png', optimize=True)
