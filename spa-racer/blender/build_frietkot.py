"""The green chip stand by the canal, built after the owner's drawing of its four sides: front, its left, back, its right.

    python blender/build_frietkot.py drawing

Writes public/models/frietkot.glb: Y up, the counter towards +Z, in metres, standing on y = 0. Two meshes share one picture
(the drawing, sharpened): Frietkot stands in the light of the day, Frietkot_Lit is what shines by itself.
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
METRE = 275.0
GROUND = 1292
# The part of the drawing that is used, in its own pixels, and where the middle of each side is in it, four times larger.
CROP = (10, 130, 1010, 462)
MIDDLE = {'front': 567, 'left': 1570, 'back': 2558, 'right': 3532}
SIZE = (2048, 680)
# Half the width and the depth of the walls, and what the slanting corners take from them.
X, Z, CX, CZ = 430, 253, 335, 129


class Build:
    def __init__(self):
        self.corners, self.uv, self.faces = [], [], []

    def face(self, corners, picture):
        """Corners (across, down, ahead) against the clock, and where each is in the picture."""
        at = len(self.corners)
        self.corners += [(x / METRE, (GROUND - y) / METRE, z / METRE) for x, y, z in corners]
        self.uv += [(u / 4 / (CROP[2] - CROP[0]), 1 - v / 4 / (CROP[3] - CROP[1])) for u, v in picture]
        self.faces.append(tuple(range(at, at + len(corners))))

    def seen(self, corners, side):
        """A face with the picture of a side cast straight onto it."""
        self.face(corners, [(flat(side, x, z), y) for x, y, z in corners])

    def block(self, low, high, patch, side=None):
        """A box; all of it takes the same patch, or its front and back the picture of `side`."""
        (x0, y0, z0), (x1, y1, z1) = low, high
        u0, v0, u1, v1 = patch
        square = [(u0, v1), (u1, v1), (u1, v0), (u0, v0)]
        for corners in (
            [(x0, y1, z1), (x1, y1, z1), (x1, y0, z1), (x0, y0, z1)],
            [(x1, y1, z0), (x0, y1, z0), (x0, y0, z0), (x1, y0, z0)],
            [(x1, y1, z1), (x1, y1, z0), (x1, y0, z0), (x1, y0, z1)],
            [(x0, y1, z0), (x0, y1, z1), (x0, y0, z1), (x0, y0, z0)],
            [(x0, y0, z1), (x1, y0, z1), (x1, y0, z0), (x0, y0, z0)],
            [(x0, y1, z0), (x1, y1, z0), (x1, y1, z1), (x0, y1, z1)],
        ):
            self.face(corners, square)

    def turned(self, x, z, rows, n, middle, wide=1.0):
        """Something round about an upright line: rows of (down, radius); the picture has it round `middle`."""
        for (y0, r0), (y1, r1) in zip(rows, rows[1:]):
            for k in range(n):
                a, b = (2 * math.pi * (k + d + 0.5) / n for d in (0, 1))
                ring = [(x + r1 * math.sin(a), y1, z + r1 * math.cos(a)), (x + r1 * math.sin(b), y1, z + r1 * math.cos(b)), (x + r0 * math.sin(b), y0, z + r0 * math.cos(b)), (x + r0 * math.sin(a), y0, z + r0 * math.cos(a))]
                self.face(ring, [(middle + r1 * wide * math.sin(a), y1), (middle + r1 * wide * math.sin(b), y1), (middle + r0 * wide * math.sin(b), y0), (middle + r0 * wide * math.sin(a), y0)])

    def rod(self, a, b, r, patch):
        a, b = np.array(a, float), np.array(b, float)
        way = (b - a) / np.linalg.norm(b - a)
        side = np.cross(way, (0, 0, 1) if abs(way[2]) < 0.9 else (1, 0, 0))
        side /= np.linalg.norm(side)
        up = np.cross(way, side)
        u, v = patch
        for k in range(5):
            p, q = (r * (side * math.cos(t) + up * math.sin(t)) for t in (2 * math.pi * k / 5, 2 * math.pi * (k + 1) / 5))
            corners = [a + p, a + q, b + q, b + p]
            middle = (a + b) / 2
            # Down is down in the drawing: that turns the faces round.
            n = np.cross((corners[1] - corners[0]) * (1, -1, 1), (corners[2] - corners[0]) * (1, -1, 1))
            if np.dot(n, (sum(corners) / 4 - middle) * (1, -1, 1)) < 0:
                corners.reverse()
            self.face([tuple(c) for c in corners], [(u, v), (u + 6, v), (u + 6, v + 6), (u, v + 6)])


def flat(side, x, z):
    # A little narrower, so that nothing of the paper behind it shows at the edges.
    return MIDDLE[side] + {'front': x, 'left': -z, 'back': -x, 'right': z}[side] * 0.982


def ring(out, x=X, z=Z, cx=CX, cz=CZ):
    """The eight corners of a wall that stands `out` further than the walls do, against the clock from above."""
    s = out * 0.55
    return [(-cx - s, z + out), (cx + s, z + out), (x + out, cz + s), (x + out, -cz - s), (cx + s, -z - out), (-cx - s, -z - out), (-x - out, -cz - s), (-x - out, cz + s)]


# Which side of the drawing shows each of the eight walls.
SHOWN = ('front', 'front', 'left', 'back', 'back', 'back', 'right', 'front')
# Patches: wood of the counter, dark green wood, stone, iron, canvas, zinc.
WOOD, GREEN, STONE, IRON, ZINC = (300, 944, 820, 958), (590, 1000, 650, 1130), (300, 1222, 760, 1250), (1420, 760), (1500, 330, 1560, 420)
HATCH = (-299, 540, 298, 938)


def walls(b, lit):
    foot, base, wall = ring(14), ring(8), ring(0)
    for k, side in enumerate(SHOWN):
        n = (k + 1) % 8
        def band(low, high, y0, y1):
            b.seen([(low[k][0], y1, low[k][1]), (low[n][0], y1, low[n][1]), (high[n][0], y0, high[n][1]), (high[k][0], y0, high[k][1])], side)
        band(foot, base, 1206, 1256)
        if k == 0:
            x0, y0, x1, y1 = HATCH
            for ax, ay, bx, by in ((-CX, 940 - 2, CX, 1210), (-CX, 500, x0, y1), (x1, 500, CX, y1), (x0, 500, x1, y0)):
                b.seen([(ax, by, Z), (bx, by, Z), (bx, ay, Z), (ax, ay, Z)], side)
        else:
            band(wall, wall, 500, 1210)
        # The eaves, in four steps, and the edge of the roof.
        steps = [(502, 0), (490, 34), (478, 44), (446, 60), (436, 66), (431, 58), (430, 4)]
        for (y0, o0), (y1, o1) in zip(steps, steps[1:]):
            low, high = ring(o0), ring(o1)
            band(low, high, y1, y0)
    # The room behind the hatch: as deep as an arm, with its light on.
    x0, y0, x1, y1 = HATCH
    deep = Z - 120
    m = MIDDLE['front']
    lit.face([(x0, y1, deep), (x1, y1, deep), (x1, y0, deep), (x0, y0, deep)], [(m + x0 + 4, y1), (m + x1 - 4, y1), (m + x1 - 4, 628), (m + x0 + 4, 628)])
    lit.face([(x0, y1, Z), (x0, y1, deep), (x0, y0, deep), (x0, y0, Z)], [(700, 760), (780, 760), (780, 690), (700, 690)])
    lit.face([(x1, y1, deep), (x1, y1, Z), (x1, y0, Z), (x1, y0, deep)], [(700, 760), (780, 760), (780, 690), (700, 690)])
    lit.face([(x0, y0, deep), (x1, y0, deep), (x1, y0, Z), (x0, y0, Z)], [(330, 660), (820, 660), (820, 640), (330, 640)])
    b.face([(x0, y1, Z), (x1, y1, Z), (x1, y1, deep), (x0, y1, deep)], [(300, 956), (820, 956), (820, 944), (300, 944)])


def roof(b):
    """Eight sheets of zinc that go up in a bow to a lantern of slats."""
    low = np.array(ring(2))
    high = np.array([(-190, 80), (190, 80), (226, 45), (226, -45), (190, -80), (-190, -80), (-226, -45), (-226, 45)], float)
    n = 8
    def line(t):
        # A quarter of an oval, seen from aside.
        a = t * math.pi / 2
        return 430 - 172 * math.sin(a) ** 0.92, math.cos(a) ** 0.92
    for i in range(n):
        (y0, o0), (y1, o1) = line(i / n), line((i + 1) / n)
        p0, p1 = high + (low - high) * o0, high + (low - high) * o1
        for k in range(8):
            j = (k + 1) % 8
            wide = 3 if k in (0, 4) else 1
            for w in range(wide):
                s, e = w / wide, (w + 1) / wide
                corners = [(*(p0[k] + (p0[j] - p0[k]) * s), y0), (*(p0[k] + (p0[j] - p0[k]) * e), y0), (*(p1[k] + (p1[j] - p1[k]) * e), y1), (*(p1[k] + (p1[j] - p1[k]) * s), y1)]
                # Between two ribs of the side view.
                left, right = (lambda y: 1500 - 62 * ((y - 262) / 168) ** 0.5 if y > 262 else 1500), (lambda y: 1640 + 72 * ((y - 262) / 168) ** 0.5 if y > 262 else 1640)
                v = [min(426, max(264, y)) for y in (y0, y0, y1, y1)]
                b.face([(x, y, z) for x, z, y in corners], [(left(v[0]), v[0]), (right(v[1]), v[1]), (right(v[2]), v[2]), (left(v[3]), v[3])])
    # The ribs themselves.
    for k in range(8):
        path = [(*(high[k] + (low[k] - high[k]) * line(i / n)[1]), line(i / n)[0]) for i in range(n + 1)]
        for (ax, az, ay), (bx, bz, by) in zip(path, path[1:]):
            b.rod((ax, ay, az), (bx, by, bz), 5, (1437, 380))
    def frame(ax, az, bx, bz, y0, y1, view=True):
        """Four walls from one oblong to another, higher up."""
        a = [(-ax, az), (ax, az), (ax, -az), (-ax, -az)]
        c = [(-bx, bz), (bx, bz), (bx, -bz), (-bx, -bz)]
        for k, side in enumerate(('front', 'left', 'back', 'right')):
            j = (k + 1) % 4
            b.seen([(a[k][0], y0, a[k][1]), (a[j][0], y0, a[j][1]), (c[j][0], y1, c[j][1]), (c[k][0], y1, c[k][1])], side)
    frame(222, 74, 222, 74, 262, 204)
    frame(222, 74, 240, 88, 224, 212)
    frame(240, 88, 247, 95, 212, 194)
    frame(247, 95, 146, 5, 194, 145)
    for x in (-182, 182):
        b.turned(x, 0, [(160, 15), (148, 7), (134, 6), (128, 12), (118, 12), (108, 5), (62, 1)], 6, MIDDLE['front'] - 182, 0.5)
    for x, z in ring(52):
        b.turned(x, z, [(434, 12), (426, 6), (414, 13), (402, 13), (390, 6), (376, 1)], 6, 208, 0.5)


def sign(b, side):
    """The name, on a board with a bow, before the roof."""
    way = 1 if side == 'front' else -1
    z = (Z + 48) * way
    shape = [(-262, 428), (262, 428), (252, 404), (205, 392), (186, 356), (150, 341), (100, 328), (50, 320), (0, 318), (-50, 320), (-100, 328), (-150, 341), (-186, 356), (-205, 392), (-252, 404)]
    front = [(x * way, y, z) for x, y in shape]
    b.face(front, [(MIDDLE[side] + x, y) for x, y in shape])
    back = [(x, y, z - 14 * way) for x, y, _ in front]
    b.face(back[::-1], [(1520, 380)] * len(back))
    for k in range(len(front)):
        j = (k + 1) % len(front)
        b.face([front[j], front[k], back[k], back[j]], [(1437, 380), (1440, 380), (1440, 384), (1437, 384)])


def awning(b):
    m = MIDDLE['front']
    n = 20
    # The cloth, its scalloped edge and, underneath, the same.
    top, out = (524, Z + 2), (578, Z + 196)
    for k in range(n):
        s, e = k / n, (k + 1) / n
        ax, bx = (-322 + 644 * t for t in (s, e))
        cx, dx = (-336 + 674 * t for t in (s, e))
        quad = [(cx, out[0], out[1]), (dx, out[0], out[1]), (bx, top[0], top[1]), (ax, top[0], top[1])]
        look = [(m + cx, 576), (m + dx, 576), (m + bx, 528), (m + ax, 528)]
        b.face(quad, look)
        b.face([(x, y + 3, z) for x, y, z in quad[::-1]], look[::-1])
        edge = [(cx, 0), (cx, 34), (cx + (dx - cx) * 0.25, 42), ((cx + dx) / 2, 45), (cx + (dx - cx) * 0.75, 42), (dx, 34), (dx, 0)]
        b.face([(x, out[0] + d, out[1]) for x, d in edge], [(m + min(max(x, -330), 332), 582 + d * 0.86) for x, d in edge])
        b.face([(x, out[0] + d, out[1] - 2) for x, d in edge[::-1]], [(m + min(max(x, -330), 332), 582 + d * 0.86) for x, d in edge[::-1]])
    for x in (-318, 318):
        b.rod((x, 584, Z + 186), (x, 712, Z), 4, IRON)
    b.rod((-336, 579, Z + 196), (338, 579, Z + 196), 5, IRON)


def counters(b):
    b.block((-329, 940, Z - 2), (328, 960, Z + 84), WOOD)
    for x in (-296, -114, 116, 292):
        b.block((x - 9, 960, Z), (x + 9, 974, Z + 66), WOOD)
        b.block((x - 9, 974, Z), (x + 9, 1016, Z + 18), WOOD)
        b.rod((x, 1008, Z + 10), (x, 972, Z + 56), 7, (330, 950))
    # A small one under the window on his left.
    b.block((X - 2, 921, -108), (X + 52, 937, 108), WOOD)
    # Sauce, in the order in which people ask for it.
    for x, colour, r in ((-262, 313, 13), (-228, 348, 13), (-200, 372, 11), (-168, 402, 13)):
        b.turned(x, Z + 48, [(940, r), (880, r), (870, r * 0.5), (848, 1.5)], 8, colour, 0.7)
    b.turned(-292, Z + 30, [(940, 18), (856, 18)], 8, 292, 0.6)
    b.turned(-122, Z + 52, [(940, 15), (914, 24)], 10, 443, 0.8)
    b.turned(258, Z + 44, [(940, 15), (914, 24)], 10, 443, 0.8)


def lamps(b, lit):
    """At the four slanting corners."""
    for sx in (-1, 1):
        for sz in (-1, 1):
            x, z = sx * 446, sz * 262
            wx, wz = sx * 384, sz * 190
            m = 97
            b.rod((wx, 566, wz), (x, 562, z), 4, IRON)
            b.turned(x, z, [(606, 32), (598, 32), (578, 12), (570, 5), (552, 1)], 6, m, 0.9)
            lit.turned(x, z, [(658, 17), (606, 27)], 6, m, 0.75)
            b.turned(x, z, [(690, 1), (680, 5), (668, 12), (658, 19)], 6, m, 0.9)


def pavement(b):
    """A low step of stone with cut corners."""
    x, z, c = 540, 400, 60
    plan = [(-x + c, z), (x - c, z), (x, z - c), (x, -z + c), (x - c, -z), (-x + c, -z), (-x, -z + c), (-x, z - c)]
    for k in range(8):
        (ax, az), (cx, cz) = plan[k], plan[(k + 1) % 8]
        b.face([(ax, GROUND + 12, az), (cx, GROUND + 12, cz), (cx, 1262, cz), (ax, 1262, az)], [(330, 1296), (820, 1296), (820, 1278), (330, 1278)])
    # The stones of the drawing, seen from above, over and over.
    n = 8
    for i in range(n):
        for j in range(4):
            x0, x1 = (-x + 2 * x * t / n for t in (i, i + 1))
            z0, z1 = (-z + 2 * z * t / 4 for t in (j, j + 1))
            corners = [(x0, 1262, z1), (x1, 1262, z1), (x1, 1262, z0), (x0, 1262, z0)]
            for a, (cx, _, cz) in enumerate(corners):
                if abs(cx) == x and abs(cz) == z:
                    corners[a] = (math.copysign(x - c / 2, cx), 1262, math.copysign(z - c / 2, cz))
            u = 330 + (i % 3) * 150
            b.face(corners, [(u, 1275), (u + 130, 1275), (u + 130, 1262), (u, 1262)])
    # The rain pipe at the corner.
    px, pz = X - 14, CZ + 22
    b.rod((px, 1240, pz), (px, 520, pz), 9, (1420, 900))
    b.rod((px, 520, pz), (px + 36, 480, pz + 14), 9, (1420, 900))


def mesh(name, build, material):
    m = bpy.data.meshes.new(name)
    m.from_pydata([(x, -z, y) for x, y, z in build.corners], [], build.faces)
    layer = m.uv_layers.new(name='UVMap')
    for loop in m.loops:
        layer.data[loop.index].uv = build.uv[loop.vertex_index]
    m.materials.append(material)
    o = bpy.data.objects.new(name, m)
    bpy.context.collection.objects.link(o)
    return o


def main():
    args = argparse.ArgumentParser()
    args.add_argument('drawing')
    args = args.parse_args()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    picture = Image.open(args.drawing).convert('RGB').crop(CROP).resize(SIZE, Image.LANCZOS).filter(ImageFilter.UnsharpMask(2.2, 110, 2))
    im = bpy.data.images.new('frietkot', *SIZE)
    im.pixels.foreach_set(np.concatenate([np.asarray(picture)[::-1] / 255, np.ones((SIZE[1], SIZE[0], 1))], 2).astype(np.float32).ravel())
    im.pack()
    material = bpy.data.materials.new('frietkot')
    material.use_nodes = True
    tree = material.node_tree
    node = tree.nodes.new('ShaderNodeTexImage')
    node.image = im
    tree.links.new(node.outputs['Color'], tree.nodes['Principled BSDF'].inputs['Base Color'])
    tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.6
    b, lit = Build(), Build()
    walls(b, lit)
    roof(b)
    sign(b, 'front')
    sign(b, 'back')
    awning(b)
    counters(b)
    lamps(b, lit)
    pavement(b)
    for o in (mesh('Frietkot', b, material), mesh('Frietkot_Lit', lit, material)):
        o.select_set(True)
        print(o.name, sum(len(p.vertices) - 2 for p in o.data.polygons))
    target = ROOT / 'public' / 'models' / 'frietkot.glb'
    bpy.ops.export_scene.gltf(filepath=str(target), export_format='GLB', use_selection=True, export_yup=True, export_image_format='WEBP', export_image_quality=86)
    print(target.stat().st_size // 1024, 'kB')


main()
