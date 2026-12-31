"""Packs a downloaded pile of waffles for the kart game: one mesh for what is baked and one for what is poured over it.

"Belgian waffles draft" by Rixael (https://sketchfab.com/3d-models/belgian-waffles-draft-a8d00d5e6f6f4703ae41fd146025cd2c)
is licensed under CC BY 4.0 (http://creativecommons.org/licenses/by/4.0/). The shapes and colours are the maker's; the parts
are joined, the texture coordinates left out, and the pile stands on the ground with a radius of 1.

Run: python -I pack_waffles.py belgian_waffles_draft.glb ../public/models/waffles.glb
"""
import json
import struct
import sys

import numpy as np

CREDIT = {
    'title': 'Belgian waffles draft',
    'author': 'Rixael (https://sketchfab.com/rixael)',
    'license': 'CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/)',
    'source': 'https://sketchfab.com/3d-models/belgian-waffles-draft-a8d00d5e6f6f4703ae41fd146025cd2c',
    'changes': 'Parts joined, texture coordinates removed, scaled',
}
KINDS = {5120: 'i1', 5121: 'u1', 5122: '<i2', 5123: '<u2', 5125: '<u4', 5126: '<f4'}
WIDTH = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}


def load(path):
    data = open(path, 'rb').read()
    size = struct.unpack('<I', data[12:16])[0]
    return json.loads(data[20:20 + size]), data[28 + size:]


def read(doc, blob, index):
    accessor = doc['accessors'][index]
    view = doc['bufferViews'][accessor['bufferView']]
    kind = np.dtype(KINDS[accessor['componentType']])
    wide = WIDTH[accessor['type']]
    start = view.get('byteOffset', 0) + accessor.get('byteOffset', 0)
    step = view.get('byteStride', kind.itemsize * wide)
    rows = np.ndarray((accessor['count'], wide), kind, blob, start, (step, kind.itemsize))
    return rows.copy()


def gather(doc, blob):
    """Position, normal, colour and triangles of all parts, baked and poured apart."""
    bins = {'Baked': [], 'Poured': []}

    def walk(index, parent):
        node = doc['nodes'][index]
        world = parent @ np.array(node.get('matrix', np.eye(4).T.ravel())).reshape(4, 4).T
        if 'mesh' in node:
            for part in doc['meshes'][node['mesh']]['primitives']:
                material = doc['materials'][part['material']]
                at = read(doc, blob, part['attributes']['POSITION']) @ world[:3, :3].T + world[:3, 3]
                normal = read(doc, blob, part['attributes']['NORMAL']) @ np.linalg.inv(world[:3, :3])
                normal /= np.maximum(np.linalg.norm(normal, axis=1, keepdims=True), 1e-9)
                face = read(doc, blob, part['indices']).reshape(-1, 3).astype(int)
                if np.linalg.det(world[:3, :3]) < 0:
                    face = face[:, ::-1]
                name = material['name']
                colour = np.array(material['pbrMetallicRoughness']['baseColorFactor'][:3])
                bins['Poured' if name in ('syrup', 'butter') else 'Baked'].append((at, normal, colour, face, name))
        for child in node.get('children', []):
            walk(child, world)

    for root in doc['scenes'][doc.get('scene', 0)]['nodes']:
        walk(root, np.eye(4))
    return bins


def main(source, target):
    bins = gather(*load(source))
    cake = np.concatenate([p[0] for p in bins['Baked']])
    low, high = cake.min(0), cake.max(0)
    middle = np.array([(low[0] + high[0]) / 2, low[1], (low[2] + high[2]) / 2])
    size = 2 / max(high[0] - low[0], high[2] - low[2])
    blob = bytearray()
    out = {'asset': {'version': '2.0', 'generator': 'pack_waffles.py', 'extras': CREDIT}, 'extensionsUsed': ['KHR_mesh_quantization'], 'extensionsRequired': ['KHR_mesh_quantization'],
           'scene': 0, 'scenes': [{'nodes': []}], 'nodes': [], 'meshes': [], 'accessors': [], 'bufferViews': [], 'buffers': []}

    def store(rows, component, kind, normalized=False, target_=34962, limits=False):
        out['bufferViews'].append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': rows.nbytes, 'target': target_, **({'byteStride': rows.strides[0]} if target_ == 34962 else {})})
        blob.extend(rows.tobytes())
        accessor = {'bufferView': len(out['bufferViews']) - 1, 'componentType': component, 'type': kind, 'count': len(rows)}
        if normalized:
            accessor['normalized'] = True
        if limits:
            accessor.update(min=[int(v) for v in rows[:, :3].min(0)], max=[int(v) for v in rows[:, :3].max(0)])
        out['accessors'].append(accessor)
        return len(out['accessors']) - 1

    for name, parts in bins.items():
        first = np.cumsum([0] + [len(p[0]) for p in parts])
        at = (np.concatenate([p[0] for p in parts]) - middle) * size
        normal = np.concatenate([p[1] for p in parts])
        # Alpha tells butter from syrup.
        colour = np.concatenate([np.tile([*p[2], 0.0 if p[4] == 'butter' else 1.0], (len(p[0]), 1)) for p in parts])
        face = np.concatenate([p[3] + first[k] for k, p in enumerate(parts)])
        reach = float(np.abs(at).max())
        q = np.zeros((len(at), 4), '<i2')
        q[:, :3] = np.round(at / reach * 32767)
        n = np.zeros((len(at), 4), 'i1')
        n[:, :3] = np.round(normal * 127)
        c = np.round(np.clip(colour, 0, 1) * 65535).astype('<u2')
        index = face.astype('<u2' if len(at) < 65536 else '<u4').reshape(-1, 1)
        attributes = {'POSITION': store(q, 5122, 'VEC3', True, limits=True), 'NORMAL': store(n, 5120, 'VEC3', True), 'COLOR_0': store(c, 5123, 'VEC4', True)}
        indices = store(index, 5123 if index.dtype == np.dtype('<u2') else 5125, 'SCALAR', target_=34963)
        blob.extend(b'\0' * (-len(blob) % 4))
        out['meshes'].append({'name': name, 'primitives': [{'attributes': attributes, 'indices': indices}]})
        out['nodes'].append({'name': name, 'mesh': len(out['meshes']) - 1, 'scale': [reach] * 3})
        out['scenes'][0]['nodes'].append(len(out['nodes']) - 1)
        print(name, len(face), 'triangles', len(at), 'corners', 'height', at[:, 1].min(), at[:, 1].max(), 'reach', reach)
    out['buffers'].append({'byteLength': len(blob)})
    text = json.dumps(out, separators=(',', ':')).encode()
    text += b' ' * (-len(text) % 4)
    with open(target, 'wb') as file:
        file.write(struct.pack('<4sII', b'glTF', 2, 28 + len(text) + len(blob)))
        file.write(struct.pack('<I4s', len(text), b'JSON') + text + struct.pack('<I4s', len(blob), b'BIN\0') + blob)


main(sys.argv[1], sys.argv[2])
