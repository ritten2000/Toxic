#!/usr/bin/env python3
"""Generates public/models/f1_car_base.glb with headless Blender 4.x.

    blender --background --python blender/generate_f1_car.py -- [--output PATH] [--segments N]

It also runs under the `bpy` wheel (pip install "bpy>=4.2,<5"): python blender/generate_f1_car.py

The surface tables come from the @car-data block in src/cars/CarBuilder.ts, so the .glb and the
procedural fallback always describe the same car. See ASSET_CONTRACT.md for names and pivots.
"""
import argparse
import json
import math
import re
import sys
from pathlib import Path

import bpy
import bmesh
from mathutils import Matrix, Vector

ROOT = Path(__file__).resolve().parent.parent

# Car space (glTF): +X left, +Y up, +Z forward. Blender: Z up, and the exporter maps
# (x, y, z) to (x, z, -y), so car space goes in as (X, -Z, Y).
TO_BLENDER = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))

# tag, x, z, radius, width, front. Must match WHEEL_LAYOUT in CarBuilder.ts.
WHEELS = [
    ("FL", 0.80, 1.962, 0.36, 0.300, True),
    ("FR", -0.80, 1.962, 0.36, 0.300, True),
    ("RL", 0.77, -1.638, 0.36, 0.385, False),
    ("RR", -0.77, -1.638, 0.36, 0.385, False),
]
DRS_PIVOT = (0.0, 0.99, -2.365)
STEERING_PIVOT = (0.0, 0.675, 0.47)

# Preview colours only; the game swaps every MAT_* slot for its own shader.
MATERIALS = {
    "MAT_Paint": ((0.55, 0.01, 0.015), 0.35, 0.1),
    "MAT_Carbon": ((0.012, 0.012, 0.014), 0.45, 0.2),
    "MAT_Dark": ((0.006, 0.006, 0.007), 0.85, 0.0),
    "MAT_Plank": ((0.10, 0.07, 0.04), 0.8, 0.0),
    "MAT_Tyre": ((0.008, 0.008, 0.009), 0.85, 0.0),
    "MAT_TyreBand": ((0.8, 0.55, 0.02), 0.8, 0.0),
    "MAT_Rim": ((0.02, 0.02, 0.022), 0.35, 0.85),
    "MAT_Metal": ((0.5, 0.5, 0.52), 0.3, 1.0),
    "MAT_Disc": ((0.05, 0.05, 0.05), 0.55, 0.4),
    "MAT_Helmet": ((0.8, 0.8, 0.75), 0.25, 0.0),
    "MAT_Visor": ((0.004, 0.004, 0.006), 0.08, 0.6),
    "MAT_Mirror": ((0.7, 0.7, 0.72), 0.06, 1.0),
    "MAT_Display": ((0.05, 0.5, 0.35), 0.4, 0.0),
    "MAT_RainLight": ((0.6, 0.01, 0.01), 0.4, 0.0),
    "MAT_Number": ((0.9, 0.9, 0.9), 0.4, 0.0),
}


def parse_args():
    # Blender passes script arguments after "--"; the bpy wheel uses a plain command line.
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else ([] if bpy.app.binary_path else sys.argv[1:])
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--output", type=Path, default=ROOT / "public" / "models" / "f1_car_base.glb")
    p.add_argument("--segments", type=int, default=48, help="points around each loft ring")
    return p.parse_args(argv)


def load_shape():
    text = (ROOT / "src" / "cars" / "CarBuilder.ts").read_text(encoding="utf-8")
    block = re.search(r"// @car-data-begin(.*?)// @car-data-end", text, re.S)
    if not block:
        raise SystemExit("CarBuilder.ts has no @car-data block")
    return json.loads(block.group(1).split("`")[1])


class Scene:
    """Collects geometry per (node, material) and turns it into one mesh object each."""

    def __init__(self):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        self.nodes = {}
        self.buffers = {}
        self.materials = {}
        for name, (rgb, rough, metal) in MATERIALS.items():
            m = bpy.data.materials.new(name)
            m.use_nodes = True
            bsdf = m.node_tree.nodes["Principled BSDF"]
            bsdf.inputs["Base Color"].default_value = (*rgb, 1)
            bsdf.inputs["Roughness"].default_value = rough
            bsdf.inputs["Metallic"].default_value = metal
            self.materials[name] = m

    def node(self, name, pivot=(0, 0, 0), parent=None):
        """Creates an empty; `pivot` is in car space."""
        if name not in self.nodes:
            o = bpy.data.objects.new(name, None)
            o.empty_display_size = 0.1
            bpy.context.scene.collection.objects.link(o)
            origin = Vector(pivot)
            if parent:
                o.parent = self.nodes[parent][0]
                o.location = TO_BLENDER @ (origin - self.nodes[parent][1])
            else:
                o.location = TO_BLENDER @ origin
            self.nodes[name] = (o, origin)
        return self.nodes[name]

    def add(self, node, material, verts, faces, uvs, smooth=True):
        """verts in car space; uvs per vertex. Every call becomes one smooth-shaded island."""
        self.buffers.setdefault((node, material), []).append((verts, faces, uvs, smooth))

    def build(self):
        for (node, material), parts in self.buffers.items():
            empty, origin = self.nodes[node] if node in self.nodes else self.node(node, parent="Body")
            bm = bmesh.new()
            layer = bm.loops.layers.uv.new("UVMap")
            for verts, faces, uvs, smooth in parts:
                made = [bm.verts.new(TO_BLENDER @ (Vector(v) - origin)) for v in verts]
                bm.verts.index_update()
                uv_of = {v: uv for v, uv in zip(made, uvs)}
                for f in faces:
                    if len({verts[i] for i in f}) < 3:
                        continue
                    face = bm.faces.new([made[i] for i in f])
                    face.smooth = smooth
                    for loop in face.loops:
                        loop[layer].uv = uv_of[loop.vert]
            bmesh.ops.triangulate(bm, faces=bm.faces[:])
            mesh = bpy.data.meshes.new(f"{node}_{material}")
            bm.to_mesh(mesh)
            bm.free()
            mesh.materials.append(self.materials[material])
            o = bpy.data.objects.new(f"{node}_{material}", mesh)
            bpy.context.scene.collection.objects.link(o)
            o.parent = empty


def hermite(rows, t):
    i = min(len(rows) - 2, int(t))
    f = t - i
    a, b, c, d = rows[max(0, i - 1)], rows[i], rows[i + 1], rows[min(len(rows) - 1, i + 2)]
    f2, f3 = f * f, f * f * f
    return [
        (2 * f3 - 3 * f2 + 1) * b[k] + (f3 - 2 * f2 + f) * (c[k] - a[k]) / 2
        + (3 * f2 - 2 * f3) * c[k] + (f3 - f2) * (d[k] - b[k]) / 2
        for k in range(len(b))
    ]


def loft(rows, ring):
    per = 6
    steps = (len(rows) - 1) * per
    verts, faces, uvs = [], [], []
    for s in range(steps + 1):
        z, cx, cy, w, h, n, taper = hermite(rows, s / per)
        for r in range(ring):
            a = 2 * math.pi * r / ring
            c, q = math.cos(a), math.sin(a)
            y = math.copysign(abs(q) ** (2 / n), q)
            x = math.copysign(abs(c) ** (2 / n), c) * (1 - taper * (y * 0.5 + 0.5))
            verts.append((cx + x * w, cy + y * h, z))
            uvs.append((r / ring, s / steps))
            if s < steps:
                p, p1 = s * ring + r, s * ring + (r + 1) % ring
                faces.append((p, p + ring, p1 + ring, p1))
    for row, flip in ((0, False), (steps, True)):
        base = len(verts)
        cap = verts[row * ring:(row + 1) * ring]
        verts += cap
        uvs += [(0.5, row / steps)] * ring
        faces.append(tuple(range(base + ring - 1, base - 1, -1)) if flip else tuple(range(base, base + ring)))
    return verts, faces, uvs


def mirrored(part):
    verts, faces, uvs = part
    return [(-x, y, z) for x, y, z in verts], [tuple(reversed(f)) for f in faces], uvs


def smoothstep(x):
    return x * x * (3 - 2 * x)


def wing(w):
    half = 12

    def thick(x):
        return 2.6 * (0.2969 * math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1036 * x ** 4) + 0.02

    def camber(x):
        return 0.32 * x * (1 - x)

    xs = [smoothstep(i / half) for i in range(half + 1)]
    profile = [(x, thick(x) * w["thickness"] - camber(x)) for x in xs]
    profile += [(x, -thick(x) * w["thickness"] - camber(x)) for x in reversed(xs[1:-1])]
    ring, per, st = len(profile), 6, w["stations"]
    steps = (len(st) - 1) * per
    verts, faces, uvs = [], [], []
    for s in range(steps + 1):
        t = s / per
        i = min(len(st) - 2, int(t))
        f = smoothstep(t - i)
        px, pz, py, _, _ = hermite(st, t)
        chord = st[i][3] + (st[i + 1][3] - st[i][3]) * f
        angle = math.radians(st[i][4] + (st[i + 1][4] - st[i][4]) * f)
        for r, (qx, qy) in enumerate(profile):
            back = (qx * math.cos(angle) + qy * math.sin(angle)) * chord
            up = (qx * math.sin(angle) + qy * math.cos(angle)) * chord
            verts.append((px, py + up, pz - back))
            uvs.append((s / steps, r / ring))
            if s < steps:
                a, b = s * ring + r, s * ring + (r + 1) % ring
                faces.append((a, b, b + ring, a + ring))
    faces.append(tuple(range(ring - 1, -1, -1)))
    faces.append(tuple(range(steps * ring, (steps + 1) * ring)))
    return verts, faces, uvs


def plate(p, sign):
    t = p["thickness"] / 2
    if p["axis"] == "x":
        def to_car(a, b, d):
            return (sign * p["at"] - d, b, a)
    else:
        def to_car(a, b, d):
            return (a, p["at"] - d, b)
    outline = p["outline"]
    area = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(outline, outline[1:] + outline[:1]))
    if area < 0:
        outline = list(reversed(outline))
    n = len(outline)
    verts, faces, uvs = [], [], []

    def emit(points, face):
        base = len(verts)
        verts.extend(points)
        uvs.extend([(0.5 * (v[0] + v[1]), v[2]) for v in points])
        faces.append(tuple(base + i for i in face))

    emit([to_car(a, b, t) for a, b in outline], range(n))
    emit([to_car(a, b, -t) for a, b in outline], range(n - 1, -1, -1))
    for i in range(n):
        (a0, b0), (a1, b1) = outline[i], outline[(i + 1) % n]
        emit([to_car(a0, b0, -t), to_car(a1, b1, -t), to_car(a1, b1, t), to_car(a0, b0, t)], (0, 1, 2, 3))
    return verts, faces, uvs


def tube(points, radius, ring=14, per=8):
    steps = (len(points) - 1) * per
    centre = [Vector(hermite(points, s / per)) for s in range(steps + 1)]
    verts, faces, uvs = [], [], []
    ref = Vector((0, 1, 0.01)).normalized()
    for s, c in enumerate(centre):
        tangent = (centre[min(s + 1, steps)] - centre[max(s - 1, 0)]).normalized()
        side = tangent.cross(ref).normalized()
        ref = side.cross(tangent).normalized()
        for r in range(ring):
            a = 2 * math.pi * r / ring
            verts.append(tuple(c + (side * math.cos(a) + ref * math.sin(a)) * radius))
            uvs.append((r / ring, s / per))
            if s < steps:
                a0, b0 = s * ring + r, s * ring + (r + 1) % ring
                faces.append((a0, b0, b0 + ring, a0 + ring))
    return verts, faces, uvs


def box(cx, cy, cz, sx, sy, sz, matrix=None):
    verts, faces, uvs = [], [], []
    for axis in range(3):
        for sign in (-1, 1):
            u, v = (axis + 1) % 3, (axis + 2) % 3
            corners = [(-1, -1), (1, -1), (1, 1), (-1, 1)]
            if sign < 0:
                corners.reverse()
            base = len(verts)
            for a, b in corners:
                p = [0.0, 0.0, 0.0]
                p[axis], p[u], p[v] = sign, a, b
                q = Vector((cx + p[0] * sx / 2, cy + p[1] * sy / 2, cz + p[2] * sz / 2))
                verts.append(tuple(matrix @ q if matrix else q))
                uvs.append(((a + 1) / 2, (b + 1) / 2))
            faces.append(tuple(range(base, base + 4)))
    return verts, faces, uvs


def sphere(centre, scale, lon=(0, 1), lat=(0, 1), nu=36, nv=24):
    """Ellipsoid patch. lon = 0.25 faces +Z; lat runs from the top pole down."""
    verts, faces, uvs = [], [], []
    for j in range(nv + 1):
        t = math.pi * (lat[0] + (lat[1] - lat[0]) * j / nv)
        for i in range(nu + 1):
            p = 2 * math.pi * (lon[0] + (lon[1] - lon[0]) * i / nu)
            verts.append((centre[0] + scale[0] * math.sin(t) * math.cos(p), centre[1] + scale[1] * math.cos(t),
                          centre[2] + scale[2] * math.sin(t) * math.sin(p)))
            uvs.append((i / nu, 1 - j / nv))
            if i < nu and j < nv:
                a = j * (nu + 1) + i
                faces.append((a, a + 1, a + nu + 2, a + nu + 1))
    return verts, faces, uvs


def lathe(profile, outer, centre, seg=64):
    """Revolves (radius, axial) about the axle; positive axial points outboard."""
    verts, faces, uvs = [], [], []
    for j, (r, y) in enumerate(profile):
        for i in range(seg + 1):
            a = 2 * math.pi * i / seg
            verts.append((centre[0] + outer * y, centre[1] + r * math.cos(a), centre[2] + r * math.sin(a)))
            uvs.append((i / seg, j / (len(profile) - 1)))
            if i < seg and j < len(profile) - 1:
                p = j * (seg + 1) + i
                f = (p, p + 1, p + seg + 2, p + seg + 1)
                faces.append(f if outer > 0 else tuple(reversed(f)))
    return verts, faces, uvs


def strut(a, b, radius):
    a, b = Vector(a), Vector(b)
    d = (b - a).normalized()
    chord = d.cross(Vector((0, 1, 0))).normalized()
    thin = chord.cross(d).normalized()
    ring = 12
    verts, faces, uvs = [], [], []
    for s, c in enumerate((a, b)):
        for r in range(ring):
            t = 2 * math.pi * r / ring
            # Flattened, wing-like fairing.
            verts.append(tuple(c + chord * math.cos(t) * radius * 2.3 + thin * math.sin(t) * radius))
            uvs.append((r / ring, s))
    for r in range(ring):
        faces.append((r, (r + 1) % ring, ring + (r + 1) % ring, ring + r))
    return verts, faces, uvs


def quad(centre, right, up, w, h):
    c, r, u = Vector(centre), Vector(right).normalized() * w / 2, Vector(up).normalized() * h / 2
    return [tuple(c - r - u), tuple(c + r - u), tuple(c + r + u), tuple(c - r + u)], [(0, 1, 2, 3)], [(0, 0), (1, 0), (1, 1), (0, 1)]


def build_body(scene, shape, ring):
    scene.node("Body")
    for name in ("Chassis", "Cockpit", "EngineCover", "Sidepods", "Halo", "Mirrors", "Floor", "Diffuser", "FrontWing", "RearWing", "Driver", "RainLight"):
        scene.node(name, parent="Body")
    scene.node("RearWing_DRS_Flap", DRS_PIVOT, "Body")
    scene.node("SteeringWheel", STEERING_PIVOT, "Body")
    add = scene.add
    for l in shape["lofts"]:
        part = loft(l["rows"], ring)
        add(l["node"], l["mat"], *part)
        if l.get("mirror"):
            add(l["node"], l["mat"], *mirrored(part))
    for w in shape["wings"]:
        add(w["node"], w["mat"], *wing(w))
    for p in shape["plates"]:
        for sign in ((1, -1) if p.get("mirror") else (1,)):
            add(p["node"], p["mat"], *plate(p, sign), smooth=False)
    for t in shape["tubes"]:
        part = tube(t["points"], t["radius"])
        add(t["node"], t["mat"], *part)
        if t.get("mirror"):
            add(t["node"], t["mat"], *mirrored(part))

    ramp = [(-0.5, 0.058, -1.55), (0.5, 0.058, -1.55), (0.5, 0.31, -2.2), (-0.5, 0.31, -2.2)]
    flat = [(0, 0), (1, 0), (1, 1), (0, 1)]
    add("Diffuser", "MAT_Carbon", ramp, [(3, 2, 1, 0)], flat, smooth=False)
    add("Diffuser", "MAT_Carbon", [(x, y + 0.012, z) for x, y, z in ramp], [(0, 1, 2, 3)], flat, smooth=False)

    add("EngineCover", "MAT_Dark", *sphere((0, 0.835, -0.275), (0.088, 0.095, 0.02)))
    add("EngineCover", "MAT_Dark", *box(0, 0.985, -0.42, 0.2, 0.035, 0.07), smooth=False)
    for side in (-1, 1):
        add("Sidepods", "MAT_Dark", *box(side * 0.545, 0.5, 0.612, 0.34, 0.135, 0.04), smooth=False)
        # Rounded aero mirror shells instead of the fallback's plain boxes.
        shell = [[0.71, side * 0.55, 0.715, 0.05, 0.02, 3, 0], [0.69, side * 0.55, 0.715, 0.082, 0.034, 3.4, 0], [0.632, side * 0.55, 0.715, 0.085, 0.037, 4, 0]]
        add("Mirrors", "MAT_Paint", *loft(shell, 28))
        add("Mirrors", "MAT_Mirror", *quad((side * 0.55, 0.715, 0.6305), (1, 0, 0), (0, 1, 0), 0.15, 0.055)[:1],
            [(3, 2, 1, 0)], [(0, 0), (1, 0), (1, 1), (0, 1)], smooth=False)
        add("EngineCover", "MAT_Number", *quad((side * 0.0065, 0.79, -1.52), (0, 0, -side), (0, 1, 0), 0.2, 0.2), smooth=False)
    add("Driver", "MAT_Helmet", *sphere((0, 0.755, 0.02), (0.127, 0.138, 0.151)))
    add("Driver", "MAT_Visor", *sphere((0, 0.755, 0.02), (0.131, 0.142, 0.156), lon=(0.04, 0.46), lat=(0.36, 0.56), nu=28, nv=8))

    tilt = Matrix.Translation(Vector(STEERING_PIVOT)) @ Matrix.Rotation(-0.35, 4, "X")
    add("SteeringWheel", "MAT_Carbon", *box(0, 0, 0, 0.26, 0.11, 0.022, tilt), smooth=False)
    display = [tuple(tilt @ Vector(v)) for v in ((0.05, -0.02, -0.0125), (-0.05, -0.02, -0.0125), (-0.05, 0.036, -0.0125), (0.05, 0.036, -0.0125))]
    add("SteeringWheel", "MAT_Display", display, [(0, 1, 2, 3)], flat, smooth=False)
    for side in (-1, 1):
        grip = tube([(side * 0.132, -0.065, 0), (side * 0.137, 0, 0), (side * 0.13, 0.065, 0)], 0.017, 12, 4)
        add("SteeringWheel", "MAT_Dark", [tuple(tilt @ Vector(v)) for v in grip[0]], grip[1], grip[2])

    add("RainLight", "MAT_Dark", *box(0, 0.33, -2.2, 0.12, 0.15, 0.22), smooth=False)
    add("RainLight", "MAT_RainLight", *box(0, 0.33, -2.316, 0.07, 0.11, 0.012), smooth=False)
    lean = Matrix.Rotation(0.13, 4, "X")
    nose = quad((0, 0.514, 1.98), (-1, 0, 0), lean @ Vector((0, 0, 1)), 0.2, 0.2)
    add("Chassis", "MAT_Number", *nose, smooth=False)


def build_corner(scene, tag, x, z, radius, width, front):
    outer = 1 if x > 0 else -1
    h = width / 2
    c = (x, radius, z)
    hub, wheel, disc, arm = f"Hub_{tag}", f"Wheel_{tag}", f"BrakeDisc_{tag}", f"Suspension_{tag}"
    scene.node(hub, c)
    scene.node(wheel, c, hub)
    scene.node(disc, c, hub)
    tyre = [(0.236, -h * 0.86), (0.25, -h * 0.94), (0.262, -h * 0.98), (0.3, -h), (0.334, -h * 0.965), (radius - 0.012, -h * 0.9), (radius - 0.004, -h * 0.8),
            (radius, -h * 0.66), (radius, -h * 0.3), (radius, h * 0.3), (radius, h * 0.66), (radius - 0.004, h * 0.8), (radius - 0.012, h * 0.9),
            (0.334, h * 0.965), (0.3, h), (0.262, h * 0.98), (0.25, h * 0.94), (0.236, h * 0.86)]
    scene.add(wheel, "MAT_Tyre", *lathe(tyre, outer, c))
    for k in range(4):
        # Compound marking arcs on the sidewall.
        verts, faces, uvs = [], [], []
        for i in range(17):
            a = 0.13 + k * math.pi / 2 + 1.02 * i / 16
            for r in (0.287, 0.309):
                verts.append((c[0] + outer * (h + 0.0015), c[1] + r * math.cos(a), c[2] + r * math.sin(a)))
                uvs.append((i / 16, float(r > 0.3)))
            if i < 16:
                f = (2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2)
                faces.append(tuple(reversed(f)) if outer < 0 else f)
        scene.add(wheel, "MAT_TyreBand", verts, faces, uvs, smooth=False)
    scene.add(wheel, "MAT_Rim", *lathe([(0.2, -h * 0.9), (0.236, -h * 0.88), (0.226, -h * 0.5), (0.222, h * 0.5), (0.24, h * 0.88)], outer, c))
    scene.add(wheel, "MAT_Rim", *lathe([(0.24, h * 0.88), (0.232, h * 0.84), (0.215, h * 0.8), (0.208, h * 0.68)], outer, c))
    # The gap between lip and hub cap stays open so the glowing disc shows through the spokes.
    scene.add(wheel, "MAT_Rim", *lathe([(0.088, h * 0.54), (0.084, h * 0.72), (0.05, h * 0.66), (0.0001, h * 0.66)], outer, c))
    for i in range(10):
        m = Matrix.Translation(Vector(c)) @ Matrix.Rotation(i / 10 * 2 * math.pi, 4, "X")
        scene.add(wheel, "MAT_Metal", *box(outer * h * 0.72, 0.15, 0, 0.012, 0.14, 0.026, m), smooth=False)
    scene.add(wheel, "MAT_Metal", *lathe([(0.036, h * 0.55), (0.03, h * 0.84), (0.0001, h * 0.84)], outer, c, seg=6), smooth=False)

    dx = (c[0] + outer * h * 0.1, c[1], c[2])
    scene.add(disc, "MAT_Disc", *lathe([(0.075, -0.016), (0.075, 0.016)][::-1] + [(0.075, -0.016), (0.165, -0.016), (0.165, 0.016), (0.075, 0.016)], outer, dx, seg=56), smooth=False)
    scene.add(disc, "MAT_Metal", *box(dx[0], c[1] + 0.02, c[2] + (-0.15 if front else 0.15), 0.07, 0.15, 0.07), smooth=False)

    inner = 0.19 if front else 0.13
    p = Vector((outer * inner, 0.38, z))
    scene.node(arm, p)
    X = outer * (abs(x) - inner - h * 0.8)
    s = 1 if front else -1
    for a, b, r in (
        ((0, 0.08, 0.26), (X, 0.12, 0), 0.0095), ((0, 0.08, -0.26), (X, 0.12, 0), 0.0095),
        ((0, -0.13, 0.28), (X, -0.16, 0), 0.0095), ((0, -0.13, -0.28), (X, -0.16, 0), 0.0095),
        ((0, 0.09 if front else -0.12, 0.06), (X, -0.14 if front else 0.1, 0.02), 0.011),
        ((0, 0, 0.17 * s), (X, 0, 0.09 * s), 0.008),
    ):
        scene.add(arm, "MAT_Carbon", *strut(p + Vector(a), p + Vector(b), r))


def fix_normals():
    """Closed shells get outward normals; single-sided sheets keep the winding they were given."""
    for o in bpy.context.scene.objects:
        if o.type != "MESH":
            continue
        bm = bmesh.new()
        bm.from_mesh(o.data)
        seen = set()
        for face in bm.faces:
            if face in seen:
                continue
            island, stack = [], [face]
            seen.add(face)
            while stack:
                f = stack.pop()
                island.append(f)
                for e in f.edges:
                    for g in e.link_faces:
                        if g not in seen:
                            seen.add(g)
                            stack.append(g)
            if all(len(e.link_faces) == 2 for f in island for e in f.edges):
                bmesh.ops.recalc_face_normals(bm, faces=island)
        bm.to_mesh(o.data)
        bm.free()


def main():
    args = parse_args()
    shape = load_shape()
    scene = Scene()
    build_body(scene, shape, args.segments)
    for w in WHEELS:
        build_corner(scene, *w)
    scene.build()
    fix_normals()
    args.output.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=str(args.output), export_format="GLB", export_yup=True, export_apply=True, export_normals=True,
        export_texcoords=True, export_materials="EXPORT", export_animations=False, export_cameras=False, export_lights=False,
    )
    tris = sum(len(o.data.polygons) for o in bpy.context.scene.objects if o.type == "MESH")
    print(f"Wrote {args.output} ({args.output.stat().st_size / 1024:.0f} KiB, {tris} triangles)")


if __name__ == "__main__":
    main()
