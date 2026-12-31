"""The bronze racer over the road in Brussels, made from a drawing of four sides: front, his left, back, his right.

    python blender/turn_manneke.py drawing [--preview picture]

Writes public/models/manneke.glb, one metre high, Y up, looking along +Z, and public/textures/manneke.webp with the four sides
next to each other. The outlines give the shape, the drawing the colour. Needs bpy, numpy, scipy, scikit-image and Pillow.
"""
import argparse
from pathlib import Path

import bpy
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from skimage.measure import marching_cubes

ROOT = Path(__file__).resolve().parent.parent
TILE = 384, 768
CELL = .0065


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


def solid(sides):
    """Every slice is a row of ovals: as wide as the front says, as deep as the sides say."""
    w, h = TILE
    ys = np.arange(-.03, 1.03, CELL)
    xs = np.arange(-.26, .26, CELL)
    out = np.zeros((len(xs), len(ys), len(xs)), np.float32)
    gx, gz = np.meshgrid(xs, xs, indexing='ij')
    front = sides[0][1] & sides[2][1][:, ::-1] | nd.binary_erosion(sides[0][1], iterations=6)
    # Seen from his left the nose points to the left, from his right to the right.
    side = sides[1][1][:, ::-1] | sides[3][1]
    for j, y in enumerate(ys):
        row = int((1 - y) * h)
        if not 0 <= row < h:
            continue
        deep = np.where(side[row])[0]
        if not len(deep):
            continue
        z0, z1 = (deep.min() / w - .5) * .5, ((deep.max() + 1) / w - .5) * .5
        label, n = nd.label(front[row])
        spans = [np.where(label == k + 1)[0] for k in range(n)]
        spans = [((s.min() / w - .5) * .5, ((s.max() + 1) / w - .5) * .5) for s in spans if len(s) > 3]
        for a, b in spans:
            half, deepest = (b - a) / 2, (z1 - z0) / 2
            mid = (z0 + z1) / 2
            middle = max(spans, key=lambda s: s[1] - s[0]) == (a, b) and y > .42
            # An arm or a leg is about as deep as it is wide.
            if not middle and y > .06:
                deepest = min(deepest, half * 1.35)
                mid = mid if y < .42 else mid - .01
            power = 2.15
            d = (np.abs((gx - (a + b) / 2) / half) ** power + np.abs((gz - mid) / deepest) ** power) ** (1 / power)
            out[:, j] = np.maximum(out[:, j], np.clip(.5 + (1 - d) * min(half, deepest) / CELL, 0, 1))
    return nd.gaussian_filter(out, (.9, 1.3, .9)), np.array([xs[0], ys[0], xs[0]])


def main():
    args = argparse.ArgumentParser()
    args.add_argument('drawing')
    args.add_argument('--preview')
    args = args.parse_args()
    sides = cut(args.drawing)
    sheet = np.concatenate([c for c, _ in sides], 1)
    picture = ROOT / 'public' / 'textures' / 'manneke.webp'
    Image.fromarray(sheet).save(picture, quality=82, method=6)
    field, low = solid(sides)
    v, f, _, _ = marching_cubes(field, .5, spacing=(CELL,) * 3)
    v += low
    f = f[:, ::-1]
    # What the drawing shows as light stands out a little: folds, locks and fingers.
    normal = np.zeros_like(v)
    face = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
    if np.sum(face * v[f[:, 0]]) < 0:
        f, face = f[:, ::-1], -face
    for k in range(3):
        np.add.at(normal, f[:, k], face)
    normal /= np.linalg.norm(normal, axis=1)[:, None] + 1e-9
    relief = np.zeros(len(v))
    total = np.full(len(v), 1e-6)
    for (colour, shape), across, facing in zip(sides, (v[:, 0], -v[:, 2], -v[:, 0], v[:, 2]), (normal[:, 2], normal[:, 0], -normal[:, 2], -normal[:, 0])):
        grey = colour.mean(2) / 255
        detail = nd.gaussian_filter(grey, 2) - nd.gaussian_filter(grey, 13)
        got = nd.map_coordinates(detail, ((1 - v[:, 1]) * TILE[1] - .5, (across / .5 + .5) * TILE[0] - .5), order=1, mode='nearest')
        weight = np.clip(facing, 0, 1) ** 3
        relief += got * weight
        total += weight
    v = v + normal * np.clip(relief / total * .05, -.007, .007)[:, None]

    bpy.ops.wm.read_factory_settings(use_empty=True)
    m = bpy.data.meshes.new('Manneke')
    m.from_pydata(np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1).tolist(), [], f.tolist())
    o = bpy.data.objects.new('Manneke', m)
    bpy.context.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    less = o.modifiers.new('less', 'DECIMATE')
    less.ratio = 14000 / len(f)
    bpy.ops.object.modifier_apply(modifier='less')
    for p in o.data.polygons:
        p.use_smooth = True
    target = ROOT / 'public' / 'models' / 'manneke.glb'
    bpy.ops.export_scene.gltf(filepath=str(target), export_format='GLB', use_selection=True, export_yup=True, export_texcoords=False, export_materials='NONE')
    print(len(f), len(o.data.polygons), target.stat().st_size // 1024, 'kB', picture.stat().st_size // 1024, 'kB')


main()
