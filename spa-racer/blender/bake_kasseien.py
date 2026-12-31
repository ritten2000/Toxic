"""Looks straight down on a scanned strip of Belgian cobbles: writes its colours and its heights for weave_kasseien.py.

"Parking area in Antwerp Belgium" by wimwouters (https://sketchfab.com/3d-models/parking-area-in-antwerp-belgium-036f11046b344a5b817251355b9f8b61)
is licensed under CC BY 4.0 (http://creativecommons.org/licenses/by/4.0/).

Run: blender -b -P bake_kasseien.py -- parking_area_in_antwerp_belgium.glb out_folder
"""
import math
import sys

import bpy
import numpy as np
from mathutils import Matrix, Vector

SCAN, OUT = sys.argv[sys.argv.index('--') + 1:][:2]
PER_METRE = 220

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SCAN)
scene = bpy.context.scene
meshes = [o for o in bpy.data.objects if o.type == 'MESH']
points = []
for o in meshes:
    at = np.empty(len(o.data.vertices) * 3)
    o.data.vertices.foreach_get('co', at)
    world = np.array(o.matrix_world)
    points.append(at.reshape(-1, 3) @ world[:3, :3].T + world[:3, 3])
points = np.concatenate(points)
middle = points.mean(0)
# Level, with the length of the strip along X: the main directions of all points.
_, _, axes = np.linalg.svd((points - middle)[::7], full_matrices=False)
if axes[2][2] < 0:
    axes[2] *= -1
axes[1] = np.cross(axes[2], axes[0])
turn = Matrix(np.block([[axes, np.zeros((3, 1))], [np.zeros((1, 3)), np.ones((1, 1))]]).tolist()) @ Matrix.Translation(-Vector(middle))
flat = (points - middle) @ axes.T
low, high = flat.min(0), flat.max(0)
print('SIZE', high - low)
for o in meshes:
    o.matrix_world = turn @ o.matrix_world

camera = bpy.data.objects.new('Camera', bpy.data.cameras.new('Camera'))
scene.collection.objects.link(camera)
scene.camera = camera
camera.data.type = 'ORTHO'
span = high - low
camera.data.ortho_scale = max(span[0], span[1])
camera.location = ((low[0] + high[0]) / 2, (low[1] + high[1]) / 2, high[2] + 5)
scene.render.resolution_x = round(span[0] * PER_METRE)
scene.render.resolution_y = round(span[1] * PER_METRE)
scene.render.film_transparent = True
scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.cycles.samples = 4
scene.cycles.use_denoising = False
scene.cycles.max_bounces = 0
scene.view_settings.view_transform = 'Raw'
scene.render.image_settings.file_format = 'OPEN_EXR'
scene.render.image_settings.color_mode = 'RGBA'

material = meshes[0].data.materials[0]
nodes, links = material.node_tree.nodes, material.node_tree.links
picture = next(n for n in nodes if n.type == 'TEX_IMAGE')
output = next(n for n in nodes if n.type == 'OUTPUT_MATERIAL')
glow = nodes.new('ShaderNodeEmission')
links.new(glow.outputs[0], output.inputs['Surface'])
place = nodes.new('ShaderNodeNewGeometry')
split = nodes.new('ShaderNodeSeparateXYZ')
links.new(place.outputs['Position'], split.inputs[0])
raise_ = nodes.new('ShaderNodeMath')
raise_.operation = 'SUBTRACT'
raise_.inputs[1].default_value = float(low[2])
links.new(split.outputs['Z'], raise_.inputs[0])
for name, source in (('colour', picture.outputs['Color']), ('height', raise_.outputs[0])):
    links.new(source, glow.inputs['Color'])
    scene.render.filepath = f'{OUT}/{name}.exr'
    bpy.ops.render.render(write_still=True)
    image = bpy.data.images.load(scene.render.filepath)
    pixels = np.empty(len(image.pixels), 'f4')
    image.pixels.foreach_get(pixels)
    np.save(f'{OUT}/{name}.npy', pixels.reshape(image.size[1], image.size[0], 4)[::-1])
