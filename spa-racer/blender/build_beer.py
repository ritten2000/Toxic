"""The plush bear of the shooting gallery, modelled after the owner's drawing (front, rear and side view).

    python blender/build_beer.py

Writes public/models/beer.glb: Y up, his face towards +Z, sitting on y = 0. One metre is a hundred points of the drawing, so
he is 2.3 m high. He is one smooth solid (a signed distance) with painted fur; the ribbon, the eyes and the nose lie on it.
Needs bpy, numpy and scikit-image.
"""
import math
from pathlib import Path

import bpy  # first: it brings bmesh along
import bmesh
import numpy as np
from scipy.ndimage import distance_transform_edt, map_coordinates
from skimage.measure import marching_cubes

ROOT = Path(__file__).resolve().parent.parent
RNG = np.random.default_rng(47)
LOW, HIGH = np.array((-112.0, -4, -82)), np.array((112.0, 244, 112))
FUR, PALE, PAD, SEAM = (np.array(c) / 255 for c in ((196, 128, 66), (238, 212, 168), (204, 154, 104), (92, 52, 26)))


def egg(p, at, r):
    """Distance to an ellipsoid, near enough."""
    q = (p - np.array(at, float)) / np.array(r, float)
    a = np.linalg.norm(q, axis=-1)
    b = np.linalg.norm(q / np.array(r, float), axis=-1)
    return a * (a - 1) / np.maximum(b, 1e-6)


def limb(p, a, b, ra, rb):
    a, b = np.array(a, float), np.array(b, float)
    t = np.clip(((p - a) @ (b - a)) / ((b - a) @ (b - a)), 0, 1)
    return np.linalg.norm(p - a - t[..., None] * (b - a), axis=-1) - (ra + (rb - ra) * t)


def join(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b + (a - b) * h - k * h * (1 - h)


def exact(p):
    # He is the same on both sides.
    p = np.concatenate([np.abs(p[..., :1]), p[..., 1:]], -1)
    head = join(egg(p, (0, 180, 2), (63, 53, 54)), egg(p, (26, 162, 8), (42, 34, 42)), 14)
    # A bow in front of the ear makes it hollow.
    ear = egg(p, (54, 210, -6), (22, 22, 11))
    ear = np.maximum(ear, -egg(p, (51, 207, 11), (14.5, 15, 9)) - 0.5)
    ear = join(ear, egg(p, (51, 207, -4), (14, 14, 6)), 2)
    head = join(head, ear, 4)
    head = join(head, egg(p, (0, 155, 52), (29, 23, 27)), 3)
    body = join(egg(p, (0, 66, -2), (58, 62, 50)), egg(p, (0, 102, 0), (47, 36, 38)), 16)
    arm = join(limb(p, (47, 101, 0), (80, 64, 16), 21, 24), egg(p, (84, 58, 22), (22, 27, 23)), 8)
    leg = join(limb(p, (34, 31, 0), (64, 31, 66), 31, 27), egg(p, (67, 34, 80), (30, 35, 18)), 9)
    d = join(body, arm, 5)
    d = join(d, leg, 4)
    d = join(d, egg(p, (0, 42, -56), (17, 17, 17)), 3)
    return join(d, head, 4)


CELL = 1.6
AXES = [np.arange(LOW[k] - 8, HIGH[k] + 8, CELL, dtype=np.float32) for k in range(3)]
# Worked out once on a grid, a slice at a time; after that it is only looked up.
GRID = np.stack([exact(np.stack(np.meshgrid(AXES[0][i:i + 1], *AXES[1:], indexing='ij'), -1))[0] for i in range(len(AXES[0]))]).astype(np.float32)


def solid(p):
    at = [(p[..., k] - AXES[k][0]) / CELL for k in range(3)]
    return map_coordinates(GRID, at, order=1, mode='nearest')


def slopes(p, e=0.8):
    n = np.stack([solid(p + e * np.eye(3)[k]) - solid(p - e * np.eye(3)[k]) for k in range(3)], -1)
    return n / np.maximum(np.linalg.norm(n, axis=-1, keepdims=True), 1e-6)


def strokes(down, wide):
    """Noise in space, drawn out downwards into hairs; from -1 to 1."""
    shape = [int(n) for n in np.ceil(HIGH - LOW)]
    wave = np.fft.rfftn(RNG.standard_normal(shape, dtype=np.float32))
    for k, size in enumerate((wide, down, wide)):
        f = np.fft.rfftfreq(shape[k]) if k == 2 else np.fft.fftfreq(shape[k])
        wave *= np.exp(-2 * math.pi**2 * (f * size) ** 2).reshape([-1 if q == k else 1 for q in range(3)])
    n = np.fft.irfftn(wave, shape).astype(np.float32)
    return np.clip(n / n.std() / 2.2, -1, 1)


def soft(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def stroke(u, v, path, wide):
    """How much a point (u, v) lies on a line of thread."""
    d = np.full(u.shape, 1e9)
    for (ax, ay), (bx, by) in zip(path, path[1:]):
        t = np.clip(((u - ax) * (bx - ax) + (v - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2), 0, 1)
        d = np.minimum(d, np.hypot(u - ax - t * (bx - ax), v - ay - t * (by - ay)))
    return 1 - soft(wide * 0.6, wide * 1.5, d)


def colours(p, n, noise):
    """What the fur looks like at p, where it faces n."""
    x, y, z = p[..., 0], p[..., 1], p[..., 2]
    ax = np.abs(x)
    hair, tuft, patch = noise
    edge = 5 * hair + 4 * tuft
    fur = FUR * (1 + 0.13 * hair + 0.1 * tuft + 0.07 * patch)[..., None]
    fur = fur * (0.82 + 0.3 * soft(-0.3, 0.9, n[..., 1]))[..., None]
    belly = (1 - soft(0.9, 1.05, np.hypot(x / 43, (y - 66) / 46) + edge * 0.012)) * soft(0.25, 0.45, n[..., 2]) * (z < 62)
    # Not on his thighs.
    q = np.stack([ax, y, z], -1)
    belly = belly * soft(-1, 5, limb(q, (34, 31, 0), (64, 31, 66), 31, 27) - egg(q, (0, 66, -2), (58, 62, 50)))
    pale = PALE * (1 + 0.1 * hair + 0.06 * tuft)[..., None]
    out = fur + (pale - fur) * belly[..., None]
    # Muzzle, soles and ears are of short velvet.
    velvet = lambda c: np.array(c) * (1 + 0.025 * patch + 0.02 * hair)[..., None]
    snout = 1 - soft(0, 1.6, egg(np.stack([ax, y, z], -1), (0, 155, 52), (29.8, 23.8, 28)))
    snout = snout * soft(33, 36, z)
    out = out + (velvet(PALE * 1.0) - out) * snout[..., None]
    sole = (1 - soft(0.97, 1.03, np.hypot((ax - 66.5) / 22.5, (y - 32) / (27 - 2 * (y > 32))))) * soft(0.45, 0.6, n[..., 2]) * (z > 78)
    out = out + (velvet(PAD) - out) * sole[..., None]
    ear = (1 - soft(0.9, 1.0, np.hypot((ax - 51) / 14, (y - 207) / 14.5))) * (n[..., 2] > 0) * (z < 12) * (z > -12) * soft(40, 45, ax)
    out = out + (velvet(PAD * 1.08) - out) * ear[..., None]
    # Thread: the smile, the toes, the middle seam, the brows.
    thread = np.zeros(x.shape)
    ahead = n[..., 2] > 0
    smile = [(0, 148), (0, 140.5)] + [(9 - 9 * math.cos(q), 140.5 - 4.5 * math.sin(q) + 3.2 * q / math.pi) for q in np.linspace(0.2, math.pi * 0.95, 12)]
    thread = np.maximum(thread, stroke(ax, y, smile, 0.75) * ahead * (z > 50))
    for toe in ([(61, 55), (60, 48), (62, 42)], [(74, 55), (76, 48), (74.5, 41)]):
        thread = np.maximum(thread, stroke(ax, y, toe, 0.9) * sole)
    thread = np.maximum(thread, stroke(np.hypot((ax - 66.5) / 22.5, (y - 32) / (27 - 2 * (y > 32))), y * 0, [(1, -1), (1, 1)], 0.02) * 0.6 * ahead * (z > 74))
    middle = np.exp(-((x / 0.9) ** 2)) * (1 - snout) * 0.45
    thread = np.maximum(thread, middle)
    out = out + (SEAM - out) * (0.85 * thread)[..., None]
    # Folds are darker: as far as there is room before the skin.
    room = sum(np.clip(solid(p + n * s) / s, 0, 1) for s in (5.0, 11.0, 20.0)) / 3
    return np.clip(out * (0.4 + 0.6 * room**0.8)[..., None] * np.where(room < 0.55, 0.96, 1)[..., None], 0, 1)


SHEET = (1536, 1536)
FACES = 7000
PLAIN = {'red': (196, 24, 32), 'dark': (150, 14, 22), 'nose': (44, 28, 22), 'eye': (14, 10, 9), 'shine': (255, 255, 255), 'thread': (110, 62, 30)}


def on_plain(name):
    return (40 + 64 * list(PLAIN).index(name)) * SHEET[0] / 1536, SHEET[1] - 36 * SHEET[0] / 1536


def skin(parts):
    """The solid as a mesh, cut open and laid flat, and every point of the sheet painted where it belongs on him."""
    cell = 3.0 if FACES > 3000 else 4.5
    axes = [np.arange(LOW[k], HIGH[k] + cell, cell) for k in range(3)]
    field = solid(np.stack(np.meshgrid(*axes, indexing='ij'), -1))
    v, f, _, _ = marching_cubes(field, 0, spacing=(cell,) * 3, allow_degenerate=False)
    m = bpy.data.meshes.new('skin')
    m.from_pydata([(x, -z, y) for x, y, z in v + LOW], [], f.tolist())
    o = bpy.data.objects.new('skin', m)
    bpy.context.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o
    less = o.modifiers.new('less', 'DECIMATE')
    less.ratio = min(1, FACES / len(f))
    bpy.ops.object.modifier_apply(modifier='less')
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.uv.smart_project(angle_limit=math.radians(62), island_margin=0.006)
    bpy.ops.object.mode_set(mode='OBJECT')
    look = o.data.uv_layers.active.data
    at = np.full((SHEET[1], SHEET[0], 3), np.nan)
    for face in o.data.polygons:
        p = np.array([o.data.vertices[i].co for i in face.vertices])
        p = np.stack([p[:, 0], p[:, 2], -p[:, 1]], -1)
        # The lowest strip of the sheet is for the plain colours.
        q = np.array([(look[i].uv[0] * SHEET[0], (1 - look[i].uv[1]) * (SHEET[1] - 76 * SHEET[0] / 1536)) for i in face.loop_indices])
        parts.append(([*p], [tuple(c) for c in q]))
        for k in range(1, len(q) - 1):
            a, b, c = q[0], q[k], q[k + 1]
            area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
            if abs(area) < 1e-6:
                continue
            (x0, y0), (x1, y1) = np.floor(np.minimum(np.minimum(a, b), c)).astype(int) - 1, np.ceil(np.maximum(np.maximum(a, b), c)).astype(int) + 1
            x0, y0, x1, y1 = max(x0, 0), max(y0, 0), min(x1, SHEET[0]), min(y1, SHEET[1])
            y, x = np.mgrid[y0:y1, x0:x1] + 0.5
            s = ((x - a[0]) * (c[1] - a[1]) - (y - a[1]) * (c[0] - a[0])) / area
            t = ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) / area
            inside = (s >= -0.02) & (t >= -0.02) & (s + t <= 1.02)
            at[y0:y1, x0:x1][inside] = (p[0] + s[..., None] * (p[k] - p[0]) + t[..., None] * (p[k + 1] - p[0]))[inside]
    bpy.data.objects.remove(o)
    there = ~np.isnan(at[..., 0])
    p = at[there]
    noise = [map_coordinates(strokes(*size), [p[:, k] - LOW[k] for k in range(3)], order=1, mode='nearest') for size in ((3.2, 0.75), (6, 2.2), (22, 22))]
    sheet = np.ones((SHEET[1], SHEET[0], 3))
    sheet[there] = colours(p, slopes(p), noise)
    near = distance_transform_edt(~there, return_distances=False, return_indices=True)
    sheet = sheet[near[0], near[1]]
    for name, colour in PLAIN.items():
        x, y = on_plain(name)
        x, y, r = int(x), int(y), 32 * SHEET[0] // 1536
        sheet[y - r:y + r, x - r:x + r] = np.array(colour) / 255
    return sheet


def round_thing(parts, at, r, name, way=(0, 0, 1), n=12):
    way = np.array(way, float) / np.linalg.norm(way)
    a = np.cross((0, 1, 0), way)
    a /= np.linalg.norm(a)
    b = np.cross(way, a)
    at = np.array(at, float)
    point = lambda i, k: at + r[2] * math.cos(i) * way + math.sin(i) * (r[0] * math.cos(k) * a + r[1] * math.sin(k) * b)
    rows = [math.pi * 0.62 * i / 6 for i in range(7)]
    for i0, i1 in zip(rows, rows[1:]):
        for k in range(n):
            k0, k1 = (2 * math.pi * q / n for q in (k, k + 1))
            c = [point(i0, k0), point(i1, k0), point(i1, k1), point(i0, k1)]
            parts.append((c if i0 > 0 else c[:3], [on_plain(name)] * (4 if i0 > 0 else 3)))


def sheet_of(parts, rows, name, thick=1.6):
    """A piece of satin: rows of points, with a back to it."""
    rows = np.array(rows, float)
    for i in range(len(rows) - 1):
        for j in range(len(rows[i]) - 1):
            c = [rows[i][j], rows[i][j + 1], rows[i + 1][j + 1], rows[i + 1][j]]
            n = np.cross(c[2] - c[0], c[3] - c[1])
            if n[2] < 0:
                c, n = c[::-1], -n
            n /= np.linalg.norm(n) + 1e-9
            parts.append((c, [on_plain(name)] * 4))
            parts.append(([q - n * thick for q in c][::-1], [on_plain('dark')] * 4))


def ribbon(parts):
    # Round his neck: where the solid is at that height, a little further out.
    ring = []
    for k in range(40):
        a = 2 * math.pi * k / 40
        way = np.array((math.sin(a), 0, math.cos(a)))
        row = []
        for y in (123.0, 127.5, 132.0):
            y -= 4 * math.cos(a)
            s = np.arange(20, 75, 0.5)
            p = np.array((0, y, 0)) + s[:, None] * way
            out = s[np.argmax(solid(p) > 0)] + (2.6 if y % 1 == 0.5 else 2)
            row.append(np.array((0, y, 0)) + out * way)
        ring.append(row)
    for k in range(40):
        for j in range(2):
            c = [ring[k][j], ring[(k + 1) % 40][j], ring[(k + 1) % 40][j + 1], ring[k][j + 1]]
            parts.append((c, [on_plain('red')] * 4))
    z = ring[0][1][2] + 2
    y = 119.0
    for m in (-1, 1):
        # A loop: narrow at the knot, wide outside, bulging.
        rows = []
        for i in range(9):
            t = i / 8
            tall = 4.5 + 9 * math.sin(min(1, t * 1.15) * math.pi / 2)
            rows.append([(m * (2 + 32 * t), y + tall * s + 1.5 * math.sin(t * 3), z + 2 + (8 * math.sin(t * math.pi * 0.88) + 2) * (1 - 0.55 * s * s) - 7 * t * t + 0.9 * math.cos(s * 9) * (1 - t)) for s in np.linspace(-1, 1, 7)])
        sheet_of(parts, rows, 'red', 3)
        # A tail, with a notch in its end.
        rows = []
        for i in range(8):
            t = i / 7
            wide = 4 + 7.5 * t
            row = []
            for s in np.linspace(-1, 1, 5):
                px, py = m * (4 + 21 * t) + wide * s, y - 4 - 36 * t + (5 * (abs(s) - 0.5) * -2 if i == 7 else 0) + m * s * 3 * t
                line = np.arange(95, 20, -0.5)
                out = line[np.argmax(solid(np.stack([np.full(line.shape, px), np.full(line.shape, py), line], -1)) < 0)]
                row.append((px, py, max(out + 2.2, z + 3 - 9 * t) + 1.2 * math.cos(s * 3 + t * 5)))
            rows.append(row)
        sheet_of(parts, rows, 'red')
    round_thing(parts, (0, y, z + 4), (7, 8, 8), 'red')


def face(parts):
    for m in (-1, 1):
        x, y = 21.5 * m, 174.0
        line = np.arange(80, 20, -0.25)
        z = line[np.argmax(solid(np.stack([np.full(line.shape, x), np.full(line.shape, y), line], -1)) < 0)]
        n = slopes(np.array([(x, y, z)]))[0]
        round_thing(parts, np.array((x, y, z)) - n * 1.5, (5.8, 6.6, 5.2), 'eye', n)
        round_thing(parts, (x - 1.4, y + 2.6, z + 2.6), (1.5, 1.7, 1.4), 'shine', (0, 0.3, 1), 6)
    round_thing(parts, (0, 163, 73), (10.5, 7.5, 9), 'nose', (0, 0.35, 1), 14)
    round_thing(parts, (-3, 167.4, 79.6), (2.6, 1.1, 1), 'thread', (0, 0.6, 1), 6)


def main(name='beer', sheet_size=SHEET, faces=FACES, fur=FUR, pale=PALE, pad=PAD):
    global SHEET, FACES, FUR, PALE, PAD
    SHEET, FACES, FUR, PALE, PAD = sheet_size, faces, fur, pale, pad
    bpy.ops.wm.read_factory_settings(use_empty=True)
    parts = []
    sheet = skin(parts)
    ribbon(parts)
    face(parts)
    corners, uv, faces = [], [], []
    for c, look in parts:
        faces.append(tuple(range(len(corners), len(corners) + len(c))))
        corners += [(x / 100, -z / 100, y / 100) for x, y, z in c]
        uv += [(u / SHEET[0], 1 - v / SHEET[1]) for u, v in look]
    m = bpy.data.meshes.new('Beer')
    m.from_pydata(corners, [], faces)
    layer = m.uv_layers.new(name='UVMap')
    for loop in m.loops:
        layer.data[loop.index].uv = uv[loop.vertex_index]
    work = bmesh.new()
    work.from_mesh(m)
    bmesh.ops.remove_doubles(work, verts=work.verts, dist=0.0004)
    work.to_mesh(m)
    work.free()
    m.shade_smooth()
    m.set_sharp_from_angle(angle=math.radians(70))
    im = bpy.data.images.new('beer', *SHEET)
    im.pixels.foreach_set(np.concatenate([sheet[::-1], np.ones((SHEET[1], SHEET[0], 1))], 2).astype(np.float32).ravel())
    im.pack()
    material = bpy.data.materials.new('beer')
    material.use_nodes = True
    node = material.node_tree.nodes.new('ShaderNodeTexImage')
    node.image = im
    shade = material.node_tree.nodes['Principled BSDF']
    material.node_tree.links.new(node.outputs['Color'], shade.inputs['Base Color'])
    shade.inputs['Roughness'].default_value = 0.85
    m.materials.append(material)
    o = bpy.data.objects.new('Beer', m)
    bpy.context.collection.objects.link(o)
    o.select_set(True)
    target = ROOT / 'public' / 'models' / f'{name}.glb'
    bpy.ops.export_scene.gltf(filepath=str(target), export_format='GLB', use_selection=True, export_yup=True, export_image_format='WEBP', export_image_quality=86)
    print(name, sum(len(p.vertices) - 2 for p in m.polygons), target.stat().st_size // 1024, 'kB')


main()
# The ones on the shelves: small, and nearly white, so that the game can dye them.
main('beertje', (512, 512), 900, np.array((0.86, 0.85, 0.82)), np.array((0.97, 0.96, 0.93)), np.array((0.8, 0.78, 0.76)))
