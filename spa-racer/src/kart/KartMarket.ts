import { BoxGeometry, ConeGeometry, CylinderGeometry, IcosahedronGeometry, Matrix4, TorusGeometry, Vector3 } from 'three';
import { Noise, WORLD_SEED } from '../core/Noise.ts';
import type { SignKit } from '../track/SignKit.ts';
import type { KartShade } from './KartShade.ts';
import { HALF_WIDTH } from './KartTrack.ts';
import type { Roadside } from './Roadside.ts';

const WOOD = 0x6b4527;
const DARK = 0x1d2024;
const CREAM = 0xe9dfc8;
const LEAF = [0x4e5f2a, 0x5e6b2f, 0x465629, 0x6f7436] as const;
const PETALS = [0xc22f3a, 0xe8b64a, 0xe9dfe6, 0xb0508c, 0xd9702f] as const;
const CLOTH = [0x9c2a24, 0x27506b, 0xc79a3b, 0x4a5f3a] as const;

/** What a stretch of Bruges can be filled with: a box in x and z, metres between two things, and which way they look. */
type Yard = readonly [x0: number, x1: number, z0: number, z1: number, turn: number];

/** Where there is room for more than a row of pots: across from the belfry, and on the quays. */
const YARDS: readonly Yard[] = [
  [106, 130, 125.6, 134, Math.PI],
  [100, 126, 135.5, 137.5, Math.PI],
  [148, 168, 125.4, 126.4, Math.PI],
  [112, 134, 110.2, 113.2, 0],
  [146, 168, 111.4, 112.4, 0],
  [80, 96, 125.6, 130, Math.PI],
  [80, 98, 108, 112.6, 0],
];

/** Market day in Bruges: stalls, terraces, limes in tubs, bicycles against the walls and flowers everywhere. */
export class KartMarket {
  /** Where a lamp burns below an awning. */
  readonly lamps: Vector3[] = [];
  private readonly kit: SignKit;
  private readonly shade: KartShade;
  private readonly noise = new Noise(WORLD_SEED + 641);
  private n = 0;

  constructor(kit: SignKit, shade: KartShade) {
    this.kit = kit;
    this.shade = shade;
  }

  /** `free` tells whether something this wide may stand at x, z. */
  fill(side: Roadside, stretch: readonly [number, number], free: (x: number, z: number, wide: number) => boolean): void {
    for (const [x0, x1, z0, z1, turn] of YARDS) {
      for (let z = z0; z <= z1; z += 3.7) {
        for (let x = x0 + (z - z0) * 0.3; x <= x1; x += 4) {
          if (side.road(x, z, HALF_WIDTH + 2.9) || !free(x, z, 1.7)) continue;
          const m = new Matrix4().makeRotationY(turn + (this.dice() - 0.5) * 0.25).setPosition(x, 0, z);
          const kind = this.dice();
          if (kind < 0.42) this.stall(m);
          else if (kind < 0.74) this.terrace(m);
          else this.tree(m, 1);
        }
      }
    }
    // Between the barrier and the fronts there is room for one thing at a time.
    let k = 0;
    for (const { m, x, z } of side.beside(stretch, 2.6, HALF_WIDTH + 1.62)) {
      if (side.road(x, z, HALF_WIDTH + 1.2) || !free(x, z, 0.5)) continue;
      const kind = (k++ * 5 + Math.floor(this.dice() * 2)) % 8;
      if (kind < 2) this.bicycle(m);
      else if (kind < 4) this.tub(m);
      else if (kind === 4) this.barrels(m);
      else if (kind === 5) this.bench(m);
      else if (kind === 6) this.tree(m, 0.62);
      else this.table(m, 0);
    }
  }

  /** Something on the front of a house: a basket of flowers or a sign on an iron arm. `m` is the plot, `out` its front. */
  front(m: Matrix4, out: number): void {
    const x = this.dice() < 0.5 ? -2.75 : 2.75;
    const { kit } = this;
    if (this.dice() < 0.62) {
      kit.box(m, [0.04, 0.04, 0.6], [x, 3.5, out + 0.3], DARK);
      kit.box(m, [0.02, 0.4, 0.02], [x, 3.3, out + 0.52], DARK);
      kit.shape(new ConeGeometry(0.24, 0.26, 8).rotateX(Math.PI).translate(x, 2.98, out + 0.52), m, WOOD);
      this.flowers(m, x, 3.16, out + 0.52, 0.22, 7);
    } else {
      kit.box(m, [0.05, 0.05, 0.95], [x, 3.9, out + 0.47], DARK);
      kit.shape(new CylinderGeometry(0.36, 0.36, 0.06, 18).rotateZ(Math.PI / 2).translate(x, 3.45, out + 0.6), m, CLOTH[Math.floor(this.dice() * 4)]!);
      kit.shape(new TorusGeometry(0.36, 0.035, 5, 18).rotateY(Math.PI / 2).translate(x, 3.45, out + 0.6), m, 0xc9973a);
    }
  }

  /** A box of flowers on the wall of the quay. */
  sill(x: number, z: number): void {
    const m = new Matrix4().makeTranslation(x, 0, z);
    this.kit.box(m, [1.5, 0.26, 0.34], [0, 0.66, 0], WOOD);
    for (const a of [-0.48, 0, 0.48]) this.flowers(m, a, 0.86, 0, 0.2, 6);
  }

  private dice(): number {
    return this.noise.hash(this.n++);
  }

  private flowers(m: Matrix4, x: number, y: number, z: number, wide: number, few: number): void {
    const count = Math.round(few * 1.8);
    const petal = PETALS[Math.floor(this.dice() * PETALS.length)]!;
    for (let i = 0; i < count; i++) {
      const a = i * 2.4;
      const r = wide * Math.sqrt((i + 0.3) / count) * 1.15;
      this.kit.shape(new IcosahedronGeometry(0.075 + 0.045 * this.dice(), 0).translate(x + Math.cos(a) * r, y + (i % 3 === 0 ? 0 : 0.07) + 0.05 * this.dice(), z + Math.sin(a) * r), m, i % 3 === 0 ? LEAF[i % 4]! : petal);
    }
  }

  private round(m: Matrix4, r: number): void {
    const [x, z] = [m.elements[12]!, m.elements[14]!];
    this.shade.cast(Array.from({ length: 8 }, (_, k) => [x + Math.cos((k / 4) * Math.PI) * r, z + Math.sin((k / 4) * Math.PI) * r] as const), 1.9, 2.9);
  }

  /** A stall of the market with a striped awning, and what is for sale in crates. */
  private stall(m: Matrix4): void {
    const { kit } = this;
    const cloth = CLOTH[Math.floor(this.dice() * 4)]!;
    for (const x of [-1.35, 1.35]) for (const [z, high] of [[-0.75, 2.6], [0.8, 2.15]] as const) kit.box(m, [0.07, high, 0.07], [x, high / 2, z], WOOD);
    const lid = new Matrix4().makeRotationX(0.27).setPosition(0, 2.44, 0.1).premultiply(m);
    for (let k = 0; k < 8; k++) {
      kit.box(lid, [0.39, 0.04, 2.1], [-1.365 + k * 0.39, 0, 0], k % 2 === 0 ? cloth : CREAM);
      kit.box(lid, [0.39, 0.22, 0.03], [-1.365 + k * 0.39, -0.1, 1.05], k % 2 === 0 ? cloth : CREAM);
    }
    kit.box(m, [2.7, 0.07, 1.1], [0, 0.86, 0.25], WOOD);
    kit.box(m, [2.7, 0.62, 0.04], [0, 0.52, 0.78], cloth);
    for (let k = 0; k < 4; k++) {
      const x = -0.99 + k * 0.66;
      const crate = new Matrix4().makeRotationX(0.32).setPosition(x, 1.02, 0.3).premultiply(m);
      kit.box(crate, [0.58, 0.16, 0.8], [0, 0, 0], 0xa57b4a);
      const what = this.dice();
      const colour = [0xc8401f, 0xe0a52c, 0x7d9a35, 0xb0793a, 0xe8d9b0][Math.floor(what * 5)]!;
      if (what > 0.75) this.flowers(crate, 0, 0.14, 0, 0.26, 8);
      else for (let a = 0; a < 3; a++) for (let b = 0; b < 4; b++) kit.shape(new IcosahedronGeometry(0.095, 0).translate(-0.18 + a * 0.18, 0.12, -0.28 + b * 0.19), crate, colour);
    }
    this.lamps.push(new Vector3(0, 2.12, 0.35).applyMatrix4(m));
    this.round(m, 1.6);
  }

  private table(m: Matrix4, at: number): void {
    const { kit } = this;
    kit.shape(new CylinderGeometry(0.36, 0.36, 0.04, 14).translate(at, 0.74, 0), m, CREAM);
    kit.box(m, [0.05, 0.72, 0.05], [at, 0.37, 0], DARK);
    kit.box(m, [0.4, 0.04, 0.4], [at, 0.03, 0], DARK);
    for (const side of [-1, 1]) {
      const x = at + side * 0.62;
      kit.box(m, [0.4, 0.05, 0.4], [x, 0.46, 0], WOOD);
      kit.box(m, [0.04, 0.46, 0.4], [x + side * 0.2, 0.72, 0], WOOD);
      for (const a of [-0.16, 0.16]) for (const b of [-0.16, 0.16]) kit.box(m, [0.035, 0.45, 0.035], [x + a, 0.22, b], DARK);
    }
    // A glass of beer and a cup.
    kit.shape(new CylinderGeometry(0.05, 0.035, 0.17, 7).translate(at - 0.12, 0.85, 0.08), m, 0xc98a2b);
    kit.shape(new CylinderGeometry(0.052, 0.05, 0.04, 7).translate(at - 0.12, 0.955, 0.08), m, 0xf4efe2);
    kit.shape(new CylinderGeometry(0.05, 0.035, 0.07, 7).translate(at + 0.14, 0.8, -0.06), m, 0xf4efe2);
  }

  /** Two tables below a parasol. */
  private terrace(m: Matrix4): void {
    const { kit } = this;
    this.table(m, -0.95);
    this.table(m, 0.95);
    const cloth = CLOTH[Math.floor(this.dice() * 4)]!;
    kit.box(m, [0.06, 2.6, 0.06], [0, 1.3, 0], WOOD);
    kit.shape(new ConeGeometry(1.75, 0.55, 8, 1).translate(0, 2.6, 0), m, cloth);
    kit.shape(new CylinderGeometry(1.75, 1.75, 0.2, 8, 1, true).translate(0, 2.23, 0), m, CREAM);
    this.round(m, 1.7);
  }

  /** A lime in a tub, clipped. */
  private tree(m: Matrix4, size: number): void {
    const { kit } = this;
    const high = 2.3 * size + 0.5;
    kit.box(m, [0.95 * size, 0.55, 0.95 * size], [0, 0.28, 0], 0x7a6a55);
    kit.shape(new CylinderGeometry(0.07 * size, 0.11 * size, high, 6).translate(0, high / 2 + 0.4, 0), m, 0x4a3826);
    // Many small tufts on a ball, lighter where the light comes from.
    const count = size > 0.8 ? 34 : 22;
    for (let k = 0; k < count; k++) {
      const y = 1 - (2 * (k + 0.5)) / count;
      const [a, r] = [k * 2.4, Math.sqrt(1 - y * y) * 0.88 * size];
      kit.shape(new IcosahedronGeometry((0.3 + 0.16 * this.dice()) * size * (count > 30 ? 1 : 1.2), 0).rotateX(a).translate(Math.cos(a) * r, high + (1 + y * 0.8) * size, Math.sin(a) * r), m, LEAF[(y > 0.1 ? 1 : 0) + (k % 2) * 2]!);
    }
    this.round(m, 1.2 * size);
  }

  private bicycle(m: Matrix4): void {
    const { kit } = this;
    const colour = [0x1d2024, 0x7a2621, 0x27506b, 0xc79a3b][Math.floor(this.dice() * 4)]!;
    // It leans against the front, and stands along the street.
    const b = new Matrix4().makeRotationX(-0.16).setPosition(0, 0, -0.35).premultiply(m);
    for (const x of [-0.52, 0.52]) {
      kit.shape(new TorusGeometry(0.32, 0.022, 4, 16).translate(x, 0.34, 0), b, DARK);
      for (const turn of [0, 0.79, 1.57, 2.36]) kit.shape(new BoxGeometry(0.62, 0.01, 0.01).rotateZ(turn).translate(x, 0.34, 0), b, 0x9aa0a6);
    }
    const bar = (x0: number, y0: number, x1: number, y1: number, tone = colour): void => {
      const turn = new Matrix4().makeRotationZ(Math.atan2(y1 - y0, x1 - x0)).setPosition((x0 + x1) / 2, (y0 + y1) / 2, 0).premultiply(b);
      kit.box(turn, [Math.hypot(x1 - x0, y1 - y0), 0.035, 0.035], [0, 0, 0], tone);
    };
    bar(-0.52, 0.34, -0.05, 0.32);
    bar(-0.52, 0.34, -0.2, 0.78);
    bar(-0.05, 0.32, -0.23, 0.88);
    bar(-0.05, 0.32, 0.38, 0.8);
    bar(-0.2, 0.74, 0.37, 0.82);
    bar(0.52, 0.34, 0.35, 0.98);
    kit.box(b, [0.26, 0.06, 0.15], [-0.24, 0.92, 0], WOOD);
    kit.box(b, [0.05, 0.04, 0.5], [0.33, 1, 0], DARK);
    if (this.dice() < 0.6) {
      kit.box(b, [0.28, 0.24, 0.36], [0.56, 0.86, 0], 0xa57b4a);
      this.flowers(b, 0.56, 1.02, 0, 0.15, 5);
    }
  }

  private tub(m: Matrix4): void {
    const { kit } = this;
    for (const x of [-0.45, 0.45]) {
      kit.shape(new CylinderGeometry(0.3, 0.22, 0.48, 10).translate(x, 0.24, 0), m, x < 0 ? 0xa4583a : 0x7a6a55);
      this.flowers(m, x, 0.56, 0, 0.27, 10);
    }
  }

  private barrels(m: Matrix4): void {
    const { kit } = this;
    for (const [x, y, z] of [[-0.42, 0, 0.05], [0.36, 0, -0.1], [-0.04, 0.8, 0]] as const) {
      kit.shape(new CylinderGeometry(0.27, 0.31, 0.4, 12).translate(x, y + 0.6, z), m, WOOD);
      kit.shape(new CylinderGeometry(0.31, 0.27, 0.4, 12).translate(x, y + 0.2, z), m, WOOD);
      for (const h of [0.14, 0.4, 0.66]) kit.shape(new CylinderGeometry(0.315, 0.315, 0.05, 12, 1, true).translate(x, y + h, z), m, DARK);
    }
  }

  private bench(m: Matrix4): void {
    const { kit } = this;
    for (const x of [-0.7, 0.7]) kit.box(m, [0.06, 0.44, 0.42], [x, 0.22, -0.1], DARK);
    for (let k = 0; k < 3; k++) kit.box(m, [1.7, 0.04, 0.12], [0, 0.46, -0.24 + k * 0.14], WOOD);
    for (let k = 0; k < 2; k++) kit.box(m, [1.7, 0.12, 0.04], [0, 0.66 + k * 0.18, -0.33], WOOD);
  }
}
