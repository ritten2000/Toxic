"""Bakes the family brand designs into one sheet, public/boards/art.webp.

Usage: python3 tools/bake_boards.py CARDS BANNERS MILLBROOKS STANCE FLAVIE
CARDS is the picture with the four sponsor cards (1024 x 576), BANNERS the one with the stacked banners (768 x 1024) and
MILLBROOKS the suspension and brakes design (1024 x 576). STANCE and FLAVIE are the sheets with four designs each
(863 x 1152). Needs Pillow and numpy.

The sheet is 2048 x 2944: seven rows of two rail boards (4:1), the last one half empty, then three rows of three posters (16:9).
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageEnhance, ImageFilter

RAIL = (1024, 256)
POSTER = (682, 384)
cards, banners, mill, stance, second = (Image.open(p).convert('RGB') for p in sys.argv[1:6])


def grow(image, scale):
    big = image.resize((round(image.width * scale), round(image.height * scale)), Image.LANCZOS)
    return big.filter(ImageFilter.UnsharpMask(2.5, 80, 2)) if scale > 1.2 else big


def cutout(box, points, feather, outline=True):
    """Figure inside a hand-traced outline (in pixels at four times the size), snapped to its white border."""
    big = grow(cards.crop(box), 4)
    mask = Image.new('L', big.size, 0)
    ImageDraw.Draw(mask).polygon(points, fill=255)
    if outline:
        light = Image.fromarray(((np.asarray(big.convert('L')) > 150) * 255).astype('uint8'))
        inner = mask.filter(ImageFilter.MinFilter(15))
        outer = mask.filter(ImageFilter.MaxFilter(9))
        mask = ImageChops.lighter(inner, ImageChops.multiply(outer, light))
        mask = mask.filter(ImageFilter.MedianFilter(7))
    big.putalpha(mask.filter(ImageFilter.GaussianBlur(feather)))
    return big


def fit(image, height):
    return image.resize((round(image.width * height / image.height), height), Image.LANCZOS)


def blend(image, edge):
    """Fades the rim of a crop, so it disappears in a ground of the same colour."""
    mask = Image.new('L', image.size, 0)
    ImageDraw.Draw(mask).rectangle((edge, edge, image.width - edge, image.height - edge), fill=255)
    image = image.convert('RGBA')
    image.putalpha(mask.filter(ImageFilter.GaussianBlur(edge / 2)))
    return image


def board(size, colour, shapes=()):
    canvas = Image.new('RGB', (size[0] * 2, size[1] * 2), colour)
    draw = ImageDraw.Draw(canvas)
    for fill, points in shapes:
        draw.polygon([(x * 2, y * 2) for x, y in points], fill=fill)
    return canvas.resize(size, Image.LANCZOS)


def put(canvas, image, x, y):
    canvas.paste(image, (x, y), image if image.mode == 'RGBA' else None)


daddy = cutout((42, 265, 252, 398), [
    (95, 532), (110, 508), (140, 480), (185, 450), (240, 425), (270, 410), (285, 385), (310, 362), (290, 360), (262, 350), (240, 322), (228, 280),
    (232, 240), (245, 205), (260, 190), (265, 165), (285, 120), (308, 92), (335, 62), (380, 40), (430, 27), (480, 24), (520, 30), (547, 45), (556, 65),
    (580, 72), (600, 92), (614, 130), (614, 165), (627, 200), (642, 240), (642, 290), (634, 330), (642, 370), (628, 402), (602, 417), (600, 440),
    (625, 463), (662, 480), (688, 505), (702, 532)], 1.6)
hendrix = cutout((526, 158, 740, 316), [
    (4, 632), (8, 610), (25, 578), (50, 528), (75, 478), (110, 443), (150, 423), (200, 408), (232, 397), (243, 375), (236, 355), (250, 340), (276, 342),
    (285, 356), (306, 343), (290, 320), (274, 290), (266, 250), (263, 200), (270, 160), (268, 120), (283, 82), (318, 48), (360, 28), (420, 10), (470, 10),
    (512, 26), (533, 53), (562, 73), (582, 98), (599, 150), (592, 190), (582, 215), (590, 240), (574, 265), (562, 320), (560, 350), (532, 400),
    (550, 423), (602, 453), (652, 478), (682, 518), (702, 568), (714, 615), (716, 632)], 1.6)
bowl = cutout((290, 280, 480, 416), [
    (125, 230), (155, 125), (240, 45), (440, 30), (515, 70), (560, 30), (645, 25), (655, 120), (680, 150), (715, 235), (700, 305), (640, 360),
    (610, 420), (560, 470), (520, 510), (440, 525), (330, 520), (280, 480), (240, 420), (195, 360), (150, 320)], 7, outline=False)

words_daddy = banners.crop((128, 58, 660, 292))
words_kimchi = banners.crop((130, 612, 500, 770))
words_hendrix = blend(grow(cards.crop((534, 316, 732, 411)), 4), 14)
wheels = grow(cards.crop((782, 246, 968, 340)), 4)
shade = Image.new('L', wheels.size, 0)
# The three tyres only, without the lettering above and below them.
ImageDraw.Draw(shade).polygon([(8, 330), (8, 112), (30, 98), (225, 98), (250, 52), (270, 40), (465, 40), (500, 12), (520, 2), (715, 2), (728, 30), (728, 318), (500, 330), (490, 352), (250, 356), (236, 372), (12, 372)], fill=255)
wheels.putalpha(shade.filter(ImageFilter.GaussianBlur(2)))
NAVY, BLACK, CREAM = (27, 32, 40), (17, 20, 24), (244, 240, 230)
RED, DARK, GOLD, AMBER = (200, 33, 40), (140, 28, 26), (190, 150, 74), (226, 157, 38)

rail_daddy = board(RAIL, NAVY, [((86, 97, 108), [(0, 0), (330, 0), (262, 256), (0, 256)]), (CREAM, [(342, 0), (354, 0), (286, 256), (274, 256)])])
put(rail_daddy, fit(daddy, 250), -48, 6)
put(rail_daddy, fit(words_daddy, 236), 420, 10)
rail_kimchi = banners.crop((74, 603, 745, 773)).resize(RAIL, Image.LANCZOS)
rail_stance = banners.crop((23, 820, 745, 1001)).resize(RAIL, Image.LANCZOS)
flavie = banners.crop((0, 344, 768, 546))
# The dark bar of the banner above it still shows in the corner.
ImageDraw.Draw(flavie).rectangle((0, 0, 400, 14), fill=(244, 240, 230))
rail_flavie = flavie.resize(RAIL, Image.LANCZOS)
rail_mill = mill.crop((40, 168, 1000, 408)).resize(RAIL, Image.LANCZOS)
rail_hendrix = board(RAIL, BLACK, [(GOLD, [(0, 0), (70, 0), (0, 80)]), (GOLD, [(100, 0), (124, 0), (0, 142), (0, 114)]), (GOLD, [(1024, 256), (950, 256), (1024, 172)]),
                                   (GOLD, [(920, 256), (896, 256), (1024, 110), (1024, 138)])])
put(rail_hendrix, fit(hendrix, 250), 60, 6)
put(rail_hendrix, fit(words_hendrix, 250), 420, 4)

poster_daddy = board(POSTER, NAVY, [((62, 72, 84), [(530, 0), (682, 0), (682, 384), (410, 384)]), (CREAM, [(0, 346), (340, 346), (328, 384), (0, 384)])])
put(poster_daddy, fit(words_daddy, 172), 14, 66)
put(poster_daddy, fit(daddy, 330), 254, 54)
poster_kimchi = board(POSTER, CREAM, [(DARK, [(390, 0), (682, 0), (682, 384), (300, 384)]), (AMBER, [(372, 0), (384, 0), (294, 384), (282, 384)]),
                                      (RED, [(0, 0), (366, 0), (359, 28), (0, 28)]), (RED, [(0, 356), (283, 356), (276, 384), (0, 384)])])
put(poster_kimchi, fit(words_kimchi, 130), 8, 124)
put(poster_kimchi, fit(bowl, 270), 322, 56)
poster_hendrix = board(POSTER, BLACK, [(GOLD, [(0, 0), (120, 0), (0, 120)]), (GOLD, [(150, 0), (178, 0), (0, 178), (0, 150)]), (GOLD, [(682, 384), (560, 384), (682, 262)]),
                                       (GOLD, [(530, 384), (502, 384), (682, 204), (682, 232)])])
put(poster_hendrix, fit(hendrix, 330), -26, 54)
put(poster_hendrix, fit(words_hendrix, 172), 330, 106)
poster_stance = board(POSTER, BLACK, [((150, 118, 20), [(560, 0), (682, 0), (682, 90)]), ((150, 118, 20), [(0, 384), (0, 300), (110, 384)])])
put(poster_stance, rail_stance.crop((60, 30, 964, 226)).resize((640, 139), Image.LANCZOS), 21, 20)
put(poster_stance, fit(wheels, 204), 139, 170)
poster_mill = mill.resize(POSTER, Image.LANCZOS)
poster_flavie = board(POSTER, CREAM, [(NAVY, [(0, 0), (682, 0), (682, 50), (300, 50), (270, 72), (0, 72)]), (NAVY, [(0, 384), (0, 330), (400, 330), (430, 312), (682, 312), (682, 384)])])
put(poster_flavie, flavie.resize((682, 206), Image.LANCZOS), 0, 88)


def racing(source, box):
    """The racing banner has other proportions than a board, so its lettering goes on a ground with the same stripes."""
    navy = source.getpixel((100, 300))
    clean = source.copy()
    # The stripes of the banner itself reach into the corners beside the lettering.
    ImageDraw.Draw(clean).polygon([(692, 280), (842, 200), (842, 340), (692, 340)], fill=navy)
    ImageDraw.Draw(clean).rectangle((140, 60, 170, 72), fill=navy)
    words = blend(clean.crop(box), 5)
    rail = board(RAIL, navy, [(RED, [(0, 0), (150, 0), (0, 150)]), (CREAM, [(150, 0), (182, 0), (0, 182), (0, 150)]), (AMBER, [(182, 0), (214, 0), (0, 214), (0, 182)]),
                              (RED, [(1024, 256), (874, 256), (1024, 106)]), (CREAM, [(874, 256), (842, 256), (1024, 74), (1024, 106)]),
                              (AMBER, [(842, 256), (810, 256), (1024, 42), (1024, 74)])])
    lettering = fit(words, 244)
    put(rail, lettering, (RAIL[0] - lettering.width) // 2, 6)
    poster = board(POSTER, navy, [(RED, [(0, 0), (96, 0), (0, 96)]), (CREAM, [(96, 0), (118, 0), (0, 118), (0, 96)]), (AMBER, [(118, 0), (140, 0), (0, 140), (0, 118)]),
                                  (RED, [(682, 384), (586, 384), (682, 288)]), (CREAM, [(586, 384), (564, 384), (682, 266), (682, 288)]),
                                  (AMBER, [(564, 384), (542, 384), (682, 244), (682, 266)])])
    lettering = fit(words, 212)
    put(poster, lettering, (POSTER[0] - lettering.width) // 2, 86)
    return rail, poster


def numbered(source):
    """The number plate with its stripes; the bar of the banner above it still shows in the corner."""
    strip = source.crop((0, 390, 863, 616))
    ImageDraw.Draw(strip).rectangle((0, 0, 470, 14), fill=source.getpixel((40, 440)))
    return strip.resize(RAIL, Image.LANCZOS)


def works(source):
    return source.crop((55, 677, 839, 873)).resize(RAIL, Image.LANCZOS)


def spec(source):
    return source.crop((24, 921, 838, 1126)).resize(RAIL, Image.LANCZOS)


rail_stance_racing, poster_stance_racing = racing(stance, (146, 68, 742, 328))
rail_flavie_racing, poster_flavie_racing = racing(second, (146, 64, 792, 324))
cream = stance.getpixel((400, 690))
tyre = stance.copy()
# The yellow line of the banner starts behind the tyre.
ImageDraw.Draw(tyre).polygon([(716, 820), (840, 820), (840, 866), (684, 866), (698, 846)], fill=cream)
poster_works = board(POSTER, cream, [(RED, [(0, 0), (682, 0), (682, 34), (0, 34)]), (RED, [(0, 350), (682, 350), (682, 384), (0, 384)]),
                                     (AMBER, [(0, 330), (682, 330), (682, 342), (0, 342)])])
put(poster_works, blend(grow(stance.crop((143, 692, 562, 864)), 0.88), 4), 14, 108)
put(poster_works, blend(grow(tyre.crop((574, 684, 802, 866)), 1.24), 4), 388, 74)

sheet = Image.new('RGB', (2048, 2944))
for i, image in enumerate([rail_daddy, rail_kimchi, rail_stance, rail_flavie, rail_mill, rail_hendrix, rail_stance_racing, numbered(stance),
                           works(stance), spec(stance), rail_flavie_racing, works(second), spec(second)]):
    sheet.paste(image, (i % 2 * RAIL[0], i // 2 * RAIL[1]))
for i, image in enumerate([poster_daddy, poster_kimchi, poster_hendrix, poster_stance, poster_mill, poster_flavie,
                           poster_stance_racing, poster_flavie_racing, poster_works]):
    sheet.paste(image, (i % 3 * 683, 1792 + i // 3 * 384))
# Slightly muted, so the boards stay behind the cars.
sheet = ImageEnhance.Brightness(ImageEnhance.Color(sheet).enhance(0.9)).enhance(0.9)
target = Path(__file__).parent.parent / 'public/boards/art.webp'
target.parent.mkdir(parents=True, exist_ok=True)
sheet.save(target, quality=84, method=6)
print(target, target.stat().st_size // 1024, 'KB')
