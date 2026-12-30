"""Bakes how much open sky every point of the car sees into public/models/f1_car_base.glb, as the attribute _AO.

Run after blender/generate_f1_car.py, from the root of the project: python3 tools/bake_shade.py
Needs: pip install trimesh embreex numpy
Wheels only see themselves, because they turn; the rest sees the whole car and the ground.
"""
import json
import struct
import sys

import numpy as np
import trimesh
from trimesh.ray.ray_pyembree import RayMeshIntersector

PATH = sys.argv[1] if len(sys.argv) > 1 else 'public/models/f1_car_base.glb'
RAYS = 256
REACH = 1.6
GROUND = 0.4  # Share of the light that the ground gives back.
# Tubes and rods are drawn from both sides, so the open side counts.
THIN = ('Halo', 'Mirrors_MAT_Carbon', 'Suspension')

raw = open(PATH, 'rb').read()
size = struct.unpack('<I', raw[12:16])[0]
gltf = json.loads(raw[20:20 + size])
start = 20 + size + 8
blob = bytearray(raw[start:start + struct.unpack('<I', raw[20 + size:24 + size])[0]])


def read(i):
    a = gltf['accessors'][i]
    v = gltf['bufferViews'][a['bufferView']]
    kind = {5121: 'u1', 5123: '<u2', 5125: '<u4', 5126: '<f4'}[a['componentType']]
    width = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[a['type']]
    assert 'byteStride' not in v
    at = v.get('byteOffset', 0) + a.get('byteOffset', 0)
    out = np.frombuffer(bytes(blob), kind, a['count'] * width, at)
    return out.reshape(-1, width) if width > 1 else out


def world(nodes, parent=np.eye(4), wheel=None):
    for i in nodes:
        n = gltf['nodes'][i]
        m = parent.copy()
        if 'matrix' in n:
            m = m @ np.array(n['matrix']).reshape(4, 4).T
        else:
            x, y, z, w = n.get('rotation', [0, 0, 0, 1])
            t = trimesh.transformations.quaternion_matrix([w, x, y, z])
            t[:3, :3] *= np.array(n.get('scale', [1, 1, 1]))
            t[:3, 3] = n.get('translation', [0, 0, 0])
            m = m @ t
        name = n.get('name', '')
        own = name if name.startswith('Wheel_') and '_MAT_' not in name else wheel
        if 'mesh' in n:
            yield n['mesh'], m, own, name.startswith(THIN)
        yield from world(n.get('children', []), m, own)


parts = []
for mesh, m, wheel, thin in world(gltf['scenes'][gltf.get('scene', 0)]['nodes']):
    for p in gltf['meshes'][mesh]['primitives']:
        pos = read(p['attributes']['POSITION']) @ m[:3, :3].T + m[:3, 3]
        nor = read(p['attributes']['NORMAL']) @ m[:3, :3].T
        nor /= np.maximum(np.linalg.norm(nor, axis=1, keepdims=True), 1e-9)
        slot = gltf['materials'][p['material']]['name']
        parts.append((p, pos, nor, read(p['indices']).reshape(-1, 3), wheel, slot, thin))


def scene(chosen):
    v, f, n = [], [], 0
    for _, pos, _, idx, _, slot, _ in chosen:
        if slot == 'MAT_Number':
            continue
        v.append(pos)
        f.append(idx.astype(np.int64) + n)
        n += len(pos)
    return RayMeshIntersector(trimesh.Trimesh(np.vstack(v), np.vstack(f), process=False))


# Directions spread evenly over the hemisphere around +Z, denser near the pole like the light that counts there.
k = np.arange(RAYS)
r = np.sqrt((k + 0.5) / RAYS)
phi = k * np.pi * (3 - np.sqrt(5))
local = np.stack([r * np.cos(phi), r * np.sin(phi), np.sqrt(1 - r * r)], 1)

whole = scene(parts)
wheels = {w: scene([p for p in parts if p[4] == w]) for w in {p[4] for p in parts} if w}


def light(pos, nor, wheel):
    side = np.where(np.abs(nor[:, 1:2]) < 0.9, [[0, 1, 0]], [[1, 0, 0]])
    u = np.cross(side, nor)
    u /= np.linalg.norm(u, axis=1, keepdims=True)
    w = np.cross(nor, u)
    rays = (local[None, :, 0:1] * u[:, None] + local[None, :, 1:2] * w[:, None] + local[None, :, 2:3] * nor[:, None]).reshape(-1, 3)
    origin = np.repeat(pos + nor * 0.003, RAYS, 0) + rays * 0.002
    hit = np.full(len(rays), np.inf)
    where, ray, _ = (wheels[wheel] if wheel else whole).intersects_location(origin, rays, multiple_hits=False)
    hit[ray] = np.linalg.norm(where - origin[ray], axis=1)
    seen = np.clip(hit / REACH, 0, 1) ** 0.6
    if not wheel:
        down = rays[:, 1] < -1e-3
        ground = np.where(down, origin[:, 1] / np.maximum(-rays[:, 1], 1e-3), np.inf)
        seen = np.where(down & (ground < hit), GROUND, seen)
    return np.clip(seen.reshape(-1, RAYS).mean(1), 0.03, 1).astype('<f4')


for p, pos, nor, _, wheel, slot, thin in parts:
    ao = light(pos, nor, wheel)
    if thin:
        ao = np.maximum(ao, light(pos, -nor, wheel))
    p['attributes'].pop('_AO', None)
    while len(blob) % 4:
        blob.append(0)
    gltf['bufferViews'].append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': ao.nbytes, 'target': 34962})
    blob += ao.tobytes()
    gltf['accessors'].append({'bufferView': len(gltf['bufferViews']) - 1, 'componentType': 5126, 'count': len(ao), 'type': 'SCALAR'})
    p['attributes']['_AO'] = len(gltf['accessors']) - 1
    print(f'{slot:14} {wheel or "":9} {ao.min():.2f} {ao.mean():.2f} {ao.max():.2f}')

gltf['buffers'][0]['byteLength'] = len(blob)
head = json.dumps(gltf, separators=(',', ':')).encode()
head += b' ' * (-len(head) % 4)
blob += b'\0' * (-len(blob) % 4)
with open(PATH, 'wb') as out:
    out.write(struct.pack('<4sII', b'glTF', 2, 28 + len(head) + len(blob)))
    out.write(struct.pack('<I4s', len(head), b'JSON') + head + struct.pack('<I4s', len(blob), b'BIN\0') + blob)
print(PATH, 28 + len(head) + len(blob))
