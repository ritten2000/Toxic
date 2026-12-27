# Asset contract

The game loads two optional files from `public/models/`. If a file is absent, is not a binary glTF, or lacks a required node, the game logs a warning and uses procedural geometry.

| File | Written by | Used for |
| --- | --- | --- |
| `f1_car_base.glb` | `generate_f1_car.py` | The player car |
| `spa_track.glb` | `generate_spa_track.py` | `SCENERY_*` nodes only. The driveable surface always comes from `SpaSpline.ts`, because physics and shaders depend on it |

`src/cars/CarBuilder.ts` (`REQUIRED_NODES`, `WHEEL_LAYOUT`) is the authority for the names and positions below.

## Space and units

- 1 unit = 1 metre. In the `.glb`: +Y up, +Z forward, +X to the car's **left**.
- In Blender: +Z up, forward is **-Y**. The exporter converts when "+Y Up" is on.
- Car origin: on the ground, under the centre of gravity (1.962 m behind the front axle).

## Car nodes

Pivots are in glTF car space (x, y, z).

| Node | Parent | Pivot | Motion |
| --- | --- | --- | --- |
| `Body` | scene | 0, 0, 0 | Heave, pitch, roll |
| `Chassis`, `EngineCover`, `Sidepods`, `Cockpit`, `Mirrors`, `Floor`, `Diffuser` | `Body` | 0, 0, 0 | None |
| `Halo`, `FrontWing`, `RearWing` | `Body` | 0, 0, 0 | None |
| `RearWing_DRS_Flap` | `Body` | 0, 0.99, -2.365 (hinge on the trailing edge) | Rotates about X, 0 to -0.56 rad |
| `SteeringWheel` | `Body` | 0, 0.675, 0.47 | Rotates about Z |
| `Driver` | `Body` | 0, 0, 0 | Leans about Z; hidden in the cockpit camera |
| `RainLight` | `Body` | 0, 0, 0 | `MAT_RainLight` flashes at 4 Hz |
| `Hub_FL`, `Hub_FR` | scene | ±0.80, 0.36, 1.962 (FL is +X) | Steers about Y, travels in Y |
| `Hub_RL`, `Hub_RR` | scene | ±0.77, 0.36, -1.638 | Travels in Y |
| `Wheel_FL` … `Wheel_RR` | its `Hub_*` | wheel centre | Spins about X |
| `BrakeDisc_FL` … `BrakeDisc_RR` | its `Hub_*` | wheel centre | `MAT_Disc` glows per corner |
| `Suspension_FL` … `Suspension_RR` | scene | ±0.19 front or ±0.13 rear, 0.38, axle z | Rotates about Z with travel |

Required: `Body`, `Chassis`, `Halo`, `FrontWing`, `RearWing`, `RearWing_DRS_Flap`, `SteeringWheel`, `Driver`, `RainLight`, and all sixteen per-corner nodes. The rest are optional.

Leave rotation and scale applied (0 and 1) on every node, since the game overwrites node rotations.

## Material slots

The game matches materials **by name** and replaces them with its own shaders. Colours set in Blender are previews. An unknown name renders mid-grey.

| Slot | Runtime material |
| --- | --- |
| `MAT_Paint` | Livery shader with clearcoat. Colours follow the node name and car-space position, so no UVs are needed |
| `MAT_Carbon` | Twill weave, triplanar in object space |
| `MAT_Number` | Race number. Needs UVs 0-1 across the plate, reading left to right |
| `MAT_Disc` | Brushed disc with thermal emission. Must sit under `BrakeDisc_*` |
| `MAT_Tyre`, `MAT_TyreBand` | Rubber; the band is yellow in the dry and blue in the wet |
| `MAT_Rim`, `MAT_Metal` | Brushed metal. Needs UVs |
| `MAT_Helmet`, `MAT_Visor`, `MAT_Mirror`, `MAT_Display`, `MAT_Dark`, `MAT_Plank`, `MAT_RainLight` | Fixed materials |

## UV channels

- `UVMap` (exported as `TEXCOORD_0`): surface UVs, used by the slots marked above.
- `TEXCOORD_1`: free for baked ambient occlusion. Not read today.

## Texture packing

No textures ship today, because the runtime materials are procedural. To add baked maps, follow glTF 2.0 so that Blender's exporter and three.js agree, then assign them in `CarBuilder.finalise`:

| Map | Channels | Colour space |
| --- | --- | --- |
| Base colour | RGB colour, A opacity | sRGB |
| ORM | R occlusion, G roughness, B metalness | Linear |
| Normal | Tangent space, OpenGL convention (+Y green) | Linear |
| Emissive | RGB | sRGB |

## Shared shape data

The car tables sit between `@car-data-begin` and `@car-data-end` in `CarBuilder.ts`, and the circuit points between `@spa-data-begin` and `@spa-data-end` in `SpaSpline.ts`. The Python scripts parse those blocks, so edit the tables there and re-run the script. Parts built directly in code (wheels, suspension, driver, mirrors) exist in both languages and must be changed in both.
