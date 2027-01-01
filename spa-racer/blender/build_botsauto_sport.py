"""The fast bumper car, modelled after the owner's second drawing. It shares its rubber, its pole and its tools with the old one.

    python blender/build_botsauto_sport.py

Writes public/models/botssport.glb, in the same way as build_botsauto.py.
"""
import math

import numpy as np
from PIL import Image, ImageDraw, ImageFont

import build_botsauto as car

PX = 939.0
WHITE, BLUE, DEEP, CYAN, INK = (226, 229, 234), (30, 108, 200), (12, 50, 116), (40, 214, 226), (18, 20, 24)
car.RED, car.GOLD = WHITE, BLUE
car.PLAIN.update({
    'glow': ((214, 246, 255), 0.2, 0), 'tail': ((255, 44, 24), 0.2, 0), 'blue': (BLUE, 0.24, 0), 'white': (WHITE, 0.25, 0),
    'leather': ((36, 38, 42), 0.5, 0), 'mesh': ((16, 17, 20), 0.45, 0.4),
})


def side(u, v):
    return (987 - u) / PX, (770 - v) / PX


car.side = side
car.NOSE, car.TAIL = side(176, 0)[0], side(1806, 0)[0]
car.COWL, car.DECK = side(690, 0)[0], side(1500, 0)[0]
car.TOP = [side(u, v) for u, v in ((176, 440), (215, 412), (330, 345), (430, 300), (530, 262), (690, 232), (1000, 190), (1400, 150), (1500, 148), (1570, 162), (1660, 190), (1760, 202), (1806, 212))]
car.EDGE = [side(u, v) for u, v in ((690, 290), (712, 360), (760, 440), (800, 468), (1000, 455), (1120, 425), (1300, 345), (1410, 272), (1470, 212), (1500, 175))]
car.RIM, car.PAD = 'black', side(1120, 0)[0]
car.POLE = side(1590, 0)[0]
# Half a cut through the car, with its creases: how far round, across, and up.
CUT = ((0, 0.955, 0), (0.25, 1, 0.4), (0.5, 0.915, 0.79), (0.7, 0.64, 0.93), (0.86, 0.3, 0.99), (1, 0, 1))
ROUND, ACROSS, UP = (np.array(c) for c in zip(*CUT))


def half(z):
    w = car.curve([(car.NOSE, 0.385), (0.7, 0.44), (0.45, 0.474), (0.1, 0.482), (-0.4, 0.482), (-0.7, 0.465), (car.TAIL, 0.43)], z)
    return w * min(car.fillet(car.NOSE - z, 0.05), car.fillet(z - car.TAIL, 0.04))


def bend(x, z):
    q = min(1.0, abs(x) / 0.48)
    return z - 0.17 * q**1.6 * np.clip((z - 0.25) / (car.NOSE - 0.25), 0, 1) ** 1.3 + 0.13 * q**1.8 * np.clip((-0.4 - z) / (-0.4 - car.TAIL), 0, 1) ** 1.3


def dip(x, z):
    """Two folds in the bonnet, from the lamps to the dashboard."""
    fade = np.clip((z - 0.3) / 0.2, 0, 1) * np.clip((car.NOSE - z) / 0.15, 0, 1)
    return -0.022 * fade * max(0, 1 - abs(abs(x) / half(z) - 0.44) / 0.12)


def shell(z, a, sign):
    h = car.curve(car.TOP, z) - car.SILL
    x = half(z) * np.interp(a, ROUND, ACROSS)
    return sign * x, car.SILL + h * np.interp(a, ROUND, UP) + dip(x, z), bend(x, z)


def high(z, y):
    return float(np.interp((y - car.SILL) / (car.curve(car.TOP, z) - car.SILL), UP, ROUND))


car.half, car.bend, car.dip, car.shell, car.high = half, bend, dip, shell, high


def over(x, z, up=0.0):
    """The place on the bonnet or the deck under (x, z)."""
    at = z
    for _ in range(12):
        at += z - bend(x, at)
    at = float(np.clip(at, car.TAIL, car.NOSE))
    h = car.curve(car.TOP, at) - car.SILL
    q = min(1.0, abs(x) / half(at))
    # From the widest place inwards the cut only goes up.
    return x, car.SILL + h * float(np.interp(1 - q, 1 - ACROSS[1:], UP[1:])) + dip(x, at) + up, z


def on_side(z, y):
    u, v = 987 - z * PX, 770 - y * PX
    return (u - 120) * 0.95, (v - 205) * 1.05


car.on_side = on_side


def paint():
    fine = car.FINE
    size = (car.SHEET[0] * fine, car.SHEET[1] * fine)
    sheet, gloss = Image.new('RGB', size, WHITE), Image.new('RGB', size, (255, 58, 0))
    d, g = ImageDraw.Draw(sheet), ImageDraw.Draw(gloss)
    f = lambda points: [(x * fine, y * fine) for x, y in points]
    fill = lambda points, colour: d.polygon(f(points), fill=colour)
    line = lambda points, w, colour=INK: d.line(f(points), fill=colour, width=int(w * fine), joint='curve')
    s = lambda *points: [on_side(*side(u, v)) for u, v in points]

    # The side.
    fill(s((340, 640), (440, 640), (480, 480), (620, 300), (400, 380), (352, 470)), (206, 211, 219))
    fill(s((660, 640), (700, 590), (1180, 535), (1360, 605), (1420, 640)), (150, 156, 166))
    band = s((465, 640), (468, 560), (535, 425), (690, 370), (716, 420), (602, 450), (552, 530), (660, 538), (1200, 475), (1385, 352), (1610, 314), (1400, 386), (1300, 460), (1385, 520), (1550, 486), (1450, 548), (1575, 600), (1610, 640), (1420, 640), (1360, 605), (1180, 535), (700, 590), (660, 640))
    fill(band, BLUE)
    fill(s((468, 560), (535, 425), (690, 370), (700, 392), (560, 440), (500, 560), (660, 600), (640, 640), (465, 640)), DEEP)
    line([*band, band[0]], 2.5)
    fill(s((1215, 470), (1400, 360), (1610, 316), (1412, 388), (1302, 460), (1392, 520), (1345, 520)), CYAN)
    for k in (0, 48):
        fill(s((565 + k, 522), (605 + k, 455), (632 + k, 450), (592 + k, 518)), BLUE)
    line(s((1510, 568), (1590, 420), (1690, 385)), 2, (120, 126, 136))
    fill(s((1600, 640), (1650, 470), (1700, 380), (1640, 300), (1810, 250), (1840, 640)), BLUE)
    line(s((1600, 640), (1650, 470), (1700, 380), (1640, 300)), 2.5)
    fill(s((1700, 640), (1780, 520), (1840, 500), (1840, 640)), INK)
    fill(s((120, 430), (262, 430), (352, 470), (385, 575), (352, 640), (120, 640)), BLUE)
    line(s((262, 430), (352, 470), (385, 575), (352, 640)), 2.5)

    # What lies on the bonnet shows from above and, where it slopes, from ahead: painted in both.
    def both(points, colour, name='top', edge=0.0):
        end = 'front' if name == 'top' else 'rear'
        # In small steps: a straight line above is a bent one from ahead.
        points = [(a + (e - a) * k / 12, c + (h - c) * k / 12) for (a, c), (e, h) in zip(points, [*points[1:], points[0]]) for k in range(12)]
        for m in (-1, 1):
            p = [over(m * x, z) for x, z in points]
            for look in ([car.on_top(x, z, name) for x, y, z in p], [car.on_end(x, y, end) for x, y, z in p]):
                fill(look, colour)
                if edge:
                    line([*look, look[0]], edge)
    both([(0.17, 0.9), (0.17, 0.84), (0.26, 0.62), (0.365, 0.28), (0, 0.28), (0, 0.9)], BLUE)
    both([(0.06, 0.8), (0.1, 0.5), (0.17, 0.28), (0.2, 0.28), (0.125, 0.5)], (52, 132, 222))
    both([(0.17, 0.56), (0.265, 0.5), (0.3, 0.43), (0.19, 0.48)], INK, edge=2)
    for m in (-1, 1):
        for look in (lambda x, z: car.on_top(x, z), lambda x, z: car.on_end(*over(x, z)[:2], 'front')):
            line([look(m * np.interp(z, (0.28, 0.62, 0.84), (0.365, 0.26, 0.17)), z) for z in np.linspace(0.84, 0.28, 24)], 3)
    lamp = [(0.16, 0.845), (0.24, 0.755), (0.33, 0.66), (0.405, 0.6), (0.425, 0.64), (0.40, 0.7), (0.3, 0.775)]
    both(lamp, (30, 38, 52), edge=3)
    both([(0.24, 0.79), (0.31, 0.72), (0.37, 0.66), (0.39, 0.67), (0.35, 0.72), (0.28, 0.775)], (196, 228, 244))
    both([(0.1, -0.5), (0.1, -0.88), (0.31, -0.84), (0.29, -0.5)], BLUE, 'deck', 2)

    # The face.
    front = lambda *points: [car.on_end(x, y, 'front') for x, y in points]
    pair = lambda points, colour, look: [fill(look(*((m * x, y) for x, y in points)), colour) for m in (-1, 1)]
    fill(front((-0.43, 0.15), (-0.43, 0.3), (-0.2, 0.345), (0.2, 0.345), (0.43, 0.3), (0.43, 0.15)), BLUE)
    grille = ((-0.215, 0.284), (-0.155, 0.318), (0, 0.306), (0.155, 0.318), (0.215, 0.284), (0.15, 0.222), (-0.15, 0.222))
    fill(front(*grille), INK)
    for k in range(-11, 12):
        for n in range(4):
            x, y = 0.0165 * (k + 0.5 * (n % 2)), 0.238 + 0.017 * n
            if abs(x) < 0.15 + (y - 0.222):
                a, c = front((x - 0.006, y + 0.005), (x + 0.006, y - 0.005))
                d.ellipse([a[0] * fine, a[1] * fine, c[0] * fine, c[1] * fine], fill=(46, 50, 58))
    pair(((0.39, 0.292), (0.25, 0.288), (0.215, 0.235), (0.255, 0.195), (0.40, 0.195)), INK, front)
    fill(front((-0.24, 0.16), (-0.2, 0.203), (0.2, 0.203), (0.24, 0.16)), INK)

    # The back.
    rear = lambda *points: [car.on_end(x, y, 'rear') for x, y in points]
    fill(rear((-0.5, 0.15), (-0.5, 0.7), (0.5, 0.7), (0.5, 0.15)), BLUE)
    fill(rear((-0.35, 0.16), (-0.25, 0.262), (-0.12, 0.272), (0.12, 0.272), (0.25, 0.262), (0.35, 0.16)), INK)
    for x in (-0.2, -0.1, 0.1, 0.2):
        line(rear((x, 0.17), (x * 0.95, 0.24)), 5, (62, 66, 74))
    line(rear((-0.24, 0.43), (-0.2, 0.36), (0.2, 0.36), (0.24, 0.43)), 2, DEEP)
    pair(((0.4, 0.5), (0.23, 0.495), (0.17, 0.45), (0.24, 0.41), (0.38, 0.415)), (70, 12, 14), rear)
    pair(((0.395, 0.36), (0.375, 0.34), (0.36, 0.26), (0.395, 0.25)), INK, rear)

    font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 176 * fine)
    nx, ny = car.AT['number']
    d.rectangle([nx * fine, ny * fine, (nx + 330) * fine, (ny + 210) * fine], fill=WHITE)
    text = Image.new('L', (330 * fine, 210 * fine), 0)
    ImageDraw.Draw(text).text((165 * fine, 105 * fine), '24', font=font, anchor='mm', fill=255, stroke_width=4 * fine)
    # Leaning forward a little.
    text = text.transform(text.size, Image.AFFINE, (1, 0.18, -0.09 * text.size[1], 0, 1, 0), Image.BICUBIC)
    sheet.paste(INK, (nx * fine, ny * fine), text)
    for name, (colour, rough, metal) in car.PLAIN.items():
        x, y = car.on_plain(name)
        box = [(x - 32) * fine, (y - 32) * fine, (x + 32) * fine, (y + 32) * fine]
        d.rectangle(box, fill=colour)
        g.rectangle(box, fill=(255, int(rough * 255), int(metal * 255)))
    return sheet.resize(car.SHEET, Image.LANCZOS), gloss.resize((car.SHEET[0] // 2, car.SHEET[1] // 2), Image.BOX)


class Cast(car.Build):
    """Takes for each part of the skin the picture of the side that it faces."""

    def grid(self, rows, look, core, sign=1):
        if isinstance(look, str):
            return super().grid(rows, look, core, sign)
        for i in range(len(rows) - 1):
            for j in range(len(rows[i]) - 1):
                c = [np.array(rows[a][b], float) for a, b in ((i, j), (i, j + 1), (i + 1, j + 1), (i + 1, j))]
                normal = np.abs(np.cross(c[2] - c[0], c[3] - c[1]))
                middle = np.mean(c, axis=0)
                x, y, z = normal / (np.linalg.norm(normal) + 1e-9)
                if z > 0.34 and z > x * 0.8 and abs(middle[2]) > 0.5:
                    name = 'front' if middle[2] > 0 else 'rear'
                    uv = [car.on_end(p[0], p[1], name) for p in c]
                elif y > x and middle[2] > 0.2 or y > x and middle[2] < -0.4:
                    uv = [car.on_top(p[0], p[2], 'top' if middle[2] > 0 else 'deck') for p in c]
                else:
                    uv = [on_side(p[2], p[1]) for p in c]
                self.quad(c, uv, (middle - np.array(core(middle), float)) * sign)


def lamps(b, lit):
    for m in (-1, 1):
        car.number(b, m, (1365, 1575, 372, 506))
        path = [(0.17, 0.842), (0.29, 0.765), (0.395, 0.692), (0.418, 0.64), (0.40, 0.605)]
        lit.tube([over(m * x, z, 0.004) for x, z in path], 0.007, 'glow', 6)
        for x, z in ((0.3, 0.735), (0.355, 0.685)):
            lit.turned(over(m * x, z, -0.012), (0.3 * m, 0.8, 1), [(0.0, 0.021), (0.014, 0.019), (0.02, 0.001)], 'glow', 10)
        lit.tube([car.face_at(m * x, y, 'front', 0.006) for x, y in ((0.25, 0.292), (0.32, 0.296), (0.375, 0.297), (0.385, 0.25), (0.388, 0.205))], 0.007, 'glow', 6)
        strip = [(u, np.interp(u, (700, 1180, 1350), (592, 538, 600))) for u in np.linspace(705, 1350, 14)]
        lit.tube([car.skin(*side(u, v), m, 0.004) for u, v in strip], 0.006, 'glow', 6)
        frame = ((0.02, 0.452), (0.17, 0.452), (0.235, 0.492), (0.375, 0.497), (0.39, 0.47), (0.365, 0.418), (0.25, 0.412), (0.18, 0.445))
        lit.tube([car.face_at(m * x, y, 'rear', 0.008) for x, y in frame], 0.011, 'tail', 6)
    lit.tube([car.face_at(x, 0.53, 'rear', 0.004) for x in np.linspace(-0.11, 0.11, 5)], 0.007, 'tail', 6)
    b.turned(over(0, 0.815, -0.004), (0, 1, 0.9), [(0, 0.028), (0.008, 0.028), (0.011, 0.02), (0.012, 0.001)], 'chrome', 16)


def slab(b, lower, upper, look):
    """A block between two four-sided faces."""
    middle = np.mean(np.array([*lower, *upper], float), axis=0)
    for face in (lower, upper, *([lower[k], lower[(k + 1) % 4], upper[(k + 1) % 4], upper[k]] for k in range(4))):
        b.quad(face, look, np.mean(np.array(face, float), axis=0) - middle)


def wing(b):
    def plate(x0, x1, y0, y1, drop):
        slab(b, [(x0, y0 - 0.014, -0.765), (x1, y1 - 0.014, -0.765), (x1, y1 + drop - 0.012, -0.895), (x0, y0 + drop - 0.012, -0.895)],
             [(x0, y0, -0.765), (x1, y1, -0.765), (x1, y1 + drop, -0.895), (x0, y0 + drop, -0.895)], 'blue')
    plate(-0.2, 0.2, 0.69, 0.69, 0.035)
    for m in (-1, 1):
        plate(min(0.2 * m, 0.34 * m), max(0.2 * m, 0.34 * m), 0.69 if m > 0 else 0.665, 0.665 if m > 0 else 0.69, 0.035)
        slab(b, [(0.34 * m, 0.62, -0.75), (0.352 * m, 0.62, -0.75), (0.352 * m, 0.655, -0.91), (0.34 * m, 0.655, -0.91)],
             [(0.34 * m, 0.69, -0.74), (0.352 * m, 0.69, -0.74), (0.352 * m, 0.74, -0.92), (0.34 * m, 0.74, -0.92)], 'blue')
        foot = over(0.17 * m, -0.78, -0.02)
        slab(b, [(foot[0] - 0.009, foot[1], -0.75), (foot[0] + 0.009, foot[1], -0.75), (foot[0] + 0.009, foot[1], -0.82), (foot[0] - 0.009, foot[1], -0.82)],
             [(foot[0] - 0.009, 0.69, -0.79), (foot[0] + 0.009, 0.69, -0.79), (foot[0] + 0.009, 0.7, -0.85), (foot[0] - 0.009, 0.7, -0.85)], 'black')


def seats(b):
    for m in (-1, 1):
        x = 0.2 * m
        path = [(0.02, 0.29), (-0.05, 0.315), (-0.28, 0.3), (-0.385, 0.325), (-0.44, 0.42), (-0.475, 0.55), (-0.495, 0.66), (-0.505, 0.715), (-0.51, 0.765)]
        fat = [0.02, 0.05, 0.055, 0.06, 0.055, 0.05, 0.045, 0.045, 0.02]
        wide = [0.13, 0.19, 0.195, 0.19, 0.19, 0.18, 0.13, 0.115, 0.07]
        rings = []
        for k, (z, y) in enumerate(path):
            a, c = np.array(path[max(k - 1, 0)]), np.array(path[min(k + 1, len(path) - 1)])
            way = (c - a) / np.linalg.norm(c - a)
            up = np.array((-way[1], way[0])) * (1 if way[0] > 0 else -1)
            up = np.array((way[1], -way[0]))
            ring = []
            for t in np.linspace(0, 2 * math.pi, 17):
                across, thick = math.copysign(abs(math.cos(t)) ** 0.6, math.cos(t)), math.copysign(abs(math.sin(t)) ** 0.6, math.sin(t))
                # Hollow in the middle, where one sits.
                hollow = 0.55 * (1 - across**2) ** 0.5 if thick > 0 and 0 < k < 6 else 0
                q = fat[k] * (thick - hollow)
                ring.append((x + across * wide[k] * 0.98, y + up[1] * q, z + up[0] * q))
            rings.append(ring)
        for k in range(len(rings) - 1):
            middle = np.mean(np.array([*rings[k][:-1], *rings[k + 1][:-1]]), axis=0)
            b.grid(rings[k:k + 2], 'leather', lambda p, middle=middle: (middle[0] + (p[0] - middle[0]) * 0.6, *middle[1:]))
        b.quad(rings[-1][:-1], 'leather', (0, 1, 0))
        # The belt, with its buckle.
        belt = [(0.02, 0.43, -0.36), (0.09, 0.4, -0.3), (0.2, 0.378, -0.27), (0.31, 0.4, -0.3), (0.38, 0.43, -0.37)]
        b.tube([(q * m, y, z) for q, y, z in belt], 0.007, 'black', 6, squash=2.4)
        slab(b, [(q * m, 0.375, z) for q, z in ((0.1, -0.265), (0.15, -0.265), (0.15, -0.315), (0.1, -0.315))], [(q * m, 0.412, z) for q, z in ((0.105, -0.27), (0.145, -0.27), (0.145, -0.31), (0.105, -0.31))], 'tail' if m > 0 else 'black')


def dashboard(b):
    low = [(-0.1, 0.5, 0.49), (0.1, 0.5, 0.49), (0.19, 0.42, 0.24), (-0.19, 0.42, 0.24)]
    high = [(-0.085, 0.552, 0.49), (0.085, 0.552, 0.49), (0.13, 0.628, 0.245), (-0.13, 0.628, 0.245)]
    slab(b, low, high, 'leather')
    for m in (-1, 1):
        # The hand grips left and right of it.
        b.tube([(0.14 * m, 0.55, 0.3), (0.25 * m, 0.535, 0.29), (0.37 * m, 0.5, 0.27), (0.415 * m, 0.43, 0.255)], [0.022, 0.026, 0.026, 0.018], 'leather', 9)


def main():
    b, lit = Cast(), car.Build()
    for part in (car.body, car.ring, car.padding, seats, dashboard, wing, car.pole):
        part(b)
    car.wheel(b, (0, 0.632, 0.09), (0, 0.54, 0.25), 'black')
    lamps(b, lit)
    car.write('botssport', paint(), {'paint': b, 'lit': lit})


main()
