#!/usr/bin/env python3
"""Exports the circuit as a modelling reference: public/models/spa_track.glb (headless Blender 4.x).

    blender --background --python blender/generate_spa_track.py -- [--output PATH] [--blend PATH]

Reads the control points from src/track/SpaSpline.ts. The .glb holds:
  REF_Asphalt                   scale and elevation reference, ignored by the game
  CORNER_<name>                 empties on the centre line, ignored by the game
  SCENERY_Footbridge            sample prop; every SCENERY_* node is added to the live scene
Save a .blend with --blend (it also holds the REF_CentreLine curve), model your own SCENERY_* objects against the ribbon, and export again.
"""
import argparse
import math
import re
import sys
from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "src" / "track" / "SpaSpline.ts"
HALF_WIDTH = 6.6
BRIDGE_AT = 1620.0


def parse_args():
    # Blender passes script arguments after "--"; the bpy wheel uses a plain command line.
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else ([] if bpy.app.binary_path else sys.argv[1:])
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--output", type=Path, default=ROOT / "public" / "models" / "spa_track.glb")
    p.add_argument("--blend", type=Path, help="also save an editable .blend file")
    return p.parse_args(argv)


def load():
    text = SOURCE.read_text(encoding="utf-8")
    block = re.search(r"// @spa-data-begin.*?=\s*\[(.*?)\];.*?// @spa-data-end", text, re.S)
    if not block:
        raise SystemExit("SpaSpline.ts has no @spa-data block")
    v = [float(n) for n in re.findall(r"-?\d+(?:\.\d+)?", block.group(1))]
    points = [Vector(v[i:i + 3]) for i in range(0, len(v), 3)]
    corners = [(n, float(s)) for n, s in re.findall(r"\{ name: '([^']+)', s: ([\d.]+) \}", text)]
    return points, corners


def catmull_rom(points, per=8):
    """Closed centripetal Catmull-Rom, the same formulation as THREE.CatmullRomCurve3."""
    out, n = [], len(points)
    for i in range(n):
        p0, p1, p2, p3 = (points[(i + k) % n] for k in (-1, 0, 1, 2))
        d0, d1, d2 = (max((b - a).length_squared ** 0.25, 1e-4) for a, b in ((p0, p1), (p1, p2), (p2, p3)))
        t1 = ((p1 - p0) / d0 - (p2 - p0) / (d0 + d1) + (p2 - p1) / d1) * d1
        t2 = ((p2 - p1) / d1 - (p3 - p1) / (d1 + d2) + (p3 - p2) / d2) * d1
        for k in range(per):
            t = k / per
            out.append(p1 + t1 * t + (-3 * p1 + 3 * p2 - 2 * t1 - t2) * t * t + (2 * p1 - 2 * p2 + t1 + t2) * t ** 3)
    return out


def to_blender(v):
    # Game space is Y-up; the exporter maps Blender (x, y, z) to (x, z, -y).
    return Vector((v.x, -v.z, v.y))


def mesh_object(name, verts, faces, material=None):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([to_blender(v) for v in verts], [], faces)
    mesh.update()
    if material:
        mesh.materials.append(material)
    o = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(o)
    return o


def make_material(name, rgb, roughness):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (*rgb, 1)
    bsdf.inputs["Roughness"].default_value = roughness
    return m


def main():
    args = parse_args()
    points, corners = load()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    line = catmull_rom(points)
    n = len(line)
    cumulative = [0.0]
    for a, b in zip(line, line[1:] + line[:1]):
        cumulative.append(cumulative[-1] + math.hypot(b.x - a.x, b.z - a.z))
    print(f"Lap length {cumulative[-1]:.1f} m, relief {max(p.y for p in line) - min(p.y for p in line):.1f} m")

    def frame(i):
        t = line[(i + 1) % n] - line[(i - 1) % n]
        t.y = 0
        t.normalize()
        return t, Vector((-t.z, 0, t.x))

    verts, faces = [], []
    for i, p in enumerate(line):
        right = frame(i)[1]
        verts += [p - right * HALF_WIDTH, p + right * HALF_WIDTH]
        a, b = 2 * i, 2 * ((i + 1) % n)
        faces.append((a, a + 1, b + 1, b))
    mesh_object("REF_Asphalt", verts, faces, make_material("REF_Tarmac", (0.06, 0.06, 0.065), 0.9))

    curve = bpy.data.curves.new("REF_CentreLine", "CURVE")
    curve.dimensions = "3D"
    spline = curve.splines.new("POLY")
    spline.points.add(n - 1)
    for sp, p in zip(spline.points, line):
        sp.co = (*to_blender(p), 1)
    spline.use_cyclic_u = True
    bpy.context.scene.collection.objects.link(bpy.data.objects.new("REF_CentreLine", curve))

    def index_at(s):
        return min(range(n), key=lambda i: abs(cumulative[i] - s))

    for name, s in corners:
        i = index_at(s)
        o = bpy.data.objects.new("CORNER_" + re.sub(r"\W+", "_", name), None)
        o.empty_display_size = 8
        o.location = to_blender(line[i])
        bpy.context.scene.collection.objects.link(o)

    # Footbridge: deck, parapets and two towers, clear of the barriers.
    i = index_at(BRIDGE_AT)
    along, right = frame(i)
    up = Vector((0, 1, 0))
    base = line[i]
    verts, faces = [], []

    def add_box(cx, cy, cz, sx, sy, sz):
        o = len(verts)
        for x in (-1, 1):
            for y in (-1, 1):
                for z in (-1, 1):
                    verts.append(base + right * (cx + x * sx / 2) + up * (cy + y * sy / 2) + along * (cz + z * sz / 2))
        # right x up = -along, so this frame is left-handed; winding is chosen to face outwards.
        for f in ((0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)):
            faces.append(tuple(o + k for k in f))

    span = 80.0
    add_box(0, 8.2, 0, span, 0.5, 3.4)
    for z in (-1.65, 1.65):
        add_box(0, 9.0, z, span, 1.2, 0.1)
    for x in (-span / 2, span / 2):
        add_box(x, 2.5, 0, 2.6, 13.0, 3.8)
    bridge = mesh_object("SCENERY_Footbridge", verts, faces, make_material("SCENERY_Steel", (0.32, 0.36, 0.38), 0.55))
    bpy.context.view_layer.objects.active = bridge
    bridge.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")

    args.output.parent.mkdir(parents=True, exist_ok=True)
    if args.blend:
        bpy.ops.wm.save_as_mainfile(filepath=str(args.blend.resolve()))
    bpy.ops.export_scene.gltf(filepath=str(args.output), export_format="GLB", export_yup=True, export_apply=True, export_animations=False)
    print(f"Wrote {args.output} ({args.output.stat().st_size / 1024:.0f} KiB)")


if __name__ == "__main__":
    main()
