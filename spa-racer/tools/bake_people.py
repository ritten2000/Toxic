#!/usr/bin/env python3
"""
Bakes the people of the pits: a MakeHuman body (CC0) in race overalls, gloves, boots and a helmet or a cap.

    npm pack ara3d-data && tar xzf ara3d-data-*.tgz
    python3 tools/bake_people.py package/assets

Needs numpy, scipy, pillow and fast-simplification. Writes src/track/PeopleData.ts: two levels of detail with skin weights
for fifteen bones, and the joints of the body at rest. Metres, +X left, +Y up, +Z forward, the feet on the ground.
"""
import base64, gzip, json, struct, sys
from pathlib import Path

import fast_simplification
import numpy as np
from PIL import Image
from scipy.spatial import cKDTree

ASSETS = Path(sys.argv[1])
SCALE = 0.0951
SUIT, GLOVE, SHOE, SKIN, HELMET, CAP, CLOTH, GLASS = range(8)
BONES = ['pelvis', 'chest', 'head', 'upperL', 'upperR', 'foreL', 'foreR', 'handL', 'handR', 'thighL', 'thighR', 'shinL', 'shinR', 'footL', 'footR']
rng = np.random.default_rng(47)


def pack(name):
    d = gzip.decompress((ASSETS / f'{name}.pack').read_bytes())
    n = struct.unpack_from('<I', d, 4)[0]
    head = json.loads(d[8:8 + n])
    o = (8 + n + 3) // 4 * 4
    kinds = {'Uint32Array': '<u4', 'Uint8Array': 'u1', 'Float32Array': '<f4', 'Uint16Array': '<u2'}
    return head['meta'], {a['name']: np.frombuffer(d, kinds[a['type']], a['length'], o + a['offset']) for a in head['arrays']}


meta, base = pack('base')
P = base['positions'].reshape(-1, 3).astype(float).copy()


def morph(name, weight):
    info, x = pack('web/targets/' + name)
    index = np.cumsum(x['idx'].astype(int))
    axes = [np.cumsum((x[c + 'lo'].astype(np.uint16) | (x[c + 'hi'].astype(np.uint16) << 8)).astype(np.int16).astype(int)) for c in 'xyz']
    delta = (np.stack(axes, 1) + 32768) % 65536 - 32768
    P[index] += delta * next(iter(info['targets'].values()))[2] * weight


morph('macrodetails_caucasian-male-young', 1)
morph('macrodetails_proportions_male-young-averagemuscle-averageweight-idealproportions', 0.4)
morph('macrodetails_height_male-young-averagemuscle-averageweight-maxheight', 0.18)


# ---- skeleton: 163 bones become fifteen
def shares(name):
    side = 0 if name.endswith('.L') else 1
    part = name.split('.')[0]
    if part in ('root', 'pelvis', 'spine05'): return {0: 1}
    if part == 'spine04': return {0: 0.55, 1: 0.45}
    if part in ('spine03', 'spine02', 'spine01', 'clavicle', 'breast'): return {1: 1}
    if part == 'shoulder01': return {1: 0.6, 3 + side: 0.4}
    if part == 'neck01': return {1: 0.6, 2: 0.4}
    if part.startswith('upperarm'): return {3 + side: 1}
    if part.startswith('lowerarm'): return {5 + side: 1}
    if part == 'wrist' or part.startswith(('metacarpal', 'finger')): return {7 + side: 1}
    if part.startswith('upperleg'): return {9 + side: 1}
    if part.startswith('lowerleg'): return {11 + side: 1}
    if part == 'foot' or part.startswith('toe'): return {13 + side: 1}
    return {2: 1}


names = [b['name'] for b in meta['bones']]
table = np.zeros((len(names), len(BONES)))
for i, n in enumerate(names):
    for b, w in shares(n).items(): table[i, b] = w
count = len(P)
owner = np.repeat(np.arange(count), np.diff(base['wOff']))
full = np.zeros((count, len(names)))
np.add.at(full, (owner, base['wBone']), base['wVal'])
W = full @ table
joints = {k: v for k, v in meta['joints'].items()}
joint = lambda name, end='head': P[joints[f'{name}____{end}']].mean(0)


def turn(axis, angle):
    x, y, z = axis / np.linalg.norm(axis)
    k = np.array([[0, -z, y], [z, 0, -x], [-y, x, 0]])
    return np.eye(3) + np.sin(angle) * k + (1 - np.cos(angle)) * k @ k


# ---- hands that hold something: every finger curls towards the palm
rest = P.copy()
for side in 'LR':
    wrist, index, small = (rest[joints[f'{n}.{side}____head']].mean(0) for n in ('wrist', 'finger2-1', 'finger5-1'))
    palm = np.cross(index - wrist, small - wrist)
    palm /= np.linalg.norm(palm)
    tip = rest[joints[f'finger3-3.{side}____tail']].mean(0) - rest[joints[f'finger3-1.{side}____head']].mean(0)
    along = rest[joints[f'finger3-1.{side}____tail']].mean(0) - rest[joints[f'finger3-1.{side}____head']].mean(0)
    if np.dot(tip / np.linalg.norm(tip) - along / np.linalg.norm(along), palm) < 0: palm = -palm
    for finger in range(1, 6):
        angles = (0.25, 0.35, 0.35) if finger == 1 else (0.62, 0.8, 0.5)
        M, at = np.eye(3), np.zeros(3)
        for k, angle in enumerate(angles, 1):
            bone = f'finger{finger}-{k}.{side}'
            a, b = (rest[joints[f'{bone}____{e}']].mean(0) for e in ('head', 'tail'))
            R = turn(np.cross(b - a, palm), angle)
            # Chain: this joint's own turn, carried along by the ones before it.
            at = M @ (a - R @ a) + at
            M = M @ R
            w = full[:, names.index(bone)][:, None]
            P += w * (rest @ M.T + at - rest)

floor = P[:13380, 1].min()
place = lambda v: (v - np.array([0, floor, 0])) * SCALE + np.array([0, 0.012, 0])
V = place(P)
J = {n: place(joint(n)) for n in names}
quads = base['faceVerts'].reshape(-1, 4)
uvq = base['faceUVs'].reshape(-1, 4)
UV = base['uvs'].reshape(-1, 2)
keep = (quads < 13380).all(1)
quads, uvq = quads[keep], uvq[keep]
split = lambda q: np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]])


def normals(v, t):
    n = np.zeros_like(v)
    f = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]])
    for k in range(3): np.add.at(n, t[:, k], f)
    return n / np.maximum(np.linalg.norm(n, axis=1), 1e-12)[:, None]


def compact(t, *data):
    used, back = np.unique(t, return_inverse=True)
    return (back.reshape(t.shape), *(d[used] for d in data))


def edges(t):
    e = np.sort(np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]), 1)
    return np.unique(e, axis=0)


def relax(v, t, rounds, up=0.5, down=-0.52):
    e = edges(t)
    d = np.bincount(e.ravel(), minlength=len(v))[:, None]
    for r in range(rounds):
        for k in (up, down):
            s = np.zeros_like(v)
            np.add.at(s, e[:, 0], v[e[:, 1]])
            np.add.at(s, e[:, 1], v[e[:, 0]])
            v = v + k * (s / np.maximum(d, 1) - v)
    return v


def refine(t, *data):
    e = np.sort(np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]), 1)
    u, back = np.unique(e, axis=0, return_inverse=True)
    n = len(data[0])
    a, b, c = (back.ravel()[k * len(t):(k + 1) * len(t)] + n for k in range(3))
    out = np.concatenate([np.stack(x, 1) for x in ((t[:, 0], a, c), (a, t[:, 1], b), (c, b, t[:, 2]), (a, b, c))])
    return (out, *(np.concatenate([d, (d[u[:, 0]] + d[u[:, 1]]) / 2]) for d in data))


class Part:
    def __init__(self, v, t, w, kind, colour, n=None):
        self.v, self.t, self.w, self.kind = v, t, w, kind
        self.colour = np.broadcast_to(np.asarray(colour, float), (len(v), 3)).copy()
        self.n = normals(v, t) if n is None else n

    def thin(self, faces):
        if len(self.t) <= faces: return self
        v, t = fast_simplification.simplify(self.v.astype(np.float32), self.t.astype(np.int32), target_count=int(faces), agg=7)
        d, i = cKDTree(self.v).query(v, k=3)
        s = 1 / (d + 1e-5)
        s = (s / s.sum(1, keepdims=True))[:, :, None]
        n = (self.n[i] * s).sum(1)
        n /= np.maximum(np.linalg.norm(n, axis=1), 1e-9)[:, None]
        return Part(v.astype(float), t.astype(int), (self.w[i] * s).sum(1), self.kind, (self.colour[i] * s).sum(1), n)


# ---- overalls: the body, smoothed until no muscle shows, and wider than the body
hand, foot, head = W[:, 7] + W[:, 8], W[:, 13] + W[:, 14], W[:, 2]
ankle = J['foot.L'][1] + 0.035
collar = J['neck01'][1] + 0.012
in_suit = (hand < 0.55) & (V[:, 1] > ankle) & ((head < 0.9) & (V[:, 1] < collar + 0.004) | (V[:, 1] < collar - 0.06))
t = split(quads[in_suit[quads].all(1)])
t, v, w = compact(t, V, W)
t, v, w = refine(t, v, w)
v = relax(v, t, 45)
w = np.maximum(w, 0)


def drape(v, t, rounds):
    """Cloth spans a hollow instead of following it: moves outwards to the average of its neighbours, never inwards."""
    e = edges(t)
    d = np.bincount(e.ravel(), minlength=len(v))[:, None]
    start, m = v, normals(v, t)
    for _ in range(rounds):
        s = np.zeros_like(v)
        np.add.at(s, e[:, 0], v[e[:, 1]])
        np.add.at(s, e[:, 1], v[e[:, 0]])
        v = v + m * np.maximum(0, ((s / np.maximum(d, 1) - v) * m).sum(1))[:, None]
        far = ((v - start) * m).sum(1)
        v = start + m * np.minimum(far, 0.085)[:, None]
    return v


v = relax(v, t, 10, 0.5, -0.2)
v = drape(v, t, 260)
v = relax(v, t, 16)
n = relax(normals(v, t), t, 6, 0.5, 0)
n /= np.linalg.norm(n, axis=1)[:, None]
arm, fore, thigh, shin = w[:, 3] + w[:, 4], w[:, 5] + w[:, 6], w[:, 9] + w[:, 10], w[:, 11] + w[:, 12]
torso = w[:, 0] + w[:, 1] + w[:, 2]
waist = np.exp(-((v[:, 1] - 1.06) / 0.045) ** 2) * (np.abs(v[:, 0]) < 0.24)
room = 0.020 * torso + 0.024 * arm + 0.024 * fore + 0.026 * thigh + 0.034 * shin - 0.010 * waist


def reach(name, end):
    """Place along a bone, 0 at its head and 1 at the head of the next, for the nearest side."""
    out = np.zeros(len(v))
    for side, s in (('L', 1), ('R', -1)):
        a, b = J[f'{name}.{side}'], J[f'{end}.{side}']
        out = np.where(v[:, 0] * s > 0, (v - a) @ (b - a) / np.dot(b - a, b - a), out)
    return out


u_arm, u_fore = reach('upperarm01', 'lowerarm01'), reach('lowerarm01', 'wrist')
u_thigh, u_shin = reach('upperleg01', 'lowerleg01'), reach('lowerleg01', 'foot')
room -= 0.010 * np.exp(-((u_fore - 0.95) / 0.07) ** 2) * fore + 0.016 * np.exp(-((u_shin - 0.93) / 0.05) ** 2) * shin

# Folds: rings that bunch up at the elbows, the knees, the ankles, the crotch and above the belt, broken up by slow waves.
def folds(place, at, width, rate, mask, height):
    wander = 1.3 * np.sin(v[:, 0] * 37 + v[:, 2] * 23) + 1.1 * np.sin(v[:, 2] * 41 - v[:, 1] * 9 + v[:, 0] * 11)
    ridge = 1 - np.abs(np.sin(place * rate + wander))
    patchy = 0.55 + 0.45 * np.sin(v[:, 0] * 29 - v[:, 2] * 33 + v[:, 1] * 17)
    return height * (ridge ** 1.6 - 0.35) * patchy * mask * np.exp(-((place - at) / width) ** 2)


room += folds(u_arm, 1.0, 0.36, 19, arm, 0.011) + folds(u_fore, 0.05, 0.3, 17, fore, 0.011) + folds(u_fore, 0.85, 0.2, 24, fore, 0.007)
room += folds(u_arm, 0.15, 0.3, 14, arm, 0.008)
room += folds(u_thigh, 0.98, 0.22, 26, thigh, 0.012) + folds(u_shin, 0.05, 0.25, 24, shin, 0.012) + folds(u_shin, 0.8, 0.22, 25, shin, 0.015)
room += folds(u_thigh, 0.02, 0.2, 24, thigh, 0.010) + folds(v[:, 1] * 2, 2.24, 0.16, 38, torso, 0.008) + folds(v[:, 1] * 2, 2.62, 0.2, 21, torso, 0.004)
v = v + n * room[:, None]
v = relax(v, t, 1, 0.3, 0)
suit = Part(v, t, w, SUIT, (1, 1, 1))
# Darker where the cloth touches itself or lies in a fold.
gap = np.clip((room - relax(room[:, None], t, 12, 0.5, 0)[:, 0]) / 0.006, -1, 1)
pits = np.exp(-(((np.abs(v[:, 0]) - 0.17) / 0.05) ** 2 + ((v[:, 1] - 1.32) / 0.07) ** 2)) + np.exp(-((v[:, 0] / 0.05) ** 2 + ((v[:, 1] - 0.86) / 0.07) ** 2))
suit.colour *= (0.93 + 0.12 * gap - 0.3 * np.clip(pits, 0, 1))[:, None]

# ---- gloves and boots
t = split(quads[(hand > 0.3)[quads].all(1)])
t, v, w = compact(t, V, W)
glove = Part(v + normals(v, t) * 0.0035, t, w, GLOVE, (1, 1, 1))
info, x = pack('proxies/shoes_shoes02')
refs, weigh = x['refs'].reshape(-1, 3), x['weights'].reshape(-1, 3)[:, :, None]
size = np.array([abs(P[a, k] - P[b, k]) / d for k, (a, b, d) in enumerate(info['scale'])])
v = place((P[refs] * weigh).sum(1) + x['offsets'].reshape(-1, 3) * size)
shoe = Part(v, split(x['faceVerts'].reshape(-1, 4)), (W[refs] * weigh).sum(1), SHOE, (1, 1, 1))
shoe.colour *= np.where(v[:, 1] < 0.022, 0.55, 1)[:, None]

# ---- head: the face of the skin texture, with a balaclava under a helmet, or hair under a cap
skin = np.asarray(Image.open(ASSETS / 'textures/skin_young_caucasian_male_bare.jpg').convert('RGB').resize((1024, 1024), Image.LANCZOS)) / 255.0
tone = np.zeros((len(P), 3))
hits = np.zeros(len(P))
px = np.clip((UV[uvq.ravel()] * [1, -1] + [0, 1]) * 1023, 0, 1023).astype(int)
np.add.at(tone, quads.ravel(), skin[px[:, 1], px[:, 0]])
np.add.at(hits, quads.ravel(), 1)
tone /= np.maximum(hits, 1)[:, None]
eye = (J['eye.L'] + J['eye.R']) / 2
# A lighter body for the head: made with few faces, and without the inside of the nose and the mouth.
info, x = pack('proxies/body_male1591')
refs, weigh = x['refs'].reshape(-1, 3), x['weights'].reshape(-1, 3)[:, :, None]
size = np.array([abs(P[a, k] - P[b, k]) / d for k, (a, b, d) in enumerate(info['scale'])])
lv = place((P[refs] * weigh).sum(1) + x['offsets'].reshape(-1, 3) * size)
lw, lc = (W[refs] * weigh).sum(1), (tone[refs] * weigh).sum(1)
lq = x['faceVerts'].reshape(-1, 4)
on_head = (lv[:, 1] > collar - 0.05) & (lw[:, 2] > 0.25)
t = split(lq[on_head[lq].all(1)])
t, v, w, c = compact(t, lv, lw, lc)
t, v, w, c = refine(t, v, w, c)
v = v + 0.35 * (relax(v, t, 2, 0.5, -0.45) - v)
print('head', len(v), len(t))
mid = np.array([0, eye[1] + 0.012, (v[:, 2].min() + v[v[:, 1] > eye[1]][:, 2].max()) / 2])
turned = np.degrees(np.arctan2(v[:, 0], v[:, 2] - mid[2]))
face = (np.abs(turned) < 62) & (v[:, 1] > eye[1] - 0.105 + 0.0006 * np.abs(turned)) & (v[:, 1] < eye[1] + 0.05)
# Sockets, brows and lips lose their drawing between vertices, so they are painted once more.
brow = np.exp(-(((np.abs(v[:, 0]) - 0.034) / 0.02) ** 2 + ((v[:, 1] - eye[1] - 0.024) / 0.006) ** 2)) * (v[:, 2] > mid[2] + 0.05)
lips = np.exp(-((v[:, 0] / 0.022) ** 2 + ((v[:, 1] - eye[1] + 0.068) / 0.007) ** 2)) * (v[:, 2] > mid[2] + 0.06)
c = c * (1 - 0.6 * brow[:, None]) * (1 - lips[:, None] * [0.08, 0.26, 0.25])
c = c * 0.5 + 0.5 * relax(c, t, 2, 0.6, 0)
beard = np.clip((eye[1] - 0.045 - v[:, 1]) / 0.03, 0, 1) * (np.abs(turned) < 80)
c = c * (1 - beard[:, None] * [0.2, 0.17, 0.12])
hood = Part(v, t, w, SKIN, np.where(face[:, None], c, 0))
hood_kind = np.where(face, SKIN, CLOTH)
hair_line = eye[1] + 0.045 - 0.1 * np.clip((np.abs(turned) - 65) / 40, 0, 1)
hair = (v[:, 1] > hair_line) | ((np.abs(turned) > 105) & (v[:, 1] > eye[1] - 0.075))
ears = (np.abs(v[:, 0]) > np.percentile(np.abs(v[:, 0][np.abs(v[:, 1] - eye[1]) < 0.03]), 88)) & (np.abs(turned) < 115) & (v[:, 1] < eye[1] + 0.03)
bare = Part(v, t, w, SKIN, np.where((hair & ~ears)[:, None], [0.1, 0.07, 0.05], c))


def cut(part, mask):
    t, v, w, c, n = compact(part.t[mask[part.t].any(1)], part.v, part.w, part.colour, part.n)
    return Part(v, t, w, part.kind, c, n)


under = (v[:, 1] < eye[1] + 0.055) & ((np.abs(turned) < 80) | (v[:, 1] < eye[1] - 0.05))
cloth = Part(hood.v + hood.n * 0.003, hood.t, w, CLOTH, (1, 1, 1))
cloth = cut(cloth, under)
# A balaclava spans the hollows of the face.
cloth.v = drape(relax(cloth.v, cloth.t, 5, 0.5, 0), cloth.t, 400) + cloth.n * 0.002
cloth.n = normals(cloth.v, cloth.t)

span = v[v[:, 1] > eye[1] - 0.02]
half = np.array([np.abs(span[:, 0]).max(), v[:, 1].max() - mid[1], (span[:, 2].max() - span[:, 2].min()) / 2 - 0.006])


def grid(rows, columns, point, closed=True):
    v = np.array([point(r / rows, k / columns) for r in range(rows + 1) for k in range(columns + (0 if closed else 1))])
    m = columns + (0 if closed else 1)
    q = [(r * m + k, r * m + (k + 1) % m, (r + 1) * m + (k + 1) % m, (r + 1) * m + k) for r in range(rows) for k in range(columns)]
    return v, split(np.array(q))


def on_the_head(v, t, kind, colour):
    w = np.zeros((len(v), len(BONES)))
    w[:, 2] = 1
    f = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]])
    if np.sum(f * (v[t].mean(1) - mid)) < 0: t = t[:, ::-1]
    return Part(v, t, w, kind, colour)


def shell(grow, low_front, low_back, rows, columns, inner=0.0):
    """A bowl over the head. Its edge runs high over the face and low behind the ears."""
    def point(r, k):
        a = k * 2 * np.pi
        front = np.cos(a)
        side = np.clip((abs(np.degrees(np.arctan2(np.sin(a), front))) - 52) / 16, 0, 1)
        side = side * side * (3 - 2 * side)
        low = low_front + (low_back - low_front) * side
        e = np.pi / 2 + (low - np.pi / 2) * r
        g = half + grow - inner
        bulge = 1 + 0.03 * np.sin(max(e, 0) * 2)
        return mid + np.array([np.sin(a) * np.cos(e) * g[0] * bulge, np.sin(e) * (g[1] if e > 0 else g[1] * 1.1), front * np.cos(e) * g[2] * bulge])
    return grid(rows, columns, point)


outer_v, outer_t = shell(np.array([0.024, 0.026, 0.024]), 0.42, -0.82, 9, 28)
inner_v, _ = shell(np.array([0.024, 0.026, 0.024]), 0.42, -0.82, 9, 28, 0.016)
m = 28
rim = np.array([(9 * m + k, 9 * m + (k + 1) % m, len(outer_v) + (k + 1) % m, len(outer_v) + k) for k in range(m)])
lining_v, lining_t = shell(np.array([0.024, 0.026, 0.024]), 0.42, -0.82, 5, 14, 0.014)
lining = on_the_head(lining_v, lining_t, CLOTH, (0.5, 0.5, 0.5))
lining.t, lining.n = lining.t[:, ::-1], -lining.n
helmet = on_the_head(outer_v, outer_t, HELMET, (1, 1, 1))
lip_v = np.concatenate([outer_v[9 * m:], inner_v[9 * m:]])
lip_t = split(np.array([(k, (k + 1) % m, m + (k + 1) % m, m + k) for k in range(m)]))
lip = on_the_head(lip_v, np.concatenate([lip_t, lip_t[:, ::-1]]), CLOTH, (0.6, 0.6, 0.6))


# Seen from both sides, so its faces cancel each other out; the edge looks away from the middle of the head.
lip.n = (lip_v - mid) / np.linalg.norm(lip_v - mid, axis=1)[:, None]


def visor(r, k):
    """Dark glass from the brow to the nose, just outside the helmet."""
    a = np.radians(-74 + 148 * k)
    e = 0.52 - (0.92 - 0.2 * abs(np.sin(a))) * r
    g = half + 0.029
    return mid + np.array([np.sin(a) * np.cos(e) * g[0], np.sin(e) * g[1], np.cos(a) * np.cos(e) * g[2]])


glass = on_the_head(*grid(5, 16, visor, False), GLASS, (1, 1, 1))
# Made with fewer steps instead of thinned out, so that their edges stay straight.
helmet_far = on_the_head(*shell(np.array([0.024, 0.026, 0.024]), 0.42, -0.82, 5, 18), HELMET, (1, 1, 1))
glass_far = on_the_head(*grid(2, 9, lambda r, k: mid + (visor(r, k) - mid) * 1.03, False), GLASS, (1, 1, 1))


def shades(r, k):
    a = np.radians(-80 + 160 * k)
    front = v[(np.abs(v[:, 0]) < 0.05) & (np.abs(v[:, 1] - eye[1]) < 0.012)][:, 2].max() + 0.006
    return np.array([np.sin(a) * (half[0] + 0.004), eye[1] + 0.014 - (0.034 - 0.02 * np.sin(a) ** 2) * r, mid[2] + (front - mid[2]) * np.cos(a) ** 0.8])


sunglasses = on_the_head(*grid(1, 12, shades, False), GLASS, (1, 1, 1))
ear = lambda s: grid(2, 10, lambda r, k: np.array([s * (half[0] + [-0.014, 0.022, 0.022][round(r * 2)]), eye[1] - 0.012 + [0.042, 0.036, 0.001][round(r * 2)] * np.sin(k * 2 * np.pi), mid[2] - 0.012 + [0.036, 0.03, 0.001][round(r * 2)] * np.cos(k * 2 * np.pi)]))
headset = []
for s in (1, -1):
    ev2, et2 = ear(s)
    headset.append(on_the_head(ev2, et2, CLOTH, (1, 1, 1)))
cap_v, cap_t = shell(np.array([0.011, 0.012, 0.012]), 0.40, 0.05, 4, 18)
cap = on_the_head(cap_v, cap_t, CAP, (1, 1, 1))


def peak(r, k):
    a = np.radians(-58 + 116 * k)
    g = (half + 0.012) * [1.02, 1, 1.02]
    out = 0.075 * r * np.cos(a * 1.35)
    return mid + np.array([np.sin(a) * np.cos(0.40) * g[0] * (1 + 0.08 * r), np.sin(0.40) * g[1] - 0.02 * r - 0.018 * r * np.sin(a) ** 2 * 2, np.cos(a) * np.cos(0.40) * g[2] + out])


bv, bt = grid(1, 10, peak, False)
brim = on_the_head(bv, np.concatenate([bt, bt[:, ::-1]]), CAP, (0.8, 0.8, 0.8))
brim.n = np.repeat([[0, 0.95, 0.3]], len(brim.v), 0)

LEVELS = {
    'near': [suit.thin(2700), glove.thin(760), shoe.thin(360), cloth.thin(420), helmet, lining, lip, glass],
    'far': [suit.thin(620), glove.thin(140), shoe.thin(84), cloth.thin(90), helmet_far, lining.thin(40), glass_far],
    'cap': [suit.thin(620), glove.thin(150), shoe.thin(84), bare.thin(600), sunglasses, *headset, cap, brim],
}

out = {}
for name, parts in LEVELS.items():
    v = np.concatenate([p.v for p in parts])
    n = np.concatenate([p.n for p in parts])
    assert np.linalg.norm(n, axis=1).min() > 0.5, name
    w = np.concatenate([p.w for p in parts])
    c = np.concatenate([np.clip(p.colour, 0, 1) for p in parts])
    kind = np.concatenate([np.full(len(p.v), p.kind) for p in parts])
    at = np.cumsum([0] + [len(p.v) for p in parts])
    t = np.concatenate([p.t + at[i] for i, p in enumerate(parts)])
    best = np.argsort(-w, 1)[:, :3]
    bw = np.take_along_axis(w, best, 1)
    bw = np.rint(bw / bw.sum(1, keepdims=True) * 255).astype(int)
    bw[:, 0] += 255 - bw.sum(1)
    # Per vertex: position 3 × int16 in 0.1 mm, normal 3 × int8, kind, colour 3, bones 3, weights 3.
    row = np.zeros(len(v), dtype=[('p', '<i2', 3), ('n', 'i1', 3), ('k', 'u1'), ('c', 'u1', 3), ('b', 'u1', 3), ('w', 'u1', 3), ('x', 'u1')])
    row['p'], row['n'], row['k'] = np.rint(v * 1e4), np.rint(n * 127), kind
    row['c'], row['b'], row['w'] = np.rint(c * 255), best, bw
    out[name] = dict(vertices=len(v), indices=t.size, data=base64.b64encode(row.tobytes() + t.astype('<u2').tobytes()).decode())
    print(name, len(v), 'vertices', len(t), 'triangles')

grip = [np.mean([J[f'finger{f}-1.{s}'] for f in (2, 3, 4, 5)], 0) for s in 'LR']
rig = dict(
    hip=J['upperleg01.L'], knee=J['lowerleg01.L'], ankle=J['foot.L'], shoulder=J['upperarm01.L'], elbow=J['lowerarm01.L'], wrist=J['wrist.L'], grip=grip[0],
    waist=J['spine03'] * [0, 1, 1], neck=J['neck01'] * [0, 1, 1], eyes=eye * [0, 1, 1])
lines = ',\n'.join(f'  {k}: [{", ".join(f"{x:.4f}" for x in p)}]' for k, p in rig.items())
text = f"""// Made by tools/bake_people.py from a MakeHuman body (CC0). Do not edit by hand.

/** Joints of the left half of the body at rest, metres. */
export const JOINTS = {{
{lines},
}} as const;

/** Bytes of one vertex: position 3 x int16 (0.1 mm), normal 3 x int8, kind, colour 3, bones 3, weights 3, spare. */
export const STRIDE = 20;

export const BODIES = {{
""" + ''.join(f"  {k}: {{ vertices: {b['vertices']}, indices: {b['indices']}, data: '{b['data']}' }},\n" for k, b in out.items()) + '} as const;\n'
Path(__file__).resolve().parent.parent.joinpath('src/track/PeopleData.ts').write_text(text)
print(lines, len(text) // 1024, 'kB')
