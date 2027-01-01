"""The bumper car of the fair, modelled after the owner's drawing (front, rear, side and top view).

    python blender/build_botsauto.py

Writes public/models/botsauto.glb: Y up, the nose towards +Z, in metres, standing on y = 0. Botsauto_Paint takes its colours,
its shine and its metal from one painted sheet, Botsauto_Lit are the lamps, Botsauto_Glass is the windscreen.
Needs bpy, numpy and Pillow.

Side sizes are read from the side view enlarged five times: `side(u, v)` gives the place ahead and the height.
"""
import math
from pathlib import Path

import bpy  # first: it brings bmesh along
import bmesh
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
SHEET = (2048, 1024)
FINE = 2
PX = 828.0
RED, GOLD, LINE, DARK = (186, 28, 24), (236, 168, 36), (255, 205, 96), (38, 16, 12)
# Flat colours of everything that is not painted: colour, roughness, metal.
PLAIN = {
    'rubber': ((34, 34, 36), 0.72, 0), 'leather': ((40, 38, 39), 0.42, 0), 'chrome': ((226, 228, 232), 0.16, 1), 'black': ((20, 20, 22), 0.5, 0),
    'tail': ((214, 20, 16), 0.15, 0), 'amber': ((244, 130, 20), 0.15, 0), 'lamp': ((255, 238, 200), 0.12, 0), 'floor': ((52, 52, 54), 0.6, 0.3),
    'copper': ((196, 112, 62), 0.3, 1), 'red': (RED, 0.25, 0), 'gold': (GOLD, 0.25, 0), 'worn': ((58, 57, 58), 0.62, 0),
}
N = 2.7
SILL = 0.19
WIDE = 0.478


def side(u, v):
    return (852 - u) / PX, (750 - v) / PX


def curve(points, at):
    """A smooth line through points (place, value), without overshoot."""
    xs, ys = (np.array(c, float) for c in zip(*sorted(points)))
    d = np.diff(ys) / np.diff(xs)
    m = np.zeros(len(xs))
    m[0], m[-1] = d[0], d[-1]
    for i in range(1, len(xs) - 1):
        m[i] = 0 if d[i - 1] * d[i] <= 0 else 2 * d[i - 1] * d[i] / (d[i - 1] + d[i])
    i = int(np.clip(np.searchsorted(xs, at) - 1, 0, len(xs) - 2))
    h = xs[i + 1] - xs[i]
    t = float(np.clip((at - xs[i]) / h, 0, 1))
    return (2 * t**3 - 3 * t**2 + 1) * ys[i] + (t**3 - 2 * t**2 + t) * h * m[i] + (3 * t**2 - 2 * t**3) * ys[i + 1] + (t**3 - t**2) * h * m[i + 1]


NOSE, TAIL = side(138, 0)[0], side(1578, 0)[0]
COWL, DECK = side(700, 0)[0], side(1322, 0)[0]
# The line over the middle of the car, as if there were no hole for the people.
TOP = [side(u, v) for u, v in ((138, 428), (160, 385), (200, 335), (260, 306), (345, 280), (460, 258), (580, 240), (700, 232), (1000, 228), (1322, 243), (1400, 256), (1470, 283), (1535, 325), (1578, 372))]
# What its rim is made of, and where the padding starts.
RIM, PAD = 'chrome', side(1020, 0)[0]
POLE = side(1424, 0)[0]
# The edge of that hole.
EDGE = [side(u, v) for u, v in ((700, 272), (725, 325), (755, 378), (800, 417), (870, 436), (1000, 432), (1060, 405), (1150, 352), (1240, 300), (1322, 252))]


def fillet(d, r):
    """How much smaller the car is at `d` from its end."""
    return 1.0 if d >= r else 1 - 0.1 * (1 - math.sqrt(max(0.0, 1 - (1 - d / r) ** 2)))


def half(z):
    w = curve([(NOSE, 0.405), (0.72, 0.44), (0.5, 0.466), (0.1, WIDE), (-0.35, WIDE), (-0.65, 0.462), (TAIL, 0.425)], z)
    return w * min(fillet(NOSE - z, 0.09), fillet(z - TAIL, 0.07))


def bend(x, z):
    """Nose and tail are round, seen from above."""
    q = (x / WIDE) ** 2
    return z - 0.125 * q * np.clip((z - 0.2) / (NOSE - 0.2), 0, 1) ** 1.5 + 0.1 * q * np.clip((-0.35 - z) / (-0.35 - TAIL), 0, 1) ** 1.5


def dip(x, z):
    """The valleys between the bonnet and the wings."""
    fade = np.clip((z - 0.28) / 0.25, 0, 1)
    return -0.04 * fade * math.exp(-((abs(x) / half(z) - 0.5) / 0.14) ** 2)


def shell(z, a, sign):
    """The skin at place z; `a` goes from 0 at the sill to 1 over the middle."""
    t = a * math.pi / 2
    w, h = half(z), curve(TOP, z) - SILL
    x = w * math.cos(t) ** (2 / N)
    y = SILL + h * math.sin(t) ** (2 / N)
    # Wider at the waist than at the sill.
    x *= 0.965 + 0.035 * math.sin(min(1, (y - SILL) / 0.16) * math.pi / 2)
    return sign * x, y + dip(x, z), bend(x, z)


def high(z, y):
    """The `a` at which the skin is at height y."""
    f = np.clip((y - SILL) / (curve(TOP, z) - SILL), 0, 1)
    return math.asin(f ** (N / 2)) / (math.pi / 2)


# --- the painted sheet ---
S_SIDE, S_TOP = 1628 / 1480, 600.0
AT = {'top': (0, 452), 'deck': (500, 452), 'front': (760, 452), 'rear': (1340, 452), 'number': (760, 760), 'plain': (1120, 800)}


def on_side(z, y):
    u, v = 852 - z * PX, 750 - y * PX
    return (u - 120) * S_SIDE, (v - 205) * S_SIDE


def on_top(x, z, name='top'):
    ox, oy = AT[name]
    return ox + 8 + ((NOSE + 0.01 - z) if name == 'top' else (DECK + 0.01 - z)) * S_TOP, oy + 286 + x * S_TOP


def on_end(x, y, name):
    ox, oy = AT[name]
    return ox + 288 + x * S_TOP * (-1 if name == 'rear' else 1), oy + 290 - (y - 0.17) * S_TOP


def on_plain(name):
    k = list(PLAIN).index(name)
    return AT['plain'][0] + 32 + 64 * (k % 6), AT['plain'][1] + 32 + 64 * (k // 6)


def paint():
    size = (SHEET[0] * FINE, SHEET[1] * FINE)
    sheet, gloss = Image.new('RGB', size, RED), Image.new('RGB', size, (255, int(0.24 * 255), 0))
    d, g = ImageDraw.Draw(sheet), ImageDraw.Draw(gloss)
    f = lambda points: [(x * FINE, y * FINE) for x, y in points]
    def smooth(points, n=10, closed=False):
        p = np.array(points, float)
        out = []
        m = len(p)
        for i in range(m if closed else m - 1):
            a, b, c, e = (p[(i + k) % m] if closed else p[min(max(i + k, 0), m - 1)] for k in (-1, 0, 1, 2))
            for t in np.linspace(0, 1, n, endpoint=False):
                out.append(tuple(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - e) * t * t + (3 * b - a - 3 * c + e) * t**3)))
        return out if closed else [*out, tuple(p[-1])]
    def shape(points, colour=GOLD):
        """A field of colour with a thin dark line and a light one round it, as a sign painter does."""
        q = f(points)
        d.line([*q, q[0], q[1]], fill=LINE, width=10 * FINE, joint='curve')
        d.polygon(q, fill=colour)
        d.line([*q, q[0], q[1]], fill=DARK, width=int(2.5 * FINE), joint='curve')
    line = lambda points, w=3.0, colour=LINE: d.line(f(points), fill=colour, width=int(w * FINE), joint='curve')
    s = lambda u, v: on_side(*side(u, v))

    # The side.
    shape(smooth([s(*p) for p in ((312, 485), (335, 440), (400, 416), (560, 410), (760, 410), (880, 436), (1030, 440), (1042, 470), (1030, 500), (960, 514), (790, 526), (720, 548), (690, 600), (560, 608), (430, 600), (345, 550))], closed=True))
    line(smooth([s(*p) for p in ((1080, 462), (1260, 462), (1420, 460), (1448, 430), (1482, 378))]), 4)
    for k in range(4):
        line([s(1142 + 24 * k, 430 - 14 * k), s(1268, 430 - 14 * k)], 3.5 - 0.4 * k)
    for r, e in ((18, 690), (11, 600), (5, 520)):
        loop = [s(345 - r * 1.5 * math.sin(t), 386 - r * math.cos(t)) for t in np.linspace(0, math.pi, 16)]
        line([s(e, 384), s(430, 386 - r), *loop, s(430, 386 + r), s(e, 384)], 3)
    line(smooth([s(*p) for p in ((250, 350), (330, 316), (460, 292), (560, 278), (600, 300))]), 4)

    # The bonnet: a gold spear that grows into the cowl.
    half_spear = [(0.872, 0.0), (0.865, 0.03), (0.8, 0.05), (0.62, 0.07), (0.44, 0.105), (0.37, 0.19), (0.34, 0.3), (0.31, 0.44), (0.16, 0.5), (0.1, 0.5)]
    shape([on_top(x, z) for z, x in half_spear] + [on_top(-x, z) for z, x in half_spear[::-1]])
    for m in (-1, 1):
        t = lambda z, x: on_top(m * x, z)
        line([t(0.8, 0.085), t(0.64, 0.1), t(0.46, 0.14), t(0.4, 0.2), t(0.375, 0.27), t(0.46, 0.27), t(0.78, 0.2), t(0.8, 0.085)], 3.2)
        for z, x, r in ((0.765, 0.125, 0.022), (0.735, 0.165, 0.018), (0.705, 0.13, 0.014), (0.43, 0.235, 0.02)):
            spin = [(z + r * (1 - q / 9) * math.cos(q), x + r * (1 - q / 9) * math.sin(q)) for q in np.linspace(0, 7.5, 30)]
            line([t(a, b) for a, b in spin], 2.6)
    # The deck behind the bench.
    deck = [(-0.5, 0.0), (-0.5, 0.36), (-0.62, 0.345), (-0.77, 0.3), (-0.845, 0.22), (-0.862, 0.0)]
    shape([on_top(x, z, 'deck') for z, x in deck] + [on_top(-x, z, 'deck') for z, x in deck[::-1]])
    for m in (-1, 1):
        line(smooth([on_top(m * x, z, 'deck') for z, x in ((-0.57, 0.11), (-0.68, 0.14), (-0.8, 0.12))]), 2.5, (150, 92, 20))

    # The face.
    front = lambda x, y: on_end(x, y, 'front')
    shape([front(x, y) for x, y in ((-0.062, 0.7), (0.062, 0.7), (0.05, 0.47), (0.034, 0.4), (0, 0.382), (-0.034, 0.4), (-0.05, 0.47))])
    grille = [(0.235 * math.cos(t), 0.262 + (0.078 if math.sin(t) > 0 else 0.03) * abs(math.sin(t)) ** 0.8 * (1 if math.sin(t) > 0 else -1)) for t in np.linspace(0, 2 * math.pi, 50)]
    d.polygon(f([front(x, y) for x, y in grille]), fill=(18, 17, 18))
    g.polygon(f([front(x, y) for x, y in grille]), fill=(255, 150, 0))
    # A little shield with a waffle on it: no make of car.
    shield = [(-0.026, 0.462), (0.026, 0.462), (0.026, 0.43), (0.014, 0.41), (0, 0.4), (-0.014, 0.41), (-0.026, 0.43)]
    shape([front(x, y) for x, y in shield], (236, 226, 205))
    for k in (-1, 0, 1):
        line([front(0.012 * k, 0.455), front(0.012 * k, 0.418 if k else 0.408)], 1.6, RED)
        line([front(-0.02, 0.437 + 0.012 * k), front(0.02, 0.437 + 0.012 * k)], 1.6, RED)

    # The back.
    rear = lambda x, y: on_end(x, y, 'rear')
    line(smooth([rear(x, y) for x, y in ((-0.37, 0.4), (-0.35, 0.29), (-0.28, 0.258), (0.28, 0.258), (0.35, 0.29), (0.37, 0.4))]), 3)

    # The number, readable from both sides.
    font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf', 190 * FINE)
    nx, ny = AT['number']
    small = Image.new('L', (330 * FINE, 210 * FINE), 0)
    ImageDraw.Draw(small).text((165 * FINE, 105 * FINE), '07', font=font, anchor='mm', fill=255, stroke_width=3 * FINE)
    thin = Image.new('L', small.size, 0)
    ImageDraw.Draw(thin).text((165 * FINE, 105 * FINE), '07', font=font, anchor='mm', fill=255)
    sheet.paste(DARK, (nx * FINE, ny * FINE), small)
    sheet.paste(LINE, (nx * FINE, ny * FINE), thin)

    for name, (colour, rough, metal) in PLAIN.items():
        x, y = on_plain(name)
        box = [(x - 32) * FINE, (y - 32) * FINE, (x + 32) * FINE, (y + 32) * FINE]
        d.rectangle(box, fill=colour)
        g.rectangle(box, fill=(255, int(rough * 255), int(metal * 255)))
    return sheet.resize(SHEET, Image.LANCZOS), gloss.resize((SHEET[0] // 2, SHEET[1] // 2), Image.BOX)


class Build:
    def __init__(self):
        self.corners, self.uv, self.faces = [], [], []

    def quad(self, corners, look, away):
        """`away` is where the outside is: the face turns that way. `look` is a plain colour, or a place for each corner."""
        p = [np.array(c, float) for c in corners]
        if callable(look):
            look = [look(c) for c in p]
        uv = [on_plain(look)] * len(p) if isinstance(look, str) else look
        normal = np.cross(p[1] - p[0], p[2] - p[0]) + np.cross(p[2] - p[0], p[-1] - p[0])
        if np.dot(normal, away) < 0:
            p, uv = p[::-1], uv[::-1]
        at = len(self.corners)
        self.corners += [tuple(c) for c in p]
        self.uv += [(u / SHEET[0], 1 - v / SHEET[1]) for u, v in uv]
        self.faces.append(tuple(range(at, at + len(p))))

    def grid(self, rows, look, core, sign=1):
        """Rows of points; the outside is away from `core(point)`. `look` is a plain colour or a function (i, j, point)."""
        for i in range(len(rows) - 1):
            for j in range(len(rows[i]) - 1):
                four = [(i, j), (i, j + 1), (i + 1, j + 1), (i + 1, j)]
                corners = [rows[a][b] for a, b in four]
                middle = np.mean(np.array(corners, float), axis=0)
                uv = look if isinstance(look, str) else [look(i, j, c) for c in corners]
                self.quad(corners, uv, (middle - np.array(core(middle), float)) * sign)

    def tube(self, path, radii, look, n=8, closed=False, squash=1.0):
        path = [np.array(p, float) for p in path]
        radii = [radii] * len(path) if isinstance(radii, (int, float)) else radii
        m = len(path)
        rings, up = [], None
        for i, p in enumerate(path):
            a, b = (path[(i - 1) % m], path[(i + 1) % m]) if closed else (path[max(i - 1, 0)], path[min(i + 1, m - 1)])
            way = (b - a) / np.linalg.norm(b - a)
            if up is None:
                up = np.array((0, 1, 0.0)) if abs(way[1]) < 0.9 else np.array((0, 0, 1.0))
            up = up - way * np.dot(up, way)
            up /= np.linalg.norm(up)
            across = np.cross(way, up)
            rings.append([p + radii[i] * (up * math.cos(t) + across * math.sin(t) * squash) for t in (2 * math.pi * k / n for k in range(n + 1))])
        for i in range(m if closed else m - 1):
            j = (i + 1) % m
            # Turned a little on the way round: take the nearest corner.
            shift = min(range(n), key=lambda q: np.linalg.norm(rings[i][0] - rings[j][q])) if closed and j == 0 else 0
            for k in range(n):
                c = [rings[i][k], rings[i][k + 1], rings[j][(k + 1 + shift) % n], rings[j][(k + shift) % n]]
                self.quad(c, look, np.mean(c, axis=0) - (path[i] + path[j]) / 2)
        if not closed:
            for i, o in ((0, 1), (m - 1, m - 2)):
                if radii[i] > 0.004:
                    self.quad(rings[i][:-1], look, path[i] - path[o])

    def turned(self, at, way, rows, look, n=16, flat=1.0):
        """Something round: rows of (along, radius) about a line from `at`; `flat` squeezes its height."""
        way = np.array(way, float) / np.linalg.norm(way)
        a = np.cross((0, 1, 0), way) if abs(way[1]) < 0.9 else np.array((1.0, 0, 0))
        a /= np.linalg.norm(a)
        b = np.cross(way, a)
        at = np.array(at, float)
        ring = lambda s, r: [at + way * s + r * (a * math.cos(t) + b * math.sin(t) * flat) for t in (2 * math.pi * k / n for k in range(n + 1))]
        for (s0, r0), (s1, r1) in zip(rows, rows[1:]):
            lo, hi = ring(s0, r0), ring(s1, r1)
            slope = way * (r0 - r1)
            for k in range(n):
                c = [lo[k], lo[k + 1], hi[k + 1], hi[k]]
                centre = np.mean(c, axis=0)
                out = centre - at - way * np.dot(centre - at, way)
                self.quad(c, look, out * abs(s1 - s0) + slope * np.linalg.norm(out))


def swelling(x, y, z):
    q, s = x / half(z), (y - SILL) / (curve(TOP, z) - SILL)
    return 0.02 * max(0, 1 - q**4) * max(0, 1 - (2 * min(1, max(0, s)) - 1) ** 4)


def body(b):
    core = lambda p: (0, 0.3, np.clip(p[2], -0.6, 0.6))
    steps = lambda a, z, n: [a + (z - a) * i / n for i in range(n + 1)]
    ahead = [NOSE, NOSE - 0.008, NOSE - 0.02, NOSE - 0.04, NOSE - 0.065, NOSE - 0.09, *steps(NOSE - 0.13, COWL, 11)]
    behind = [*steps(DECK, TAIL + 0.07, 5), TAIL + 0.045, TAIL + 0.025, TAIL + 0.01, TAIL]
    angles = [0, 0.1, 0.2, 0.3, 0.38, 0.45, 0.52, 0.6, 0.68, 0.76, 0.84, 0.92, 1]
    turn = 6
    for zs, name in ((ahead, 'top'), (behind, 'deck')):
        for sign in (-1, 1):
            rows = lambda part: [[shell(z, a, sign) for a in part] for z in zs]
            low, up = angles[:turn + 1], angles[turn:]
            b.grid(rows(low), lambda i, j, p: on_side(p[2], p[1]), core)
            b.grid(rows(up), lambda i, j, p: on_top(p[0], p[2], name), core)
    # Nose and tail: the last ring, filled in and a little swollen.
    for z, name, out in ((NOSE, 'front', 1), (TAIL, 'rear', -1)):
        rows = []
        for a in angles[::-1]:
            (ex, _, _), lift = shell(z, a, 1), (a if a < 1 else 1) ** 2
            flat = shell(z, a, 1)[1] - dip(ex, z)
            row = []
            for t in np.linspace(-1, 1, 17):
                x = ex * t
                swell = swelling(x, flat, z) * (1 - t**8)
                row.append((x, flat + dip(x, z) * lift * (1 - t**8) + dip(ex, z) * t**8, bend(x, z) + out * swell))
            rows.append(row)
        b.grid(rows, lambda i, j, p: on_end(p[0], p[1], name), lambda p: (p[0], p[1], 0))
    # The sides of the cockpit, outside and in.
    hole = steps(COWL, DECK, 20)
    for sign in (-1, 1):
        rows = [[shell(z, high(z, curve(EDGE, z)) * k / 6, sign) for k in range(7)] for z in hole]
        b.grid(rows, lambda i, j, p: on_side(p[2], p[1]), lambda p: (0, p[1], p[2]))
        b.grid([[(x - sign * 0.022, y, z) for x, y, z in r] for r in rows], 'leather', lambda p: (0, p[1], p[2]), -1)
        rim = [(r[-1][0] - sign * 0.011, r[-1][1], r[-1][2]) for r in rows]
        b.tube([q for q, z in zip(rim, hole) if z > PAD - 0.05], 0.014, RIM, 7)
    b.grid([[(x, 0.235, z) for x in (-0.46, 0.46)] for z in (COWL, DECK)], 'floor', lambda p: (p[0], -1, p[2]))
    # The dashboard, and the wall behind the bench.
    for z, look, out in ((COWL, 'black', -1), (DECK, 'leather', 1)):
        arc = [shell(z, a, 1) for a in angles]
        for p, q in zip(arc, arc[1:]):
            b.quad([(p[0], p[1], p[2]), (-p[0], p[1], p[2]), (-q[0], q[1], q[2]), (q[0], q[1], q[2])], look, (0, 0, out))


def skin(z, y, sign, out=0.0):
    x, y, far = shell(z, high(z, y), sign)
    return x + sign * out, y, far


def face_at(x, y, name, out=0.0):
    z, way = (NOSE, 1) if name == 'front' else (TAIL, -1)
    return x, y, bend(x, z) + way * (swelling(x, y, z) + out)


def number(b, sign, box):
    """It lies on the skin, and reads from left to right on both sides."""
    u0, u1, v0, v1 = box
    rows = []
    for i in range(5):
        row = []
        for j in range(4):
            u, v = u0 + (u1 - u0) * i / 4, v0 + (v1 - v0) * j / 3
            row.append((*skin(*side(u, v), sign, 0.003), (i / 4 if sign > 0 else 1 - i / 4) * 330 + AT['number'][0], j / 3 * 210 + AT['number'][1]))
        rows.append(row)
    for i in range(4):
        for j in range(3):
            four = [rows[i][j], rows[i][j + 1], rows[i + 1][j + 1], rows[i + 1][j]]
            b.quad([c[:3] for c in four], [c[3:] for c in four], (sign, 0.2, 0))


def trim(b, lit):
    for sign in (-1, 1):
        # The long strip, with its head.
        path = [skin(*side(u, 490), sign, 0.006) for u in np.linspace(385, 1415, 22)]
        b.tube(path, [0.013] * 15 + [0.012, 0.011, 0.01, 0.009, 0.008, 0.006, 0.003], 'chrome', 6)
        head = [skin(*side(u, 488), sign, 0.006) for u in (348, 356, 372, 392, 402)]
        b.tube(head, [0.003, 0.018, 0.025, 0.027, 0.02], 'chrome', 8)
        number(b, sign, (1278, 1418, 345, 445))
        # Lamps in front.
        x, y = 0.292 * sign, 0.392
        z = face_at(x, y, 'front')[2]
        way = (0.1 * sign, 0.05, 1)
        b.turned((x, y, z - 0.07), way, [(0, 0.074), (0.055, 0.076), (0.068, 0.07), (0.07, 0.06), (0.06, 0.055)], 'chrome', 18)
        lit.turned((x, y, z - 0.07), way, [(0.06, 0.056), (0.074, 0.048), (0.084, 0.03), (0.088, 0.001)], 'lamp', 18)
        x, y = 0.262 * sign, 0.252
        z = face_at(x, y, 'front')[2]
        b.turned((x, y, z - 0.01), (0.25 * sign, 0, 1), [(0, 0.05), (0.02, 0.05), (0.026, 0.04)], 'chrome', 14, 0.62)
        lit.turned((x, y, z - 0.01), (0.25 * sign, 0, 1), [(0.022, 0.041), (0.032, 0.026), (0.035, 0.001)], 'lamp', 14, 0.62)
        # And behind: red within, amber without.
        x, y = 0.25 * sign, 0.352
        z = face_at(x, y, 'rear')[2]
        way = (0.14 * sign, 0, -1)
        b.turned((x, y, z + 0.018), way, [(0, 0.112), (0.024, 0.112), (0.03, 0.1)], 'chrome', 20, 0.5)
        lit.turned((x, y, z + 0.018), way, [(0.026, 0.101), (0.037, 0.075), (0.042, 0.035), (0.043, 0.001)], lambda p: (on_plain('tail')[0] + 32 + np.clip((p[0] * sign - 0.285) * 900, -28, 28), on_plain('tail')[1]), 20, 0.5)
        # Little fins on the deck.
        fin = [(0.2 * sign * (1 + 0.1 * k / 4), curve(TOP, z) - 0.004 - 0.006 * abs(0.2) ** 2, z) for k, z in enumerate(np.linspace(-0.6, -0.76, 5))]
        b.tube([(x, shell(z, 0.74, 1)[1] + 0.004, z) for x, _, z in fin], [0.014, 0.014, 0.011, 0.007, 0.002], 'chrome', 6)
    # The drop on the bonnet.
    b.tube([(0, curve(TOP, z) + 0.006, z) for z in np.linspace(0.825, 0.62, 7)], [0.005, 0.016, 0.018, 0.016, 0.012, 0.007, 0.002], 'chrome', 8)
    # The mouth.
    arch = [face_at(0.235 * math.cos(t), 0.266 + 0.076 * math.sin(t) ** 0.8, 'front', 0.008) for t in np.linspace(0.02, math.pi - 0.02, 21)]
    b.tube(arch, 0.011, 'chrome', 6)
    for y, w, r in ((0.222, 0.26, 0.016), (0.283, 0.215, 0.009)):
        b.tube([face_at(x, y, 'front', 0.01) for x in np.linspace(-w, w, 13)], r, 'chrome', 6)
    b.tube([face_at(0, y, 'front', 0.014) for y in (0.345, 0.335, 0.28, 0.215, 0.205)], [0.01, 0.034, 0.024, 0.014, 0.004], 'chrome', 6, squash=0.9)
    # The wings of the back.
    b.tube([face_at(x, 0.345, 'rear', 0.008) for x in np.linspace(-0.11, 0.11, 11)], [0.002, 0.006, 0.009, 0.011, 0.02, 0.026, 0.02, 0.011, 0.009, 0.006, 0.002], 'chrome', 8)


def ring(b):
    """The rubber all round, a plate under it, a bright lip above, and the wheels."""
    def plan(t, out):
        c, s = math.cos(t), math.sin(t)
        e = 2 / 2.5
        return (0.565 - out) * math.copysign(abs(c) ** e, c), (0.975 - out) * math.copysign(abs(s) ** e, s)
    n = 44
    turns = [2 * math.pi * (k + 0.5) / n for k in range(n + 1)]
    section = [(0.17, 0.052), (0.06, 0.05), (0.025, 0.06), (0.004, 0.085), (0, 0.115), (0.0, 0.15), (0.007, 0.178), (0.028, 0.2), (0.06, 0.21), (0.12, 0.208), (0.17, 0.2)]
    rows = [[(plan(t, o)[0], y, plan(t, o)[1]) for o, y in section] for t in turns]
    def core(p):
        q = math.hypot(p[0] / 0.565, p[2] / 0.975)
        return p[0] * 0.84 / q, 0.13, p[2] * 0.84 / q
    b.grid(rows, 'rubber', core)
    lip = [(plan(t, 0.1)[0] * 0.985, 0.205, plan(t, 0.1)[1] * 0.985) for t in turns[:-1]]
    b.tube(lip, 0.011, 'chrome', 5, closed=True)
    b.grid([[(0, y, 0) if k else (plan(t, 0.16)[0], y, plan(t, 0.16)[1]) for k in (0, 1)] for t in turns for y in (0.055,)], 'black', lambda p: (p[0], 1, p[2]))
    b.grid([[(0, 0.2, 0) if k else (plan(t, 0.1)[0], 0.2, plan(t, 0.1)[1]) for k in (0, 1)] for t in turns], 'black', lambda p: (p[0], -1, p[2]))
    for z in (side(425, 0)[0], side(1315, 0)[0]):
        for sign in (-1, 1):
            b.turned((0.33 * sign, 0.085, z), (sign, 0, 0), [(0, 0.001), (0, 0.07), (0.012, 0.085), (0.098, 0.085), (0.11, 0.07), (0.11, 0.001)], 'rubber', 14)


def seat(b):
    # From the floor over the cushion and up against the back.
    line = [(-0.05, 0.235), (-0.045, 0.33), (-0.07, 0.362), (-0.13, 0.372), (-0.28, 0.358), (-0.385, 0.345), (-0.42, 0.36), (-0.445, 0.42), (-0.48, 0.52), (-0.515, 0.585), (-0.55, 0.6)]
    xs = np.linspace(-0.425, 0.425, 41)
    rows = []
    for k, (z, y) in enumerate(line):
        row = []
        for x in xs:
            rolled = max(0, abs(x) - 0.36) / 0.065
            pleat = 0.013 * abs(math.cos(x * 41)) ** 0.6 if 2 <= k <= 9 and 0.05 < abs(x) < 0.35 else 0
            gap = -0.014 if abs(x) < 0.02 and 2 <= k <= 9 else 0
            lift = pleat + gap - 0.03 * rolled**2
            # Not wider than the car is there.
            x *= min(1, (shell(z, high(z, y), 1)[0] - 0.035) / 0.425)
            row.append((x, y + lift * (1 if k < 6 else 0.3), z + lift * (0 if k < 6 else 1)))
        rows.append(row)
    b.grid(rows, 'leather', lambda p: (p[0], 0.2, -0.62))
    padding(b)


def padding(b):
    """The fat roll along the arms and round the back of the bench."""
    arm = [shell(z, high(z, curve(EDGE, z)), 1) for z in np.linspace(PAD, DECK + 0.05, 8)]
    first = high(DECK, curve(EDGE, DECK))
    arm += [(x, y + 0.008, z + 0.02) for x, y, z in (shell(DECK, a, 1) for a in np.linspace(first + 0.35 * (1 - first), 1, 6)[:-1])]
    x, y, z = shell(DECK, 1, 1)
    path = [*arm, (0, y + 0.008, z + 0.02), *[(-x, y, z) for x, y, z in arm[::-1]]]
    fat = [0.02, 0.031, 0.034, *[0.036] * (len(arm) - 3)]
    b.tube(path, [*fat, 0.036, *fat[::-1]], 'leather', 12)


def wheel(b, centre=(0, 0.632, 0.012), foot=(0, 0.53, 0.19), spoke='chrome'):
    centre, way = np.array(centre), np.array((0, 0.505, -0.863))
    across = np.cross((1, 0, 0), way)
    at = lambda t, r, up=0.0: centre + r * (np.array((1, 0, 0)) * math.cos(t) + across * math.sin(t)) + way * up
    b.tube([at(2 * math.pi * k / 24, 0.142) for k in range(24)], 0.014, 'rubber', 7, closed=True)
    sign = 1 if across[1] > 0 else -1
    for t in (-math.pi / 2, math.pi * 0.17, math.pi * 0.83):
        b.tube([at(t * sign, 0.02, -0.02), at(t * sign, 0.135)], 0.011, spoke, 6)
    b.turned(centre - way * 0.035, way, [(0, 0.03), (0.02, 0.036), (0.035, 0.034), (0.045, 0.02), (0.047, 0.001)], 'rubber', 14)
    b.tube([centre - way * 0.02, foot], 0.017, 'rubber', 8)
    b.turned(foot, way, [(0, 0.05), (0.03, 0.05), (0.045, 0.028)], 'black', 12)


def screen(b, glass):
    """It bends round the people; wider below than above."""
    def low(t):
        return 0.415 * t, 0.617 - 0.105 * abs(t) ** 2.6, 0.335 - 0.135 * t * t
    def up(t):
        x = 0.34 * math.copysign(1 - (1 - min(1, abs(t))) ** 1.35, t)
        return x, 0.832 - 0.055 * abs(t) ** 3, 0.19 - 0.06 * t * t
    n = 16
    ts = [2 * k / n - 1 for k in range(n + 1)]
    steps = [low(t) for t in ts]
    top = [up(t) for t in ts]
    def corner(t):
        a, c = np.array(low(1)), np.array(up(1))
        q = a + (c - a) * t
        return q + np.array((0.02, 0, -0.03)) * math.sin(t * math.pi)
    post = [corner(t) for t in (0.2, 0.4, 0.6, 0.8)]
    flip = lambda p: (-p[0], p[1], p[2])
    b.tube([*steps, *post, *top[::-1], *[flip(p) for p in post[::-1]]], 0.0125, 'chrome', 7, closed=True)
    for s in (-1, 1):
        x, y, z = low(s)
        b.turned((x - 0.012 * s, y - 0.022, z), (s, 0.3, 0), [(0, 0.026), (0.018, 0.026), (0.026, 0.014), (0.027, 0.001)], 'chrome', 12)
    for out in (1, -1):
        rows = []
        for k in range(5):
            f = k / 4
            row = []
            for t in ts:
                p = np.array(low(t)) * (1 - f) + np.array(up(t)) * f
                row.append(p + np.array((0.02 * t, 0, -0.03 * abs(t))) * math.sin(f * math.pi) * abs(t))
            rows.append(row)
        if out > 0:
            glass.grid(rows, 'chrome', lambda p: (0, 0.2, -0.6))


def pole(b):
    z = POLE
    y = curve(TOP, z) - 0.01
    b.turned((0, y, z), (0, 1, 0), [(0, 0.052), (0.02, 0.05), (0.028, 0.036)], 'chrome', 14)
    b.turned((0, y, z), (0, 1, 0), [(0.02, 0.034), (0.05, 0.034), (0.2, 0.029), (0.235, 0.03), (0.24, 0.018)], 'rubber', 12)
    b.turned((0, y, z), (0, 1, 0), [(0.23, 0.017), (2.0, 0.011)], 'chrome', 8)
    # It scrapes along the ceiling with a bent piece of copper.
    b.tube([(0, y + 1.98, z), (0, y + 2.1, z), (0, y + 2.17, z - 0.03), (0, y + 2.2, z - 0.1), (0, y + 2.185, z - 0.17)], [0.011, 0.012, 0.014, 0.014, 0.008], 'copper', 6)


def mesh(name, build, material, sharp=62):
    m = bpy.data.meshes.new(name)
    m.from_pydata([(x, -z, y) for x, y, z in build.corners], [], build.faces)
    layer = m.uv_layers.new(name='UVMap')
    for loop in m.loops:
        layer.data[loop.index].uv = build.uv[loop.vertex_index]
    work = bmesh.new()
    work.from_mesh(m)
    bmesh.ops.remove_doubles(work, verts=work.verts, dist=0.0006)
    bmesh.ops.dissolve_degenerate(work, edges=work.edges, dist=0.0002)
    work.to_mesh(m)
    work.free()
    m.materials.append(material)
    m.shade_smooth()
    m.set_sharp_from_angle(angle=math.radians(sharp))
    o = bpy.data.objects.new(name, m)
    bpy.context.collection.objects.link(o)
    return o


def picture(name, image, colour):
    w, h = image.size
    im = bpy.data.images.new(name, w, h)
    if not colour:
        im.colorspace_settings.name = 'Non-Color'
    im.pixels.foreach_set(np.concatenate([np.asarray(image)[::-1] / 255, np.ones((h, w, 1))], 2).astype(np.float32).ravel())
    im.pack()
    return im


def write(name, painted, parts):
    """`parts` by what they are made of: 'paint', 'lit' shines by itself, 'glass' is clear."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sheet, gloss = (picture(name + end, image, not end) for end, image in zip(('', '_shine'), painted))
    for kind, build in parts.items():
        material = bpy.data.materials.new(f'{name}_{kind}')
        material.use_nodes = True
        tree = material.node_tree
        shade = tree.nodes['Principled BSDF']
        if kind == 'glass':
            shade.inputs['Base Color'].default_value = (0.62, 0.8, 0.86, 1)
            shade.inputs['Alpha'].default_value = 0.24
            shade.inputs['Roughness'].default_value = 0.05
        else:
            a = tree.nodes.new('ShaderNodeTexImage')
            a.image = sheet
            tree.links.new(a.outputs['Color'], shade.inputs['Base Color'])
            if kind == 'lit':
                tree.links.new(a.outputs['Color'], shade.inputs['Emission Color'])
                shade.inputs['Emission Strength'].default_value = 1
                shade.inputs['Roughness'].default_value = 0.15
            else:
                c, split = tree.nodes.new('ShaderNodeTexImage'), tree.nodes.new('ShaderNodeSeparateColor')
                c.image = gloss
                tree.links.new(c.outputs['Color'], split.inputs['Color'])
                tree.links.new(split.outputs['Green'], shade.inputs['Roughness'])
                tree.links.new(split.outputs['Blue'], shade.inputs['Metallic'])
        o = mesh(f'{name.capitalize()}_{kind.capitalize()}', build, material)
        o.select_set(True)
        print(o.name, sum(len(p.vertices) - 2 for p in o.data.polygons))
    target = ROOT / 'public' / 'models' / f'{name}.glb'
    bpy.ops.export_scene.gltf(filepath=str(target), export_format='GLB', use_selection=True, export_yup=True, export_image_format='WEBP', export_image_quality=88)
    print(target.stat().st_size // 1024, 'kB')


def main():
    b, lit, glass = Build(), Build(), Build()
    for part in (body, ring, seat, wheel, pole):
        part(b)
    trim(b, lit)
    screen(b, glass)
    write('botsauto', paint(), {'paint': b, 'lit': lit, 'glass': glass})


if __name__ == '__main__':
    main()
