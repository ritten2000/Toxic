"""Lays a seamless carpet of real cobbles from what bake_kasseien.py saw.

The scan is a strip of only a metre and a half wide. Its rows are cut loose along their joints, and pieces of them are laid
one after the other, joint to joint, until a tile is full. Needs numpy, scipy and pillow.

Run: python weave_kasseien.py out_folder ../public/textures
"""
import sys

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, gaussian_filter1d, map_coordinates

SEEN, OUT = sys.argv[1:3]
WIDE, ROWS, ROW = 512, 24, 32
# Between the two rows of cobbles that lie lengthwise along the kerbs: at the left and the right end of the picture.
TOP, BOTTOM = (322, 268), (648, 585)
FROM, TO = 14, 1880

colour = np.load(f'{SEEN}/colour.npy')[..., :3]
height = np.load(f'{SEEN}/height.npy')[..., 0]
length, across = TO - FROM, 330


def lift(picture):
    """Straightens the strip: rows of the answer run along it, columns across."""
    u = np.arange(length)[None, :].repeat(across, 0) + 0.0
    v = np.arange(across)[:, None].repeat(length, 1) / (across - 1)
    t = u / (length - 1)
    y = (TOP[0] + (TOP[1] - TOP[0]) * t) * (1 - v) + (BOTTOM[0] + (BOTTOM[1] - BOTTOM[0]) * t) * v
    # Square to the kerb.
    slope = ((TOP[1] - TOP[0]) + (BOTTOM[1] - BOTTOM[0])) / 2 / length
    x = FROM + u - slope * (v - 0.5) * across
    return map_coordinates(picture, [y, x], order=1, mode='nearest')


rgb = np.stack([lift(colour[..., k]) for k in range(3)], -1).clip(0, 1)
high = lift(height)
# The strip sags and slopes; only the cobbles themselves count.
high = high - gaussian_filter(high, 26)
high = np.clip(high, -0.02, 0.014)
luma = rgb @ [0.3, 0.6, 0.1]
light = gaussian_filter(luma, 60)
rgb = rgb * (light.mean() / light)[..., None] ** 0.8
luma = np.sqrt(rgb @ [0.3, 0.6, 0.1])
green = np.sqrt(rgb[..., 1]) - (np.sqrt(rgb[..., 0]) + np.sqrt(rgb[..., 2])) / 2
score = lambda a: (a - a.mean()) / a.std()
# Low, dark or green is joint.
joint = gaussian_filter(-score(high) - score(luma - gaussian_filter(luma, 16)) + 0.8 * score(green), 1.2)


def cuts(profile, least, most):
    """The best chain of joints with a likely distance between them."""
    n = len(profile)
    best = np.full(n, -1e9)
    back = np.full(n, -1)
    best[:most] = profile[:most]
    for i in range(least, n):
        a = max(0, i - most)
        k = a + int(np.argmax(best[a:i - least + 1]))
        if best[k] + profile[i] > best[i]:
            best[i], back[i] = best[k] + profile[i], k
    i = n - most + int(np.argmax(best[n - most:]))
    chain = [i]
    while back[i] >= 0:
        i = back[i]
        chain.append(i)
    return chain[::-1]


def path(cost, middle, reach):
    """A joint from one side to the other that stays near `middle`."""
    a, b = max(0, middle - reach), min(cost.shape[1], middle + reach + 1)
    part = cost[:, a:b]
    total = part.copy()
    for r in range(1, len(part)):
        before = np.pad(total[r - 1], 1, constant_values=-1e9)
        total[r] += np.max([before[:-2] - 0.4, before[1:-1], before[2:] - 0.4], 0)
    at = [int(np.argmax(total[-1]))]
    for r in range(len(part) - 2, -1, -1):
        k = at[-1]
        near = [(total[r, j] - 0.4 * abs(j - k), j) for j in (k - 1, k, k + 1) if 0 <= j < part.shape[1]]
        at.append(max(near)[1])
    return gaussian_filter1d(a + np.array(at[::-1], float), 1.5)


profile = joint.mean(0)
lines = cuts(profile - np.median(profile), 25, 42)
paths = [path(joint, c, 9) for c in lines]
print(len(lines), 'joints,', np.diff(lines).mean(), 'pixels apart')

# Every row on its own, straightened: ROW high, `across` long.
rows = []
for a, b in zip(paths, paths[1:]):
    t = (np.arange(ROW) + 0.5) / ROW
    x = a[None, :] * (1 - t[:, None]) + b[None, :] * t[:, None]
    y = np.arange(across)[None, :].repeat(ROW, 0)
    take = lambda p: map_coordinates(p, [y, x], order=1, mode='nearest')
    piece = np.stack([*(take(rgb[..., k]) for k in range(3)), take(high)], -1)
    own = take(joint)[4:-4].mean(0)
    # The first and the last joint across.
    head = 2 + int(np.argmax(own[2:66]))
    tail = across - 66 + int(np.argmax(own[-66:-2]))
    rows.append(piece[:, head:tail])
print('pieces', len(rows), np.mean([r.shape[1] for r in rows]))
half = len(rows) // 2
tile = np.zeros((ROWS * ROW, WIDE, 4))
for r in range(ROWS):
    pair = np.concatenate([rows[(r + 1) % len(rows)], rows[(r + half) % len(rows)][:, ::-1]], 1)
    x = (np.arange(WIDE) + 0.5) / WIDE * pair.shape[1] - 0.5
    lie = np.stack([map_coordinates(pair[..., k], np.meshgrid(np.arange(ROW), x, indexing='ij'), order=1, mode='wrap') for k in range(4)], -1)
    # No two joints above each other, and no line where the pieces meet.
    tile[r * ROW:(r + 1) * ROW] = np.roll(lie, int(r * WIDE * 0.381966), 1)
# Where two rows meet half a joint of each is left; soften that line alone.
soft = gaussian_filter(tile, (1.1, 0.6, 0), mode='wrap')
near = np.abs((np.arange(ROWS * ROW) + 0.5) % ROW - ROW / 2) / (ROW / 2)
tile += (soft - tile) * np.clip((near - 0.86) / 0.1, 0, 1)[:, None, None]
low, top = np.percentile(tile[..., 3], [0.5, 99.5])
print('relief', top - low, 'metres; mean colour', tile[..., :3].mean((0, 1)))
srgb = lambda a: np.where(a < 0.0031308, a * 12.92, 1.055 * np.maximum(a, 1e-6) ** (1 / 2.4) - 0.055)
Image.fromarray((srgb(tile[..., :3]).clip(0, 1) * 255 + 0.5).astype('u1')).save(f'{OUT}/kasseien.webp', quality=82, method=6)
Image.fromarray((((tile[..., 3] - low) / (top - low)).clip(0, 1) * 255 + 0.5).astype('u1')).save(f'{OUT}/kasseien-height.webp', quality=80, method=6)
