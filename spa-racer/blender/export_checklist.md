# Export checklist

## Scripted export

```sh
blender --background --python blender/generate_f1_car.py
blender --background --python blender/generate_spa_track.py -- --blend spa_reference.blend
```

Without a Blender install, on Python 3.11: `pip install "bpy>=4.2,<5"`, then `python blender/generate_f1_car.py`.

## Before a manual export

- [ ] Scene units are metric, unit scale 1.0. The car is about 5.4 m long and 2.0 m wide.
- [ ] The car faces **-Y** in Blender (numpad 1 shows the nose).
- [ ] The origin of the scene is on the ground under the centre of gravity.
- [ ] Rotation and scale are applied on every object (Ctrl+A).
- [ ] Origins match the pivot table in `ASSET_CONTRACT.md`: wheel centres, DRS hinge, steering boss, wishbone roots.
- [ ] Node names match exactly, with no `.001` suffixes.
- [ ] Material names use the `MAT_*` slots.
- [ ] Normals face outwards (Overlays > Face Orientation shows blue). The game culls back faces.
- [ ] Meshes are triangulated, or have a Triangulate modifier, so shading matches between tools.
- [ ] No sponsor logos, team names or other protected marks.

## glTF export settings

- [ ] Format: glTF Binary (`.glb`)
- [ ] Transform: +Y Up **on**
- [ ] Mesh: Apply Modifiers **on**, UVs **on**, Normals **on**
- [ ] Animation, cameras, lights: **off**
- [ ] Compression: **off** (the loader has no Draco or Meshopt decoder)

## After the export

- [ ] The car is under 80k triangles and 3 MB.
- [ ] The Settings panel in the game reads "Car mesh: glb". If it reads "procedural", the browser console names the missing nodes.
- [ ] Wheels spin about their centres, the front wheels steer, and the DRS flap opens upwards from its rear edge.
