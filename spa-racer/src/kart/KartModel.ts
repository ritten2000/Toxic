import {
  BoxGeometry, BufferAttribute, CatmullRomCurve3, Color, CylinderGeometry, DynamicDrawUsage, Euler, Group, InstancedMesh, LatheGeometry, MathUtils, Matrix4, Mesh, MeshStandardMaterial,
  PlaneGeometry, Quaternion, SphereGeometry, SRGBColorSpace, TorusGeometry, TubeGeometry, Vector2, Vector3, type BufferGeometry,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { LIVERIES, type LiveryId } from '../cars/Liveries.ts';
import { Picture } from '../core/Picture.ts';
import { People, Stance, type Dress } from '../track/People.ts';
import { BRAND } from '../track/SponsorBoards.ts';
import type { Kart } from './Kart.ts';

const WHEEL = { front: { x: 0.53, z: 0.56, r: 0.132, wide: 0.13 }, rear: { x: 0.56, z: -0.5, r: 0.142, wide: 0.2 } } as const;
const STEERING = { at: new Vector3(0, 0.5, 0.2), tilt: -0.95, radius: 0.145 } as const;
const SKINS = [0xd9a883, 0xc58c66, 0xe6bd9c, 0x8a5a3c, 0xd2a07a, 0xb97f58] as const;

type Slot = 'paint' | 'second' | 'accent' | 'frame' | 'plastic' | 'metal' | 'seat';
/** Roughness and metalness of every slot. */
const FINISH: Record<Slot, readonly [number, number]> = {
  paint: [0.24, 0.1], second: [0.26, 0.1], accent: [0.28, 0.25], frame: [0.35, 0.7], plastic: [0.55, 0], metal: [0.3, 0.9], seat: [0.5, 0],
};

const tube = (points: readonly (readonly [number, number, number])[], radius: number, closed = false): BufferGeometry =>
  new TubeGeometry(new CatmullRomCurve3(points.map((p) => new Vector3(...p)), closed, 'catmullrom', 0.4), points.length * 4, radius, 6, closed);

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
    add('frame', tube([[s * 0.3, 0.075, 0.42], [s * 0.42, 0.11, 0.5], [s * 0.47, 0.13, 0.56]], 0.018));
    add('metal', tube([[s * 0.44, 0.12, 0.49], [s * 0.2, 0.15, 0.42], [s * 0.04, 0.2, 0.36]], 0.009));
    // Pedals.
    bar('metal', [0.055, 0.13, 0.014], [s * 0.15, 0.17, 0.74], 0.006, [-0.35, 0, 0]);
    // Side pods hang outside the frame between the wheels, with a tail that sweeps up before the rear wheel.
    bar('paint', [0.23, 0.17, 0.62], [s * 0.53, 0.15, 0.03], 0.07, [0.05, 0, 0]);
    bar('second', [0.236, 0.035, 0.5], [s * 0.53, 0.2, 0.03], 0.015, [0.05, 0, 0]);
    add('plastic', tube([[s * 0.32, 0.09, 0.28], [s * 0.66, 0.07, 0.3], [s * 0.67, 0.07, -0.24], [s * 0.32, 0.09, -0.26]], 0.014));
  }
  add('metal', new CylinderGeometry(0.02, 0.02, 1.0, 12).rotateZ(Math.PI / 2).translate(0, WHEEL.rear.r, WHEEL.rear.z));
  add('metal', new CylinderGeometry(0.095, 0.095, 0.008, 28).rotateZ(Math.PI / 2).translate(0.2, WHEEL.rear.r, WHEEL.rear.z));
  bar('plastic', [0.5, 0.012, 0.86], [0, 0.062, 0.36], 0.005);
  add('frame', tube([[-0.31, 0.085, -0.3], [0, 0.08, -0.32], [0.31, 0.085, -0.3]], 0.015));

  // Nose: a broad bumper, wedge cowl and the number panel in front of the wheel.
  bar('paint', [1.02, 0.17, 0.2], [0, 0.15, 0.93], 0.075, [-0.12, 0, 0]);
  bar('second', [1.03, 0.032, 0.19], [0, 0.185, 0.935], 0.014, [-0.12, 0, 0]);
  for (const s of [-1, 1]) bar('paint', [0.13, 0.15, 0.3], [s * 0.53, 0.15, 0.85], 0.06, [0, s * -0.42, 0]);
  bar('plastic', [0.92, 0.05, 0.16], [0, 0.075, 0.95], 0.02);
  bar('paint', [0.27, 0.4, 0.035], [0, 0.36, 0.56], 0.016, [-0.62, 0, 0]);
  bar('accent', [0.28, 0.03, 0.045], [0, 0.505, 0.455], 0.012, [-0.62, 0, 0]);
  add('metal', new CylinderGeometry(0.011, 0.011, 0.5, 10).rotateX(Math.PI / 2 + STEERING.tilt * 0.62).translate(0, 0.34, 0.38));

  // Bucket seat: the lower half of a deep shell with a high back.
  const seat = new SphereGeometry(1, 20, 8, 0, Math.PI * 2, Math.PI * 0.44, Math.PI * 0.56).scale(0.235, 0.24, 0.31).translate(0, 0.3, -0.26);
  add('seat', seat);
  const back = new CylinderGeometry(0.23, 0.225, 0.42, 18, 1, true, Math.PI * 0.56, Math.PI * 0.88).scale(1, 1, 0.75).rotateX(-0.32).translate(0, 0.48, -0.37);
  add('seat', back);
  const lip = tube([[0.225, 0.68, -0.38], [0.16, 0.7, -0.52], [0, 0.71, -0.585], [-0.16, 0.7, -0.52], [-0.225, 0.68, -0.38]], 0.013);
  add('accent', lip);

  // Motor beside the seat with cooling fins, airbox and exhaust; battery on the other side.
  bar('metal', [0.17, 0.2, 0.22], [-0.38, 0.23, -0.3], 0.02);
  for (let k = 0; k < 6; k++) add('frame', new BoxGeometry(0.2, 0.01, 0.25).translate(-0.38, 0.27 + k * 0.022, -0.3));
  add('plastic', new CylinderGeometry(0.055, 0.055, 0.2, 18).rotateX(Math.PI / 2).translate(-0.4, 0.44, -0.23));
  add('metal', tube([[-0.38, 0.2, -0.42], [-0.36, 0.16, -0.6], [-0.2, 0.15, -0.7], [0.08, 0.15, -0.71]], 0.034));
  bar('plastic', [0.15, 0.2, 0.26], [0.38, 0.2, -0.24], 0.03);
  bar('accent', [0.152, 0.03, 0.2], [0.38, 0.26, -0.24], 0.01);

  // Rear bumper with a plate for the number.
  bar('paint', [1.2, 0.15, 0.12], [0, 0.16, -0.79], 0.055);
  bar('second', [1.21, 0.03, 0.125], [0, 0.2, -0.79], 0.013);
  for (const s of [-1, 1]) bar('plastic', [0.05, 0.05, 0.2], [s * 0.3, 0.13, -0.68], 0.015);
  bar('second', [0.27, 0.23, 0.03], [0, 0.345, -0.775], 0.014, [0.18, 0, 0]);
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
  /** Frame of the first kart, for the camera, the bubbles and the marks. */
  readonly frames: readonly Matrix4[];
  private readonly bodies: readonly Mesh[];
  private readonly wheels: InstancedMesh;
  private readonly steering: InstancedMesh;
  /** The player, and the others, who make do with fewer triangles on a phone. */
  private readonly people: readonly [People, People];
  private readonly dress: readonly Dress[];
  private readonly before: readonly Pose[];
  private readonly now: readonly Pose[];
  private readonly pitch: Float32Array;
  private readonly roll: Float32Array;
  private readonly spin: Float32Array;
  private readonly wheelTurn: Float32Array;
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
        paint: new Color(body.color), second: new Color(secondary.color), accent: new Color(accent.color),
        frame: new Color(0x2c2f34), plastic: new Color(0x16181b), metal: new Color(0x9a9ea4), seat: new Color(0x1d1f23),
      };
      const mesh = new Mesh(mergeGeometries(chassis().map(([g, slot]) => dye(g, colours[slot], FINISH[slot]))), paint);
      mesh.name = `Kart${i}`;
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.matrixAutoUpdate = false;
      mesh.frustumCulled = false;
      const plate = (w: number, h: number): PlaneGeometry => {
        const g = new PlaneGeometry(w, h);
        const uv = g.attributes.uv!;
        for (let k = 0; k < uv.count; k++) uv.setX(k, (uv.getX(k) + i) / n);
        return g;
      };
      const decal = new Mesh(mergeGeometries([
        plate(0.24, 0.24).rotateX(-0.62).translate(0, 0.385, 0.565),
        plate(0.2, 0.2).rotateY(Math.PI).rotateX(0.18).translate(0, 0.348, -0.796),
        plate(0.15, 0.15).rotateY(Math.PI / 2).translate(0.648, 0.145, 0.03), plate(0.15, 0.15).rotateY(-Math.PI / 2).translate(-0.648, 0.145, 0.03),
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
    const pose = (): Pose => ({ x: 0, y: 0, z: 0, yaw: 0 });
    this.before = drivers.map(pose);
    this.now = drivers.map(pose);
    [this.pitch, this.roll, this.spin, this.wheelTurn] = [new Float32Array(n), new Float32Array(n), new Float32Array(n), new Float32Array(n)];
    this.group.add(...this.bodies, this.wheels, this.steering, ...this.people.map((p) => p.mesh));
    const s = this.stance;
    s.seated = true;
    s.at.set(0, 0, -0.29);
    s.hip = 0.215;
    s.lean = -0.2;
    s.nod = 0.12;
    s.elbows = 0.75;
    s.ankles[0].set(0.17, 0.15, 0.64);
    s.ankles[1].set(-0.17, 0.15, 0.64);
    s.heels[0] = s.heels[1] = -0.7;
  }

  /** One square per kart: its number, outlined. */
  private static numbers(drivers: readonly KartDriver[]): Picture {
    const canvas = document.createElement('canvas');
    canvas.width = 256 * drivers.length;
    canvas.height = 256;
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
    });
    return new Picture(canvas, SRGBColorSpace, 4);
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
      if (i > 0 && at.distanceToSquared(eye) < 2.4) {
        mesh.visible = false;
        for (let w = 0; w < 4; w++) this.wheels.setMatrixAt(i * 4 + w, NOWHERE);
        this.steering.setMatrixAt(i, NOWHERE);
        return;
      }
      mesh.matrix.copy(frame);
      mesh.matrixWorldNeedsUpdate = true;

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
      if (i === 0 && hidden) return;
      // The body is pushed to the outside of the corner.
      local.makeRotationZ(MathUtils.clamp(pull * 0.0075, -0.1, 0.1));
      people[i === 0 ? 0 : 1].add(m.multiplyMatrices(frame, local), stance, this.dress[i]!);
    });
    for (const p of people) p.end();
    this.wheels.count = count * 4;
    this.steering.count = count;
    this.wheels.instanceMatrix.needsUpdate = this.steering.instanceMatrix.needsUpdate = true;
  }
}
