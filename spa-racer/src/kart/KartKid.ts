import type { DataTexture } from 'three';
import { BoxGeometry, CapsuleGeometry, Color, Group, LatheGeometry, MathUtils, Matrix4, Mesh, MeshStandardMaterial, SphereGeometry, TorusGeometry, Vector2, Vector3 } from 'three';
import { Batter, CREAM, CRUST, place, sheet, SKIN, then, type Skin } from './KartBatter.ts';

/** The head: an egg round this middle, metres; the mouth is cut out of the front and, as wide, out of the back. */
const EGG = { x: 8.6, y: 9, z: 7, mid: 7.6 } as const;
/** On the road the mouth is a tunnel; over the gate it bites into a waffle. */
const MOUTHS = { road: { wide: 5.75, top: 3.1, low: 4.6, mid: 2.7, smile: 0 }, bite: { wide: 3.7, top: 1.5, low: 1.7, mid: 4.4, smile: 0.9 } } as const;
const FACE: Skin = [0.52, 0, 0];
const HAIR: Skin = [0.4, 0, 0];

/** A child as large as a house that is having a bite: the road goes in at the mouth and out at the back. Somebody we made up. */
export class KartKid {
  readonly group = new Group();
  /** What moves when it bites, and its eyes. */
  private readonly head = new Group();
  private readonly eyes: readonly Mesh[];
  private readonly look = new Vector3();
  private readonly time: { value: number };
  private readonly grain: DataTexture;
  /** The little bell at the back of the mouth. */
  private readonly uvula = new Group();

  /** `m` stands on the road with +Z towards whoever is coming. */
  constructor(m: Matrix4, grain: DataTexture, time: { value: number }, pose: keyof typeof MOUTHS = 'road') {
    this.time = time;
    this.grain = grain;
    const MOUTH = MOUTHS[pose];
    const road = pose === 'road';
    const b = new Batter();
    const seed = 17;
    const skin = new Color(0xe9b08c);
    const blush = new Color(0xdb6f5c);
    const lip = new Color(0xb8403c);
    const locks = [new Color(0x7a4a22), new Color(0xb07a3a)] as const;
    // The edge of the mouth, seen from the front.
    const rim = (a: number, end: 1 | -1, out: Vector3): Vector3 => {
      const [c, s] = [Math.cos(a), Math.sin(a)];
      const x = MOUTH.wide * Math.sign(c) * Math.abs(c) ** (s < 0 && road ? 0.16 : 0.8) * (end < 0 && !road ? 0.04 : 1);
      const y = MOUTH.mid + (s < 0 ? MOUTH.low : MOUTH.top) * Math.sign(s) * Math.abs(s) ** 0.9 * (end < 0 && !road ? 0.04 : 1) + MOUTH.smile * (end > 0 ? c * c : 0);
      return out.set(x, y, end * EGG.z * Math.sqrt(Math.max(0.05, 1 - (x / EGG.x) ** 2 - ((y - EGG.mid) / EGG.y) ** 2)));
    };
    const [from, to, way] = [new Vector3(), new Vector3(), new Vector3()];
    const bump = (x: number, y: number, cx: number, cy: number, r: number): number => Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (r * r));
    /** From the lips over the outside to the back of the head. */
    const shell = (u: number, v: number, out: Vector3): Vector3 => {
      const a = u * Math.PI * 2;
      rim(a, 1, from).setY(from.y - MOUTH.mid);
      rim(a, -1, to).setY(to.y - MOUTH.mid);
      const [t0, t1] = [Math.atan2(Math.hypot(from.x, from.y), from.z), Math.atan2(Math.hypot(to.x, to.y), to.z)];
      const t = t0 + (t1 - t0) * v;
      const around = Math.atan2(from.y, from.x);
      way.set(Math.cos(around) * Math.sin(t), Math.sin(around) * Math.sin(t), Math.cos(t));
      const down = MOUTH.mid - EGG.mid;
      const [qa, qb, qc] = [(way.x / EGG.x) ** 2 + (way.y / EGG.y) ** 2 + (way.z / EGG.z) ** 2, (way.y * down) / EGG.y ** 2, (down / EGG.y) ** 2 - 1];
      const far = (-qb + Math.sqrt(Math.max(0, qb * qb - qa * qc))) / qa;
      return out.copy(way).multiplyScalar(far).setY(way.y * far + MOUTH.mid);
    };
    /** Nose, cheeks, brows and eye sockets on the front. */
    const shape = (p: Vector3): Vector3 => {
      if (p.z <= 0) return p;
      const { x, y } = p;
      const ax = Math.abs(x);
      p.z += 1.55 * bump(x, y, 0, 7.55, 0.95) + 0.5 * bump(x, y * 0.5, 0, 4.35, 0.6) + 0.75 * bump(ax, y, 5.6, 6.5, 1.7) - 0.55 * bump(ax, y, 2.75, 10, 1.4) + 0.2 * bump(ax * 0.55, y, 1.5, 12, 0.7) + 0.5 * bump(ax * 0.18, y, 0, 6, 0.42);
      return p;
    };
    const [nu, nv] = [84, 46];
    const rgb = new Float32Array((nu + 1) * (nv + 1) * 3);
    const tint = new Color();
    const dark = new Color();
    let i = 0;
    const face = sheet(nu, nv, (u, v, out) => {
      shape(shell(u, v, out));
      const ax = Math.abs(out.x);
      tint.copy(skin).multiplyScalar(0.96 + 0.08 * b.noise.simplex2(out.x * 0.5, out.y * 0.5));
      if (out.z > 0) tint.lerp(blush, 0.62 * bump(ax, out.y, 5.5, 6.6, 1.9) + 0.22 * bump(out.x, out.y, 0, 7.5, 0.7)).lerp(blush, 0.12 * bump(ax, out.y, 2.75, 9, 1));
      tint.lerp(lip, 0.8 * MathUtils.smoothstep(0.04 - v, 0, 0.02)).toArray(rgb, i++ * 3);
      return out;
    });
    b.coat(face, rgb, FACE);

    // Hair in locks, combed to one side, over the top and all of the back.
    const hair = (p: Vector3): number => {
      const line = 12.7 + 0.12 * (p.x + 2.5) ** 2 * (p.x > -2.5 ? 0.5 : 1.3) * 0.5 + 0.35 * Math.sin(p.x * 2.6);
      const fringe = p.y - Math.min(14.4, line);
      const side = Math.min(p.y - (p.z < 0 ? 4.2 : 6.2) - 0.3 * Math.sin(p.z * 2.2 + p.x), 2.2 - p.z);
      return Math.max(fringe, side);
    };
    const strands = 300;
    const lockRgb = new Float32Array((strands + 1) * (nv + 1) * 3);
    const keep = new Uint8Array((strands + 1) * (nv + 1));
    i = 0;
    const mane = sheet(strands, nv, (u, v, out) => {
      shell(u, v, out);
      const inside = hair(out);
      const wave = u * 260 + 4 * Math.sin(v * 7 + u * 14) + seed;
      const lock = 0.5 + 0.5 * Math.sin(wave);
      const thick = MathUtils.smoothstep(inside, -0.75, 0.9);
      const far = 0.965 + 0.13 * thick + 0.035 * lock * thick + 0.02 * b.noise.simplex2(u * 9, v * 5);
      out.set(out.x * far, EGG.mid + (out.y - EGG.mid) * far, out.z * far + (out.z > 0 ? 0.35 * thick : 0));
      tint.copy(locks[0]).lerp(locks[1], lock * 0.8 + 0.25 * b.noise.simplex2(u * 30, 2)).toArray(lockRgb, i * 3);
      keep[i++] = inside > -0.8 ? 1 : 0;
      return out;
    });
    b.coat(mane, lockRgb, HAIR, (v) => keep[v] === 1);
    for (const [x, y, z, turn, long] of [[-3, 16.5, 2.4, 0.5, 2.4], [-1.6, 17, 1.4, 0.1, 2.8], [0.4, 16.9, 0.6, -0.4, 2.2]] as const) {
      b.add(sheet(10, 6, (u, v, out) => {
        const r = 0.45 * (1 - u) ** 0.7;
        const a = v * Math.PI * 2;
        return out.set(Math.sin(turn + u * 1.6) * u * long + Math.cos(a) * r, u * long * 0.8 + Math.sin(a) * r * 0.3, Math.sin(a) * r);
      }), 0x9a6530, HAIR, place(x, y - 0.5, z));
    }

    // Inside: gums, a dark throat, and in the one on the road a closed throat at its end.
    const throat = new Float32Array(49 * 9 * 3);
    i = 0;
    b.coat(sheet(48, 8, (u, v, out) => {
      const a = u * Math.PI * 2;
      rim(a, 1, from);
      rim(a, -1, to);
      out.lerpVectors(from, to, v);
      const ribs = 1 + 0.035 * Math.sin(v * 26) * Math.sin(v * Math.PI);
      out.set(out.x * ribs, MOUTH.mid + (out.y - MOUTH.mid) * ribs, out.z);
      tint.set(0xb5423e).lerp(dark.set(0x5c1218), Math.sin(v * Math.PI)).toArray(throat, i++ * 3);
      return out;
    }), throat, [0.25, 0, 0]);
    if (road) this.throat(b, rim);
    if (road) {
      // Full lips, with a dip in the middle of the upper one.
      b.add(sheet(80, 12, (u, v, out) => {
        const [a, q] = [u * Math.PI * 2, v * Math.PI * 2];
        rim(a, 1, out);
        const [c, s] = [Math.cos(a), Math.sin(a)];
        const thick = s < 0 ? 0.42 : 0.44 + 0.26 * Math.exp(-(((Math.abs(c) - 0.3) / 0.28) ** 2));
        const away = Math.cos(q) * thick;
        return out.set(out.x + c * away, out.y + s * away + (s > 0 ? 0.1 : 0), out.z + 0.1 + Math.sin(q) * thick * 0.8);
      }), 0xe0746f, [0.34, 0, 0]);
    }
    // Milk teeth, and one that fell out.
    for (let k = 0; k < 9; k++) {
      if (k === 5) continue;
      const a = Math.PI * (0.15 + 0.0875 * k);
      rim(a, 1, from);
      const s = (k === 3 || k === 4 ? 0.72 : 0.6) * (road ? 1 : 0.62);
      b.add(new CapsuleGeometry(s, 0.55, 6, 14).scale(1, 1, 0.55), 0xf4efdf, SKIN.china, then(place(from.x * 0.95, from.y - 0.5, from.z - 0.7, Math.atan2(from.x, 9)), new Matrix4().makeRotationZ((Math.PI / 2 - a) * -0.35)));
    }

    const front = (x: number, y: number): Vector3 => shape(new Vector3(x, y, EGG.z * Math.sqrt(Math.max(0, 1 - (x / EGG.x) ** 2 - ((y - EGG.mid) / EGG.y) ** 2))));
    for (const side of [-1, 1]) {
      const at = front(side * 2.75, 10);
      const eye = place(at.x, at.y, at.z - 1, side * 0.24);
      b.add(new SphereGeometry(1.62, 28, 20).scale(1, 1.06, 1), 0xf3f0ea, SKIN.china, eye);
      // Lids, lashes and brows.
      b.add(new SphereGeometry(1.72, 28, 9, 0, Math.PI * 2, 0, 0.92).rotateX(0.3), 0xdf9f7d, FACE, eye);
      b.add(new TorusGeometry(1.4, 0.09, 6, 26, Math.PI * 0.8).rotateZ(Math.PI * 0.1).rotateX(-0.72).translate(0, 0.2, 0.92), 0x3a2012, HAIR, eye);
      b.add(new SphereGeometry(1.7, 28, 6, 0, Math.PI * 2, 2.5, 0.64).rotateX(-0.2), 0xdf9f7d, FACE, eye);
      const brow = front(side * 2.9, 12.35);
      b.add(new CapsuleGeometry(0.26, 2, 4, 10).rotateZ(Math.PI / 2 - side * 0.2).translate(brow.x, brow.y + 0.1, brow.z + 0.05), 0x8a5a2c, HAIR);
      const ear = place(side * 8.45, 8.6, -0.4, side * 1.15);
      b.add(new SphereGeometry(1.5, 16, 12).scale(0.8, 1.15, 0.35), 0xe2a27f, FACE, ear);
      b.add(new TorusGeometry(1.05, 0.28, 8, 20).scale(0.8, 1.2, 1).translate(0, 0, 0.32), 0xe9b08c, FACE, ear);
      b.add(new SphereGeometry(0.75, 12, 8).scale(0.7, 1.1, 0.3).translate(0, 0, 0.36), 0xb9674f, FACE, ear);
      // Nostrils and freckles.
      const hole = front(side * 0.42, 7.02);
      b.add(new SphereGeometry(0.2, 10, 7).scale(1, 0.7, 0.6), 0x8a4034, FACE, place(hole.x, hole.y, hole.z + 0.02));
      for (let k = 0; k < 13; k++) {
        const dot = front(side * (1.3 + 3.6 * b.random()), 7.1 + 1.5 * b.random());
        b.add(new SphereGeometry(0.09 + 0.07 * b.random(), 7, 5).scale(1, 1, 0.35), 0xb9724a, FACE, place(dot.x, dot.y, dot.z - 0.01));
      }
    }
    // Sugar that stuck to the lips.
    for (let k = 0; k < 34; k++) {
      const a = Math.PI * (0.05 + 0.9 * b.random());
      rim(a, 1, from);
      const p = front(from.x * 1.06, from.y + 0.1 + 0.55 * b.random());
      b.add(new BoxGeometry(0.16, 0.12, 0.14).rotateX(k).rotateZ(k * 2), CREAM, [0.25, 0, 0], place(p.x, p.y, p.z + 0.04));
    }
    const cakes = b.build(grain, time);
    for (const mesh of cakes) if (mesh.geometry.attributes.position!.count > 0) this.head.add(mesh);
    const iris = (): Mesh => {
      const kit = new Batter();
      for (const [r, z, colour] of [[1, 0, 0x4d7f97], [0.6, 0.075, 0x0b0b0d]] as const) kit.add(new SphereGeometry(r, 20, 8).scale(1, 1, 0.16).translate(0, 0, z), colour, SKIN.china);
      kit.add(new SphereGeometry(0.22, 10, 7).translate(-0.33, 0.38, 0.14), 0xffffff, [0.3, 0, 0]);
      return kit.build(grain, time)[1]!;
    };
    this.eyes = [-1, 1].map((side) => {
      const at = front(side * 2.75, 10);
      const mesh = iris();
      mesh.userData.at = at.clone().setZ(at.z - 1);
      return mesh;
    });
    this.head.add(...this.eyes);

    const h = new Batter();
    if (road) KartKid.halves(h);
    else KartKid.sandwich(h);
    this.group.add(this.head, ...h.build(grain, time).filter((mesh) => mesh.geometry.attributes.position!.count > 0));
    this.group.applyMatrix4(m);
    this.group.name = 'Kid';
  }

  /** The back of the mouth, shut: an arch, a wall on both sides, darkness behind them, the root of the tongue, and what hangs from the arch. */
  private throat(b: Batter, rim: (a: number, end: 1 | -1, out: Vector3) => Vector3): void {
    const { mid, top, low } = MOUTHS.road;
    const wet: Skin = [0.22, 0, 0];
    // Three openings, one behind the other and each smaller, for the same turn `a`.
    const arch = (a: number, out: Vector3): Vector3 => {
      const [c, s] = [Math.cos(a), Math.sin(a)];
      return out.set(4.75 * Math.sign(c) * Math.abs(c) ** (s < 0 ? 0.16 : 0.75), mid + (s < 0 ? low : top - 0.55) * Math.sign(s) * Math.abs(s) ** 0.9, -1.15);
    };
    const gap = (a: number, out: Vector3): Vector3 => {
      const [c, s] = [Math.cos(a), Math.sin(a)];
      const y = mid + (s < 0 ? low : top - 1) * Math.sign(s) * Math.abs(s) ** 0.8;
      // Tonsils make the sides bulge.
      return out.set((1.95 - 0.42 * Math.sin((y - 0.6) * 1.55)) * Math.sign(c) * Math.abs(c) ** 0.28, y, -2);
    };
    const [from, to] = [new Vector3(), new Vector3()];
    const layer = (inner: (a: number, out: Vector3) => Vector3, outer: (a: number, out: Vector3) => Vector3, bulge: number, colours: readonly (readonly [at: number, colour: number])[], skin = wet): void => {
      const [nu, nv] = [72, 12];
      const rgb = new Float32Array((nu + 1) * (nv + 1) * 3);
      const stops = colours.map(([at, c]) => [at, new Color(c)] as const);
      const tint = new Color();
      let i = 0;
      b.coat(sheet(nu, nv, (u, v, out) => {
        const a = u * Math.PI * 2;
        out.lerpVectors(outer(a, from), inner(a, to), v);
        out.z += bulge * Math.sin(v * Math.PI);
        for (const [k, [at, c]] of stops.entries()) if (k === 0) tint.copy(c); else tint.lerp(c, MathUtils.smoothstep(v, stops[k - 1]![0], at));
        tint.multiplyScalar(0.94 + 0.1 * b.noise.simplex2(out.x * 1.3, out.y * 1.3)).toArray(rgb, i++ * 3);
        return out;
      }), rgb, skin);
    };
    layer(arch, (a, out) => rim(a, 1, out).setZ(0.6), 0.35, [[0, 0xe4626a], [0.55, 0xd9505a], [0.8, 0xb83844], [1, 0xc94350]]);
    layer(gap, arch, 0.55, [[0, 0x8f1d26], [0.18, 0xd0333d], [0.8, 0xc42c37], [1, 0x8a1720]]);
    layer((_, out) => out.set(0, mid - 0.4, -3.4), gap, 0, [[0, 0x6a0f12], [0.25, 0x3c0608], [1, 0x140102]], [0.85, 0, 0]);
    // The root of the tongue rises in two soft hills with a groove between them.
    const [nx, nz] = [40, 16];
    const pink = new Float32Array((nx + 1) * (nz + 1) * 3);
    const [light, deep, shade] = [new Color(0xf59a9c), new Color(0xd96a72), new Color()];
    let i = 0;
    b.coat(sheet(nx, nz, (u, v, out) => {
      const x = u * 2 - 1;
      const high = (1 - x ** 6) * (0.86 + 0.3 * Math.exp(-(((Math.abs(x) - 0.36) / 0.3) ** 2)));
      const rise = MathUtils.smoothstep(v, 0, 0.75);
      shade.copy(light).lerp(deep, 0.75 * Math.exp(-((x / 0.05) ** 2)) + 0.25 * (1 - rise)).toArray(pink, i++ * 3);
      return out.set(x * 4.9, 0.02 + 1.15 * high * rise, 1.5 - 3.2 * v);
    }), pink, wet);

    // It hangs from the middle of the arch and never hangs still.
    const h = new Batter();
    const [length, line] = [2.5, [[0.95, 0], [0.62, 0.12], [0.47, 0.35], [0.46, 0.55], [0.6, 0.74], [0.63, 0.86], [0.46, 0.96], [0.02, 1]]] as const;
    h.add(new LatheGeometry(line.map(([r, t]) => new Vector2(r, -t * length)), 24), 0xe5606a, wet, new Matrix4());
    this.uvula.add(...h.build(this.grain, this.time));
    this.uvula.position.set(0, mid + top - 0.4, -0.85);
    this.head.add(this.uvula);
  }

  /** Both hands, each with half of a waffle; they come out of the ground in striped sleeves. */
  private static halves(h: Batter): void {
    for (const side of [-1, 1]) {
      const at = place(side * 9.4, 0, 9.2, side * -0.28);
      h.waffle(then(at, new Matrix4().makeTranslation(-side * 0.6, 6, 0), new Matrix4().makeRotationZ(side * 0.16)), 5.4, 7.4, 1.15, { cols: 4, rows: 6, crust: CRUST.golden, pit: 0.42, ridge: 0.13, dust: 0.75 }, 0, 0.01);
      const wrist = then(at, new Matrix4().makeTranslation(side * 1.2, 0, 0), new Matrix4().makeRotationZ(side * -0.1));
      for (let k = 0; k < 5; k++) h.add(new CapsuleGeometry(1.5 - 0.05 * k, 0.12, 4, 20).translate(0, k * 0.42 - 0.4, 0), k % 2 === 0 ? 0xc33a34 : 0xf1ead9, SKIN.cloth, wrist);
      h.add(new SphereGeometry(1.45, 18, 14).scale(1, 1.15, 0.6).translate(0, 2.9, -1.1), 0xe9b08c, FACE, wrist);
      for (let k = 0; k < 4; k++) {
        const [y, bend] = [4.15 - k * 0.72, 0.1 * (k - 1.5)];
        h.add(new CapsuleGeometry(0.36, 1.9, 5, 12).rotateZ(Math.PI / 2 + bend).translate(-side * 0.9, y, 0.86), 0xe9b08c, FACE, wrist);
        h.add(new SphereGeometry(0.37, 12, 9).translate(side * 0.15, y + side * bend, 0.72), 0xe4a683, FACE, wrist);
        h.add(new SphereGeometry(0.24, 10, 7).scale(1, 0.8, 0.45).translate(-side * 1.9, y - side * bend, 1.16), 0xf3cdb6, SKIN.china, wrist);
      }
      h.add(new CapsuleGeometry(0.42, 1.5, 5, 12).rotateZ(side * 0.7).translate(-side * 0.9, 4.3, -0.95), 0xe9b08c, FACE, wrist);
    }
  }

  /** One big waffle with a bite out of it, in both hands. */
  private static sandwich(h: Batter): void {
    const at = then(place(0, 1.15, 9.3), new Matrix4().makeRotationX(-0.3));
    const gone = (c: number, r: number): boolean => (r === 3 && c > 2 && c < 7) || (r === 2 && c > 3 && c < 6);
    for (const [z, bite] of [[0.55, true], [-0.55, true]] as const) h.waffle(then(at, place(0, 0, z)), 12.4, 4.6, 0.95, { cols: 10, rows: 4, crust: CRUST.golden, pit: 0.34, ridge: 0.13, dust: 0.55, ...(bite ? { skip: gone } : {}) }, 0.1, 0.01);
    // Cream comes out between the two halves.
    for (let k = 0; k < 15; k++) h.add(new SphereGeometry(0.55 + 0.16 * h.random(), 12, 9), CREAM, SKIN.cream, then(at, place((k / 14 - 0.5) * 11.6, -2.15 + 0.35 * h.random(), 0)));
    for (const side of [-1, 1]) {
      const wrist = then(at, new Matrix4().makeTranslation(side * 6, -0.6, 0), new Matrix4().makeRotationZ(side * -0.35));
      h.add(new SphereGeometry(1.5, 18, 14).scale(0.8, 1.1, 0.95).translate(side * 0.75, -0.2, -0.3), 0xe9b08c, FACE, wrist);
      for (let k = 0; k < 4; k++) {
        const y = 1.15 - k * 0.72;
        h.add(new CapsuleGeometry(0.37, 1.7, 5, 12).rotateZ(Math.PI / 2 + 0.1 * (k - 1.5)).translate(-side * 0.7, y, 1.36), 0xe9b08c, FACE, wrist);
        h.add(new SphereGeometry(0.39, 12, 9).translate(side * 0.4, y, 1.1), 0xe4a683, FACE, wrist);
        h.add(new SphereGeometry(0.25, 10, 7).scale(1, 0.8, 0.45).translate(-side * 1.6, y, 1.66), 0xf3cdb6, SKIN.china, wrist);
      }
      // The sleeve goes back over the edge of the gate.
      for (let k = 0; k < 6; k++) h.add(new CapsuleGeometry(1.4 + 0.05 * k, 0.12, 4, 20).rotateX(1.2).translate(side * (1.2 + 0.35 * k), -0.9 - 0.12 * k, -1.2 - 0.85 * k), k % 2 === 0 ? 0xc33a34 : 0xf1ead9, SKIN.cloth, wrist);
    }
  }

  /** For whatever gives light to the rest of the town. */
  *materials(): Generator<MeshStandardMaterial> {
    for (const o of [...this.group.children, ...this.head.children, ...this.uvula.children]) if (o instanceof Mesh && o.material instanceof MeshStandardMaterial) yield o.material;
  }

  /** It chews, and keeps an eye on whoever comes nearer. */
  update(eye: Vector3): void {
    const t = this.time.value;
    const open = 0.5 + 0.5 * Math.sin(t * 2.7);
    // The back of the head stays on the ground.
    this.head.rotation.x = -0.12 * open * open;
    this.head.position.set(0, -0.12 * open * open * 0.4, 0);
    this.head.updateMatrix();
    this.uvula.rotation.set(0.1 * Math.sin(t * 2.7 + 0.8), 0, 0.2 * Math.sin(t * 2.1));
    this.uvula.updateMatrix();
    this.group.worldToLocal(this.look.copy(eye));
    for (const mesh of this.eyes) {
      const at = mesh.userData.at as Vector3;
      const turn = MathUtils.clamp(Math.atan2(this.look.x - at.x, Math.max(1, this.look.z - at.z)), -0.5, 0.5);
      const nod = MathUtils.clamp(Math.atan2(this.look.y - at.y, Math.max(1, Math.hypot(this.look.x - at.x, this.look.z - at.z))), -0.55, 0.2);
      mesh.position.set(at.x + 1.54 * Math.sin(turn) * Math.cos(nod), at.y + 1.6 * Math.sin(nod), at.z + 1.54 * Math.cos(turn) * Math.cos(nod));
      mesh.rotation.set(-nod, turn, 0);
      mesh.updateMatrix();
    }
  }
}
