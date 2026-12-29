import {
  AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, CylinderGeometry, DynamicDrawUsage, Euler, Group, InstancedMesh, LatheGeometry, MathUtils, Matrix4, Mesh, MeshStandardMaterial,
  PlaneGeometry, Quaternion, ShaderMaterial, SphereGeometry, SRGBColorSpace, TorusGeometry, TubeGeometry, Vector2, Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { LIVERIES, type LiveryId } from '../cars/Liveries.ts';
import { Picture } from '../core/Picture.ts';
import { People, Stance, statue, type Dress } from '../track/People.ts';
import { BRAND } from '../track/SponsorBoards.ts';
import type { Kart } from './Kart.ts';
import { KartHead } from './KartHead.ts';

const WHEEL = { front: { x: 0.49, z: 0.56, r: 0.132, wide: 0.13 }, rear: { x: 0.49, z: -0.5, r: 0.142, wide: 0.17 } } as const;
const STEERING = { at: new Vector3(0, 0.5, 0.2), tilt: -0.95, radius: 0.145 } as const;
/** The back of the seat, seen from behind: where its lamp sits and how far it leans. */
const BACK = { lamp: new Vector3(0, 0.845, -0.682), lean: -0.13 } as const;
const SKINS = [0xd9a883, 0xc58c66, 0xe6bd9c, 0x8a5a3c, 0xd2a07a, 0xb97f58] as const;

type Slot = 'go' | 'stop' | 'led' | 'paint' | 'second' | 'accent' | 'frame' | 'plastic' | 'metal' | 'seat';
/** Roughness and metalness of every slot. */
const FINISH: Record<Slot, readonly [number, number]> = {
  go: [0.35, 0.5], stop: [0.35, 0.5], led: [0.2, 0],
  paint: [0.24, 0.1], second: [0.26, 0.1], accent: [0.28, 0.25], frame: [0.35, 0.7], plastic: [0.55, 0], metal: [0.3, 0.9], seat: [0.5, 0],
};

const tube = (points: readonly (readonly [number, number, number])[], radius: number, closed = false): BufferGeometry =>
  new TubeGeometry(new CatmullRomCurve3(points.map((p) => new Vector3(...p)), closed, 'catmullrom', 0.4), points.length * 4, radius, 6, closed);

type Point = readonly [number, number, number];

/** A flat, angular panel: its upper face through four points, `deep` metres thick. */
function slab(points: readonly [Point, Point, Point, Point], deep: number): BufferGeometry {
  const low = points.map(([x, y, z]) => [x, y - deep, z] as const);
  const position: number[] = [];
  const quad = (a: Point, b: Point, c: Point, d: Point): void => void position.push(...a, ...b, ...c, ...a, ...c, ...d);
  quad(...points);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    quad(points[i]!, low[i]!, low[j]!, points[j]!);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
  g.setAttribute('uv', new BufferAttribute(new Float32Array((position.length / 3) * 2), 2));
  g.computeVertexNormals();
  return g;
}

/** Shrinks an instance to nothing. */
const NOWHERE = new Matrix4().makeScale(0, 0, 0);

/** Everything of a kart that does not move, with +Z ahead and +X to the left, and the slot of each part. */
function chassis(): [BufferGeometry, Slot][] {
  const parts: [BufferGeometry, Slot][] = [];
  const add = (slot: Slot, g: BufferGeometry): void => void parts.push([g, slot]);
  const bar = (slot: Slot, size: [number, number, number], at: [number, number, number], round = 0.04, turn: [number, number, number] = [0, 0, 0]): void =>
    add(slot, new RoundedBoxGeometry(...size, Math.max(...size) > 0.4 ? 2 : 1, Math.min(round, Math.min(...size) * 0.49)).rotateX(turn[0]).rotateY(turn[1]).rotateZ(turn[2]).translate(...at));

  // Frame rails, cross tubes, axles and the floor tray.
  for (const s of [-1, 1]) {
    add('frame', tube([[s * 0.2, 0.075, 0.82], [s * 0.25, 0.07, 0.5], [s * 0.3, 0.07, 0.1], [s * 0.31, 0.075, -0.4], [s * 0.3, 0.1, -0.68]], 0.016));
    add('frame', tube([[s * 0.3, 0.075, 0.42], [s * 0.39, 0.11, 0.5], [s * 0.43, 0.13, 0.56]], 0.018));
    add('metal', tube([[s * 0.44, 0.12, 0.49], [s * 0.2, 0.15, 0.42], [s * 0.04, 0.2, 0.36]], 0.009));
    // Pedals, green to go and red to stop.
    bar(s < 0 ? 'go' : 'stop', [0.13, 0.03, 0.03], [s * 0.17, 0.235, 0.72], 0.008);
    bar(s < 0 ? 'go' : 'stop', [0.02, 0.15, 0.03], [s * 0.12, 0.16, 0.73], 0.006, [-0.3, 0, 0]);
    // Covers beside the driver that climb to the back over motor and tank, with bands across.
    const side = (x: number, y: number, z: number): Point => [s * x, y, z];
    add('paint', slab([side(0.31, 0.3, 0.33), side(0.6, 0.26, 0.3), side(0.61, 0.33, -0.34), side(0.29, 0.44, -0.36)], 0.13));
    add('paint', slab([side(0.29, 0.44, -0.36), side(0.61, 0.33, -0.34), side(0.58, 0.31, -0.74), side(0.27, 0.41, -0.78)], 0.13));
    add('second', slab([side(0.33, 0.309, 0.25), side(0.59, 0.274, 0.18), side(0.59, 0.302, -0.06), side(0.33, 0.366, 0.0)], 0.02));
    add('accent', slab([side(0.33, 0.378, -0.05), side(0.59, 0.31, -0.11), side(0.59, 0.317, -0.17), side(0.33, 0.397, -0.12)], 0.02));
    add('second', slab([side(0.31, 0.434, -0.44), side(0.58, 0.333, -0.42), side(0.56, 0.325, -0.58), side(0.31, 0.422, -0.62)], 0.012));
    // Wings beside the nose, with a row of lamps.
    add('paint', slab([side(0.15, 0.27, 1.0), side(0.52, 0.31, 0.93), side(0.62, 0.35, 0.68), side(0.2, 0.33, 0.8)], 0.08));
    add('second', slab([side(0.19, 0.333, 0.84), side(0.6, 0.356, 0.72), side(0.61, 0.36, 0.68), side(0.2, 0.342, 0.8)], 0.015));
    add('led', slab([side(0.27, 0.293, 0.955), side(0.49, 0.313, 0.915), side(0.51, 0.323, 0.88), side(0.29, 0.303, 0.92)], 0.012));
  }
  add('metal', new CylinderGeometry(0.02, 0.02, 0.9, 12).rotateZ(Math.PI / 2).translate(0, WHEEL.rear.r, WHEEL.rear.z));
  add('metal', new CylinderGeometry(0.095, 0.095, 0.008, 28).rotateZ(Math.PI / 2).translate(0.2, WHEEL.rear.r, WHEEL.rear.z));
  bar('plastic', [0.5, 0.012, 0.86], [0, 0.062, 0.36], 0.005);
  add('frame', tube([[-0.31, 0.085, -0.3], [0, 0.08, -0.32], [0.31, 0.085, -0.3]], 0.015));

  // Rental karts wear a rubber bumper all the way round, with rollers' ribs at the back.
  const ring = (y: number, r: number): BufferGeometry => {
    const points: [number, number, number][] = [];
    const [w, front, rear, c] = [0.64, 0.99, -0.83, 0.2];
    for (const [sx, z, turn] of [[1, front, 0], [-1, front, 1], [-1, rear, 2], [1, rear, 3]] as const) {
      for (let k = 0; k <= 2; k++) {
        const a = ((turn + k / 2) * Math.PI) / 2;
        points.push([sx * (w - c) + Math.cos(a) * c, 0, z - Math.sign(z) * c + Math.sin(a) * c]);
      }
    }
    return new TubeGeometry(new CatmullRomCurve3(points.map((p) => new Vector3(...p)), true, 'centripetal'), 44, r, 7, true).scale(1, 1.25, 1).translate(0, y, 0);
  };
  add('plastic', ring(0.1, 0.06));
  add('plastic', ring(0.215, 0.066));
  // The long point from the steering wheel down to the nose; the number is on its broad upper end.
  add('plastic', slab([[0.17, 0.585, 0.4], [-0.17, 0.585, 0.4], [-0.08, 0.27, 1.0], [0.08, 0.27, 1.0]], 0.05));
  add('paint', slab([[0.145, 0.592, 0.41], [-0.145, 0.592, 0.41], [-0.13, 0.475, 0.64], [0.13, 0.475, 0.64]], 0.03));
  add('second', slab([[0.12, 0.468, 0.655], [0.04, 0.468, 0.655], [0.02, 0.283, 0.99], [0.055, 0.283, 0.99]], 0.02));
  add('accent', slab([[0.03, 0.468, 0.655], [-0.12, 0.468, 0.655], [-0.055, 0.283, 0.99], [0.01, 0.283, 0.99]], 0.02));
  // Small red lamps low at the back.
  for (const s of [-1, 1]) bar('stop', [0.13, 0.045, 0.02], [s * 0.42, 0.33, -0.775], 0.008);
  add('metal', new CylinderGeometry(0.011, 0.011, 0.5, 10).rotateX(Math.PI / 2 + STEERING.tilt * 0.62).translate(0, 0.34, 0.38));

  // Bucket seat: the lower half of a deep shell with a high back.
  const seat = new SphereGeometry(1, 20, 8, 0, Math.PI * 2, Math.PI * 0.44, Math.PI * 0.56).scale(0.235, 0.24, 0.31).translate(0, 0.3, -0.26);
  add('seat', seat);
  const shell = new CylinderGeometry(0.23, 0.225, 0.42, 18, 1, true, Math.PI * 0.56, Math.PI * 0.88).scale(1, 1, 0.75).rotateX(-0.32).translate(0, 0.48, -0.37);
  add('seat', shell);
  // High back that carries the number and the lamp, on a hoop.
  const back = new RoundedBoxGeometry(0.42, 0.62, 0.07, 2, 0.03);
  const at = back.attributes.position!;
  for (let i = 0; i < at.count; i++) at.setX(i, at.getX(i) * (0.86 - 0.42 * at.getY(i)));
  back.computeVertexNormals();
  add('seat', back.rotateX(BACK.lean).translate(0, 0.66, -0.6));
  add('accent', tube([[-0.24, 0.33, -0.6], [-0.21, 0.7, -0.63], [-0.15, 0.95, -0.665], [0, 1.0, -0.67], [0.15, 0.95, -0.665], [0.21, 0.7, -0.63], [0.24, 0.33, -0.6]], 0.014));

  // Motor beside the seat with cooling fins, airbox and exhaust; battery on the other side.
  bar('metal', [0.17, 0.2, 0.22], [-0.38, 0.23, -0.3], 0.02);
  for (let k = 0; k < 6; k++) add('frame', new BoxGeometry(0.2, 0.01, 0.25).translate(-0.38, 0.27 + k * 0.022, -0.3));
  add('plastic', new CylinderGeometry(0.055, 0.055, 0.2, 18).rotateX(Math.PI / 2).translate(-0.4, 0.44, -0.23));
  add('metal', tube([[-0.38, 0.2, -0.42], [-0.36, 0.16, -0.6], [-0.2, 0.15, -0.7], [0.08, 0.15, -0.71]], 0.034));
  bar('plastic', [0.15, 0.2, 0.26], [0.38, 0.2, -0.24], 0.03);
  bar('accent', [0.152, 0.03, 0.2], [0.38, 0.26, -0.24], 0.01);
  return parts;
}

/** Tyre with a rounded shoulder and a dished rim, 1 wide and with radius 1, axle along X. */
function wheel(): BufferGeometry {
  const profile = (points: readonly (readonly [number, number])[]): BufferGeometry => new LatheGeometry(points.map(([r, y]) => new Vector2(r, y)), 20).rotateZ(Math.PI / 2);
  const paint = (g: BufferGeometry, colour: number, finish: readonly [number, number]): BufferGeometry => dye(g, new Color(colour), finish);
  const tyre = paint(profile([[0.56, -0.5], [0.8, -0.5], [0.94, -0.46], [0.995, -0.36], [1, 0], [0.995, 0.36], [0.94, 0.46], [0.8, 0.5], [0.56, 0.5]]), 0x121316, [0.72, 0]);
  const rim = paint(profile([[0.1, -0.2], [0.42, -0.22], [0.5, -0.46], [0.58, -0.5], [0.58, 0.5], [0.5, 0.46], [0.42, 0.22], [0.1, 0.2]]), 0xb9bcc0, [0.3, 0.85]);
  const ring = paint(profile([[0.72, -0.503], [0.77, -0.503]]), 0xc79a3b, [0.6, 0]);
  const ring2 = paint(profile([[0.77, 0.503], [0.72, 0.503]]), 0xc79a3b, [0.6, 0]);
  const hub = paint(new CylinderGeometry(0.17, 0.17, 0.62, 12).rotateZ(Math.PI / 2), 0x2a2d31, [0.4, 0.6]);
  const nuts = Array.from({ length: 5 }, (_, i) => {
    const a = (i / 5) * Math.PI * 2;
    return paint(new BoxGeometry(0.52, 0.12, 0.12).translate(0, Math.sin(a) * 0.32, Math.cos(a) * 0.32), 0x2a2d31, [0.4, 0.6]);
  });
  return mergeGeometries([tyre, rim, ring, ring2, hub, ...nuts]);
}

/** Colour and finish on every vertex; indices are made where there are none, so parts can be joined. */
function dye(g: BufferGeometry, colour: Color, [rough, metal]: readonly [number, number]): BufferGeometry {
  const n = g.attributes.position!.count;
  const rgb = new Float32Array(n * 3);
  const finish = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    colour.toArray(rgb, i * 3);
    finish[i * 2] = rough;
    finish[i * 2 + 1] = metal;
  }
  g.setAttribute('color', new BufferAttribute(rgb, 3));
  g.setAttribute('aFinish', new BufferAttribute(finish, 2));
  if (!g.index) g.setIndex(Array.from({ length: n }, (_, i) => i));
  return g;
}

function material(): MeshStandardMaterial {
  const m = new MeshStandardMaterial({ vertexColors: true, side: 2 });
  m.name = 'KartPaint';
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aFinish;\nvarying vec2 vFinish;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFinish = aFinish;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vFinish;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vFinish.x;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vFinish.y;');
  };
  return m;
}

export interface KartDriver {
  readonly livery: LiveryId;
  readonly number: number;
}

/** What is drawn of a kart, between two steps of the simulation. */
interface Pose {
  x: number;
  y: number;
  z: number;
  yaw: number;
}

/** All karts with the people in them. */
export class KartField {
  readonly group = new Group();
  /** The player's own face, once there is one. */
  readonly head: KartHead;
  /** Where the player looks when somebody watches: a point in the hall, or null to look at the road. */
  watcher: Vector3 | null = null;
  /** Frame of the first kart, for the camera, the bubbles and the marks. */
  readonly frames: readonly Matrix4[];
  private readonly bodies: readonly Mesh[];
  private readonly wheels: InstancedMesh;
  private readonly steering: InstancedMesh;
  /** Red lamps on the seats: a glow while driving, bright under braking. */
  private readonly lamps: InstancedMesh;
  private readonly red = new Color();
  /** The player, and the others, who make do with fewer triangles on a phone. */
  private readonly people: readonly [People, People];
  private readonly dress: readonly Dress[];
  private readonly before: readonly Pose[];
  private readonly now: readonly Pose[];
  private readonly pitch: Float32Array;
  private readonly roll: Float32Array;
  private readonly spin: Float32Array;
  private readonly wheelTurn: Float32Array;
  private worn = false;
  private readonly stance = new Stance();
  private readonly m = new Matrix4();
  private readonly local = new Matrix4();
  private readonly q = new Quaternion();
  private readonly e = new Euler(0, 0, 0, 'YXZ');
  private readonly at = new Vector3();
  private readonly size = new Vector3(1, 1, 1);

  constructor(drivers: readonly KartDriver[], detailed: boolean) {
    const paint = material();
    const numbers = KartField.numbers(drivers);
    const plates = new MeshStandardMaterial({ map: numbers, transparent: true, roughness: 0.4, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const n = drivers.length;
    this.frames = drivers.map(() => new Matrix4());
    this.bodies = drivers.map(({ livery }, i) => {
      const { body, secondary, accent } = LIVERIES[livery].coats;
      const colours: Record<Slot, Color> = {
        go: new Color(0x1f9d4c), stop: new Color(0xc23a1e), led: new Color(0xffffff).multiplyScalar(3), paint: new Color(body.color), second: new Color(secondary.color), accent: new Color(accent.color),
        frame: new Color(0x2c2f34), plastic: new Color(0x16181b), metal: new Color(0x9a9ea4), seat: new Color(0x1d1f23),
      };
      const mesh = new Mesh(mergeGeometries(chassis().map(([g, slot]) => dye(g, colours[slot], FINISH[slot]))), paint);
      mesh.name = `Kart${i}`;
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.matrixAutoUpdate = false;
      mesh.frustumCulled = false;
      // Upper row: in the colours of the car. Lower row: plain white, for the black seat.
      const plate = (w: number, h: number, row: number): PlaneGeometry => {
        const g = new PlaneGeometry(w, h);
        const uv = g.attributes.uv!;
        for (let k = 0; k < uv.count; k++) uv.setXY(k, (uv.getX(k) + i) / n, (uv.getY(k) + row) / 2);
        return g;
      };
      const decal = new Mesh(mergeGeometries([
        plate(0.23, 0.23, 1).rotateX(-Math.PI / 2 + 0.47).translate(0, 0.54, 0.525),
        plate(0.27, 0.27, 0).rotateY(Math.PI).rotateX(BACK.lean).translate(0, 0.63, -0.642),
      ]), plates);
      decal.name = `KartNumber${i}`;
      decal.frustumCulled = false;
      mesh.add(decal);
      return mesh;
    });
    this.wheels = new InstancedMesh(wheel(), paint, n * 4);
    this.wheels.name = 'KartWheels';
    const grip = dye(new TorusGeometry(STEERING.radius, 0.0135, 6, 22), new Color(0x17181b), [0.75, 0]);
    const spokes = [0, 2.2, -2.2].map((a) => dye(new BoxGeometry(0.03, STEERING.radius, 0.008).translate(0, -STEERING.radius / 2, 0).rotateZ(a), new Color(0x9a9ea4), [0.35, 0.8]));
    this.steering = new InstancedMesh(mergeGeometries([grip, ...spokes, dye(new CylinderGeometry(0.035, 0.035, 0.03, 16).rotateX(Math.PI / 2), new Color(0xc79a3b), [0.35, 0.5])]), paint, n);
    this.steering.name = 'KartSteering';
    this.lamps = new InstancedMesh(new PlaneGeometry(0.5, 0.5).rotateY(Math.PI).rotateX(BACK.lean).translate(BACK.lamp.x, BACK.lamp.y, BACK.lamp.z), KartField.lamp(), n);
    this.lamps.name = 'KartLamps';
    this.lamps.frustumCulled = false;
    drivers.forEach((_, i) => this.lamps.setColorAt(i, this.red.setRGB(1, 0, 0)));
    for (const mesh of [this.wheels, this.steering]) {
      mesh.instanceMatrix.setUsage(DynamicDrawUsage);
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.frustumCulled = false;
    }
    this.people = [new People('near', 1), new People(detailed ? 'near' : 'far', n - 1)];
    const brands = [BRAND.brace, BRAND.stance, BRAND.flavie, BRAND.hendrix, BRAND.kimchi, BRAND.millbrooks];
    this.dress = drivers.map(({ livery }, i) => {
      const l = LIVERIES[livery];
      return { suit: new Color(l.coats.body.color), sleeves: new Color(l.coats.accent.color), helmet: new Color(l.helmet), skin: new Color(SKINS[i % SKINS.length]), brand: brands[i % brands.length]! };
    });
    this.head = new KartHead(this.dress[0]!.helmet, this.dress[0]!.sleeves);
    const pose = (): Pose => ({ x: 0, y: 0, z: 0, yaw: 0 });
    this.before = drivers.map(pose);
    this.now = drivers.map(pose);
    [this.pitch, this.roll, this.spin, this.wheelTurn] = [new Float32Array(n), new Float32Array(n), new Float32Array(n), new Float32Array(n)];
    this.group.add(...this.bodies, this.wheels, this.steering, this.lamps, ...this.people.map((p) => p.mesh), this.head.group);
    KartField.seat(this.stance);
  }

  /** A disc with a bright ring, and a halo around it; the red of the instance colour is its strength. */
  private static lamp(): ShaderMaterial {
    return new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      vertexShader: /* glsl */ `
        varying vec2 vAt;
        varying float vPower;
        void main() {
          vAt = uv * 2.0 - 1.0;
          vPower = instanceColor.r;
          gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        varying vec2 vAt;
        varying float vPower;
        void main() {
          float r = length(vAt) * 0.25;
          float w = fwidth(r) + 0.002;
          float disc = 1.0 - smoothstep(0.052, 0.052 + w, r);
          float ring = smoothstep(0.026, 0.026 + w, r) * disc;
          float halo = exp(-r * 17.0) * (1.0 - smoothstep(0.18, 0.25, r));
          vec3 colour = vec3(1.0, 0.05, 0.035) * (disc * 0.45 + ring * 1.5 + halo * 0.22) * vPower;
          gl_FragColor = vec4(colour, 1.0);
          #include <colorspace_fragment>
        }`,
    });
  }

  /** One square per kart: its number, outlined. */
  private static numbers(drivers: readonly KartDriver[]): Picture {
    const canvas = document.createElement('canvas');
    canvas.width = 256 * drivers.length;
    canvas.height = 512;
    const g = canvas.getContext('2d')!;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    drivers.forEach(({ livery, number }, i) => {
      const { fill, outline } = LIVERIES[livery].numberInk;
      const text = String(number);
      g.font = `italic 900 ${text.length > 2 ? 130 : 180}px "Helvetica Neue", Arial, sans-serif`;
      g.lineWidth = 26;
      g.strokeStyle = outline;
      g.fillStyle = fill;
      g.strokeText(text, 256 * i + 124, 136, 220);
      g.fillText(text, 256 * i + 124, 136, 220);
      g.font = `900 ${text.length > 2 ? 130 : 180}px "Helvetica Neue", Arial, sans-serif`;
      g.fillStyle = '#f2f3f4';
      g.fillText(text, 256 * i + 128, 392, 220);
    });
    return new Picture(canvas, SRGBColorSpace, 4);
  }

  /** Gives the player their own face, or the ordinary helmet back. */
  wear(face: CanvasImageSource | null): void {
    this.worn = face !== null;
    this.head.wear(face);
  }

  /** A kart with its driver as one plain shape, for the ghost. */
  static outline(): BufferGeometry {
    const bare = (g: BufferGeometry): BufferGeometry => {
      const n = g.attributes.position!.count;
      const out = new BufferGeometry();
      out.setAttribute('position', g.attributes.position!);
      out.setAttribute('normal', g.attributes.normal!);
      out.setIndex(g.index ?? Array.from({ length: n }, (_, i) => i));
      return out;
    };
    const wheels = [1, -1].flatMap((side) => [WHEEL.front, WHEEL.rear].map(({ x, z, r, wide }) => wheel().scale(wide, r, r).translate(side * x, r, z)));
    const stance = KartField.seat(new Stance());
    stance.hands.forEach((hand, k) => hand.set((k === 0 ? 1 : -1) * STEERING.radius, 0, 0).add(STEERING.at));
    return mergeGeometries([...chassis().map(([g]) => g), ...wheels, statue('far', stance).geometry].map(bare));
  }

  /** Sits in the seat with the feet on the pedals. */
  private static seat(s: Stance): Stance {
    s.seated = true;
    s.at.set(0, 0, -0.29);
    s.hip = 0.215;
    s.lean = -0.2;
    s.nod = 0.12;
    s.elbows = 0.75;
    s.ankles[0].set(0.17, 0.15, 0.64);
    s.ankles[1].set(-0.17, 0.15, 0.64);
    s.heels[0] = s.heels[1] = -0.7;
    return s;
  }

  /** Remembers where the karts were; call before every step of the simulation. */
  remember(karts: readonly Kart[]): void {
    karts.forEach((kart, i) => KartField.copy(kart, this.before[i]!));
  }

  /** After a jump to another place nothing may be drawn in between. */
  settle(karts: readonly Kart[]): void {
    this.remember(karts);
    this.pitch.fill(0);
    this.roll.fill(0);
  }

  private static copy(kart: Kart, out: Pose): void {
    out.x = kart.x;
    out.y = kart.y;
    out.z = kart.z;
    out.yaw = kart.yaw;
  }

  /**
   * Puts everything where it is now. `hidden` leaves the first driver out, for the view from the helmet. Karts right in front
   * of the camera at `eye` are left out too: they would fill the screen.
   */
  update(dt: number, alpha: number, karts: readonly Kart[], count: number, hidden: boolean, eye: Vector3): void {
    const { m, local, q, e, at, size, stance, people } = this;
    for (const p of people) p.begin();
    karts.forEach((kart, i) => {
      const mesh = this.bodies[i]!;
      mesh.visible = i < count;
      if (i >= count) return;
      KartField.copy(kart, this.now[i]!);
      const a = this.before[i]!;
      const b = this.now[i]!;
      const turn = Math.atan2(Math.sin(b.yaw - a.yaw), Math.cos(b.yaw - a.yaw));
      const yaw = a.yaw + turn * alpha;
      const { spot } = kart;
      const along = Math.sin(yaw) * spot.tx + Math.cos(yaw) * spot.tz;
      const slope = kart.airborne ? this.pitch[i]! * (1 - dt * 1.5) : -Math.atan(spot.slope * along);
      this.pitch[i] = this.pitch[i]! + (slope - this.pitch[i]!) * (1 - Math.exp(-dt * 22));
      const pull = kart.bend * kart.speed * kart.speed;
      // No springs: only the frame gives a little, more so in a slide.
      const lean = MathUtils.clamp(pull * 0.0021, -0.035, 0.035);
      this.roll[i] = this.roll[i]! + (lean - this.roll[i]!) * (1 - Math.exp(-dt * 9));
      e.set(this.pitch[i]!, yaw, this.roll[i]!);
      at.set(MathUtils.lerp(a.x, b.x, alpha), MathUtils.lerp(a.y, b.y, alpha), MathUtils.lerp(a.z, b.z, alpha));
      const frame = this.frames[i]!.compose(at, q.setFromEuler(e), size.set(1, 1, 1));
      if (i > 0 && at.distanceToSquared(eye) < (hidden ? 0.6 : 6.5)) {
        mesh.visible = false;
        for (let w = 0; w < 4; w++) this.wheels.setMatrixAt(i * 4 + w, NOWHERE);
        this.steering.setMatrixAt(i, NOWHERE);
        this.lamps.setMatrixAt(i, NOWHERE);
        return;
      }
      mesh.matrix.copy(frame);
      mesh.matrixWorldNeedsUpdate = true;
      this.lamps.setMatrixAt(i, frame);
      this.lamps.setColorAt(i, this.red.setRGB(kart.brake > 0.15 || kart.speed < 0.5 ? 2.2 : 0.75, 0, 0));

      // The front wheels follow the bend, and point against a slide.
      const lock = MathUtils.clamp(Math.atan(kart.bend * 1.06) + kart.steer * 0.1 - kart.slip * 0.9, -0.55, 0.55);
      this.wheelTurn[i] = this.wheelTurn[i]! + (lock - this.wheelTurn[i]!) * (1 - Math.exp(-dt * 16));
      this.spin[i] = (this.spin[i]! + (kart.speed / WHEEL.rear.r) * dt) % (Math.PI * 2);
      for (let w = 0; w < 4; w++) {
        const front = w < 2;
        const side = w % 2 === 0 ? 1 : -1;
        const { x, z, r, wide } = front ? WHEEL.front : WHEEL.rear;
        e.set(this.spin[i]!, front ? -this.wheelTurn[i]! : 0, 0);
        local.compose(at.set(side * x, r, z), q.setFromEuler(e), size.set(wide, r, r));
        this.wheels.setMatrixAt(i * 4 + w, m.multiplyMatrices(frame, local));
      }
      const hands = -this.wheelTurn[i]! * 2.2;
      e.set(STEERING.tilt, 0, 0);
      q.setFromEuler(e);
      local.compose(STEERING.at, q, size.set(1, 1, 1));
      m.makeRotationZ(-hands);
      local.multiply(m);
      this.steering.setMatrixAt(i, m.multiplyMatrices(frame, local));
      stance.hands.forEach((hand, k) => {
        const side = k === 0 ? 1 : -1;
        const angle = -hands;
        hand.set(side * STEERING.radius * Math.cos(angle), side * STEERING.radius * Math.sin(angle), 0.01).applyQuaternion(q).add(STEERING.at);
      });
      stance.look = MathUtils.clamp(-kart.bend * 3 - kart.slip * 0.8, -0.6, 0.6);
      const own = i === 0 && this.worn;
      stance.head = own ? this.head.neck : null;
      if (own) this.head.group.visible = !hidden;
      if (i === 0 && hidden) return;
      // The body is pushed to the outside of the corner.
      local.makeRotationZ(MathUtils.clamp(pull * 0.0075, -0.1, 0.1));
      people[i === 0 ? 0 : 1].add(m.multiplyMatrices(frame, local), stance, this.dress[i]!);
      if (!own) return;
      let look = 0;
      if (this.watcher) {
        const way = Math.atan2(this.watcher.x - b.x, this.watcher.z - b.z) - yaw;
        look = MathUtils.clamp(Math.atan2(Math.sin(way), Math.cos(way)), -1.15, 1.15) - stance.look;
      }
      this.head.update(dt, m, b.y, pull, look);
    });
    for (const p of people) p.end();
    this.wheels.count = count * 4;
    this.steering.count = this.lamps.count = count;
    this.lamps.instanceMatrix.needsUpdate = this.lamps.instanceColor!.needsUpdate = true;
    this.wheels.instanceMatrix.needsUpdate = this.steering.instanceMatrix.needsUpdate = true;
  }
}
