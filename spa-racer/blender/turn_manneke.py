"""The bronze racer over the road in Brussels, made from a drawing of four sides: front, his left, back, his right.

    python blender/turn_manneke.py drawing

Writes public/models/manneke.glb, one metre high, Y up, looking along +Z, and public/textures/manneke.webp with the four sides
next to each other. The outlines and the places of his joints give the shape, light and dark the relief, a face finder the depth of
his face, and the drawing the colour. Needs bpy, numpy, scipy, scikit-image and Pillow.
"""
import argparse
import json
from pathlib import Path

import bpy
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from scipy.interpolate import LinearNDInterpolator
from scipy.sparse import coo_matrix
from scipy.spatial import ConvexHull
from skimage.measure import marching_cubes

ROOT = Path(__file__).resolve().parent.parent
TILE = 384, 768
CELL = .0033
FACES = 26000


def cut(path):
    """The four sides, each centred, with its outline and with bronze spread past the edge."""
    img = np.asarray(Image.open(path).convert('RGB')).astype(float)
    ground = np.median(img[:12], axis=(0, 1))
    dark = np.abs(img - ground).sum(2) > 110
    dark = nd.binary_opening(nd.binary_closing(dark, iterations=1), iterations=1)
    label, n = nd.label(dark)
    size = nd.sum(dark, label, range(1, n + 1))
    big = sorted((int(np.where(label == k + 1)[1].min()), k + 1) for k in np.argsort(size)[-4:])
    views = []
    for _, k in big:
        mask = label == k
        ys, xs = np.where(mask)
        views.append((mask, ys.min(), ys.max() + 1, xs))
    top, low = min(v[1] for v in views), max(v[2] for v in views)
    high = low - top
    wide = high * TILE[0] / TILE[1]
    sides = []
    for mask, _, _, xs in views:
        # The plinth is the middle.
        foot = np.where(mask[low - high // 24:low - 4].any(0))[0]
        mid = (foot.min() + foot.max() + 1) / 2
        near = nd.distance_transform_edt(~nd.binary_erosion(mask, iterations=2), return_distances=False, return_indices=True)
        flat = img[near[0], near[1]]
        gx, gy = np.meshgrid(mid + ((np.arange(TILE[0]) + .5) / TILE[0] - .5) * wide - .5, top + (np.arange(TILE[1]) + .5) / TILE[1] * high - .5)
        colour = np.stack([nd.map_coordinates(flat[..., c], (gy, gx), order=3, mode='nearest') for c in range(3)], -1)
        shape = nd.map_coordinates(mask.astype(float), (gy, gx), order=1) > .5
        sides.append((np.clip(colour, 0, 255).astype(np.uint8), nd.binary_fill_holes(shape) if len(sides) in (1, 3) else shape))
    return sides


def px(x, y, middle):
    """A place in the drawing (1024 by 576), as metres from the middle of a side and above the ground."""
    return (np.asarray(x) - middle) / TALL, (GROUND - np.asarray(y)) / TALL


# Where the drawing has the middle of his front and of his right side, the ground, and how tall he is in it.
FRONT, RIGHT, GROUND, TALL = 162, 884, 558, 525
# Row, left and right edge from the front, back and belly from his right.
TRUNK = [(140, 141, 186, 838, 892), (158, 134, 191, 830, 893), (168, 112, 212, 822, 893), (182, 97, 228, 818, 900), (205, 100, 224, 818, 910),
         (240, 105, 217, 822, 918), (268, 107, 211, 828, 922), (285, 106, 212, 832, 926), (305, 102, 220, 826, 924), (330, 100, 224, 825, 921), (352, 101, 224, 834, 918), (368, 104, 223, 842, 914)]
LEGS = [
    [(330, 101, 161, 830, 920), (365, 100, 161, 842, 916), (400, 105, 159, 849, 911), (430, 107, 158, 848, 908), (455, 107, 157, 846, 905), (478, 110, 156, 846, 902), (490, 114, 153, 848, 900), (505, 113, 152, 845, 903), (516, 109, 151, 843, 922), (530, 107, 150, 843, 926)],
    [(330, 163, 224, 830, 920), (365, 163, 224, 842, 916), (400, 166, 222, 849, 911), (430, 169, 222, 848, 908), (455, 170, 221, 846, 905), (478, 173, 218, 846, 902), (490, 177, 212, 848, 900), (505, 176, 212, 845, 903), (516, 176, 217, 843, 922), (530, 177, 219, 843, 926)],
]
# Shoulder, elbow, wrist, knuckles, finger tips: from the front (x, y), from the side (depth), and how thick.
ARMS = [
    [(107, 188, -.058, .041), (78, 212, -.072, .042), (55, 243, -.08, .036), (76, 275, -.045, .03), (92, 291, -.018, .025), (98, 306, .004, .021), (99, 317, .01, .012)],
    [(218, 188, -.058, .041), (248, 212, -.075, .042), (276, 243, -.08, .036), (287, 270, -.045, .031), (286, 288, -.005, .026), (274, 301, .035, .023), (262, 312, .055, .014)],
]


# Where his locks begin over the brow, in the picture of his front.
HAIRLINE = [(150, 96), (160, 78), (172, 50), (184, 45), (197, 44), (206, 53), (213, 55), (221, 49), (231, 50), (243, 54), (250, 74), (258, 100)]
XS = np.arange(-.285, .285, CELL, dtype=np.float32)
YS = np.arange(-.012, 1.02, CELL, dtype=np.float32)


def merge(a, b, k):
    h = np.clip(.5 + .5 * (b - a) / k, 0, 1)
    return b + (a - b) * h - k * h * (1 - h)


def column(p, rows, power=2.4, tip=.012):
    """A body told by its edges, row by row."""
    r = np.array(rows, float)
    y = (GROUND - r[:, 0]) / TALL
    at = [np.interp(p[1], y[::-1], nd.gaussian_filter1d(c, .01, mode='nearest')[::-1]) for c in ((r[:, 1] - FRONT) / TALL, (r[:, 2] - FRONT) / TALL, (r[:, 3] - RIGHT) / TALL, (r[:, 4] - RIGHT) / TALL)]
    hx, hz = (at[1] - at[0]) / 2, (at[3] - at[2]) / 2
    d = ((np.abs((p[0] - (at[0] + at[1]) / 2) / hx) ** power + np.abs((p[2] - (at[2] + at[3]) / 2) / hz) ** power) ** (1 / power) - 1) * np.minimum(hx, hz)
    return merge(d, d * 0 - 1, 1e-6) if tip is None else -merge(-d, -np.maximum(y.min() - p[1], p[1] - y.max()), tip)


def limb(p, joints):
    out = None
    for (x0, y0, z0, r0), (x1, y1, z1, r1) in zip(joints, joints[1:]):
        (ax, ay), (bx, by) = px(x0, y0, FRONT), px(x1, y1, FRONT)
        way = bx - ax, by - ay, z1 - z0
        t = np.clip(((p[0] - ax) * way[0] + (p[1] - ay) * way[1] + (p[2] - z0) * way[2]) / sum(w * w for w in way), 0, 1)
        d = np.sqrt((p[0] - ax - t * way[0]) ** 2 + (p[1] - ay - t * way[1]) ** 2 + (p[2] - z0 - t * way[2]) ** 2) - (r0 + (r1 - r0) * t)
        out = d if out is None else merge(out, d, .012)
    return out


def helmet(p):
    """An open one: a shell with a hollow, a rim, and goggles over the brow."""
    (cx, cy), cz = px(236, 272, FRONT), .058
    x, y, z = p[0] - cx, p[1] - cy, p[2] - cz
    # He holds it with the opening ahead and a little to the side.
    c, s = np.cos(.12), np.sin(.12)
    x, z = c * x - s * z, s * x + c * z
    ball = (np.sqrt((x / .068) ** 2 + (y / .078) ** 2 + (z / .073) ** 2) - 1) * .07
    ball = -merge(-ball, y + .092, .01)
    hole = np.maximum((np.sqrt((x / .049) ** 2 + ((y + .042) / .052) ** 2) - 1) * .05, -z + .0)
    shell = np.maximum(ball, -hole)
    ring = np.abs((np.sqrt((x / .053) ** 2 + ((y + .042) / .056) ** 2) - 1) * .054)
    shell = merge(shell, np.maximum(np.sqrt(ring ** 2 + np.clip(np.abs(ball) - .001, 0, 1) ** 2) - .004, -z), .004)
    for side in (-1, 1):
        lens = (np.sqrt(((x - side * .026) / .025) ** 2 + ((y - .031) / .016) ** 2) - 1) * .017
        shell = merge(shell, np.maximum(np.maximum(lens, np.abs(ball - .004) - .007), -z), .004)
    strap = np.maximum(np.abs(y - .031) - .006, np.abs(ball) - .004)
    return merge(shell, strap, .003)


def head(p, xs, ys, sides):
    """The outlines from the front and from the side, rounded."""
    w, h = TILE
    front = nd.binary_fill_holes(sides[0][1])
    side = nd.binary_fill_holes(sides[3][1])
    edges = []
    for y in ys:
        row = int(np.clip((1 - y) * h, 0, h - 1))
        a, b = np.where(front[row])[0], np.where(side[row])[0]
        edges.append([a.min(), a.max() + 1, b.min(), b.max() + 1] if len(a) and len(b) else [np.nan] * 4)
    edges = (np.array(edges) / w - .5) * .5
    good = np.where(~np.isnan(edges[:, 0]) & (ys > .778))[0]
    edges[:good[0]] = edges[good[0]]
    edges[good[-1] + 1:] = edges[good[-1]]
    edges = nd.gaussian_filter1d(edges, 1.6, axis=0)
    x0, x1, z0, z1 = (edges[:, k][None, :, None] for k in range(4))
    hx, hz = (x1 - x0) / 2, (z1 - z0) / 2
    # Lower down the collar is in the outline; there his jaw rounds off.
    under = np.sqrt(np.clip(1 - (np.clip(.79 - p[1], 0, .034) / .036) ** 2, 0, 1)) * .3 + .7
    hx, hz = hx * under, hz * under
    d = ((np.abs((p[0] - (x0 + x1) / 2) / hx) ** 2.1 + np.abs((p[2] - (z0 + z1) / 2) / hz) ** 2.1) ** (1 / 2.1) - 1) * np.minimum(hx, hz)
    ahead, much = features(xs, ys, sides)
    # Before his ears the face finder knows better than an oval.
    round_ = ((np.abs((p[0] - (x0 + x1) / 2) / hx) ** 2.1 + (np.minimum(p[2] - (z0 + z1) / 2, 0) / hz) ** 2) ** .5 - 1) * np.minimum(hx, hz)
    face = -merge(-round_, -(p[2] - ahead[:, :, None]) * .7, .004)
    much = much[:, :, None]
    # Locks lie on his brow, they do not hang before it.
    d = np.where((p[2] > .02) & (np.abs(p[0]) < .075), np.maximum(d, (p[2] - ahead[:, :, None] - .013) * .7), d)
    d = np.where(p[2] > 0, d + (face - d) * much, d)
    return np.maximum(np.maximum(d, .757 - p[1]), p[1] - .998)


def solid(sides):
    """His parts, each from what the drawing says of it, melted together."""
    xs, ys = XS, YS
    zs = np.arange(-.2, .2, CELL, dtype=np.float32)
    p = np.meshgrid(xs, ys, zs, indexing='ij', sparse=True)
    d = column(p, TRUNK)
    # The belt.
    belt = column(p, [(275, 104, 215, 826, 928), (289, 104, 215, 826, 928)], tip=.003)
    d = merge(d, belt, .003)
    collar = column(p, [(153, 131, 193, 832, 898), (166, 130, 197, 829, 899)], 2.1, .004)
    d = merge(d, collar, .004)
    legs = [column(p, rows) for rows in LEGS]
    d = merge(d, np.minimum(*legs), .008)
    for joints in ARMS:
        d = merge(d, limb(p, joints), .014)
    d = merge(d, helmet(p), .003)
    d = merge(d, head(p, xs, ys, sides), .005)
    around = np.sqrt(p[0] ** 2 + p[2] ** 2)
    d = np.minimum(d, np.maximum(-merge(-(around - .16), -(p[1] - .062), .006), -p[1]))
    return nd.gaussian_filter(d, .7), np.array([xs[0], ys[0], zs[0]])


def calm(v, f, values, times):
    """Each place takes the middle of itself and its neighbours."""
    edges = np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]])
    near = coo_matrix((np.ones(len(edges)), (edges[:, 0], edges[:, 1])), (len(v), len(v))).tocsr()
    count = np.asarray(near.sum(1))
    for _ in range(times):
        values = .5 * values + .5 * (near @ values) / count
    return values


# The head is what people look at. Blown up while faces are taken away, it keeps more of them.
STEPS = np.linspace(-.05, 1.1, 2000)
SWELL = 1 + .75 * np.clip((STEPS - .74) / .04, 0, 1)
CLIMB = np.cumsum(SWELL) * (STEPS[1] - STEPS[0])


def swollen(v):
    k = np.interp(v[:, 1], STEPS, SWELL)
    return np.stack([v[:, 0] * k, np.interp(v[:, 1], STEPS, CLIMB), v[:, 2] * k], 1)


def shrunk(v):
    y = np.interp(v[:, 1], CLIMB, STEPS)
    k = np.interp(y, STEPS, SWELL)
    return np.stack([v[:, 0] / k, y, v[:, 2] / k], 1)


def features(xs, ys, sides):
    """The depth of his face over every place of the front, and how much it counts there. A face finder saw 478 places in the
    drawing (manneke_face.json: across, up, ahead)."""
    spots = np.array(json.loads((Path(__file__).parent / 'manneke_face.json').read_text()))
    gx, gy = np.meshgrid(xs, ys, indexing='ij')
    ahead = LinearNDInterpolator(spots[:, :2], spots[:, 2])(gx, gy)
    out, (i, j) = nd.distance_transform_edt(np.isnan(ahead), return_indices=True)
    inside = nd.distance_transform_edt(~np.isnan(ahead)) * CELL - out * CELL
    # Past its edge the face runs on backwards, round to the ears.
    di, dj = np.indices(ahead.shape) - np.stack([i, j])
    ahead = nd.gaussian_filter(ahead[i, j] - np.hypot(np.where(dj > 0, .2, 1.7) * dj, 1.7 * di) * CELL, .8)
    # The tip of the nose is where the side view has it.
    row = int((1 - spots[1, 1]) * TILE[1])
    nose = ((np.where(sides[3][1][row - 3:row + 4].any(0))[0].max() + 1) / TILE[0] - .5) * .5
    ease = lambda t: np.clip(t, 0, 1) ** 2 * (3 - 2 * np.clip(t, 0, 1))
    # Locks hang over its sides and over the brow; his jaw is bare.
    bare = ease((.822 - gy) / .02)
    line = np.interp(xs, (np.array(HAIRLINE)[:, 0] / TILE[0] - .5) * .5, 1 - np.array(HAIRLINE)[:, 1] / TILE[1])[:, None]
    brow = ease((gy - .87) / .015)
    much = ease((inside + .003 + .06 * bare + .05 * brow) / .01) * ease((line - gy) / .007)
    return ahead + nose, much


def turned(v, f):
    normal = np.zeros_like(v)
    face = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
    for k in range(3):
        for a in range(3):
            normal[:, a] += np.bincount(f[:, k], face[:, a], len(v))
    return normal / (np.linalg.norm(normal, axis=1)[:, None] + 1e-9)


def carve(v, f, normal, sides, face):
    """What the drawing shows as light stands out: folds and pockets a little, locks a lot."""
    relief, total = np.zeros(len(v)), np.full(len(v), 1e-6)
    for (colour, _), across, facing in zip(sides, (v[:, 0], -v[:, 2], -v[:, 0], v[:, 2]), (normal[:, 2], normal[:, 0], -normal[:, 2], -normal[:, 0])):
        grey = np.log(colour.mean(2) / 255 + .06)
        # Each size of detail against its own surroundings, so that a dark side has as much of it as a light one.
        height = np.zeros_like(grey)
        for fine, coarse, share in ((1.2, 3, .3), (3, 7, .45), (6, 14, .35)):
            band = nd.gaussian_filter(grey, fine) - nd.gaussian_filter(grey, coarse)
            height += share * np.tanh(band / (1.6 * np.sqrt(nd.gaussian_filter(band ** 2, 30)) + .03))
        got = nd.map_coordinates(height, ((1 - v[:, 1]) * TILE[1] - .5, (across / .5 + .5) * TILE[0] - .5), order=1, mode='nearest')
        weight = np.clip(facing, 0, 1) ** 4
        relief += got * weight
        total += weight
    relief /= total
    hair = np.clip((v[:, 1] - .765) / .02, 0, 1) * (1 - face)
    deep = .0046 + .005 * hair - .0008 * face
    deep = np.where(v[:, 1] < .066, .0012, deep)
    return v + calm(v, f, normal * (relief * deep)[:, None], 3)


def main():
    args = argparse.ArgumentParser()
    args.add_argument('drawing')
    args = args.parse_args()
    sides = cut(args.drawing)
    sheet = np.concatenate([c for c, _ in sides], 1)
    picture = ROOT / 'public' / 'textures' / 'manneke.webp'
    Image.fromarray(sheet).save(picture, quality=82, method=6)
    field, low = solid(sides)
    v, f, _, _ = marching_cubes(field, 0, spacing=(CELL,) * 3, allow_degenerate=False)
    v += low
    normal = turned(v, f)
    if np.sum(normal[:, 1] * (v[:, 1] - .5)) < 0:
        f, normal = f[:, ::-1], -normal
    ahead, face = features(XS, YS, sides)
    face = nd.map_coordinates(face, ((v[:, 0] - XS[0]) / CELL, (v[:, 1] - YS[0]) / CELL), order=1) * np.clip(v[:, 2] / .02, 0, 1)
    v = swollen(carve(v, f, turned(v, f), sides, face))

    bpy.ops.wm.read_factory_settings(use_empty=True)
    m = bpy.data.meshes.new('Manneke')
    m.from_pydata(np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1).tolist(), [], f.tolist())
    o = bpy.data.objects.new('Manneke', m)
    bpy.context.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    less = o.modifiers.new('less', 'DECIMATE')
    less.ratio = FACES / len(f)
    bpy.ops.object.modifier_apply(modifier='less')
    co = np.array([c.co for c in o.data.vertices])
    co = shrunk(np.stack([co[:, 0], co[:, 2], -co[:, 1]], 1))
    o.data.vertices.foreach_set('co', np.stack([co[:, 0], -co[:, 2], co[:, 1]], 1).ravel())
    for p in o.data.polygons:
        p.use_smooth = True
    target = ROOT / 'public' / 'models' / 'manneke.glb'
    bpy.ops.export_scene.gltf(filepath=str(target), export_format='GLB', use_selection=True, export_yup=True, export_texcoords=False, export_materials='NONE')
    print(len(f), len(o.data.polygons), target.stat().st_size // 1024, 'kB', picture.stat().st_size // 1024, 'kB')


main()
