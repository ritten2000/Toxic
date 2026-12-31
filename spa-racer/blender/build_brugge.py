"""Bruges, built after the owner's drawings: the city gate, the house with the stepped gable, the row of three and the belfry with its halls.

    python blender/build_brugge.py gate drawing
    python blender/build_brugge.py houses drawing-of-the-house drawing-of-the-row
    python blender/build_brugge.py belfry drawing

Writes public/models/bruggepoort.glb, bruggehuizen.glb or bruggebelfort.glb: Y up, the front towards +Z, in metres, standing on y = 0.
A house is the mesh Huis_<n>; Huis_<n>_Lit are its windows with a lamp on. All of them are 6 m wide and 6.5 m deep.
Needs bpy, numpy and Pillow.

All sizes below are read from the drawings, in their own pixels.
"""
import argparse
import math
from pathlib import Path

import bpy
import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parent.parent


class Sheet:
    """The picture that a model wears: parts of drawings side by side."""
    def __init__(self, wide, high):
        self.wide, self.high = wide, high
        self.image = Image.new('RGB', (wide, high), (128, 120, 110))
        self.parts = {}

    def add(self, name, picture, box, at, scale):
        """A part of a drawing; its places keep the numbers they have in the drawing."""
        part = picture.crop(box).resize((round((box[2] - box[0]) * scale), round((box[3] - box[1]) * scale)), Image.LANCZOS)
        assert at[0] + part.width <= self.wide and at[1] + part.height <= self.high, name
        self.image.paste(part.filter(ImageFilter.UnsharpMask(1.6, 90, 2)), at)
        self.parts[name] = (box[0], box[1], at[0], at[1], scale)

    def uv(self, name, x, y):
        x0, y0, u, v, scale = self.parts[name]
        return (u + (x - x0) * scale) / self.wide, 1 - (v + (y - y0) * scale) / self.high


class Build:
    def __init__(self, sheet):
        self.sheet = sheet
        self.corners, self.uv, self.faces = [], [], []

    def face(self, corners, part, picture):
        """Corners in metres, against the clock, and where each is in a part of the sheet."""
        k = len(self.corners)
        self.corners += [tuple(map(float, c)) for c in corners]
        self.uv += [self.sheet.uv(part, u, v) for u, v in picture]
        self.faces.append(tuple(range(k, k + len(corners))))

    def quad(self, corners, part, patch):
        u0, v0, u1, v1 = patch
        self.face(corners, part, [(u0, v1), (u1, v1), (u1, v0), (u0, v0)])

    def box(self, x0, x1, y0, y1, z0, z1, part, patch, front=None):
        """From y0 up to y1; the front may show another patch than the rest."""
        self.quad([(x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)], part, front or patch)
        self.quad([(x1, y0, z0), (x0, y0, z0), (x0, y1, z0), (x1, y1, z0)], part, patch)
        self.quad([(x1, y0, z1), (x1, y0, z0), (x1, y1, z0), (x1, y1, z1)], part, patch)
        self.quad([(x0, y0, z0), (x0, y0, z1), (x0, y1, z1), (x0, y1, z0)], part, patch)
        self.quad([(x0, y1, z1), (x1, y1, z1), (x1, y1, z0), (x0, y1, z0)], part, patch)
        self.quad([(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)], part, patch)

    def turned(self, x, z, rows, n, part, look, turn=0.0, keep=None):
        """Something round about an upright line: rows of (height, radius, down in the picture) from the bottom up."""
        for (y0, r0, v0), (y1, r1, v1) in zip(rows, rows[1:]):
            for k in range(n):
                a, b = (2 * math.pi * (k + d) / n + turn for d in (0, 1))
                if keep and not keep(a, b):
                    continue
                p = [(x + r * math.sin(t), y, z + r * math.cos(t)) for y, r, t in ((y0, r0, a), (y0, r0, b), (y1, r1, b), (y1, r1, a))]
                self.face(p, part, look(r0, r1, v0, v1, a, b))


def patchy(u0, u1):
    """The same strip of the picture on every facet."""
    return lambda r0, r1, v0, v1, a, b: [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]


# ------------------------------------------------------------------------------------------------------------- the gate

METRE, FLOOR, MID = 9.0, 418.0, 165.5
# Half the opening in the drawing, and how much further apart everything beside it stands: a track has to go through.
HALF, WIDEN = 31.0, 20.5
BACK, LEFT, RIGHT = 670.5, 400.5, 939.0


def gate(sheet):
    b = Build(sheet)
    up = lambda y: (FLOOR - y) / METRE
    beside = lambda d: (d * (HALF + WIDEN) / HALF if abs(d) <= HALF else d + math.copysign(WIDEN, d)) / METRE
    above = lambda d: d * (52 + WIDEN) / 52 / METRE
    stone, slate = (540, 345, 615, 378), (580, 225, 600, 249)
    deep = 53 / METRE
    arc = [(HALF * t, 352 - 13 * math.sqrt(max(0, 1 - t * t))) for t in np.linspace(-1, 1, 17)]
    for way, mid in ((1, MID), (-1, BACK)):
        z = way * deep
        def wall(points):
            """Points as (across in the picture from its middle, down, place)."""
            b.face([(way * p, up(y), z) for _, y, p in points], 'gate', [(mid + d, y) for d, y, _ in points])
        for d0, d1 in ((-52, -26), (-26, 0), (0, 26), (26, 52)):
            wall([(d0, 331, above(d0)), (d1, 331, above(d1)), (d1, 281, above(d1)), (d0, 281, above(d0))])
        # The annexe is painted on the front beside the opening: the back has the bare wall.
        for d0, d1 in ((-52, -HALF), (HALF, 52)):
            wall([(d0, 418, beside(d0)), (d1, 418, beside(d1)), (d1, 331, above(52) if d1 == 52 else beside(d1)), (d0, 331, above(-52) if d0 == -52 else beside(d0))])
        for (d0, y0), (d1, y1) in zip(arc, arc[1:]):
            wall([(d0, y0, beside(d0)), (d1, y1, beside(d1)), (d1, 331, beside(d1)), (d0, 331, beside(d0))])
        # A moulding over the whole front.
        b.box(-above(52), above(52), up(332), up(329.5), min(z, z + way * 0.18), max(z, z + way * 0.18), 'gate', (560, 329.5, 700, 332))
    # The passage.
    inside = [(-HALF, 418), *arc, (HALF, 418)]
    for (d0, y0), (d1, y1) in zip(inside, inside[1:]):
        for k in range(3):
            z0, z1 = (deep * (2 * j / 3 - 1) for j in (k, k + 1))
            v = (0, 58) if y0 == 418 or y1 == 418 else (4, 14)
            b.quad([(beside(d0), up(y0), z0), (beside(d0), up(y0), z1), (beside(d1), up(y1), z1), (beside(d1), up(y1), z0)], 'dark', (((0, 38), (38, 76), (76, 38))[k][0], v[0], ((0, 38), (38, 76), (76, 38))[k][1], v[1]))
    # Its roof, between two gables that stick out above it.
    ridge, eaves = up(215), up(283)
    x = above(48)
    for way, mid in ((1, MID), (-1, BACK)):
        b.face([(-way * x, eaves, way * (deep + 0.35)), (way * x, eaves, way * (deep + 0.35)), (way * x, ridge, 0), (-way * x, ridge, 0)], 'gate', [(mid - 46, 281), (mid + 46, 281), (mid + 46, 217), (mid - 46, 217)])
    side = [(61, 283), (61, 275), (57, 274), (5, 208), (-5, 208), (-57, 274), (-61, 275), (-61, 283)]
    for way in (-1, 1):
        x0, x1 = way * above(47.5), way * above(52.5)
        look = [(545 + (z + 61) * 0.62, 343 + (y - 208) * 0.45) for z, y in side]
        for x, turn in ((x1, way), (x0, -way)):
            points = [(x, up(y), z / METRE) for z, y in side]
            b.face(points if turn > 0 else points[::-1], 'gate', look if turn > 0 else look[::-1])
        for (z0, y0), (z1, y1) in zip(side, side[1:]):
            corners = [(x0, up(y0), z0 / METRE), (x1, up(y0), z0 / METRE), (x1, up(y1), z1 / METRE), (x0, up(y1), z1 / METRE)]
            b.quad(corners if way > 0 else corners[::-1], 'gate', (619, 215, 623, 270))
    # The bell.
    b.box(-above(7), above(7), up(226), up(214), -1, 1, 'gate', (662, 216, 678, 225))
    for px in (-1, 1):
        for pz in (-1, 1):
            b.box(px * 0.74 - 0.11, px * 0.74 + 0.11, up(214), up(191), pz * 0.74 - 0.11, pz * 0.74 + 0.11, 'gate', (663, 196, 664.5, 212))
    for px, pz in ((0, 1), (0, -1), (1, 0), (-1, 0)):
        wx, wz = (0.85, 0.09) if pz else (0.09, 0.85)
        b.box(px * 0.74 - wx, px * 0.74 + wx, up(195), up(191), pz * 0.74 - wz, pz * 0.74 + wz, 'gate', (663, 196, 664.5, 212))
    b.turned(0, 0, [(up(191.5), 1.65, 191), (up(188), 1.1, 188), (up(180), 0.68, 180), (up(170), 0.36, 170), (up(161), 0.05, 162)], 4, 'gate', lambda r0, r1, v0, v1, a, c: [(BACK - r0 * 6, v0), (BACK + r0 * 6, v0), (BACK + r1 * 6, v1), (BACK - r1 * 6, v1)], math.pi / 4)
    b.turned(0, 0, [(up(203), 0.42, 202), (up(201), 0.34, 201), (up(196.5), 0.22, 197), (up(195), 0.03, 196)], 8, 'gate', patchy(668.5, 672))
    b.turned(0, 0, [(up(162), 0.05, 157), (up(154), 0.04, 156)], 4, 'gate', patchy(670.3, 670.9))
    b.turned(0.1, 0, [(up(154), 0.05, 153), (up(153.4), 0.62, 153), (up(153), 0.62, 152.5), (up(153), 0.38, 152.5), (up(150), 0.34, 150.5), (up(149), 0.05, 150)], 10, 'gate', patchy(667.5, 672.5))

    # The two towers. Where they stick into the house nothing is built.
    r = 61 / METRE
    for way in (-1, 1):
        cx = way * (82.5 + WIDEN) / METRE
        outside = lambda a, c: way * (math.sin(a) + math.sin(c)) / 2 > -0.56
        def look(r0, r1, v0, v1, a, c):
            m = (a + c) / 2
            if abs(math.sin(m)) > 0.72:
                # Seen from aside. The annexe is painted on the right-hand picture: there the left one serves too.
                return [(LEFT + 60 * math.cos(t) * (-1 if way > 0 else 1), v) for t, v in ((a, v0), (c, v0), (c, v1), (a, v1))]
            front = math.cos(m) > 0
            at = 82.5 * way * (1 if front else -1)
            # The front of the right tower is behind the annexe in the drawing: the back shows how it goes on.
            middle, part = (MID, at) if front and way < 0 else (BACK, at if front else at)
            return [(middle + part + 60.5 * math.sin(t) * (1 if front else -1), v) for t, v in ((a, v0), (c, v0), (c, v1), (a, v1))]
        b.turned(cx, 0, [(up(418), r, 416), (up(376), r, 376), (up(333), r, 333.5), (up(332.5), r + 0.16, 332), (up(330), r + 0.16, 330.5), (up(329.5), r, 329), (up(312), r, 313.5)], 32, 'gate', look, 0, outside)
        roof = lambda r0, r1, v0, v1, a, c: [(588 - r0 * 3.7, v0), (588 + r0 * 3.7, v0), (588 + r1 * 3.7, v1), (588 - r1 * 3.7, v1)]
        rows = [(312.5, 63, 310.5), (311, 62, 310), (304, 55.5, 304), (296, 49, 296), (285, 41, 285), (268, 32, 269), (267.5, 30, 266), (252, 30, 254), (251.5, 35, 250), (230, 18.5, 230), (207, 1.2, 211)]
        b.turned(cx, 0, [(up(y), q / METRE, v) for y, q, v in rows], 8, 'gate', roof, math.pi / 8)
        b.turned(cx, 0, [(up(208), 0.14, 206), (up(203), 0.06, 205), (up(202.5), 0.24, 202), (up(200), 0.24, 200), (up(199.5), 0.06, 199), (up(187), 0.01, 197)], 6, 'gate', patchy(587.5, 589.5))
        # Dormers, on the slanting sides away from the house.
        for quarter in (1, 3):
            a = way * quarter * math.pi / 4
            out, across = np.array([math.sin(a), 0, math.cos(a)]), np.array([math.cos(a), 0, -math.sin(a)])
            at = lambda s, y, far: np.array([cx, up(y), 0]) + out * far / METRE + across * s / METRE
            b.quad([at(-6, 306, 58), at(6, 306, 58), at(6, 285, 58), at(-6, 285, 58)], 'gate', (546, 285, 557, 306))
            b.face([at(-7.5, 285, 59), at(7.5, 285, 59), at(0, 273, 59)], 'gate', [(544, 284), (558, 284), (551, 274)])
            for s in (-1, 1):
                wall = [at(6 * s, 306, 58), at(6 * s, 306, 40), at(6 * s, 285, 34), at(6 * s, 285, 58)]
                b.quad(wall if s > 0 else wall[::-1], 'gate', stone if s > 0 else (615, 345, 540, 378))
                lid = [at(8 * s, 286, 60), at(8 * s, 286, 34), at(0, 272.5, 26), at(0, 272.5, 60)]
                b.quad(lid if s > 0 else lid[::-1], 'gate', slate)

    # The annexe with its chimney, at the right of the front.
    place = lambda x: beside(x - MID)
    x0, x1, zf, zb = place(204), place(271), 80 / METRE, 0.0
    top = place(233)
    front = [(204, 418), (271, 418), (271, 367), (240, 332), (227, 332), (204, 367)]
    b.face([(place(x), up(y), zf) for x, y in front], 'gate', front)
    b.quad([(x1, 0, zf), (x1, 0, zb), (x1, up(367), zb), (x1, up(367), zf)], 'gate', (862, 368, 938, 417))
    b.quad([(x0, 0, zb), (x0, 0, zf), (x0, up(367), zf), (x0, up(367), zb)], 'gate', stone)
    b.quad([(x1 + 0.3, up(369), zf - 0.4), (x1 + 0.3, up(369), zb), (top, up(330), zb), (top, up(330), zf - 0.4)], 'gate', (864, 332, 934, 366))
    b.quad([(x0 - 0.3, up(369), zb), (x0 - 0.3, up(369), zf - 0.4), (top, up(330), zf - 0.4), (top, up(330), zb)], 'gate', (864, 332, 934, 366))
    for s, lo in ((1, 271), (-1, 204)):
        near, far = (place(lo), up(367)), (place(240 if s > 0 else 227), up(332))
        for z0, z1, y in ((zf - 0.45, zf, 0.3),):
            rim = [(near[0], near[1] + y, z1), (near[0], near[1] + y, z0), (far[0], far[1] + y, z0), (far[0], far[1] + y, z1)]
            b.quad(rim if s > 0 else rim[::-1], 'gate', (619, 215, 623, 270))
            lip = [(near[0], near[1], z1), (near[0], near[1] + y, z1), (far[0], far[1] + y, z1), (far[0], far[1], z1)]
            b.quad(lip[::-1] if s > 0 else lip, 'gate', (619, 215, 623, 270))
    b.box(place(226.5), place(238), up(340), up(288), zf - 1.5, zf, 'gate', (227.5, 292, 237, 338))
    return {'Poort': b}


# ----------------------------------------------------------------------------------------------------------- the houses

DEEP = 6.5


def relief(b, lit, part, mid, sx, sy, floor, z, thick, blocks, patch):
    """A front with depth. Blocks of (x0, y0, x1, y1, how far it sticks out, whether a lamp is on); a later one lies over an earlier one."""
    xs, ys = sorted({v for q in blocks for v in (q[0], q[2])}), sorted({v for q in blocks for v in (q[1], q[3])})
    n, m = len(xs) - 1, len(ys) - 1
    cell = [[None] * n for _ in range(m)]
    for x0, y0, x1, y1, out, lamp in blocks:
        for j in range(ys.index(y0), ys.index(y1)):
            for i in range(xs.index(x0), xs.index(x1)):
                cell[j][i] = (out, lamp)
    px, py = lambda x: (x - mid) / sx, lambda y: (floor - y) / sy
    get = lambda i, j: cell[j][i] if 0 <= i < n and 0 <= j < m else None
    done = [[False] * n for _ in range(m)]
    for j in range(m):
        for i in range(n):
            c = cell[j][i]
            if c is None or done[j][i]:
                continue
            i1 = i
            while i1 + 1 < n and cell[j][i1 + 1] == c and not done[j][i1 + 1]:
                i1 += 1
            j1 = j
            while j1 + 1 < m and all(cell[j1 + 1][k] == c and not done[j1 + 1][k] for k in range(i, i1 + 1)):
                j1 += 1
            for q in range(j, j1 + 1):
                for k in range(i, i1 + 1):
                    done[q][k] = True
            x0, x1, y0, y1 = xs[i], xs[i1 + 1], ys[j], ys[j1 + 1]
            (lit if c[1] else b).quad([(px(x0), py(y1), z + c[0]), (px(x1), py(y1), z + c[0]), (px(x1), py(y0), z + c[0]), (px(x0), py(y0), z + c[0])], part, (x0, y0, x1, y1))
    # Where two neighbours lie at a different depth, the edge between them.
    def edge(high, low, flat, view):
        far = z + low[0] if low else z - thick
        near = z + high[0]
        if near - far < 1e-4:
            return
        b.quad(flat(near, far), part if low else patch[0], view if low else patch[1])
    # Along one line, everything between the same two depths is one edge.
    for d, e in ((1, 0), (-1, 0), (0, -1), (0, 1)):
        for line in range(n if d else m):
            run = None
            for k in range((m if d else n) + 1):
                i, j = (line, k) if d else (k, line)
                c, other = get(i, j), get(i + d, j + e)
                pair = (c[0], other and other[0]) if c and (other is None or other[0] < c[0]) else None
                if run and pair != run[0]:
                    (_, k0, a, o), run = run, None
                    x0, x1, y0, y1 = (xs[line], xs[line + 1], ys[k0], ys[k]) if d else (xs[k0], xs[k], ys[line], ys[line + 1])
                    X0, X1, Y0, Y1 = px(x0), px(x1), py(y0), py(y1)
                    if d > 0:
                        edge(a, o, lambda f, g: [(X1, Y1, f), (X1, Y1, g), (X1, Y0, g), (X1, Y0, f)], (x1 - 1, y0, x1 - 0.2, y1))
                    elif d < 0:
                        edge(a, o, lambda f, g: [(X0, Y1, g), (X0, Y1, f), (X0, Y0, f), (X0, Y0, g)], (x0 + 0.2, y0, x0 + 1, y1))
                    elif e < 0:
                        edge(a, o, lambda f, g: [(X0, Y0, f), (X1, Y0, f), (X1, Y0, g), (X0, Y0, g)], (x0, y0 + 0.2, x1, y0 + 1))
                    else:
                        edge(a, o, lambda f, g: [(X0, Y1, g), (X1, Y1, g), (X1, Y1, f), (X0, Y1, f)], (x0, y1 - 1, x1, y1 - 0.2))
                if pair and not run:
                    run = (pair, k, c, other)


def shell(b, half, eaves, ridge, front, back, wall, tiles):
    """Two walls and two slopes of tiles between the fronts."""
    part, patch = wall
    for s in (-1, 1):
        x = s * half
        corners = [(x, 0, front), (x, 0, back), (x, eaves, back), (x, eaves, front)]
        b.quad(corners if s > 0 else corners[::-1], part, patch if s > 0 else (patch[2], patch[1], patch[0], patch[3]))
        slope = [(x * 1.05, eaves - 0.12, front), (x * 1.05, eaves - 0.12, back), (0, ridge, back), (0, ridge, front)]
        b.quad(slope if s > 0 else slope[::-1], *tiles)
        # The gutter.
        a, c = sorted((x * 1.03, x * 1.1))
        b.box(a, c, eaves - 0.24, eaves - 0.1, back, front - 0.1, 'house', (340, 288.6, 440, 291))


def hat(b, x, y, z, r, part, at):
    u, v0, v1 = at
    b.turned(x, z, [(y, r * 0.6, v1), (y + r * 0.02, r, v1 - 1), (y + r * 0.12, r, v1 - 1.5), (y + r * 0.13, r * 0.62, v1 - 2.5), (y + r * 0.7, r * 0.58, v0 + 3), (y + r * 0.92, r * 0.36, v0 + 1.5), (y + r * 0.96, 0.01, v0 + 1)], 10, part, lambda r0, r1, a0, a1, a, c: [(u - 3, a0), (u + 3, a0), (u + 3, a1), (u - 3, a1)])


def stairs(steps, mid, rise=2.5, out=1.7, far=0.09):
    """Outline of a stepped gable: (left, top, right), from the lowest step up, with a stone on every step."""
    blocks = []
    for k, (x0, y, x1) in enumerate(steps):
        low = steps[k - 1][1] if k else None
        blocks.append((x0, y, x1, low if low else y, 0.0, False))
    caps = [(x0 - out, y - rise, x1 + out, y, far, False) for x0, y, x1 in steps]
    return blocks, caps


def panes(x0, x1, y0, y1, post=None, bar=None, deep=-0.13, lamp=False):
    """The glass of a window, left out where its stone cross is."""
    across = [(x0, x1)] if post is None else [(x0, post[0]), (post[1], x1)]
    down = [(y0, y1)] if bar is None else [(y0, bar[0]), (bar[1], y1)]
    return [(a, c, b, d, deep, lamp) for a, b in across for c, d in down]


def big(sheet, front, wall):
    """The house of the first drawing, 31.3 pixels to the metre."""
    b, lit = Build(sheet), Build(sheet)
    s, mid, floor = 31.3, 144.5, 498.0
    up = lambda y: (floor - y) / s
    z = DEEP / 2
    steps = [(48.5, 259, 241.5), (57, 237, 231.5), (72.5, 216, 216.5), (86.5, 194.5, 203), (99, 172.5, 190.5), (112, 150.5, 177.5), (124.5, 129, 165), (137, 109, 152)]
    walls, caps = stairs(steps, mid)
    blocks = [(51, 298, 240, 498, 0.0, False), (48.5, 259, 241.5, 298, 0.06, False), *walls[1:], *caps, (47.5, 277.5, 242.5, 280.5, 0.14, False), (50, 373, 241, 376, 0.1, False)]
    for k, m in enumerate((90, 144.5, 199.5)):
        blocks += [(m - 15.5, 291, m + 15.5, 309, -0.06, False), *panes(m - 17, m + 17, 313, 369, (m - 2.2, m + 2.2), (331.5, 335), lamp=k == 0), *panes(m - 17, m + 17, 407, 425.5, (m - 2, m + 2), lamp=k != 0), (m - 21, 369.5, m + 21, 372.5, 0.1, False)]
        if k != 1:
            blocks += [(m - 17, 430, m + 17, 467, -0.22, True), (m - 34, 428.5, m - 18.5, 469, 0.05, False), (m + 18.5, 428.5, m + 34, 469, 0.05, False), (m - 21, 469, m + 21, 472.5, 0.12, False), (m - 9, 489.5, m + 10, 498, -0.1, False)]
    blocks += [(130, 220, 160, 237, -0.06, False), *panes(128, 161, 241, 274, (142, 146.5)), (131.5, 176, 157.5, 203, 0.05, False), (128, 431, 161, 490, -0.2, False), (120, 492, 170, 495, 0.3, False), (117, 495, 173, 498, 0.5, False)]
    relief(b, lit, front, mid, s, s, floor, z, 0.42, blocks, wall)
    # What one sees of the steps from behind.
    b.face([((x - mid) / s, up(y), z - 0.42) for x, y in [(240, 298), (51, 298), (48.5, 259), (57, 259), (57, 237), (72.5, 237), (72.5, 216), (86.5, 216), (86.5, 194.5), (99, 194.5), (99, 172.5), (112, 172.5), (112, 150.5), (124.5, 150.5), (124.5, 129), (137, 129), (137, 109), (152, 109), (152, 129), (165, 129), (165, 150.5), (177.5, 150.5), (177.5, 172.5), (190.5, 172.5), (190.5, 194.5), (203, 194.5), (203, 216), (216.5, 216), (216.5, 237), (231.5, 237), (231.5, 259), (241.5, 259)]][::1], wall[0], [(wall[1][0], wall[1][1])] * 32)
    half, eaves, ridge = 94.5 / s, up(290), up(150)
    shell(b, half, eaves, ridge, z - 0.3, -z, wall, ('house', (334, 152, 460, 286)))
    # The back, with its own windows.
    shape = [(545, 498), (732, 498), (735, 272), (724, 270), (646, 148), (646, 128), (631, 128), (631, 148), (553, 270), (542, 272)]
    b.face([(-(x - 638.5) / s, up(y), -z) for x, y in shape], 'house' if wall[0] == 'house' else wall[0], shape if wall[0] == 'house' else [(wall[1][0] + (x - 542) * (wall[1][2] - wall[1][0]) / 193, wall[1][1] + (y - 128) * (wall[1][3] - wall[1][1]) / 370) for x, y in shape])
    # Dormers and a chimney.
    for side in (-1, 1):
        x = side * 74 / s
        for z0, turn in ((0.2, side),):
            f = [(x, up(270), z0 + 0.5), (x, up(270), z0 - 0.5), (x, up(236), z0 - 0.5), (x, up(236), z0 + 0.5)]
            b.quad(f if side > 0 else f[::-1], 'house', (379, 239, 411, 270))
            t = [(x, up(236), z0 + 0.62), (x, up(236), z0 - 0.62), (x, up(206), z0)]
            b.face(t if side > 0 else t[::-1], 'house', [(376, 237), (413, 237), (395, 209)] if side > 0 else [(395, 209), (413, 237), (376, 237)])
            for w in (-1, 1):
                c = [(x, up(270), z0 + w * 0.5), (side * 0.6, up(236), z0 + w * 0.5), (x, up(236), z0 + w * 0.5)]
                b.face(c if w * side < 0 else c[::-1], 'house', [(379, 262), (381, 262), (380, 245)])
                l = [(x + side * 0.12, up(237), z0 + w * 0.68), (side * 0.9, up(237), z0 + w * 0.68), (side * 0.6, up(204), z0), (x + side * 0.12, up(204), z0)]
                b.quad(l if w * side < 0 else l[::-1], 'house', (432, 200, 458, 232))
    b.box(-2.7, -2.1, up(262), up(178), -1.6, -1.0, 'house', (457, 128, 473, 158))
    b.box(-2.76, -2.04, up(178), up(174), -1.66, -0.94, 'house', (456, 123, 474, 127))
    hat(b, 0, up(108.5), z - 0.2, 0.32, 'house', (144.5, 97, 107))
    # The lantern above the door, and two flags for whoever wins.
    b.box(-0.02, 0.02, up(381.5), up(380), z, z + 0.62, 'house', (116, 390, 117.5, 396))
    lit.turned(0, z + 0.6, [(up(400), 0.09, 399), (up(390.5), 0.15, 391)], 6, 'house', patchy(142.5, 146))
    b.turned(0, z + 0.6, [(up(390.5), 0.19, 390), (up(385), 0.07, 385), (up(381), 0.02, 383)], 6, 'house', patchy(141, 148))
    for side in (-1, 1):
        x = side * 91 / s
        b.quad([(x + side * 0.012, up(415), z), (x + side * 0.012, up(388), z + 0.92), (x + side * 0.012, up(387), z + 0.92), (x + side * 0.012, up(414), z)], 'house', (116, 390, 117.5, 396))
        for w in (-1, 1):
            cloth = [(x, up(421), z + 0.78), (x + side * 0.1, up(414), z + 1.12), (x, up(390), z + 0.88), (x, up(405), z + 0.42)]
            b.quad(cloth[::w], 'house', (50.5, 403, 56, 420))
    return b, lit


ROW = {
    'A': dict(mid=79.5, half=45.5, top=[(34, 263, 125), (41, 252, 118), (48, 241, 111.5), (54.5, 231, 105), (61, 220, 98), (68.5, 209.5, 91), (75, 199.5, 85)], hat=(80, 193, 199.5), blocks=[
        *panes(49.5, 71, 289, 322, lamp=True), *panes(88, 110.5, 289, 322), *panes(49.5, 71, 345, 380, lamp=True), (88.5, 345, 110, 355, -0.12, False), (88.5, 360, 110, 399.5, -0.2, False), *panes(72.5, 86.5, 246, 265), (48, 381, 74, 384, 0.1, False), (70, 265.5, 90, 268, 0.1, False)]),
    'B': dict(mid=169.3, half=44.5, top=[(125, 251.5, 213.5), (132.5, 241, 206), (139, 230, 199.5), (145, 219, 193), (152, 208, 186.5), (158.5, 196.5, 179.5), (165, 185, 173.5)], hat=None, blocks=[
        *panes(139.5, 161, 289, 322, (148.5, 151.5), (299, 302)), *panes(177, 199, 289, 322, (186, 189), (299, 302), lamp=True), *panes(160, 178, 244, 264.5, (167.5, 170.5)), (155, 266, 183, 269, 0.1, False),
        (131, 336, 209, 399, 0.12, False), (129.5, 333, 211, 336, 0.34, False), (136.5, 346, 180.5, 384, 0.0, True), (185, 346, 202, 399, 0.0, True)]),
    'C': dict(mid=257.6, half=44, top=[(213.5, 263, 301.7), (221, 252, 294.5), (226.5, 241.5, 289), (233.5, 231, 282), (240, 220, 275.5), (246.5, 209.5, 268.5), (253, 198.5, 262)], hat=(257, 191.5, 198), blocks=[
        *panes(227.5, 250, 289, 322, (237, 240.5), (299, 302), lamp=True), *panes(265.5, 288, 289, 322, (275, 278), (299, 302)), *panes(227.5, 250, 345, 356, (237, 240.5)), (229, 359.5, 249, 398, -0.2, False),
        *panes(265.5, 288, 345, 381, (275, 278), (356, 359), lamp=True), (255, 359, 264.5, 382, 0.05, False), (289, 359, 299, 382, 0.05, False), (250.5, 248, 265, 265.5, -0.12, False), (249, 266, 267, 268.5, 0.1, False)]),
}
# The same houses seen from their garden: plain gables, that do for a front as well.
YARD = {
    'A': dict(mid=578, half=45.5, peak=(572.5, 583), top=200.5, blocks=[*panes(547.5, 569, 289, 321), *panes(586.5, 608, 289, 321, lamp=True), *panes(547.5, 569, 345, 380, lamp=True), (588.5, 345, 608, 396, -0.2, False)], loft=(570, 245, 584, 265)),
    'B': dict(mid=668.3, half=44, peak=(663, 673), top=203, blocks=[*panes(637, 659, 289, 321, lamp=True), *panes(676, 698, 289, 321), *panes(637, 659, 345, 380), (678.5, 345, 698, 396, -0.2, False)], loft=(660, 245, 674.5, 265)),
    'C': dict(mid=757.5, half=43.5, peak=(752, 761), top=201.5, blocks=[*panes(725.5, 748, 289, 321, (734.5, 738), (299, 302)), *panes(764, 786, 289, 321, (773.5, 776.5), (299, 302), lamp=True), *panes(725.5, 748, 345, 356, (734.5, 738)), (726.5, 359, 746, 397, -0.2, False), *panes(764, 786, 345, 381, (773.5, 776.5), (356, 359), lamp=True)], loft=(749, 246, 763.5, 265)),
}


def small(sheet, front, name, wall, yard=False):
    """A house of the row; the drawing is stretched a little to fill the width of a plot."""
    b, lit = Build(sheet), Build(sheet)
    o = (YARD if yard else ROW)[name]
    mid, half, floor = o['mid'], o['half'], 401.0
    sx, sy = half / 3.0, 17.2
    up, z = lambda y: (floor - y) / sy, DEEP / 2
    if yard:
        x0, x1 = mid - half, mid + half
        relief(b, lit, front, mid, sx, sy, floor, z, 0.3, [(x0, 268, x1, 401, 0.0, False), *o['blocks']], wall)
        shape = [(x0, 268), (x1, 268), (x1, 263), (x1 - 7, 262), (o['peak'][1], 211), (o['peak'][1], o['top']), (o['peak'][0], o['top']), (o['peak'][0], 211), (x0 + 7, 262), (x0, 263)]
        b.face([((x - mid) / sx, up(y), z) for x, y in shape], front, shape)
        b.face([((x - mid) / sx, up(y), z - 0.3) for x, y in shape[::-1]], wall[0], [(wall[1][0], wall[1][1])] * len(shape))
        # The stones along its edge.
        rim = shape[2:] + shape[:1]
        for (ax, ay), (cx, cy) in zip(rim, rim[1:]):
            b.quad([((ax - mid) / sx, up(ay), z + 0.05), ((ax - mid) / sx, up(ay), z - 0.32), ((cx - mid) / sx, up(cy), z - 0.32), ((cx - mid) / sx, up(cy), z + 0.05)], 'house', (90, 374, 130, 376))
        top = up(o['top'])
    else:
        walls, caps = stairs(o['top'], mid, 2.2, 1.3, 0.08)
        low = o['top'][0]
        relief(b, lit, front, mid, sx, sy, floor, z, 0.4, [(low[0], low[1], low[2], 401, 0.0, False), *walls[1:], *caps, (low[0], 324, low[2], 326.5, 0.09, False), *o['blocks']], wall)
        ring = []
        for k, (x0, y, x1) in enumerate(o['top']):
            ring += [(x0, o['top'][k - 1][1] if k else 300), (x0, y)]
        right = []
        for k, (x0, y, x1) in enumerate(o['top']):
            right += [(x1, o['top'][k - 1][1] if k else 300), (x1, y)]
        outline = ring + right[::-1]
        b.face([((x - mid) / sx, up(y), z - 0.4) for x, y in outline], wall[0], [(wall[1][0], wall[1][1])] * len(outline))
        top = up(o['top'][-1][1])
        if o['hat']:
            hat(b, 0, top + 0.1, z - 0.2, 0.42, 'house', (144.5, 97, 107))
        else:
            b.turned(0, z - 0.2, [(top + 0.1, 0.2, 182), (top + 0.25, 0.1, 181), (top + 0.45, 0.1, 179), (top + 0.55, 0.17, 178), (top + 0.8, 0.16, 176), (top + 1.2, 0.01, 173)], 8, 'row', patchy(168, 171))
    eaves, ridge = up(277), up(216 if name != 'B' else 207)
    shell(b, 3.0, eaves, ridge, z - 0.25, -z, wall, ('row', (364, 222, 396, 275)))
    w = wall[1]
    b.face([(3.0, 0, -z), (-3.0, 0, -z), (-3.0, eaves, -z), (0, ridge + 0.4, -z), (3.0, eaves, -z)], wall[0], [(w[0], w[3]), (w[2], w[3]), (w[2], w[1] + 12), ((w[0] + w[2]) / 2, w[1]), (w[0], w[1] + 12)])
    b.box(1.5, 2.2, eaves, ridge + 1.1, -0.9, -0.2, 'row', (402, 222, 416, 262))
    b.box(1.72, 1.98, ridge + 1.1, ridge + 1.7, -0.68, -0.42, 'row', (411, 189, 414, 196))
    return b, lit


def recolour(picture, brick, wood, calm=1.0):
    """Other bricks and other paint on the same drawing."""
    a = np.asarray(picture.convert('RGB')).astype(float)
    light = a @ (0.3, 0.59, 0.11)
    high, low = a.max(2), a.min(2)
    sat = (high - low) / np.maximum(high, 1)
    r, g, bl = a[..., 0], a[..., 1], a[..., 2]
    is_brick = np.clip((sat - 0.2) / 0.14, 0, 1) * (r > g) * (g > bl * 0.98) * np.clip((light - 48) / 30, 0, 1)
    is_wood = np.clip((sat - 0.16) / 0.12, 0, 1) * (g > r * 1.08)
    out = a.copy()
    for mask, colour, mean in ((is_brick, brick, (light * is_brick).sum() / max(1, is_brick.sum())), (is_wood, wood, 66)):
        soft = calm if mask is is_brick else 1.0
        if colour is None or mask.sum() < 50:
            continue
        new = np.array(colour, float) * (1 + (light[..., None] / mean - 1) * soft)
        out = out * (1 - mask[..., None]) + new * mask[..., None]
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8))


def houses(drawing, row):
    sheet = Sheet(2048, 2048)
    front, wall = (44, 92, 246, 500), (326, 302, 456, 386)
    sheet.add('house', drawing, (40, 92, 770, 500), (0, 0), 2)
    sheet.add('row', row, (30, 170, 506, 404), (0, 820), 2)
    sheet.add('yard', row, (528, 186, 804, 404), (956, 820), 2)
    looks = [((158, 138, 98), (50, 64, 86), 1.0), ((204, 196, 180), (104, 48, 42), 0.45), ((112, 70, 62), (62, 56, 48), 1.0)]
    for k, (brick, wood, calm) in enumerate(looks):
        other = recolour(drawing, brick, wood, calm)
        at = [(1476, 0), (0, 1292), (414, 1292)][k]
        sheet.add(f'house{k}', other, front, at, 2 if k == 0 else 1.8)
        sheet.add(f'wall{k}', other, wall, (1552, 820 + 172 * k), 2)
    # The row once more in other colours: a white one, a red one and one of ochre.
    again = row.copy()
    for x0, x1, brick, wood, calm in ((30, 125, (204, 196, 180), (50, 64, 86), 0.45), (125, 214, (148, 96, 78), None, 1.0), (214, 306, (164, 142, 102), None, 1.0)):
        again.paste(recolour(row.crop((x0, 170, x1, 404)), brick, wood, calm), (x0, 170))
    again.paste(row.crop((130, 332, 211, 400)), (130, 332))
    sheet.add('again', again, (30, 170, 306, 404), (800, 1340), 2)
    red, yellow, white, dark = ('house', wall), ('wall0', wall), ('wall1', wall), ('wall2', wall)
    kinds = [big(sheet, 'house', red), big(sheet, 'house0', yellow), big(sheet, 'house1', white), big(sheet, 'house2', dark)]
    kinds += [small(sheet, 'row', n, w) for n, w in (('A', red), ('B', yellow), ('C', dark))]
    kinds += [small(sheet, 'again', n, w) for n, w in (('A', white), ('B', red), ('C', yellow))]
    kinds += [small(sheet, 'yard', n, w, True) for n, w in (('A', red), ('B', yellow), ('C', dark))]
    return sheet, {f'Huis_{k}{end}': b for k, pair in enumerate(kinds) for end, b in zip(('', '_Lit'), pair)}


# ----------------------------------------------------------------------------------------------------------- the belfry

BARE = 0.002


def belfry(sheet, drawing):
    """The tower, for a road that winds round it, and the halls apart, to stand beside it. The hat stays at home."""
    picture = drawing.copy()
    # Through the gateway one sees the dark of the passage, not the paper.
    px = picture.load()
    for mid in (143.6, 644):
        for y in range(494, 520):
            half = 10 if y > 503 else 10 * math.sqrt(max(0, 1 - ((503 - y) / 9.5) ** 2))
            for x in range(math.ceil(mid - half), math.floor(mid + half) + 1):
                if min(px[x, y]) > 120 or px[x, y][2] > px[x, y][0]:
                    px[x, y] = (30 - (520 - y) // 3, 25 - (520 - y) // 3, 20 - (520 - y) // 4)
    # The other sides of the tower stand free, where the drawing has the halls: brick there as well.
    plain = picture.copy()
    brick = picture.crop((107, 446, 131, 471))
    for y in range(437, 520, 25):
        for k, x in enumerate(range(104, 184, 24)):
            plain.paste(brick.transpose(Image.FLIP_LEFT_RIGHT) if k % 2 else brick, (x, y))
    sheet.add('front', picture, (26, 44, 262, 520), (0, 0), 4)
    sheet.add('left', picture, (296, 384, 482, 520), (944, 0), 4)
    sheet.add('right', picture, (808, 384, 994, 520), (944, 544), 4)
    sheet.add('back', picture, (526, 384, 762, 520), (944, 1088), 4)
    sheet.add('plain', plain, (104, 380, 184, 520), (1688, 0), 4)
    tower, halls = Build(sheet), Build(sheet)

    # ---- The tower: 37.6 pixels from its middle to a side are 6.2 metres.
    s, mid, floor = 37.6 / 6.2, 143.2, 518
    up = lambda y: (floor - y) / s
    clay, pale = (112, 446, 130, 470), (131, 205, 152, 238)

    def turn(source, k, at=(0, 0), into=None):
        """Adds what was made for the front to another side, a quarter turn at a time."""
        c, n = ((1, 0), (0, 1), (-1, 0), (0, -1))[k]
        base = len(into.corners)
        into.corners += [(x * c + z * n + at[0], y, z * c - x * n + at[1]) for x, y, z in source.corners]
        into.uv += source.uv
        into.faces += [tuple(i + base for i in f) for f in source.faces]

    def side(blocks, part, z, thick, k, into=tower, scale=s, middle=mid, patch=('front', clay), at=(0, 0)):
        own = Build(sheet)
        # Two walls that meet would lie in each other's edge: those aside stand a finger further out.
        relief(own, own, part, middle, scale * (1.004 if k % 2 else 1), scale, floor, z + 0.015 * (k % 2), thick, blocks, patch)
        turn(own, k, at, into)

    for k in range(4):
        part = 'front' if k == 0 else 'plain'
        low = [(105.6, 380, 180.8, 518, 0.0, False), (105.6, 398, 180.8, 399.5, 0.12, False), (105.6, 411.5, 180.8, 413, 0.12, False), (138, 400, 149, 410, -0.25, False), (136, 409.5, 151, 413, 0.45, False), (135, 421, 152, 432, -0.45, False), (120, 422, 127, 436, -0.3, False), (160, 422, 167, 436, -0.3, False), (130.5, 432.5, 156, 436.5, 0.5, False)]
        if k == 0:
            low += [(138.5, 448, 148.5, 471, 0.4, False), (133, 473, 154.5, 489, 0.3, False), (134, 494, 153, 518, -1.6, False), (105.6, 485, 131, 486.2, 0.1, False), (156, 485, 180.8, 486.2, 0.1, False)]
        side(low, part, 6.2, 0.3, k)
        # The gallery on its corbels.
        arches = [(118 + j * 11, 355, 127 + j * 11, 368, -0.45, False) for j in range(5)]
        side([(104.4, 351, 182, 377.5, 0.0, False), *arches], 'front', 6.75, 0.9, k)
        side([(118.5 + j * 9, 377, 123.5 + j * 9, 384.5, 0.0, False) for j in range(6)], 'front', 6.62, 0.6, k)
        side([(116 + j * 9, 346, 121 + j * 9, 351, 0.0, False) for j in range(7)], 'front', 6.75, 0.35, k)
        # The upper shaft.
        z2 = 32 / s
        shaft = [(111.2, 256, 175.2, 356, 0.0, False), (111.2, 304.5, 175.2, 306, 0.12, False), (111.2, 273, 129, 274.2, 0.1, False), (157.5, 273, 175.2, 274.2, 0.1, False)]
        shaft += [(x, 271, x + 4.4, 301, -0.5, False) for x in (131.3, 137.2, 146, 151.6)]
        if k % 2 == 0:
            shaft += [(133, 311, 154, 337, 0.18, False), (136, 318, 150.5, 334, 0.3, False)]
        side(shaft, 'front', z2, 0.3, k)
        z3 = 34 / s
        side([(118, 240, 168, 256, 0.0, False), *((121.5 + j * 5.8, 243, 124.8 + j * 5.8, 253, -0.35, False) for j in range(8))], 'front', z3, 0.7, k, patch=('front', pale))
    # What closes the storeys.
    tower.box(-6.7, 6.7, up(377.5) - 0.25, up(377.5), -6.7, 6.7, 'front', clay)
    tower.box(-6.2, 6.2, up(351) - 0.2, up(351), -6.2, 6.2, 'front', clay)
    tower.box(-z3, z3, up(256) - 0.2, up(256), -z3, z3, 'front', pale)
    tower.box(-z3 + 0.4, z3 - 0.4, up(243) - 0.2, up(243), -z3 + 0.4, z3 - 0.4, 'front', pale)
    brown = patchy(105, 112.5)
    for a in (-1, 1):
        for b in (-1, 1):
            x, z = a * 6.45, b * 6.45
            tower.turned(x, z, [(up(387), 0.35, 384), (up(378), 0.86, 378), (up(353), 0.86, 353), (up(352), 1.0, 352), (up(334), 1.0, 336), (up(334), 0.7, 335), (up(338), 0.7, 336)], 8, 'front', brown, math.pi / 8)
            for j in range(4):
                t = j * math.pi / 2
                tower.box(x + math.sin(t) * 0.8 - 0.2, x + math.sin(t) * 0.8 + 0.2, up(334), up(330.5), z + math.cos(t) * 0.8 - 0.2, z + math.cos(t) * 0.8 + 0.2, 'front', (105.5, 340, 108, 343))
            tower.turned(x, z, [(up(338), 0.06, 330), (up(312), 0.04, 315)], 5, 'front', patchy(103.4, 103.9))
            x, z = a * (z3 - 0.1), b * (z3 - 0.1)
            tower.turned(x, z, [(up(275), 0.4, 271), (up(270), 0.98, 269), (up(241), 0.98, 242), (up(240), 1.1, 241), (up(238), 1.1, 239), (up(237), 0.9, 236), (up(218), 0.9, 219)], 8, 'front', patchy(110, 119), math.pi / 8)
            tower.turned(x, z, [(up(218), 1.05, 216), (up(214), 0.8, 213), (up(198), 0.42, 198), (up(184), 0.12, 186), (up(183), 0.34, 184.5), (up(180.5), 0.05, 181.5)], 8, 'front', patchy(112.5, 117.5), math.pi / 8)
            # A buttress leans from there against the lantern.
            foot, head = np.array([x * 0.92, z * 0.92]), np.array([x, z]) * 0.62
            wide = np.array([b, -a]) / math.sqrt(2) * 0.24
            for w, f in ((wide, 1), (-wide, -1)):
                q = [(*(foot + w)[:1], up(222), (foot + w)[1]), (*(head + w)[:1], up(196), (head + w)[1]), (*(head + w)[:1], up(202), (head + w)[1]), (*(foot + w)[:1], up(230), (foot + w)[1])]
                tower.quad(q, 'front', pale)
                tower.quad(q[::-1], 'front', pale)
            top = [((foot + wide)[0], up(222), (foot + wide)[1]), ((foot - wide)[0], up(222), (foot - wide)[1]), ((head - wide)[0], up(196), (head - wide)[1]), ((head + wide)[0], up(196), (head + wide)[1])]
            tower.quad(top, 'front', pale)
            tower.quad(top[::-1], 'front', pale)
    # The lantern: eight sides, each with an opening for the bells.
    apothem = 27.6 / s
    half = apothem * math.tan(math.pi / 8)
    for k in range(8):
        t = k * math.pi / 4
        own = Build(sheet)
        clock = k % 2 == 0
        blocks = [(130.6, 102, 154, 241, 0.0, False), (138.7, 126, 147.2, 157, -0.7, False), (139, 163, 147, 181, -0.2, False), (130.6, 102, 132.6, 241, 0.16, False), (152, 102, 154, 241, 0.16, False), (130.6, 158, 154, 159.4, 0.1, False)]
        if clock:
            blocks += [(133.5, 183, 151.5, 202, 0.25, False)]
        else:
            blocks += [(132.6, 182, 152, 203, BARE, False)]
        mids = 142.3
        relief(own, own, 'front', mids, 23.4 / 2 / half, s, floor, apothem, 0.2, blocks, ('front', pale))
        crown = [(130, 91, 154.6, 103, 0.0, False), *((132 + j * 4.4, 88, 134 + j * 4.4, 91, 0.0, False) for j in range(5))]
        relief(own, own, 'front', mids, 23.4 / 2 / half / 1.05, s, floor, apothem + 0.3, 0.35, crown, ('front', pale))
        base = len(tower.corners)
        if not clock:
            # No clock on the slanting sides: there the wall below it takes its place.
            for face in own.faces:
                if all(own.corners[i][2] == apothem + BARE for i in face):
                    (u0, v0), (u1, v1) = sheet.uv('front', 133.5, 203.5), sheet.uv('front', 152, 210)
                    for i, uv in zip(face, ((u0, v1), (u1, v1), (u1, v0), (u0, v0))):
                        own.uv[i] = uv
        tower.corners += [(x * math.cos(t) + z * math.sin(t), y, z * math.cos(t) - x * math.sin(t)) for x, y, z in own.corners]
        tower.uv += own.uv
        tower.faces += [tuple(i + base for i in f) for f in own.faces]
        t += math.pi / 8
        r = apothem / math.cos(math.pi / 8) + 0.2
        tower.turned(math.sin(t) * r, math.cos(t) * r, [(up(104), 0.34, 104), (up(90), 0.34, 92), (up(86), 0.4, 88), (up(77), 0.03, 79)], 6, 'front', patchy(129.5, 133))
    tower.turned(0, 0, [(up(98), apothem + 0.3, 205), (up(94), 0.3, 225)], 8, 'front', patchy(132, 152), math.pi / 8)
    tower.turned(0, 0, [(up(95), 0.12, 84), (up(56), 0.05, 70)], 6, 'front', patchy(142.3, 143))
    tower.turned(0, 0, [(up(58), 0.05, 57), (up(56), 0.3, 57), (up(54), 0.05, 57)], 8, 'front', patchy(140, 144))

    # ---- The halls: 7.6 pixels to the metre, 23 metres deep.
    s2, m2 = 7.6, 144
    down = lambda y: (floor - y) / s2
    wide, deep = 114 / s2, 177 / s2 / 2
    front = [(30, 441.5, 258, 518, 0.0, False), (30, 449, 258, 450.3, 0.15, False), (30, 485, 258, 486.4, 0.12, False), (105.6, 435, 180.8, 500, 0.3, False), (127, 434, 160, 442, 0.3, False)]
    front += [(50.8 + j * 9.42 - (0 if j < 0 else 0), 435, 50.8 + j * 9.42 + 5, 441.5, 0.0, False) for j in range(-1, 21) if not 104 < 53 + j * 9.42 < 183]
    front += [(x - 4, 464.5, x + 4, 484, -0.35, False) for x in (48.7, 66, 83.3, 99.7, 187.7, 204.8, 221.5, 238.5)]
    front += [(x - 3, 452.5, x + 3, 459.5, -0.25, False) for x in (48.7, 66, 83.3, 99.7, 187.7, 204.8, 221.5, 238.5)]
    front += [(x - 3.8, 499, x + 3.8, 517, -0.4, False) for x in (41.7, 52.8, 79.5, 90.3, 102, 185.8, 197, 208.3, 235.7)]
    front += [(x - 5.6, 501, x + 5.6, 518, -0.5, False) for x in (66, 222)]
    front += [(138.5, 448, 148.5, 471, 0.65, False), (133, 473, 154.5, 489, 0.6, False), (134, 494, 153, 518, -1.6, False)]
    side(front, 'front', deep, 0.5, 0, halls, s2, m2)
    back = [(530, 441.5, 758, 518, 0.0, False), *((536 + j * 9.42, 435, 541 + j * 9.42, 441.5, 0.0, False) for j in range(23)), (633, 494, 655, 518, -1.0, False)]
    side(back, 'back', deep, 0.5, 2, halls, s2, 644)
    # From aside the halls are a wall with battlements in front and a stepped gable behind.
    steps = [(300, 429, 359, 518), (304, 421, 353, 429), (309, 414, 347, 421), (314, 407, 342, 414), (320, 400, 336, 407), (325, 384.5, 332.5, 400)]
    left = [(300, 441, 477, 518, 0.0, False), *((a, b, c, d, 0.0, False) for a, b, c, d in steps), (359, 430, 396, 441, 0.0, False), (361, 447, 395, 488, -1.3, False), *((396 + j * 9.4, 435, 401 + j * 9.4, 441, 0.0, False) for j in range(8)), (300, 470, 477, 471, 0.1, False), (300, 486, 477, 487, 0.1, False)]
    left += [(x - 3.6, 499, x + 3.6, 514, -0.35, False) for x in (405.5, 417, 428, 439.5, 451, 462.5)]
    left += [(x - 4.5, y0, x + 4.5, y1, -0.3, False) for x, y0, y1 in ((329, 428, 446), (329, 464, 484), (316, 497, 513), (342, 497, 513))]
    side(left, 'left', wide, 0.5, 3, halls, s2, 388.5)
    flip = lambda q: (1290 + 0.5 - q[2], q[1], 1290 + 0.5 - q[0], *q[3:])
    side([(824 if q[0] < 0 else q[0], *q[1:]) for q in map(flip, left)], 'right', wide, 0.5, 1, halls, s2, 902)
    tiles = ('front', (186, 404, 212, 428))
    ridge, eaves = down(401), down(438)
    x0, z0, run = wide - 0.5, deep - 0.6, deep * 0.62
    a, b, c, d = (-x0, eaves, z0), (x0, eaves, z0), (x0, eaves, -z0), (-x0, eaves, -z0)
    e, f = (-x0 + run, ridge, 0), (x0 - run, ridge, 0)
    for q in ([a, b, f, e], [c, d, e, f]):
        # In four strips, so that the tiles stay small.
        for j in range(5):
            m = lambda p, w, j: tuple(p[i] + (w[i] - p[i]) * j / 5 for i in range(3))
            halls.quad([m(q[0], q[1], j), m(q[0], q[1], j + 1), m(q[3], q[2], j + 1), m(q[3], q[2], j)], *tiles)
    halls.face([b, c, f], tiles[0], [(186, 428), (212, 428), (199, 404)])
    halls.face([d, a, e], tiles[0], [(186, 428), (212, 428), (199, 404)])
    for a in (-1, 1):
        for b in (-1, 1):
            x, z = a * (wide - 0.35), b * (deep - 0.35)
            halls.turned(x, z, [(down(471), 0.25, 470), (down(466), 0.85, 466), (down(450), 0.85, 450), (down(449), 0.98, 449), (down(422), 0.98, 424), (down(422), 0.7, 423), (down(425), 0.7, 424)], 8, 'front', patchy(246.5, 256), math.pi / 8)
            halls.turned(x, z, [(down(424), 0.05, 418), (down(400), 0.03, 404)], 5, 'front', patchy(253.2, 253.7))
    return {'Belfort': tower, 'Hallen': halls}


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
    args.add_argument('what', choices=('gate', 'houses', 'belfry'))
    args.add_argument('drawings', nargs='+')
    args.add_argument('--sheet', help='also write the picture here')
    args = args.parse_args()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    drawings = [Image.open(d).convert('RGB') for d in args.drawings]
    if args.what == 'gate':
        sheet = Sheet(2048, 690)
        sheet.add('gate', drawings[0], (12, 146, 1008, 420), (0, 0), 2)
        stone = np.asarray(drawings[0].crop((536, 345, 616, 405))).astype(float) * 0.5
        sheet.add('dark', Image.fromarray(stone.astype(np.uint8)), (0, 0, 80, 60), (0, 560), 2)
        built = gate(sheet)
    elif args.what == 'belfry':
        sheet = Sheet(2048, 1904)
        built = belfry(sheet, drawings[0])
    else:
        sheet, built = houses(*drawings)
    if args.sheet:
        sheet.image.save(args.sheet)
    im = bpy.data.images.new(args.what, sheet.wide, sheet.high)
    im.pixels.foreach_set(np.concatenate([np.asarray(sheet.image)[::-1] / 255, np.ones((sheet.high, sheet.wide, 1))], 2).astype(np.float32).ravel())
    im.pack()
    material = bpy.data.materials.new(args.what)
    material.use_nodes = True
    tree = material.node_tree
    node = tree.nodes.new('ShaderNodeTexImage')
    node.image = im
    tree.links.new(node.outputs['Color'], tree.nodes['Principled BSDF'].inputs['Base Color'])
    for name, build in built.items():
        o = mesh(name, build, material)
        o.select_set(True)
        print(name, sum(len(p.vertices) - 2 for p in o.data.polygons), end=', ')
    target = ROOT / 'public' / 'models' / f"brugge{dict(gate='poort', houses='huizen', belfry='belfort')[args.what]}.glb"
    bpy.ops.export_scene.gltf(filepath=str(target), export_format='GLB', use_selection=True, export_yup=True, export_normals=False, export_image_format='WEBP', export_image_quality=82)
    print(target.stat().st_size // 1024, 'kB')


main()
