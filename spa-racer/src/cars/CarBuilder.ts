import {
  BoxGeometry, BufferGeometry, CatmullRomCurve3, Color, CylinderGeometry, DoubleSide, ExtrudeGeometry, Float32BufferAttribute, Group,
  LatheGeometry, MathUtils, Matrix4, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, Object3D, PlaneGeometry,
  RingGeometry, Shape, SphereGeometry, TubeGeometry, Vector2, Vector3, type Material, type Texture,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CarStyle } from './CarStyle.ts';
import { WingDamage } from './WingDamage.ts';
import { wearTyre } from '../shaders/TyreTread.ts';
import { ledLamp } from '../vfx/TailLights.ts';
import { WheelDisplay } from './SteeringWheel.ts';
import { addDetails } from './CarDetails.ts';
import { occlude, openAir } from './Occlusion.ts';
import { DriverFigure } from './DriverFigure.ts';
import { LiverySystem } from './LiverySystem.ts';

type Row = readonly number[];
interface Loft { node: string; mat: string; mirror?: boolean; rows: readonly Row[] }
interface Wing { node: string; mat: string; thickness: number; stations: readonly Row[] }
interface Plate { node: string; mat: string; axis: 'x' | 'y'; at: number; thickness: number; mirror?: boolean; outline: readonly Row[] }
interface Tube { node: string; mat: string; radius: number; mirror?: boolean; points: readonly Row[] }
interface CarShape { lofts: readonly Loft[]; wings: readonly Wing[]; plates: readonly Plate[]; tubes: readonly Tube[] }

/**
 * Car surface definition in metres. Car space: +X left, +Y up, +Z forward, origin on the ground under
 * the centre of gravity. blender/generate_f1_car.py parses the JSON between the markers, so the
 * procedural mesh and the .glb always describe the same car. Keep it strict JSON.
 *
 * lofts   rows: z, centreX, centreY, halfWidth, halfHeight, superellipse exponent, top taper
 * wings   stations: x, leadingEdgeZ, leadingEdgeY, chord, angle in degrees (trailing edge up)
 * plates  outline: (z, y) for axis x, (x, z) for axis y, extruded about "at"
 * tubes   centre-line points: x, y, z
 */
// @car-data-begin
const CAR_SHAPE_JSON = `
{
  "lofts": [
    {"node": "Chassis", "mat": "MAT_Paint", "rows": [
      [2.86, 0, 0.235, 0.075, 0.035, 2.4, 0.0], [2.74, 0, 0.25, 0.115, 0.062, 2.6, 0.05], [2.45, 0, 0.30, 0.145, 0.088, 2.8, 0.1],
      [2.0, 0, 0.385, 0.175, 0.125, 3.2, 0.12], [1.55, 0, 0.42, 0.215, 0.18, 3.6, 0.14], [1.1, 0, 0.39, 0.27, 0.26, 3.8, 0.16],
      [0.72, 0, 0.365, 0.325, 0.295, 3.8, 0.18], [0.45, 0, 0.335, 0.35, 0.265, 3.8, 0.1], [0.1, 0, 0.33, 0.36, 0.26, 3.6, 0.08],
      [-0.25, 0, 0.36, 0.35, 0.295, 3.4, 0.2], [-0.6, 0, 0.36, 0.31, 0.29, 3.0, 0.3], [-1.2, 0, 0.315, 0.2, 0.25, 2.8, 0.3],
      [-1.75, 0, 0.3, 0.115, 0.185, 2.8, 0.2], [-2.12, 0, 0.32, 0.07, 0.1, 2.8, 0.1]]},
    {"node": "EngineCover", "mat": "MAT_Paint", "rows": [
      [-0.28, 0, 0.83, 0.115, 0.125, 2.6, 0.12], [-0.42, 0, 0.8, 0.135, 0.16, 2.5, 0.25], [-0.7, 0, 0.72, 0.165, 0.215, 2.3, 0.4],
      [-1.1, 0, 0.61, 0.17, 0.225, 2.2, 0.5], [-1.5, 0, 0.51, 0.13, 0.19, 2.2, 0.5], [-1.85, 0, 0.44, 0.085, 0.13, 2.2, 0.4],
      [-2.1, 0, 0.4, 0.05, 0.07, 2.2, 0.2]]},
    {"node": "Sidepods", "mat": "MAT_Paint", "mirror": true, "rows": [
      [0.62, 0.545, 0.5, 0.21, 0.1, 4.5, 0.02], [0.52, 0.545, 0.47, 0.235, 0.14, 4.2, 0.03], [0.25, 0.535, 0.405, 0.25, 0.2, 3.8, 0.08],
      [-0.2, 0.505, 0.33, 0.25, 0.245, 3.4, 0.16], [-0.7, 0.43, 0.28, 0.23, 0.21, 3.0, 0.26], [-1.15, 0.32, 0.23, 0.18, 0.155, 2.7, 0.3],
      [-1.5, 0.225, 0.2, 0.115, 0.1, 2.5, 0.2], [-1.7, 0.17, 0.195, 0.06, 0.05, 2.4, 0.0]]},
    {"node": "Cockpit", "mat": "MAT_Dark", "rows": [
      [0.66, 0, 0.625, 0.08, 0.012, 2.4, 0], [0.52, 0, 0.595, 0.2, 0.02, 3.0, 0], [0.3, 0, 0.58, 0.25, 0.024, 3.2, 0],
      [-0.05, 0, 0.6, 0.255, 0.03, 3.2, 0], [-0.26, 0, 0.64, 0.2, 0.03, 3.0, 0]]},
    {"node": "Cockpit", "mat": "MAT_Dark", "mirror": true, "rows": [
      [0.42, 0.262, 0.64, 0.03, 0.02, 2.4, 0], [0.25, 0.268, 0.665, 0.052, 0.05, 2.6, 0], [-0.05, 0.255, 0.69, 0.07, 0.075, 2.8, 0],
      [-0.3, 0.19, 0.7, 0.085, 0.085, 2.6, 0]]}
  ],
  "wings": [
    {"node": "FrontWing", "mat": "MAT_Carbon", "thickness": 0.1, "stations": [[-0.95, 2.6, 0.095, 0.3, 4], [-0.5, 2.78, 0.075, 0.26, 3], [0, 2.9, 0.09, 0.24, 0], [0.5, 2.78, 0.075, 0.26, 3], [0.95, 2.6, 0.095, 0.3, 4]]},
    {"node": "FrontWing", "mat": "MAT_Paint", "thickness": 0.09, "stations": [[-0.95, 2.34, 0.13, 0.16, 16], [-0.5, 2.54, 0.12, 0.16, 18], [-0.16, 2.66, 0.13, 0.13, 10], [0.16, 2.66, 0.13, 0.13, 10], [0.5, 2.54, 0.12, 0.16, 18], [0.95, 2.34, 0.13, 0.16, 16]]},
    {"node": "FrontWing", "mat": "MAT_Paint", "thickness": 0.08, "stations": [[-0.95, 2.21, 0.185, 0.13, 26], [-0.5, 2.4, 0.182, 0.15, 28], [-0.2, 2.53, 0.17, 0.11, 18]]},
    {"node": "FrontWing", "mat": "MAT_Paint", "thickness": 0.08, "stations": [[0.2, 2.53, 0.17, 0.11, 18], [0.5, 2.4, 0.182, 0.15, 28], [0.95, 2.21, 0.185, 0.13, 26]]},
    {"node": "FrontWing", "mat": "MAT_Carbon", "thickness": 0.07, "stations": [[-0.95, 2.11, 0.245, 0.1, 38], [-0.55, 2.28, 0.258, 0.13, 40], [-0.24, 2.42, 0.215, 0.08, 26]]},
    {"node": "FrontWing", "mat": "MAT_Carbon", "thickness": 0.07, "stations": [[0.24, 2.42, 0.215, 0.08, 26], [0.55, 2.28, 0.258, 0.13, 40], [0.95, 2.11, 0.245, 0.1, 38]]},
    {"node": "RearWing", "mat": "MAT_Carbon", "thickness": 0.11, "stations": [[-0.49, -1.92, 0.835, 0.3, 14], [-0.25, -1.9, 0.79, 0.31, 13], [0, -1.89, 0.78, 0.31, 12], [0.25, -1.9, 0.79, 0.31, 13], [0.49, -1.92, 0.835, 0.3, 14]]},
    {"node": "RearWing_DRS_Flap", "mat": "MAT_Paint", "thickness": 0.08, "stations": [[-0.485, -2.215, 0.875, 0.19, 38], [0, -2.215, 0.87, 0.19, 38], [0.485, -2.215, 0.875, 0.19, 38]]},
    {"node": "RearWing", "mat": "MAT_Carbon", "thickness": 0.1, "stations": [[-0.4, -2.0, 0.42, 0.16, 18], [0, -1.98, 0.4, 0.17, 22], [0.4, -2.0, 0.42, 0.16, 18]]}
  ],
  "plates": [
    {"node": "Floor", "mat": "MAT_Carbon", "axis": "y", "at": 0.062, "thickness": 0.022, "outline": [[0.2, 1.32], [0.33, 1.1], [0.62, 0.95], [0.78, 0.72], [0.79, -0.7], [0.72, -0.95], [0.5, -1.28], [0.5, -1.72], [-0.5, -1.72], [-0.5, -1.28], [-0.72, -0.95], [-0.79, -0.7], [-0.78, 0.72], [-0.62, 0.95], [-0.33, 1.1], [-0.2, 1.32]]},
    {"node": "Floor", "mat": "MAT_Plank", "axis": "y", "at": 0.043, "thickness": 0.016, "outline": [[0.15, 1.3], [0.15, -1.6], [-0.15, -1.6], [-0.15, 1.3]]},
    {"node": "Floor", "mat": "MAT_Carbon", "axis": "x", "at": 0.775, "thickness": 0.012, "mirror": true, "outline": [[0.7, 0.07], [0.55, 0.13], [-0.3, 0.135], [-0.72, 0.11], [-0.78, 0.07]]},
    {"node": "FrontWing", "mat": "MAT_Paint", "axis": "x", "at": 0.955, "thickness": 0.014, "mirror": true, "outline": [[2.62, 0.06], [2.6, 0.17], [2.42, 0.27], [2.05, 0.315], [1.99, 0.29], [2.03, 0.06]]},
    {"node": "RearWing", "mat": "MAT_Paint", "axis": "x", "at": 0.495, "thickness": 0.016, "mirror": true, "outline": [[-1.84, 0.62], [-1.83, 0.9], [-1.9, 0.985], [-2.4, 1.015], [-2.43, 0.96], [-2.4, 0.66], [-2.22, 0.42], [-2.2, 0.26], [-2.02, 0.26], [-1.98, 0.46]]},
    {"node": "EngineCover", "mat": "MAT_Paint", "axis": "x", "at": 0, "thickness": 0.01, "outline": [[-0.75, 0.88], [-1.0, 0.9], [-1.78, 0.83], [-1.84, 0.76], [-1.8, 0.5], [-1.2, 0.7]]},
    {"node": "RearWing", "mat": "MAT_Carbon", "axis": "x", "at": 0.07, "thickness": 0.014, "mirror": true, "outline": [[-1.72, 0.44], [-1.86, 0.74], [-1.96, 0.8], [-2.06, 0.8], [-1.96, 0.7], [-1.9, 0.44]]},
    {"node": "Diffuser", "mat": "MAT_Carbon", "axis": "x", "at": 0.5, "thickness": 0.014, "mirror": true, "outline": [[-1.45, 0.06], [-1.7, 0.18], [-2.2, 0.33], [-2.24, 0.2], [-1.8, 0.055]]},
    {"node": "Diffuser", "mat": "MAT_Carbon", "axis": "x", "at": 0.3, "thickness": 0.01, "mirror": true, "outline": [[-1.6, 0.06], [-2.18, 0.29], [-2.2, 0.21], [-1.8, 0.055]]},
    {"node": "Diffuser", "mat": "MAT_Carbon", "axis": "x", "at": 0.12, "thickness": 0.01, "mirror": true, "outline": [[-1.6, 0.06], [-2.18, 0.29], [-2.2, 0.21], [-1.8, 0.055]]}
  ],
  "tubes": [
    {"node": "Halo", "mat": "MAT_Carbon", "radius": 0.027, "points": [[0.29, 0.69, -0.3], [0.335, 0.8, -0.12], [0.325, 0.855, 0.15], [0.23, 0.865, 0.45], [0, 0.862, 0.62], [-0.23, 0.865, 0.45], [-0.325, 0.855, 0.15], [-0.335, 0.8, -0.12], [-0.29, 0.69, -0.3]]},
    {"node": "Halo", "mat": "MAT_Carbon", "radius": 0.021, "points": [[0, 0.86, 0.62], [0, 0.78, 0.74], [0, 0.65, 0.9]]},
    {"node": "Mirrors", "mat": "MAT_Carbon", "radius": 0.008, "mirror": true, "points": [[0.3, 0.6, 0.62], [0.42, 0.69, 0.66], [0.5, 0.71, 0.66]]}
  ]
}`;
// @car-data-end

const CAR_SHAPE = JSON.parse(CAR_SHAPE_JSON) as CarShape;

/** Wheel centres and sizes. Order FL, FR, RL, RR; must match VehiclePhysics. */
export const WHEEL_LAYOUT = [
  { tag: 'FL', x: 0.8, z: 1.962, radius: 0.36, width: 0.3, front: true },
  { tag: 'FR', x: -0.8, z: 1.962, radius: 0.36, width: 0.3, front: true },
  { tag: 'RL', x: 0.77, z: -1.638, radius: 0.36, width: 0.385, front: false },
  { tag: 'RR', x: -0.77, z: -1.638, radius: 0.36, width: 0.385, front: false },
] as const;

/** Hinge line of the DRS flap: its trailing upper edge. */
const DRS_PIVOT = new Vector3(0, 0.99, -2.365);
const STEERING_PIVOT = new Vector3(0, 0.675, 0.47);

export interface CarRig {
  readonly root: Group;
  /** Sprung mass: everything except hubs and suspension. */
  readonly body: Object3D;
  readonly hubs: readonly Object3D[];
  readonly wheels: readonly Object3D[];
  readonly suspension: readonly Object3D[];
  readonly drsFlap: Object3D;
  readonly steeringWheel: Object3D;
  readonly driver: Object3D;
  readonly figure: DriverFigure;
  readonly halo: Object3D;
  /** One material per corner so each disc glows independently. */
  readonly discMaterials: readonly MeshStandardMaterial[];
  /** Level of the rear light, 0..1. */
  readonly rainLight: { value: number };
  /** Motion blur of the tyre marks, 0..1, for all four wheels. */
  readonly tyreBlur: { value: number };
  /** How far the tyres are worn, 0..1. */
  readonly tyreUsed: { value: number };
  readonly wings: WingDamage;
  /** Bodywork of the series. */
  readonly style: CarStyle;
  readonly tyreBand: MeshStandardMaterial;
  readonly livery: LiverySystem;
  readonly display: WheelDisplay;
  readonly source: 'glb' | 'procedural';
}

const REQUIRED_NODES = [
  'Body', 'Chassis', 'Halo', 'FrontWing', 'RearWing', 'RearWing_DRS_Flap', 'SteeringWheel', 'Driver', 'RainLight',
  ...WHEEL_LAYOUT.flatMap(({ tag }) => [`Hub_${tag}`, `Wheel_${tag}`, `BrakeDisc_${tag}`, `Suspension_${tag}`]),
];

/** Assembles the car from f1_car_base.glb when it honours the contract, else from code. */
export class CarBuilder {
  static build(glb: Group | null, brushed: Texture): CarRig {
    if (glb) {
      const missing = REQUIRED_NODES.filter((n) => !glb.getObjectByName(n));
      if (missing.length === 0) return CarBuilder.finalise(glb, brushed, 'glb');
      console.warn(`[CarBuilder] f1_car_base.glb lacks ${missing.join(', ')}; using the procedural car.`);
    }
    return CarBuilder.finalise(CarBuilder.procedural(), brushed, 'procedural');
  }

  /** Swaps MAT_* placeholders for runtime materials, bakes livery coordinates and indexes the nodes. */
  private static finalise(source: Group, brushed: Texture, kind: CarRig['source']): CarRig {
    const root = new Group();
    root.name = 'F1Car';
    root.add(source);
    root.updateMatrixWorld(true);
    const node = (name: string): Object3D => {
      const found = root.getObjectByName(name);
      if (!found) throw new Error(`Car node "${name}" is missing`);
      return found;
    };
    const figure = new DriverFigure(node('Body'), node('Driver'), node('SteeringWheel'));
    root.updateMatrixWorld(true);
    const livery = new LiverySystem(brushed);
    const discs = WHEEL_LAYOUT.map(() => new MeshStandardMaterial({ color: 0x3b3a3a, roughness: 0.55, metalness: 0.4, normalMap: brushed, emissive: new Color(1, 0.16, 0.015), emissiveIntensity: 0 }));
    const display = new WheelDisplay();
    const rainLight = new MeshBasicMaterial();
    const lamp = ledLamp(rainLight);
    const tyre = new MeshStandardMaterial({ color: 0x141416, roughness: 0.86 });
    const { blur: tyreBlur, used: tyreUsed } = wearTyre(tyre);
    const tyreBand = new MeshStandardMaterial({ color: 0xe8c420, roughness: 0.8 });
    const materials: Record<string, Material> = {
      MAT_Paint: livery.paint,
      MAT_Carbon: livery.carbon,
      MAT_Dark: new MeshStandardMaterial({ color: 0x0b0b0d, roughness: 0.85 }),
      MAT_Plank: new MeshStandardMaterial({ color: 0x5a4a38, roughness: 0.8 }),
      MAT_Tyre: tyre,
      MAT_TyreBand: tyreBand,
      MAT_Rim: livery.rim,
      MAT_Metal: new MeshStandardMaterial({ color: 0xb9bcc0, roughness: 0.3, metalness: 0.95, normalMap: brushed }),
      MAT_Helmet: livery.helmet,
      MAT_HelmetArt: livery.helmetArt,
      MAT_HelmetTrim: livery.helmetTrim,
      MAT_Buttons: new MeshStandardMaterial({ vertexColors: true, roughness: 0.45 }),
      MAT_Suit: livery.suit,
      MAT_Glove: new MeshStandardMaterial({ color: 0x1b1d21, roughness: 0.75 }),
      MAT_Visor: new MeshPhysicalMaterial({ color: 0x1b1a22, roughness: 0.06, metalness: 0.85, clearcoat: 1 }),
      MAT_Mirror: new MeshStandardMaterial({ color: 0xcfd4d8, roughness: 0.06, metalness: 1 }),
      MAT_Display: new MeshBasicMaterial({ map: display.texture }),
      MAT_RainLight: rainLight,
      MAT_Number: livery.numberMaterial,
    };
    const fallback = new MeshStandardMaterial({ color: 0x888888, roughness: 0.6 });
    addDetails(root, WHEEL_LAYOUT, tyreBlur);
    root.updateMatrixWorld(true);
    // The paint has the baked shade in its own shader; the rest gets it here.
    const shaded = [tyre, tyreBand, livery.carbon, livery.rim, livery.spokes, livery.suit, livery.helmet, livery.helmetTrim, livery.helmetArt, ...discs];
    for (const name of ['MAT_Dark', 'MAT_Plank', 'MAT_Metal', 'MAT_Buttons', 'MAT_Glove', 'MAT_Visor', 'MAT_Mirror']) shaded.push(materials[name] as MeshStandardMaterial);
    for (const material of shaded) occlude(material);
    const flipped = new Set<BufferGeometry>();
    root.traverse((o) => {
      if (!(o instanceof Mesh)) return;
      const mesh = o as Mesh<BufferGeometry, Material | Material[]>;
      openAir(mesh.geometry);
      // glTF stores V top-down; the runtime's own textures are bottom-up.
      const uv = mesh.geometry.attributes.uv;
      if (kind === 'glb' && uv && !mesh.geometry.userData.native && !flipped.has(mesh.geometry)) {
        for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i));
        flipped.add(mesh.geometry);
      }
      const name = Array.isArray(mesh.material) ? '' : mesh.material.name;
      mesh.userData.slot = name;
      if (name === 'MAT_Lettering') return;
      if (name === 'MAT_Disc') {
        // Exact node names only: GLTFLoader calls the split primitives "BrakeDisc_FL_1" and so on.
        let corner = -1;
        for (let p: Object3D | null = mesh; p && corner < 0; p = p.parent) {
          const node = p.name;
          corner = WHEEL_LAYOUT.findIndex((w) => node === `BrakeDisc_${w.tag}`);
        }
        mesh.material = discs[corner] ?? fallback;
      } else {
        mesh.material = materials[name] ?? fallback;
      }
      // The car node this mesh hangs under: glTF puts one mesh node per material below it.
      let owner: Object3D = mesh;
      while (owner.parent && (owner.name === '' || owner.name.includes('_MAT_'))) owner = owner.parent;
      if (name === 'MAT_Metal' && owner.name.startsWith('Wheel_')) mesh.material = livery.spokes;
      const halo = owner.name === 'Halo';
      if (halo) livery.halo.push(mesh);
      if ((halo || mesh.material === livery.paint) && !mesh.geometry.attributes.aCar) LiverySystem.bake(mesh.geometry, mesh.matrixWorld, owner.name);
      if (name === 'MAT_Number' && owner.name === 'Chassis' && !mesh.geometry.userData.turned) {
        // The number on the nose is for whoever stands in front of the car: turned round, and larger along the nose, against the flat angle.
        mesh.geometry.computeBoundingBox();
        const { x, z } = mesh.geometry.boundingBox!.getCenter(new Vector3());
        const uv = mesh.geometry.attributes.uv!;
        for (let i = 0; i < uv.count; i++) uv.setXY(i, 1 - uv.getX(i), 1 - uv.getY(i));
        const spot = mesh.geometry.attributes.position!;
        const lean = Math.tan(0.13);
        for (let i = 0; i < spot.count; i++) {
          const far = (spot.getZ(i) - z) * 0.7;
          spot.setXYZ(i, x + (spot.getX(i) - x) * 1.1, spot.getY(i) - far * lean, spot.getZ(i) + far);
        }
        mesh.geometry.userData.turned = true;
      }
      mesh.castShadow = name !== 'MAT_Number';
      mesh.receiveShadow = true;
    });
    const wings = new WingDamage(node('FrontWing'), [node('RearWing'), node('RearWing_DRS_Flap')]);
    return {
      root,
      body: node('Body'),
      hubs: WHEEL_LAYOUT.map((w) => node(`Hub_${w.tag}`)),
      wheels: WHEEL_LAYOUT.map((w) => node(`Wheel_${w.tag}`)),
      suspension: WHEEL_LAYOUT.map((w) => node(`Suspension_${w.tag}`)),
      drsFlap: node('RearWing_DRS_Flap'),
      steeringWheel: node('SteeringWheel'),
      driver: node('Driver'),
      figure,
      halo: node('Halo'),
      discMaterials: discs,
      rainLight: lamp,
      tyreBlur,
      tyreUsed,
      wings,
      style: new CarStyle(root, wings),
      tyreBand,
      livery,
      display,
      source: kind,
    };
  }

  /** Same node tree, pivots and material slots as the Blender export. */
  static procedural(): Group {
    const scene = new Group();
    const body = new Object3D();
    body.name = 'Body';
    scene.add(body);
    const nodes = new Map<string, Object3D>();
    const slots = new Map<string, Material>();
    const slot = (name: string): Material => {
      let m = slots.get(name);
      if (!m) {
        m = new MeshStandardMaterial({ name, side: DoubleSide });
        slots.set(name, m);
      }
      return m;
    };
    const getNode = (name: string, pivot = new Vector3()): Object3D => {
      let n = nodes.get(name);
      if (!n) {
        n = new Object3D();
        n.name = name;
        n.position.copy(pivot);
        nodes.set(name, n);
        body.add(n);
      }
      return n;
    };
    getNode('RearWing_DRS_Flap', DRS_PIVOT);
    getNode('SteeringWheel', STEERING_PIVOT);
    /** Adds car-space geometry below a node, compensating for the node's pivot. */
    const add = (name: string, mat: string, g: BufferGeometry): void => {
      const n = getNode(name);
      g.translate(-n.position.x, -n.position.y, -n.position.z);
      n.add(new Mesh(g, slot(mat)));
    };
    const mirrored = (g: BufferGeometry): BufferGeometry => {
      const m = g.clone().applyMatrix4(new Matrix4().makeScale(-1, 1, 1));
      const idx = m.index!;
      for (let i = 0; i < idx.count; i += 3) {
        const a = idx.getX(i);
        idx.setX(i, idx.getX(i + 1));
        idx.setX(i + 1, a);
      }
      return m;
    };

    for (const l of CAR_SHAPE.lofts) {
      const g = loft(l.rows);
      if (l.mirror) add(l.node, l.mat, mirrored(g));
      add(l.node, l.mat, g);
    }
    for (const w of CAR_SHAPE.wings) add(w.node, w.mat, wing(w));
    for (const p of CAR_SHAPE.plates) {
      add(p.node, p.mat, plate(p, 1));
      if (p.mirror) add(p.node, p.mat, plate(p, -1));
    }
    for (const t of CAR_SHAPE.tubes) {
      const g = tube(t);
      if (t.mirror) add(t.node, t.mat, mirrored(g));
      add(t.node, t.mat, g);
    }

    // Diffuser ramp.
    const ramp = new BufferGeometry();
    ramp.setAttribute('position', new Float32BufferAttribute([-0.5, 0.058, -1.55, 0.5, 0.058, -1.55, -0.5, 0.31, -2.2, 0.5, 0.31, -2.2,
      -0.5, 0.07, -1.55, 0.5, 0.07, -1.55, -0.5, 0.322, -2.2, 0.5, 0.322, -2.2], 3));
    ramp.setAttribute('uv', new Float32BufferAttribute([0, 0, 1, 0, 0, 1, 1, 1, 0, 0, 1, 0, 0, 1, 1, 1], 2));
    // Underside, then a thin upper skin with its own normals.
    ramp.setIndex([0, 2, 1, 1, 2, 3, 4, 5, 6, 5, 7, 6]);
    ramp.computeVertexNormals();
    add('Diffuser', 'MAT_Carbon', ramp);

    // Dark intakes set just proud of the airbox and sidepod faces.
    add('EngineCover', 'MAT_Dark', new SphereGeometry(1, 20, 12).scale(0.088, 0.095, 0.02).translate(0, 0.835, -0.275));
    for (const side of [-1, 1]) {
      add('Sidepods', 'MAT_Dark', new BoxGeometry(0.34, 0.135, 0.04).translate(side * 0.545, 0.5, 0.612));
      add('Mirrors', 'MAT_Paint', new BoxGeometry(0.17, 0.075, 0.07).translate(side * 0.55, 0.715, 0.665));
      add('Mirrors', 'MAT_Mirror', new PlaneGeometry(0.15, 0.055).rotateY(Math.PI).translate(side * 0.55, 0.715, 0.629));
    }
    // T-camera and antenna.
    add('EngineCover', 'MAT_Dark', new BoxGeometry(0.2, 0.035, 0.07).translate(0, 0.985, -0.42));
    // Driver.
    add('Driver', 'MAT_Helmet', new SphereGeometry(0.135, 28, 20).scale(0.94, 1.02, 1.12).translate(0, 0.755, 0.02));
    add('Driver', 'MAT_Visor', new SphereGeometry(0.139, 24, 8, Math.PI * 0.08, Math.PI * 0.84, Math.PI * 0.36, Math.PI * 0.2).scale(0.94, 1.02, 1.12).translate(0, 0.755, 0.02));
    // Steering wheel, tilted towards the driver.
    const tilt = new Matrix4().makeRotationX(-0.35).setPosition(STEERING_PIVOT);
    add('SteeringWheel', 'MAT_Carbon', new BoxGeometry(0.26, 0.11, 0.022).applyMatrix4(tilt));
    add('SteeringWheel', 'MAT_Display', new PlaneGeometry(0.1, 0.055).rotateY(Math.PI).translate(0, 0.008, -0.0125).applyMatrix4(tilt));
    for (const side of [-1, 1]) add('SteeringWheel', 'MAT_Dark', new CylinderGeometry(0.017, 0.017, 0.13, 10).translate(side * 0.132, 0, 0).applyMatrix4(tilt));
    // Rear crash structure and LED rain light.
    add('RainLight', 'MAT_Dark', new BoxGeometry(0.12, 0.15, 0.22).translate(0, 0.33, -2.2));
    add('RainLight', 'MAT_RainLight', new BoxGeometry(0.07, 0.11, 0.012).translate(0, 0.33, -2.316));
    // Race numbers: nose top and both sides of the fin.
    add('Chassis', 'MAT_Number', new PlaneGeometry(0.2, 0.2).rotateX(-Math.PI / 2).rotateY(Math.PI).applyMatrix4(new Matrix4().makeRotationX(0.13)).translate(0, 0.51, 1.98));
    for (const side of [-1, 1]) add('EngineCover', 'MAT_Number', new PlaneGeometry(0.2, 0.2).rotateY(side * Math.PI / 2).translate(side * 0.0065, 0.79, -1.52));

    for (const w of WHEEL_LAYOUT) buildCorner(scene, w, slot);
    mergeSiblings(scene);
    return scene;
  }
}

/** Collapses the meshes below each node to one per material, which keeps draw calls low. */
function mergeSiblings(root: Object3D): void {
  const nodes: Object3D[] = [];
  root.traverse((o) => nodes.push(o));
  for (const node of nodes) {
    const groups = new Map<Material, BufferGeometry[]>();
    for (const child of [...node.children]) {
      if (!(child instanceof Mesh)) continue;
      const mesh = child as Mesh<BufferGeometry, Material>;
      const g = mesh.geometry;
      g.clearGroups();
      if (!g.index) g.setIndex(Array.from({ length: g.attributes.position!.count }, (_, i) => i));
      groups.set(mesh.material, [...(groups.get(mesh.material) ?? []), g]);
      node.remove(child);
    }
    for (const [material, geometries] of groups) node.add(new Mesh(mergeGeometries(geometries), material));
  }
}

/** Superellipse loft with Catmull-Rom interpolation along the table rows. */
function loft(rows: readonly Row[]): BufferGeometry {
  const ring = 36;
  const per = 4;
  const steps = (rows.length - 1) * per;
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const v = new Array<number>(7).fill(0);
  const eval7 = (t: number): number[] => {
    const i = Math.min(rows.length - 2, Math.floor(t));
    const f = t - i;
    const a = rows[Math.max(0, i - 1)]!;
    const b = rows[i]!;
    const c = rows[i + 1]!;
    const d = rows[Math.min(rows.length - 1, i + 2)]!;
    for (let k = 0; k < 7; k++) {
      const m0 = (c[k]! - a[k]!) / 2;
      const m1 = (d[k]! - b[k]!) / 2;
      const f2 = f * f;
      const f3 = f2 * f;
      v[k] = (2 * f3 - 3 * f2 + 1) * b[k]! + (f3 - 2 * f2 + f) * m0 + (-2 * f3 + 3 * f2) * c[k]! + (f3 - f2) * m1;
    }
    return v;
  };
  for (let s = 0; s <= steps; s++) {
    const [z, cx, cy, w, h, n, taper] = eval7(s / per) as [number, number, number, number, number, number, number];
    for (let r = 0; r < ring; r++) {
      const a = (r / ring) * Math.PI * 2;
      const c = Math.cos(a);
      const q = Math.sin(a);
      const y = Math.sign(q) * Math.abs(q) ** (2 / n);
      const x = Math.sign(c) * Math.abs(c) ** (2 / n) * (1 - taper * (y * 0.5 + 0.5));
      pos.push(cx + x * w, cy + y * h, z);
      uv.push(r / ring, s / steps);
      if (s < steps) {
        const p = s * ring + r;
        const p1 = s * ring + ((r + 1) % ring);
        idx.push(p, p + ring, p1, p1, p + ring, p1 + ring);
      }
    }
  }
  // End caps with their own vertices, for a crisp edge.
  for (const [row, flip] of [[0, false], [steps, true]] as const) {
    const base = pos.length / 3;
    let mx = 0;
    let my = 0;
    for (let r = 0; r < ring; r++) {
      const o = (row * ring + r) * 3;
      pos.push(pos[o]!, pos[o + 1]!, pos[o + 2]!);
      uv.push(0.5, row / steps);
      mx += pos[o]! / ring;
      my += pos[o + 1]! / ring;
    }
    pos.push(mx, my, pos[row * ring * 3 + 2]!);
    uv.push(0.5, row / steps);
    for (let r = 0; r < ring; r++) {
      const a = base + r;
      const b = base + ((r + 1) % ring);
      if (flip) idx.push(base + ring, b, a);
      else idx.push(base + ring, a, b);
    }
  }
  return finish(pos, uv, idx);
}

/** Inverted cambered aerofoil swept through the span stations. */
function wing(w: Wing): BufferGeometry {
  const half = 9;
  const profile: Vector2[] = [];
  // Closed section: upper surface leading to trailing edge, then back along the lower surface.
  for (let i = 0; i <= half; i++) {
    const t = i / half;
    const x = t * t * (3 - 2 * t);
    profile.push(new Vector2(x, thicknessAt(x) * w.thickness - camber(x)));
  }
  for (let i = half - 1; i > 0; i--) {
    const t = i / half;
    const x = t * t * (3 - 2 * t);
    profile.push(new Vector2(x, -thicknessAt(x) * w.thickness - camber(x)));
  }
  const ring = profile.length;
  const per = 4;
  const st = w.stations;
  const steps = (st.length - 1) * per;
  const curve = new CatmullRomCurve3(st.map((r) => new Vector3(r[0]!, r[1]!, r[2]!)), false, 'catmullrom', 0.5);
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const p = new Vector3();
  for (let s = 0; s <= steps; s++) {
    const t = s / per;
    const i = Math.min(st.length - 2, Math.floor(t));
    const f = MathUtils.smoothstep(t - i, 0, 1);
    const chord = MathUtils.lerp(st[i]![3]!, st[i + 1]![3]!, f);
    const angle = MathUtils.lerp(st[i]![4]!, st[i + 1]![4]!, f) * MathUtils.DEG2RAD;
    curve.getPoint(s / steps, p);
    for (let r = 0; r < ring; r++) {
      const q = profile[r]!;
      const back = (q.x * Math.cos(angle) + q.y * Math.sin(angle)) * chord;
      const up = (q.x * Math.sin(angle) + q.y * Math.cos(angle)) * chord;
      pos.push(p.x, p.z + up, p.y - back);
      uv.push(s / steps, r / ring);
      if (s < steps) {
        const a = s * ring + r;
        const b = s * ring + ((r + 1) % ring);
        idx.push(a, b, a + ring, b, b + ring, a + ring);
      }
    }
  }
  for (const [row, flip] of [[0, true], [steps, false]] as const) {
    const o = row * ring;
    for (let r = 1; r < ring - 1; r++) idx.push(o, o + (flip ? r + 1 : r), o + (flip ? r : r + 1));
  }
  return finish(pos, uv, idx);
}

function thicknessAt(x: number): number {
  return 2.6 * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1036 * x ** 4) + 0.02;
}

function camber(x: number): number {
  return 0.32 * x * (1 - x);
}

function plate(p: Plate, sign: number): BufferGeometry {
  const shape = new Shape(p.outline.map((q) => new Vector2(q[0]!, q[1]!)));
  const g = new ExtrudeGeometry(shape, { depth: p.thickness, bevelEnabled: false }).translate(0, 0, -p.thickness / 2);
  // Shape axes (a, b) map to (z, y) or (x, z) in car space.
  const m = p.axis === 'x'
    ? new Matrix4().set(0, 0, -1, sign * p.at, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1)
    : new Matrix4().set(1, 0, 0, 0, 0, 0, -1, p.at, 0, 1, 0, 0, 0, 0, 0, 1);
  return g.applyMatrix4(m);
}

function tube(t: Tube): BufferGeometry {
  return new TubeGeometry(new CatmullRomCurve3(t.points.map((p) => new Vector3(p[0]!, p[1]!, p[2]!))), t.points.length * 7, t.radius, 10, false);
}

function finish(pos: number[], uv: number[], idx: number[]): BufferGeometry {
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Hub (steers) > Wheel (spins) + BrakeDisc, plus the wishbones hinged on the chassis. */
function buildCorner(scene: Group, w: (typeof WHEEL_LAYOUT)[number], slot: (name: string) => Material): void {
  const outer = Math.sign(w.x);
  const hub = new Object3D();
  hub.name = `Hub_${w.tag}`;
  hub.position.set(w.x, w.radius, w.z);
  const wheel = new Object3D();
  wheel.name = `Wheel_${w.tag}`;
  hub.add(wheel);
  scene.add(hub);

  const h = w.width / 2;
  const R = w.radius;
  // Lathe axis is Y; rotate so it becomes the axle with +Y pointing outboard.
  const axle = new Matrix4().makeRotationZ(-outer * Math.PI / 2);
  const lathe = (pts: readonly (readonly [number, number])[], seg = 48): BufferGeometry =>
    new LatheGeometry(pts.map(([r, y]) => new Vector2(r, y)), seg).applyMatrix4(axle);
  const tyre = lathe([
    [0.236, -h * 0.86], [0.262, -h * 0.98], [0.3, -h], [0.334, -h * 0.965], [R - 0.006, -h * 0.84], [R, -h * 0.66],
    [R, 0], [R, h * 0.66], [R - 0.006, h * 0.84], [0.334, h * 0.965], [0.3, h], [0.262, h * 0.98], [0.236, h * 0.86],
  ]);
  wheel.add(new Mesh(tyre, slot('MAT_Tyre')));
  for (const [a, b] of [[0.13, 1.15], [1.7, 2.72], [3.27, 4.29], [4.84, 5.86]] as const) {
    const band = new RingGeometry(0.287, 0.309, 20, 1, a, b - a).rotateY((outer * Math.PI) / 2).translate(outer * (h + 0.0015), 0, 0);
    wheel.add(new Mesh(band, slot('MAT_TyreBand')));
  }
  // Barrel, outer lip and hub cap. The gap between them stays open so the disc shows through the spokes.
  wheel.add(new Mesh(lathe([[0.2, -h * 0.9], [0.236, -h * 0.88], [0.226, -h * 0.5], [0.222, h * 0.5], [0.24, h * 0.88]]), slot('MAT_Rim')));
  wheel.add(new Mesh(lathe([[0.24, h * 0.88], [0.215, h * 0.8], [0.208, h * 0.68]]), slot('MAT_Rim')));
  wheel.add(new Mesh(lathe([[0.088, h * 0.54], [0.084, h * 0.72], [0.05, h * 0.66], [0, h * 0.66]]), slot('MAT_Rim')));
  for (let i = 0; i < 10; i++) {
    const spoke = new BoxGeometry(0.012, 0.14, 0.026).translate(outer * h * 0.72, 0.15, 0).applyMatrix4(new Matrix4().makeRotationX((i / 10) * Math.PI * 2));
    wheel.add(new Mesh(spoke, slot('MAT_Metal')));
  }
  wheel.add(new Mesh(new CylinderGeometry(0.03, 0.036, 0.05, 6).applyMatrix4(axle).translate(outer * h * 0.68, 0, 0), slot('MAT_Metal')));

  const disc = new Object3D();
  disc.name = `BrakeDisc_${w.tag}`;
  const discX = outer * h * 0.1;
  disc.add(new Mesh(lathe([[0.075, -0.016], [0.165, -0.016], [0.165, 0.016], [0.075, 0.016], [0.075, -0.016]], 40).translate(discX, 0, 0), slot('MAT_Disc')));
  const caliper = new BoxGeometry(0.07, 0.15, 0.07).translate(discX, 0.02, w.front ? -0.15 : 0.15);
  disc.add(new Mesh(caliper, slot('MAT_Metal')));
  hub.add(disc);

  // Wishbones: origin on the chassis pick-up, arms reaching out to the upright.
  const inner = w.front ? 0.19 : 0.13;
  const arm = new Object3D();
  arm.name = `Suspension_${w.tag}`;
  arm.position.set(outer * inner, 0.38, w.z);
  const reach = Math.abs(w.x) - inner - h * 0.8;
  const strut = (a: Vector3, b: Vector3, r: number): void => {
    const d = b.clone().sub(a);
    const g = new CylinderGeometry(r, r, d.length(), 8).scale(1, 1, 2.3);
    const m = new Matrix4().lookAt(new Vector3(), d, new Vector3(0, 1, 0)).multiply(new Matrix4().makeRotationX(Math.PI / 2));
    arm.add(new Mesh(g.applyMatrix4(m).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2), slot('MAT_Carbon')));
  };
  const X = outer * reach;
  strut(new Vector3(0, 0.08, 0.26), new Vector3(X, 0.12, 0), 0.0095);
  strut(new Vector3(0, 0.08, -0.26), new Vector3(X, 0.12, 0), 0.0095);
  strut(new Vector3(0, -0.13, 0.28), new Vector3(X, -0.16, 0), 0.0095);
  strut(new Vector3(0, -0.13, -0.28), new Vector3(X, -0.16, 0), 0.0095);
  strut(new Vector3(0, w.front ? 0.09 : -0.12, 0.06), new Vector3(X, w.front ? -0.14 : 0.1, 0.02), 0.011);
  strut(new Vector3(0, 0, w.front ? 0.17 : -0.17), new Vector3(X, 0, w.front ? 0.09 : -0.09), 0.008);
  scene.add(arm);
}
