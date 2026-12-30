"""The miners of the kart track: writes public/models/miner.glb with `Dig` and `Wave`.

    python blender/generate_miner.py [--preview picture-prefix]

Needs bpy, numpy and scikit-image. Metres, Y up, looking along +Z; they stand on the origin.
"""
import argparse
from pathlib import Path

import bpy
import numpy as np
from skimage.measure import marching_cubes

ROOT = Path(__file__).resolve().parent.parent
CELL = .0095
LOW, HIGH = np.array([-.52, -.03, -.55]), np.array([.52, 2.12, .95])
JACKET, TROUSERS, BOOT, SKIN, HELMET, GLOVE, IRON, STRIPE, LAMP, WOOD = (np.array(c) / 255 for c in (
    (86, 88, 58), (44, 50, 62), (22, 20, 19), (176, 122, 94), (214, 92, 24), (120, 92, 56), (84, 86, 90), (214, 214, 196), (255, 246, 220), (112, 76, 44)))


def smin(a, b, k):
    h = np.clip(.5 + .5 * (b - a) / k, 0, 1)
    return b + (a - b) * h - k * h * (1 - h)


def cone(p, a, b, ra, rb):
    a, b = np.array(a, float), np.array(b, float)
    d = b - a
    t = np.clip(((p - a) @ d) / (d @ d), 0, 1)
    return np.linalg.norm(p - a - t[..., None] * d, axis=-1) - (ra + (rb - ra) * t)


def ell(p, c, r):
    q = (p - np.array(c)) / np.array(r)
    n = np.linalg.norm(q, axis=-1)
    return (n - 1) * min(r) * np.where(n < 1, 1, 1.15)


def turned(p, c, pitch):
    """`p` seen from a head at `c` that nods by `pitch`."""
    q = p - np.array(c)
    s, k = np.sin(pitch), np.cos(pitch)
    return np.stack([q[..., 0], q[..., 1] * k + q[..., 2] * s, q[..., 2] * k - q[..., 1] * s], -1)


def leg(p, hip, knee, foot, turn):
    trousers = smin(cone(p, hip, knee, .098, .068), cone(p, knee, (foot[0], foot[1] + .2, foot[2]), .07, .062), .05)
    # Cloth that sags over the boot.
    trousers = smin(trousers, cone(p, (foot[0], foot[1] + .24, foot[2]), (foot[0], foot[1] + .19, foot[2]), .076, .07), .03)
    toe = (foot[0] + np.sin(turn) * .17, foot[1] - .012, foot[2] + np.cos(turn) * .17)
    boot = smin(cone(p, (foot[0], foot[1] + .2, foot[2]), foot, .056, .054), cone(p, foot, toe, .05, .043), .04)
    boot = np.maximum(boot, -p[..., 1])
    return trousers, boot


def arm(p, shoulder, elbow, hand):
    sleeve = smin(cone(p, shoulder, elbow, .076, .058), cone(p, elbow, hand, .058, .046), .04)
    way = np.array(hand, float) - np.array(elbow, float)
    way /= np.linalg.norm(way)
    glove = smin(cone(p, np.array(hand) - way * .03, np.array(hand) + way * .035, .043, .046), ell(p, np.array(hand) + way * .055, (.05, .05, .046)), .03)
    return sleeve, glove


def figure(p, pose):
    """All parts as (distance, colour), and what is worn by whom."""
    dig = pose == 'dig'
    parts = []
    if dig:
        legs = [leg(p, (-.1, .92, -.1), (-.18, .5, .13), (-.2, .05, .06), -.25), leg(p, (.1, .92, -.1), (.17, .48, -.13), (.2, .05, -.32), .35)]
        pelvis, chest, neck = (0, .96, -.1), (0, 1.27, .15), (0, 1.41, .3)
        arms = [arm(p, (-.2, 1.33, .2), (-.29, 1.09, .3), (-.05, .99, .47)), arm(p, (.2, 1.33, .2), (.3, 1.05, .31), (.05, .75, .54))]
        head, nod = (0, 1.5, .39), .75
    else:
        legs = [leg(p, (-.1, .92, 0), (-.13, .5, .03), (-.15, .05, 0), -.3), leg(p, (.1, .92, 0), (.14, .5, .05), (.17, .05, .05), .4)]
        pelvis, chest, neck = (0, .97, 0), (0, 1.29, -.01), (0, 1.47, .0)
        arms = [arm(p, (-.21, 1.4, -.01), (-.31, 1.14, -.03), (-.29, .9, .08)), arm(p, (.21, 1.42, -.01), (.38, 1.62, .03), (.3, 1.87, .08))]
        head, nod = (0, 1.63, .03), -.05
    folds = .0055 * np.sin(p[..., 1] * 62 + 5 * np.sin(p[..., 0] * 11 + p[..., 2] * 9)) * np.sin(p[..., 0] * 17 + p[..., 2] * 21 + 2)
    trousers = smin(smin(legs[0][0], legs[1][0], .04), ell(p, pelvis, (.165, .13, .125)), .06) + folds
    belly = (np.array(pelvis) + np.array(chest)) / 2
    q = p.copy()
    q[..., 0] *= .78
    body = smin(cone(q, np.array(pelvis) + (0, .02, 0), chest, .128, .142), ell(p, belly, (.17, .15, .13)), .06)
    body = smin(body, cone(p, (-.17, neck[1] - .06, neck[2] - .06), (.17, neck[1] - .06, neck[2] - .06), .075, .075), .08)
    body = smin(body, cone(p, chest, neck, .11, .075), .05)
    jacket = smin(smin(body, arms[0][0], .045), arms[1][0], .045) + folds * 1.2
    # The hem and the collar stand off a little.
    parts += [(trousers, TROUSERS), (jacket, JACKET)]
    parts += [(boot, BOOT) for _, boot in legs] + [(glove, GLOVE) for _, glove in arms]
    h = turned(p, head, nod)
    face = smin(ell(h, (0, 0, 0), (.078, .108, .094)), ell(h, (0, -.065, .03), (.054, .05, .056)), .04)
    face = smin(face, cone(h, (0, .012, .088), (0, -.022, .113), .009, .016), .016)
    for side in (-1, 1):
        face = smin(face, ell(h, (side * .08, -.012, -.005), (.013, .032, .02)), .008)
        face = -smin(-face, ell(h, (side * .032, .012, .092), (.018, .011, .014)), .012)
    face = smin(face, cone(p, neck, head, .055, .05), .03)
    parts.append((face, SKIN))
    dome = np.maximum(ell(h, (0, .045, -.005), (.112, .118, .132)), .035 - h[..., 1])
    brim = np.maximum(ell(h, (0, .042, .03), (.122, .016, .162)), -h[..., 2] - .14)
    ridge = np.maximum(ell(h, (0, .06, -.005), (.018, .118, .134)), .05 - h[..., 1])
    parts.append((smin(smin(dome, brim, .012), ridge, .01), HELMET))
    parts.append((cone(h, (0, .098, .1), (0, .098, .135), .026, .029), IRON))
    parts.append((ell(h, (0, .098, .152), (.024, .024, .014)), LAMP))
    battery = np.max(np.abs(p - (np.array(pelvis) + (0, .1, -.16))) - (.07, .05, .025), axis=-1) - .01
    parts.append((battery, IRON))
    if dig:
        parts.append((cone(p, (-.09, 1.12, .43), (.115, .26, .66), .017, .017), WOOD))
        d = np.array((.205, -.86, .23)) / np.linalg.norm((.205, -.86, .23))
        c = np.array((.115, .26, .66)) + d * .14
        side = np.cross(d, (0, 0, 1.)); side /= np.linalg.norm(side)
        out = np.cross(side, d)
        q = np.stack([(p - c) @ side, (p - c) @ d, (p - c) @ out], -1)
        q[..., 2] += 2.2 * q[..., 0] ** 2
        parts.append((np.max(np.abs(q) - (.092, .15, .004), axis=-1) - .007, IRON))
    else:
        # A lantern in the hand that hangs down.
        parts.append((cone(p, (-.29, .83, .1), (-.29, .81, .1), .035, .06), IRON))
        parts.append((cone(p, (-.29, .77, .1), (-.29, .68, .1), .045, .045), LAMP))
        parts.append((cone(p, (-.29, .645, .1), (-.29, .635, .1), .062, .062), IRON))
    return parts, chest, pelvis


def build(pose):
    axes = [np.arange(a, b, CELL) for a, b in zip(LOW, HIGH)]
    whole = np.full([len(a) for a in axes], 9., np.float32)
    # In slices: the whole block at once takes gigabytes.
    for i in range(0, len(axes[0]), 12):
        p = np.stack(np.meshgrid(axes[0][i:i + 12], axes[1], axes[2], indexing='ij'), -1)
        whole[i:i + 12] = np.min([d for d, _ in figure(p, pose)[0]], axis=0)
    v, f, _, _ = marching_cubes(whole, 0, spacing=(CELL,) * 3)
    v += LOW
    parts, chest, pelvis = figure(v, pose)
    d = np.stack([d for d, _ in parts])
    rgb = np.array([c for _, c in parts])[d.argmin(0)]
    coat = d.argmin(0) == 1
    up = np.array(chest) - np.array(pelvis)
    along = (v - np.array(pelvis)) @ up / (up @ up)
    torso = coat & (np.abs(v[:, 0]) < .19)
    rgb[torso & ((np.abs(along - .45) < .075) | ((np.abs(np.abs(v[:, 0]) - .1) < .022) & (along > .5)))] = STRIPE
    trousers = d.argmin(0) == 0
    rgb[trousers & (np.abs(v[:, 1] - .36) < .026)] = STRIPE
    # Coal dust, and shade where cloth meets cloth.
    second = np.sort(d, axis=0)[1]
    rgb = rgb * (.62 + .38 * np.clip(second / .04, 0, 1))[:, None] * (.86 + .2 * np.sin(v[:, 0] * 23 + 1) * np.sin(v[:, 1] * 19) * np.sin(v[:, 2] * 27))[:, None]
    return v, f[:, ::-1], np.clip(rgb, 0, 1)


def mesh(name, v, f, rgb, share):
    m = bpy.data.meshes.new(name)
    # Blender looks along -Y with Z up.
    m.from_pydata(np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1).tolist(), [], f.tolist())
    layer = m.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT')
    linear = np.where(rgb < .04045, rgb / 12.92, ((rgb + .055) / 1.055) ** 2.4)
    layer.data.foreach_set('color', np.concatenate([linear, np.ones((len(v), 1))], 1).astype(np.float32).ravel())
    o = bpy.data.objects.new(name, m)
    bpy.context.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    less = o.modifiers.new('less', 'DECIMATE')
    less.ratio = share / len(f)
    bpy.ops.object.modifier_apply(modifier='less')
    for face in o.data.polygons:
        face.use_smooth = True
    o.data.color_attributes.active_color_index = 0
    skin = bpy.data.materials.get('Miner') or bpy.data.materials.new('Miner')
    skin.use_nodes = True
    nodes = skin.node_tree
    if not nodes.nodes.get('Paint'):
        paint = nodes.nodes.new('ShaderNodeVertexColor')
        paint.name, paint.layer_name = 'Paint', 'Color'
        nodes.links.new(paint.outputs['Color'], nodes.nodes['Principled BSDF'].inputs['Base Color'])
        nodes.nodes['Principled BSDF'].inputs['Roughness'].default_value = .75
    o.data.materials.append(skin)
    return o


def main():
    args = argparse.ArgumentParser()
    args.add_argument('--preview')
    prefix = args.parse_args().preview
    bpy.ops.wm.read_factory_settings(use_empty=True)
    figures = [mesh(name, *build(pose), 5200) for name, pose in (('Dig', 'dig'), ('Wave', 'wave'))]
    target = ROOT / 'public' / 'models' / 'miner.glb'
    bpy.ops.export_scene.gltf(filepath=str(target), export_format='GLB', use_selection=True, export_yup=True, export_vertex_color='MATERIAL', export_texcoords=False)
    print(target.stat().st_size // 1024, 'kB')
    if not prefix:
        return
    scene = bpy.context.scene
    for o, x in zip(figures, (-.75, .75)):
        o.location.x = x
        o.rotation_euler.z = -.7 if x < 0 else .4
    for at, power in (((-3, -3, 3), 260), ((3, 2, 2.5), 160)):
        light = bpy.data.objects.new('Light', bpy.data.lights.new('Light', 'POINT'))
        light.location, light.data.energy, light.data.shadow_soft_size = at, power, .4
        scene.collection.objects.link(light)
    camera = bpy.data.objects.new('Camera', bpy.data.cameras.new('Camera'))
    camera.location, camera.rotation_euler, camera.data.lens = (0, -5.2, 1.3), (1.5, 0, 0), 50
    scene.collection.objects.link(camera)
    scene.camera = camera
    scene.render.engine, scene.cycles.samples = 'CYCLES', 24
    scene.render.resolution_x, scene.render.resolution_y = 900, 720
    scene.render.filepath = prefix + '.png'
    bpy.ops.render.render(write_still=True)


main()
