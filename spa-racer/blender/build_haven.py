"""The gate of containers, the arch and the crane of the harbour, built after the owner's drawings: front, left, back, right.

    python blender/build_haven.py gate drawing
    python blender/build_haven.py crane drawing
    python blender/build_haven.py arch drawing

Writes public/models/havenpoort.glb, havenkraan.glb or havenboog.glb: Y up, the front towards +Z, in metres, standing on y = 0. The picture is
the drawing with the paper made transparent. A mesh that ends in _Open is lattice work, cut out of its picture;
one that ends in _Lit shines by itself; Kraan_Last is what hangs in the crane, with its origin where the cables hold it.
Needs bpy, numpy and Pillow.

All sizes below are read from the drawing, enlarged four times: across from the middle of a side, and down.
"""
import argparse
import math
from pathlib import Path

import bpy
import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
PLAN = {
    'gate': dict(crop=(20, 120, 1010, 470), size=(2048, 724), metre=63.0, ground=1365, middle=dict(front=675, left=1667, back=2673, right=3668)),
    'crane': dict(crop=(20, 100, 752, 512), size=(2048, 1152), metre=49.0, ground=1530, middle=dict(front=472, left=1368, back=2457, right=1368)),
    'arch': dict(crop=(20, 365, 1010, 660), size=(2048, 610), metre=52.0, ground=1132, middle=dict(front=654, left=1640, back=2624, right=3608)),
}
# Marks on the doors that look like somebody's trade mark: a clean part of the same door goes over them (4x: from x, y, wide, high, to x, y).
MARKS = [
    (118, 690, 160, 46, 118, 622), (90, 1160, 80, 40, 90, 1114), (1030, 900, 80, 44, 1030, 846), (2090, 690, 160, 46, 2090, 622),
    (2094, 916, 80, 44, 2094, 854), (2090, 1170, 90, 54, 2090, 1112), (3024, 906, 90, 54, 3024, 846), (3028, 636, 100, 26, 3028, 590),
]


class Build:
    def __init__(self, plan, origin=(0, None, 0)):
        self.plan = plan
        self.origin = (origin[0], plan['ground'] if origin[1] is None else origin[1], origin[2])
        self.corners, self.uv, self.faces = [], [], []

    def face(self, corners, picture, fine=130):
        """Corners (across, down, ahead) against the clock, and where each is in the picture. Large ones are cut up: light is worked out per corner."""
        if len(corners) == 4 and fine:
            a, b, c, d = (np.array(p, float) for p in corners)
            n = max(1, round(max(np.linalg.norm(b - a), np.linalg.norm(c - d)) / fine))
            m = max(1, round(max(np.linalg.norm(d - a), np.linalg.norm(c - b)) / fine))
            if n * m > 1:
                p, q = [np.array(x, float) for x in corners], [np.array(x, float) for x in picture]
                at = lambda s, u, v: (s[0] * (1 - u) + s[1] * u) * (1 - v) + (s[3] * (1 - u) + s[2] * u) * v
                for i in range(n):
                    for j in range(m):
                        w = [(i / n, j / m), ((i + 1) / n, j / m), ((i + 1) / n, (j + 1) / m), (i / n, (j + 1) / m)]
                        self.face([tuple(at(p, *k)) for k in w], [tuple(at(q, *k)) for k in w], 0)
                return
        k = len(self.corners)
        (l, t, r, b), scale, (ox, oy, oz) = self.plan['crop'], self.plan['metre'], self.origin
        self.corners += [((x - ox) / scale, (oy - y) / scale, (z - oz) / scale) for x, y, z in corners]
        self.uv += [(u / 4 / (r - l), 1 - v / 4 / (b - t)) for u, v in picture]
        self.faces.append(tuple(range(k, k + len(corners))))

    def flat(self, side, x, z):
        return self.plan['middle'][side] + {'front': x, 'left': z, 'back': -x, 'right': z if self.plan is PLAN['crane'] else -z}[side]

    def seen(self, corners, side, shift=0):
        self.face(corners, [(self.flat(side, x, z), y + shift) for x, y, z in corners])

    def slab(self, a, b, sides, patch):
        """Four walls between two oblongs (x0, x1, z0, z1, y), the lower one first; `sides` tells which walls see the drawing."""
        def ring(o):
            x0, x1, z0, z1, y = o
            return {'front': [(x0, y, z1), (x1, y, z1)], 'left': [(x0, y, z0), (x0, y, z1)], 'back': [(x1, y, z0), (x0, y, z0)], 'right': [(x1, y, z1), (x1, y, z0)]}
        low, high = ring(a), ring(b)
        for side in ('front', 'left', 'back', 'right'):
            corners = [*low[side], high[side][1], high[side][0]]
            view = sides.get(side)
            if view is None:
                self.face(corners, square(patch))
            else:
                self.seen(corners, view)

    def lids(self, o, patch, y0=None):
        """The top of an oblong, and its underside at `y0`."""
        x0, x1, z0, z1, y = o
        self.face([(x0, y, z1), (x1, y, z1), (x1, y, z0), (x0, y, z0)], square(patch))
        if y0 is not None:
            self.face([(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)], square(patch))

    def box(self, x0, x1, y0, y1, z0, z1, sides, patch, lids=True):
        self.slab((x0, x1, z0, z1, y1), (x0, x1, z0, z1, y0), sides, patch)
        if lids:
            self.lids((x0, x1, z0, z1, y0), patch, y1)

    def turned(self, x, z, rows, n, middle, patch=None):
        """Something round about an upright line: rows of (down, radius) from the bottom up."""
        for (y0, r0), (y1, r1) in zip(rows, rows[1:]):
            for k in range(n):
                a, b = (2 * math.pi * (k + d) / n for d in (0, 1))
                p = [(x + r0 * math.sin(a), y0, z + r0 * math.cos(a)), (x + r0 * math.sin(b), y0, z + r0 * math.cos(b)), (x + r1 * math.sin(b), y1, z + r1 * math.cos(b)), (x + r1 * math.sin(a), y1, z + r1 * math.cos(a))]
                look = square(patch) if patch else [(middle + r0 * 0.9 * math.sin(a), y0), (middle + r0 * 0.9 * math.sin(b), y0), (middle + r1 * 0.9 * math.sin(b), y1), (middle + r1 * 0.9 * math.sin(a), y1)]
                self.face(p, look, 0)

    def rod(self, a, b, r, patch, sides=4):
        a, b = np.array(a, float), np.array(b, float)
        way = (b - a) / np.linalg.norm(b - a)
        side = np.cross(way, (0, 0, 1) if abs(way[2]) < 0.9 else (1, 0, 0))
        side /= np.linalg.norm(side)
        up = np.cross(way, side)
        for k in range(sides):
            p, q = (r * (side * math.cos(t) + up * math.sin(t)) for t in (2 * math.pi * k / sides, 2 * math.pi * (k + 1) / sides))
            corners = [a + p, a + q, b + q, b + p]
            n = np.cross((corners[1] - corners[0]) * (1, -1, 1), (corners[2] - corners[0]) * (1, -1, 1))
            if np.dot(n, (sum(corners) / 4 - (a + b) / 2) * (1, -1, 1)) < 0:
                corners.reverse()
            self.face([tuple(c) for c in corners], square(patch), 0)

    def card(self, corners, side):
        """Lattice work: seen from both sides."""
        self.seen(corners, side)


def square(p):
    u0, v0, u1, v1 = p
    return [(u0, v1), (u1, v1), (u1, v0), (u0, v0)]


ALL = dict(front='front', left='left', back='back', right='right')


def gate(plan):
    b, cut, lit = Build(plan), Build(plan), Build(plan)
    STEEL, BOX, STONE, DARK = (380, 520, 400, 530), (120, 330, 360, 460), (60, 1290, 105, 1330), (1500, 236, 1800, 246)
    deep = 185
    for way in (-1, 1):
        x0, x1 = sorted((way * 345, way * 593))
        # The wall towards the road is the same as the one outside.
        b.box(x0, x1, 545, 1340, -deep, deep, dict(front='front', left='left' if way < 0 else 'right', back='back', right='right' if way > 0 else 'left'), BOX, False)
        b.box(x0, x1, 515, 545, -deep + 4, deep - 4, dict(front='front', back='back', left='left', right='right'), STEEL, False)
        # Blocks of concrete round the foot, on a slab.
        lo, hi = sorted((way * 316, way * 660))
        b.box(lo, hi, 1340, 1365, -272, 272, {}, STONE)
        for x in (way * 348, way * 592):
            for z in (-184, 184):
                b.box(x - 32, x + 32, 1282, 1340, z - 32, z + 32, dict(front=None), STONE)
    # Two long ones across, end to end, on a beam.
    b.box(-593, 593, 258, 515, -deep, deep, ALL, BOX)
    b.box(-345, 345, 515, 580, -deep + 2, deep - 2, dict(front='front', back='back'), STEEL)
    for z, side in ((deep - 6, 'front'), (-deep + 6, 'back')):
        s = 1 if z > 0 else -1
        cut.card([(-345 * s, 735, z), (345 * s, 735, z), (345 * s, 580, z), (-345 * s, 580, z)], side)
    for x in (-1, 1):
        for z in (deep - 12, -deep + 12):
            b.rod((x * 345, 672, z), (x * 238, 585, z), 13, STEEL)
    # The gallery on top.
    b.box(-593, 593, 208, 236, -deep, deep, ALL, DARK)
    for x in (-575, -366, 366, 575):
        for z in (-165, 165):
            b.box(x - 14, x + 14, 236, 258, z - 14, z + 14, {}, DARK, False)
    for z, side in ((deep, 'front'), (-deep, 'back')):
        s = 1 if z > 0 else -1
        cut.card([(-593 * s, 208, z), (593 * s, 208, z), (593 * s, 108, z), (-593 * s, 108, z)], side)
    for x, side in ((-593, 'left'), (593, 'right')):
        s = 1 if x > 0 else -1
        cut.card([(x, 208, deep * s), (x, 208, -deep * s), (x, 108, -deep * s), (x, 108, deep * s)], side)
    # The hat, at the front.
    at = deep - 22
    for x in (-1, 1):
        b.rod((x * 110, 208, at - 40), (x * 14, 122, at), 10, STEEL)
    b.turned(0, at, [(112, 20), (116, 60), (108, 73), (98, 74), (97, 52), (90, 50), (62, 49), (46, 42), (37, 26), (33, 1)], 20, plan['middle']['front'])
    for x in (-366, 366):
        for z in (deep - 14, -deep + 14):
            b.box(x - 10, x + 10, 104, 208, z - 10, z + 10, {}, DARK, False)
            lit.turned(x, z, [(104, 12), (84, 12), (77, 1)], 8, 312, (306, 84, 318, 98))
    # The lamp in its cage, between the front and the back.
    for z in (deep - 6, -deep + 6):
        lit.turned(206, z, [(712, 4), (704, 13), (676, 16), (668, 10)], 8, 881)
    return dict(Poort=b, Poort_Open=cut, Poort_Lit=lit)


def arch(plan):
    b, lit = Build(plan), Build(plan)
    STONE, RUST, BLUE, BRASS = (90, 1118, 380, 1136), (622, 232, 640, 300), (640, 146, 680, 158), (630, 500, 680, 508)
    deep, wide, inner, turn, foot, m = 201, 541, 300, 700, 1106, plan['middle']
    for way in (-1, 1):
        x0, x1 = sorted((way * inner, way * wide))
        b.box(x0, x1, turn, foot, -deep, deep, dict(front='front', back='back', left='left' if way < 0 else 'right', right='right' if way > 0 else 'left'), BLUE, False)
        b.box(*sorted((way * (inner - 10), way * 629)), foot, 1132, -300, 300, {}, STONE)
        # Castings on the corners.
        for x in (inner + 14, wide - 14):
            for z in (-deep + 14, deep - 14):
                for y in (700, 1090):
                    b.box(way * x - 19, way * x + 19, y - 15, y + 15, z - 19, z + 19, {}, RUST)
    n = 28
    spot = lambda r, a, z: (-r * math.cos(a), turn - r * math.sin(a), z)

    def bow(r0, r1, z, s):
        """Part of the front (s = 1) or the back, between two radii."""
        for k in range(n):
            a, c = math.pi * k / n, math.pi * (k + 1) / n
            ring = [spot(r1, a, z), spot(r0, a, z), spot(r0, c, z), spot(r1, c, z)]
            b.face(ring if s > 0 else ring[::-1], [(b.flat('front' if s > 0 else 'back', x, 0), y) for x, y, _ in (ring if s > 0 else ring[::-1])], 0)

    def shell(r, za, zb, out, look):
        """What bends over the road, seen from above or from below; the drawing of the side is unrolled over it."""
        for k in range(n):
            a, c = math.pi * k / n, math.pi * (k + 1) / n
            ring = [spot(r, a, za), spot(r, a, zb), spot(r, c, zb), spot(r, c, za)]
            side = 'left' if k < n // 2 else 'right'
            up = [2 * min(x, math.pi - x) / math.pi for x in (a, c)]
            row = [690 - 535 * u for u in up]
            view = look and square(look) or [(b.flat(side, 0, za), row[0]), (b.flat(side, 0, zb), row[0]), (b.flat(side, 0, zb), row[1]), (b.flat(side, 0, za), row[1])]
            b.face(ring if out else ring[::-1], view if out else view[::-1], 60 if zb - za > 100 else 0)

    for s in (1, -1):
        # The ribs lie a little deeper than the frame round them.
        bow(326, 512, s * (deep - 13), s)
        bow(inner, 328, s * deep, s)
        bow(510, wide, s * deep, s)
        za, zb = sorted((s * (deep - 13), s * deep))
        shell(328, za, zb, True, BLUE)
        shell(510, za, zb, False, BLUE)
    shell(wide, -deep, deep, True, None)
    shell(inner, -deep, deep, False, None)
    # An iron ring on either side.
    for s in (1, -1):
        z = s * deep
        b.box(-38, 38, 226, 312, min(z - s * 16, z + s * 8), max(z - s * 16, z + s * 8), dict(front='front', back='back'), RUST)
        b.box(-11, 11, 238, 276, min(z, z + s * 34), max(z, z + s * 34), {}, RUST)
        for k in range(16):
            a, c = 2 * math.pi * k / 16, 2 * math.pi * (k + 1) / 16
            b.rod((46 * math.sin(a), 312 - 48 * math.cos(a), z + s * 24), (46 * math.sin(c), 312 - 48 * math.cos(c), z + s * 24), 8, RUST, 6)
    b.turned(0, 0, [(163, 60), (138, 62), (128, 85), (114, 92), (112, 88), (122, 66), (100, 61), (70, 61), (50, 50), (40, 32), (36, 1)], 24, m['front'])
    # The lamp under it: a cap and a cage round the glass.
    b.rod((0, 398, 0), (0, 462, 0), 4, BRASS)
    b.turned(0, 0, [(516, 30), (514, 41), (500, 37), (490, 20), (464, 15), (460, 1)], 14, m['front'])
    lit.turned(0, 0, [(576, 3), (568, 20), (545, 30), (516, 31)], 14, m['front'])
    for k in range(6):
        x, z = 33 * math.sin(k * math.pi / 3), 33 * math.cos(k * math.pi / 3)
        b.rod((x, 512, z), (x, 550, z), 2, BRASS, 3)
        b.rod((x, 550, z), (0, 582, 0), 2, BRASS, 3)
    return dict(Boog=b, Boog_Lit=lit)


def crane(plan):
    b, cut = Build(plan), Build(plan)
    YELLOW, DARK, ROOF, WOOD = (420, 722, 470, 780), (1290, 682, 1440, 698), (1100, 436, 1290, 443), (345, 1290, 600, 1330)
    m = plan['middle']
    # Four legs, each wide apart below; down, across from and to, ahead from and to.
    levels = [(1440, -340, -280, 172, 236), (1060, -342, -262, 97, 146), (840, -246, -126, 96, 142), (800, -232, -110, 96, 142)]
    for sx in (-1, 1):
        for sz in (-1, 1):
            rings = []
            for y, x0, x1, z0, z1 in levels:
                rings.append((*sorted((sx * -x0, sx * -x1)), *sorted((sz * z0, sz * z1)), y))
            for low, high in zip(rings, rings[1:]):
                b.slab(low, high, dict(front='front', back='back', left='left', right='right'), YELLOW)
            # A bogie on the rail.
            z0, z1 = sorted((sz * 103, sz * 328))
            profile = [(z0, 1530), (z1, 1530), (z1, 1488), (z1 - 55, 1440), (z0 + 55, 1440), (z0, 1488)]
            x0, x1 = sorted((sx * 268, sx * 348))
            b.seen([(x1, y, z) for z, y in reversed(profile)], 'right')
            b.seen([(x0, y, z) for z, y in profile], 'left')
            for k in range(6):
                (za, ya), (zb, yb) = profile[k], profile[(k + 1) % 6]
                b.face([(x0, ya, za), (x0, yb, zb), (x1, yb, zb), (x1, ya, za)][::-1], square((128, 1440, 200, 1470)))
        # Crosses, ladder and landing between the legs.
        s = sx
        for (ya, xa), (yb, xb) in (((1440, 312), (1060, 304)), ((1060, 304), (800, 172))):
            za = 240 if ya > 1100 else 150
            zb = 150 if yb > 900 else 146
            cut.card([(s * xa, ya, s * za), (s * xa, ya, -s * za), (s * xb, yb, -s * zb), (s * xb, yb, s * zb)], 'left')
    # The beam between them, that carries all the rest.
    outline = [(-126, 843), (126, 843), (246, 800), (246, 790), (180, 712), (-180, 712), (-246, 790), (-246, 800)]
    for z, side in ((142, 'front'), (-142, 'back')):
        ring = [(x, y, z) for x, y in outline]
        b.seen(ring if z > 0 else ring[::-1], side)
    for k in range(len(outline)):
        (xa, ya), (xb, yb) = outline[k], outline[(k + 1) % len(outline)]
        b.face([(xa, ya, 142), (xa, ya, -142), (xb, yb, -142), (xb, yb, 142)], square(YELLOW))
    b.box(-246, 256, 784, 798, -212, 212, {}, YELLOW)
    for z, side in ((210, 'front'), (-210, 'back')):
        s = 1 if z > 0 else -1
        cut.card([(-244 * s, 786, z), (254 * s, 786, z), (254 * s, 704, z), (-244 * s, 704, z)], side)
    for x in (-244, 254):
        cut.card([(x, 786, -210), (x, 786, 210), (x, 704, 210), (x, 704, -210)], 'left')
    b.turned(0, 0, [(712, 122), (694, 122), (690, 108), (655, 108)], 18, 0, DARK)
    # The house of the machine, with a cabin of glass before it.
    b.box(-148, 148, 446, 655, -292, 112, ALL, ROOF)
    b.box(-148, 148, 655, 675, -292, -200, ALL, ROOF)
    for x, side in ((-70, 'left'), (70, 'right')):
        ring = [(x, 655, 112), (x, 652, 122), (x, 622, 200), (x, 492, 226), (x, 470, 220), (x, 462, 112)]
        b.seen(ring if x < 0 else ring[::-1], side)
    for ya, za, yb, zb in ((652, 122, 622, 200), (622, 200, 492, 226), (492, 226, 470, 220)):
        b.seen([(-70, ya, za), (70, ya, za), (70, yb, zb), (-70, yb, zb)], 'front')
    b.face([(-70, 470, 220), (70, 470, 220), (70, 462, 112), (-70, 462, 112)], square(ROOF))
    for x in (-140, 140):
        cut.card([(x, 446, -266), (x, 446, -58), (x, 364, -58), (x, 364, -266)], 'left')
    cut.card([(148, 446, -262), (-148, 446, -262), (-148, 364, -262), (148, 364, -262)], 'back')
    # The mast: four sides of lattice work that lean towards each other, and its head.
    for z0, z1 in ((66, 26), (-52, -18)):
        cut.card([(74, 455, z0), (-74, 455, z0), (-56, 125, z1), (56, 125, z1)], 'back')
        cut.card([(56, 125, z1), (-56, 125, z1), (-56, 36, z1), (56, 36, z1)], 'back')
    for x0, x1 in ((-72, -54), (72, 54)):
        cut.card([(x0, 455, -52), (x0, 455, 68), (x1, 125, 32), (x1, 125, -18)], 'left')
        cut.card([(x1, 125, -58), (x1, 125, 64), (x1, 30, 64), (x1, 30, -58)], 'left')
    b.box(-56, 56, 112, 126, -56, 62, {}, YELLOW)
    # The jib.
    for s in (-1, 1):
        cut.card([(s * 48, 428, 62), (s * 16, 428, 752), (s * 16, 322, 752), (s * 48, 322, 62)], 'left')
    for y0, y1 in ((338, 356), (424, 408)):
        # Above and below it: the same work, laid flat.
        cut.face([(-46, y0, 200), (46, y0, 200), (18, y1, 690), (-18, y1, 690)], [(m['left'] + 200, 420), (m['left'] + 200, 340), (m['left'] + 640, 350), (m['left'] + 640, 408)])
    for s in (-22, 22):
        for a, z in ((330, 432), (325, 625), (432, -180), (432, -150)):
            b.rod((s, 62, 20 if z > 0 else -10), (s * 0.8, a, z), 2, (1500, 688, 1506, 694), 3)
    b.box(-30, 30, 412, 448, 370, 460, dict(left='left', right='right'), YELLOW)

    # What hangs in it.
    top = 415
    last = Build(plan, (0, 880, top))
    last.box(-22, 22, 880, 965, top - 26, top + 26, dict(front='front', back='back', left='left', right='right'), YELLOW)
    last.rod((0, 965, top), (0, 1012, top), 7, DARK)
    for x, z in ((-100, 0), (100, 0), (0, -96), (0, 96)):
        last.rod((0, 1006, top), (x, 1136, top + z), 4, DARK, 3)
    last.turned(0, top, [(1140, 1), (1136, 50), (1126, 76), (1116, 77), (1118, 55), (1106, 54), (1080, 50), (1064, 40), (1056, 20), (1054, 1)], 18, m['front'])
    last.box(-150, 150, 1138, 1166, top - 16, top + 16, dict(front='front', back='back'), YELLOW)
    last.box(-16, 16, 1140, 1164, top - 132, top + 132, {}, YELLOW)
    for x in (-146, 146):
        last.box(x - 11, x + 11, 1150, 1282, top - 15, top + 15, dict(front='front', back='back'), YELLOW)
    for z in (-126, 126):
        last.box(-14, 14, 1140, 1262, top + z - 9, top + z + 9, {}, YELLOW)
    last.box(-134, 134, 1254, 1372, top - 112, top + 112, dict(front='front', back='back'), WOOD, False)
    for x, side in ((-134.5, 'left'), (134.5, 'right')):
        s = -1 if x < 0 else 1
        last.face([(x, 1372, top + 112 * s), (x, 1372, top - 112 * s), (x, 1254, top - 112 * s), (x, 1254, top + 112 * s)], [(m['left'] + top + 112 * s, 1352), (m['left'] + top - 112 * s, 1352), (m['left'] + top - 112 * s, 1234), (m['left'] + top + 112 * s, 1234)])
    last.face([(-134, 1372, top - 112), (134, 1372, top - 112), (134, 1372, top + 112), (-134, 1372, top + 112)], square(WOOD))
    last.face([(-130, 1262, top + 108), (130, 1262, top + 108), (130, 1262, top - 108), (-130, 1262, top - 108)], square((1300, 684, 1306, 690)))
    for i in range(5):
        for k in range(4):
            x = -98 + i * 49.5
            last.turned(x, top - 81 + k * 54, [(1262, 17), (1226, 15), (1208, 8), (1190, 8), (1189, 1)], 7, m['front'] - 98)
    return dict(Kraan=b, Kraan_Open=cut, Kraan_Last=last)


def paper(picture):
    """How much of every point is drawing, 0..1; the drawing also runs on a little below what is left out."""
    a = np.asarray(picture).astype(np.float32)
    ground = np.median(a[:12].reshape(-1, 3), 0)
    far = np.abs(a - ground).max(2)
    solid = np.clip((far - 16) / 34, 0, 1)
    rgb, known = a.copy(), (solid > 0.8).astype(np.float32)
    colour = rgb * known[..., None]
    for _ in range(10):
        def spread(x):
            return sum(np.roll(np.roll(x, i, 0), k, 1) for i in (-1, 0, 1) for k in (-1, 0, 1))
        near, count = spread(colour), spread(known)
        new = (known == 0) & (count > 0)
        colour[new] = near[new] / count[new][:, None]
        known[new] = 1
    colour[known == 0] = (70, 62, 50)
    # Nothing is quite transparent, or the file forgets its colour.
    return colour, np.maximum(solid, 5 / 255)


def mesh(name, build, material):
    data = bpy.data.meshes.new(name)
    data.from_pydata([(x, -z, y) for x, y, z in build.corners], [], build.faces)
    layer = data.uv_layers.new(name='UVMap')
    for loop in data.loops:
        layer.data[loop.index].uv = build.uv[loop.vertex_index]
    data.materials.append(material)
    o = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(o)
    return o


def main():
    args = argparse.ArgumentParser()
    args.add_argument('what', choices=PLAN)
    args.add_argument('drawing')
    args = args.parse_args()
    plan = PLAN[args.what]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    drawing = Image.open(args.drawing).convert('RGB').crop(plan['crop'])
    big = drawing.resize((drawing.width * 4, drawing.height * 4), Image.LANCZOS)
    if args.what == 'gate':
        for x, y, w, h, tx, ty in MARKS:
            big.paste(big.crop((x, y, x + w, y + h)), (tx, ty))
    size = plan['size']
    colour, solid = paper(big.resize(size, Image.LANCZOS).filter(ImageFilter.UnsharpMask(2, 80, 2)))
    im = bpy.data.images.new(args.what, *size, alpha=True)
    im.alpha_mode = 'CHANNEL_PACKED'
    im.pixels.foreach_set(np.concatenate([colour[::-1] / 255, solid[::-1, :, None]], 2).astype(np.float32).ravel())
    im.pack()
    material = bpy.data.materials.new(args.what)
    material.use_nodes = True
    tree = material.node_tree
    node = tree.nodes.new('ShaderNodeTexImage')
    node.image = im
    tree.links.new(node.outputs['Color'], tree.nodes['Principled BSDF'].inputs['Base Color'])
    tree.links.new(node.outputs['Alpha'], tree.nodes['Principled BSDF'].inputs['Alpha'])
    for name, build in {'gate': gate, 'crane': crane, 'arch': arch}[args.what](plan).items():
        o = mesh(name, build, material)
        o.select_set(True)
        print(name, sum(len(p.vertices) - 2 for p in o.data.polygons))
    target = ROOT / 'public' / 'models' / f"haven{dict(gate='poort', crane='kraan', arch='boog')[args.what]}.glb"
    bpy.ops.export_scene.gltf(filepath=str(target), export_format='GLB', use_selection=True, export_yup=True, export_image_format='WEBP', export_image_quality=84)
    print(target.stat().st_size // 1024, 'kB')


main()
