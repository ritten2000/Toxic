import type { DataTexture } from 'three';
import { BoxGeometry, BufferAttribute, BufferGeometry, Color, CylinderGeometry, LatheGeometry, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, OctahedronGeometry, SphereGeometry, Vector2, Vector3 } from 'three';
import { Noise, WORLD_SEED } from '../core/Noise.ts';
import { SCATTER_GLSL } from './KartScatter.ts';
import { BUMP_GLSL } from './Sweep.ts';

/** How a stuff takes the light: roughness, metalness and, for iron on the fire, how hot it is. */
export type Skin = readonly [rough: number, metal: number, heat: number];
export const SKIN = {
  sugar: [1, 0, 0], cream: [0.5, 0, 0], chocolate: [0.16, 0, 0], syrup: [0.06, 0, 0], berry: [0.22, 0, 0], ice: [0.42, 0, 0], leaf: [0.7, 0, 0], butter: [0.32, 0, 0],
  steel: [0.24, 0.95, 0], copper: [0.2, 1, 0], iron: [0.4, 0.7, 0], brass: [0.26, 1, 0], wood: [0.62, 0, 0], china: [0.1, 0, 0], cloth: [0.85, 0, 0],
} as const satisfies Record<string, Skin>;

export const CREAM = 0xf3ead8;
export const SUGAR = 0xf4f0e8;
export const CHOCOLATE = 0x2e1509;
export const BERRY = 0xb3121c;
export const PEARL = 0xf6f1e6;
export const SYRUP = 0x6b2806;
export const STEEL = 0xc3c8cd;
export const COPPER = 0xd07a48;

/** Ridge, slope and bottom of a pit. */
export type Crust = readonly [number, number, number];
export const CRUST = {
  brussels: [0xdb9c49, 0xb46d27, 0x7c420f], liege: [0xd1893a, 0xa4571b, 0x74350c], golden: [0xe6a850, 0xc9792b, 0xa3571a], dark: [0x57290f, 0x3c1b0b, 0x241007], suzy: [0xe8b465, 0xcd8d3c, 0x9f5f1f], crisp: [0xdba552, 0xc48a3a, 0x9c621f], iron: [0x17181a, 0x1d1e20, 0x141517],
} as const satisfies Record<string, Crust>;

/** Turns a place on the waffle, 0..1 both ways, and a depth into a point. */
export type Form = (u: number, v: number, depth: number, out: Vector3) => Vector3;

export interface Recipe {
  readonly cols: number;
  readonly rows: number;
  readonly crust: Crust;
  /** How deep the pits are, metres; below 0 they are studs, as on the iron. */
  readonly pit: number;
  /** Share of a pit that is ridge, on each side. */
  readonly ridge?: number;
  /** Pits with light in them: a share, or which ones. */
  readonly lit?: number | ((col: number, row: number) => boolean);
  /** The other side is never looked at, so it stays smooth. */
  readonly smooth?: boolean;
  /** Leaves pits out. */
  readonly skip?: (col: number, row: number) => boolean;
  /** Icing sugar on the ridges, 0..1. */
  readonly dust?: number;
  /** Red-hot iron instead of cake: the heat on the ridge, the slope and the bottom. */
  readonly heat?: readonly [number, number, number];
}

type Numbers = Float32Array | Int8Array | Uint16Array | Uint8Array | Uint32Array;

/** A row of numbers that grows. A plain list takes twice the memory, and here there are millions. */
class Row<T extends Numbers> {
  private all: T;
  private n = 0;
  private readonly make: new (length: number) => T;

  constructor(make: new (length: number) => T) {
    this.make = make;
    this.all = new make(1024);
  }

  push(a: number, b: number, c: number): void {
    this.room(3);
    this.all[this.n++] = a;
    this.all[this.n++] = b;
    this.all[this.n++] = c;
  }

  /** Three shares of `most`, and a fourth that is full: graphics chips read those best. */
  share(a: number, b: number, c: number, least: number, most: number): void {
    this.room(4);
    this.all[this.n++] = Math.round(Math.min(1, Math.max(least, a)) * most);
    this.all[this.n++] = Math.round(Math.min(1, Math.max(least, b)) * most);
    this.all[this.n++] = Math.round(Math.min(1, Math.max(least, c)) * most);
    this.all[this.n++] = most;
  }

  /** Hands over the numbers and is empty again. */
  take(): T {
    const out = this.all.slice(0, this.n) as T;
    this.all = new this.make(0);
    this.n = 0;
    return out;
  }

  private room(more: number): void {
    if (this.n + more <= this.all.length) return;
    const wider = new this.make(Math.max(1024, Math.ceil(this.all.length * 1.6)));
    wider.set(this.all);
    this.all = wider;
  }
}

/** Triangles that share a material. Corners that belong together are kept once. */
class Bin {
  private readonly at = new Row(Float32Array);
  private readonly nrm = new Row(Int8Array);
  private readonly rgb = new Row(Uint16Array);
  private readonly skin = new Row(Uint8Array);
  private readonly turn = new Row(Uint32Array);
  private corners = 0;
  private readonly e1 = new Vector3();
  private readonly e2 = new Vector3();

  private corner(x: number, y: number, z: number, nx: number, ny: number, nz: number, r: number, g: number, b: number, skin: Skin): number {
    this.at.push(x, y, z);
    this.nrm.share(nx, ny, nz, -1, 127);
    this.rgb.share(r, g, b, 0, 65535);
    this.skin.share(skin[0], skin[1], skin[2], 0, 255);
    return this.corners++;
  }

  /** Four corners, each with its colour and skin. */
  quad(p: readonly [Vector3, Vector3, Vector3, Vector3], colours: readonly Color[], skins: readonly Skin[]): void {
    const n = this.e1.subVectors(p[2], p[0]).cross(this.e2.subVectors(p[3], p[1])).normalize();
    const first = this.corners;
    for (const k of [0, 1, 2, 3] as const) {
      const c = colours[k % colours.length]!;
      this.corner(p[k].x, p[k].y, p[k].z, n.x, n.y, n.z, c.r, c.g, c.b, skins[k % skins.length]!);
    }
    this.turn.push(first, first + 1, first + 2);
    this.turn.push(first, first + 2, first + 3);
  }

  solid(g: BufferGeometry, colour: Color, skin: Skin, m?: Matrix4): void {
    if (m) g.applyMatrix4(m);
    const { position, normal } = g.attributes;
    const first = this.corners;
    for (let v = 0; v < position!.count; v++) this.corner(position!.getX(v), position!.getY(v), position!.getZ(v), normal!.getX(v), normal!.getY(v), normal!.getZ(v), colour.r, colour.g, colour.b, skin);
    const { index } = g;
    const n = index?.count ?? position!.count;
    for (let i = 0; i + 2 < n; i += 3) this.turn.push(first + (index ? index.getX(i) : i), first + (index ? index.getX(i + 1) : i + 1), first + (index ? index.getX(i + 2) : i + 2));
  }

  /** The triangles of a smooth shape with a colour for every corner; `keep` tells which corners are wanted. */
  mesh(g: BufferGeometry, rgb: Float32Array, skin: Skin, keep: (corner: number) => boolean): void {
    const { position, normal } = g.attributes;
    const index = g.index!;
    const own = new Int32Array(position!.count).fill(-1);
    const corner = (v: number): number => {
      if (own[v]! < 0) own[v] = this.corner(position!.getX(v), position!.getY(v), position!.getZ(v), normal!.getX(v), normal!.getY(v), normal!.getZ(v), rgb[v * 3]!, rgb[v * 3 + 1]!, rgb[v * 3 + 2]!, skin);
      return own[v]!;
    };
    for (let t = 0; t < index.count; t += 3) if (keep(index.getX(t))) this.turn.push(corner(index.getX(t)), corner(index.getX(t + 1)), corner(index.getX(t + 2)));
  }

  /** Everything so far, once: nothing of it stays behind here. */
  build(): BufferGeometry {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(this.at.take(), 3));
    g.setAttribute('normal', new BufferAttribute(this.nrm.take(), 4, true));
    g.setAttribute('color', new BufferAttribute(this.rgb.take(), 4, true));
    g.setAttribute('aSkin', new BufferAttribute(this.skin.take(), 4, true));
    const turn = this.turn.take();
    g.setIndex(new BufferAttribute(this.corners < 65536 ? new Uint16Array(turn) : turn, 1));
    this.corners = 0;
    return g;
  }
}

/** A surface through points: `nu` by `nv` pieces, smooth. */
export function sheet(nu: number, nv: number, at: (u: number, v: number, out: Vector3) => Vector3): BufferGeometry {
  const position = new Float32Array((nu + 1) * (nv + 1) * 3);
  const index: number[] = [];
  const p = new Vector3();
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    at(i / nu, j / nv, p).toArray(position, (j * (nu + 1) + i) * 3);
    if (i === nu || j === nv) continue;
    const a = j * (nu + 1) + i;
    index.push(a, a + 1, a + nu + 2, a, a + nu + 2, a + nu + 1);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(position, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

export const place = (x: number, y: number, z: number, turn = 0): Matrix4 => new Matrix4().makeRotationY(turn).setPosition(x, y, z);
export const then = (m: Matrix4, ...more: readonly Matrix4[]): Matrix4 => more.reduce((all, next) => all.multiply(next), m.clone());

/** Bakes waffles into one geometry, with real pits: a drawing on a flat plate does not catch the light. */
export class Batter {
  readonly noise = new Noise(WORLD_SEED + 317);
  private readonly cake = new Bin();
  private readonly sweet = new Bin();
  private readonly glow: number[] = [];
  private dice = 0;

  random(): number {
    return this.noise.hash(this.dice++);
  }

  /** One side of a waffle; the pits go away from the side one looks at. */
  face(form: Form, { cols, rows, crust, pit, ridge = 0.13, lit = 0, skip, heat, dust = 0 }: Recipe): void {
    const [top, slope, floor] = crust.map((c) => new Color(c)) as [Color, Color, Color];
    const deep = ridge + 0.13;
    const icing = new Color(SUGAR);
    const [high, mid, low, dark] = [new Color(), new Color(), new Color(), new Color()];
    const bin = heat ? this.sweet : this.cake;
    const [h0, h1, h2]: Skin[] = heat ? heat.map((h): Skin => [SKIN.iron[0], SKIN.iron[1], h]) : [SKIN.cream, SKIN.cream, SKIN.cream];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (skip?.(c, r)) continue;
        const bake = 0.82 + 0.34 * this.random();
        const ring = (inset: number, depth: number): Vector3[] => ([[inset, inset], [1 - inset, inset], [1 - inset, 1 - inset], [inset, 1 - inset]] as const).map(([x, y]) => form((c + x) / cols, (r + y) / rows, depth, new Vector3()));
        const [outer, rim, bottom] = [ring(0, 0), ring(ridge, 0), ring(deep, pit)];
        // The ridges are crisp, and the batter is darkest where it lay deepest.
        mid.copy(slope).multiplyScalar(bake);
        low.copy(floor).multiplyScalar(bake * 0.85);
        dark.copy(floor).multiplyScalar(bake * 0.6);
        for (let k = 0; k < 4; k++) {
          const n = (k + 1) % 4;
          high.copy(top).multiplyScalar(0.9 + 0.18 * this.random());
          if (dust > 0) high.lerp(icing, dust * (0.35 + 0.65 * this.random()));
          bin.quad([outer[k]!, outer[n]!, rim[n]!, rim[k]!], [high], [h0!]);
          bin.quad([rim[k]!, rim[n]!, bottom[n]!, bottom[k]!], [mid, mid, dark, dark], [h0!, h0!, h2!, h2!]);
        }
        const window = typeof lit === 'number' ? this.random() < lit : lit(c, r);
        if (window) this.shine(bottom as [Vector3, Vector3, Vector3, Vector3]);
        else bin.quad(bottom as [Vector3, Vector3, Vector3, Vector3], [low], [h1!]);
      }
    }
  }

  /** A pane with light behind it. */
  shine(p: readonly [Vector3, Vector3, Vector3, Vector3]): void {
    for (const k of [0, 1, 2, 0, 2, 3] as const) this.glow.push(p[k].x, p[k].y, p[k].z);
  }

  /** Any shape that gives light. */
  glass(g: BufferGeometry): void {
    const { index } = g;
    const at = g.attributes.position!;
    for (let i = 0; i < (index?.count ?? at.count); i++) {
      const v = index ? index.getX(i) : i;
      this.glow.push(at.getX(v), at.getY(v), at.getZ(v));
    }
  }

  lamp(m: Matrix4, size: number): void {
    const g = new OctahedronGeometry(size, 1).applyMatrix4(m);
    this.glow.push(...(g.attributes.position!.array as Float32Array));
  }

  /** The baked edge all round, from one side to the other. */
  edge(front: Form, back: Form, crust: Crust, steps: number): void {
    const colour = new Color(crust[1]);
    const round = (t: number): [number, number] => {
      const k = Math.floor(t) % 4;
      const f = t - Math.floor(t);
      return ([[f, 0], [1, f], [1 - f, 1], [0, 1 - f]] as [number, number][])[k]!;
    };
    for (let i = 0; i < steps * 4; i++) {
      const [a, b] = [round(i / steps), round((i + 1) / steps)];
      this.cake.quad([back(...a, 0, new Vector3()), back(...b, 0, new Vector3()), front(...b, 0, new Vector3()), front(...a, 0, new Vector3())], [colour], [SKIN.cream]);
    }
  }

  /** A loose waffle, both sides, standing in the XY plane of `m` with its middle on the origin. `round` 0 is square, 1 a disc. */
  waffle(m: Matrix4, w: number, h: number, thick: number, recipe: Recipe, round = 0, wobble = 0): void {
    const seed = this.random() * 90;
    const side = (sign: number): Form => (u, v, depth, out) => {
      const [x, y] = [(sign > 0 ? u : 1 - u) * 2 - 1, v * 2 - 1];
      const [a, b] = [x * Math.sqrt(1 - (round * y * y) / 2), y * Math.sqrt(1 - (round * x * x) / 2)];
      const angle = Math.atan2(b, a);
      const swell = 1 + wobble * (Math.sin(angle * 3 + seed) + 0.6 * Math.sin(angle * 5 + seed * 2)) * Math.max(Math.abs(x), Math.abs(y));
      // Thinner towards the edge.
      const rim = Math.max(Math.abs(x), Math.abs(y));
      const body = (thick / 2) * (1 - 0.45 * rim ** 6);
      return out.set((a * swell * w) / 2, (b * swell * h) / 2, sign * Math.max(0.02, body - depth)).applyMatrix4(m);
    };
    this.face(side(1), recipe);
    this.face(side(-1), recipe.smooth ? { cols: 4, rows: 4, crust: recipe.crust, pit: 0 } : recipe);
    this.edge(side(1), (u, v, depth, out) => side(-1)(1 - u, v, depth, out), recipe.crust, Math.max(recipe.cols, recipe.rows));
  }

  /**
   * A Liège waffle as it comes out of the iron: a ragged rim of pale dough round soft pits, brown where the sugar burnt.
   * It stands in the XY plane of `m`. `dip` is where the chocolate begins, -1..1 along `angle`; without it there is none.
   */
  dough(m: Matrix4, w: number, h: number, thick: number, { across = 5, dip, angle = 1.57, salt = 0, burnt = 0.4, fine = 34 }: { across?: number; dip?: number; angle?: number; salt?: number; burnt?: number; fine?: number }): void {
    const seed = this.random() * 90;
    const cell = w / (across + 0.7);
    const [ax, ay] = [Math.cos(angle), Math.sin(angle)];
    const ease = (t: number): number => { const k = Math.min(1, Math.max(0, t)); return k * k * (3 - 2 * k); };
    const colours = [0xf1d9a4, 0xdc983f, 0xb7601a, 0x5c2609, CHOCOLATE].map((c) => new Color(c)) as [Color, Color, Color, Color, Color];
    const tint = new Color();
    const wet = (x: number, y: number): number => (dip === undefined ? -1 : (x / w) * 2 * ax + (y / h) * 2 * ay - dip + 0.1 * this.noise.simplex2(x * 3.2 / w + seed, y * 3.2 / w) + 0.05 * this.noise.simplex2(x * 9 / w, y * 9 / w + seed));
    for (const face of [1, -1]) {
      const n = face > 0 ? fine : 14;
      const rgb = new Float32Array((n + 1) ** 2 * 3);
      const cover = new Uint8Array((n + 1) ** 2);
      let i = 0;
      const g = sheet(n, n, (u, v, out) => {
        const [sx, sy] = [(face > 0 ? u : 1 - u) * 2 - 1, v * 2 - 1];
        const rim = Math.max(Math.abs(sx), Math.abs(sy));
        const [a, c] = [sx * Math.sqrt(1 - sy * sy * 0.46), sy * Math.sqrt(1 - sx * sx * 0.46)];
        const turn = Math.atan2(c, a);
        const ragged = 1 + rim * rim * (0.05 * Math.sin(turn * 4 + seed) + 0.045 * Math.sin(turn * 9 + seed * 2) + 0.03 * Math.sin(turn * 17 + seed * 3));
        const [x, y] = [a * ragged * w * 0.5, c * ragged * h * 0.5];
        const edge = (at: number): number => Math.abs(Math.sin((Math.PI * at) / cell));
        const grid = ease((0.93 - rim) / 0.16);
        const pit = ease((Math.min(edge(x), edge(y)) - 0.3) / 0.42) * grid;
        const patch = this.noise.simplex2(x * 1.7 / cell + seed, y * 1.7 / cell);
        const lump = this.noise.simplex2(x * 0.9 / cell, y * 0.9 / cell + seed);
        const choco = wet(x, y) > 0;
        const body = (thick / 2) * Math.sqrt(Math.max(0, 1 - rim ** 7)) * (1 + 0.12 * lump);
        // The chocolate fills half of every pit and lies on top of the ridges.
        const deep = pit * thick * 0.34 * (choco ? 0.6 : 1);
        out.set(x * (choco ? 1.015 : 1), y * (choco ? 1.015 : 1), face * Math.max(0, body - deep + (choco && rim < 0.99 ? thick * 0.05 : 0)));
        // Pale outside, golden on the ridges, orange in the pits, and here and there nearly black.
        const raw = ease((rim - 0.8 + 0.09 * patch) / 0.14);
        tint.copy(colours[1]).lerp(colours[2], Math.min(1, pit * (0.85 + 0.3 * patch))).lerp(colours[0], raw * 0.9);
        const scorch = ease((patch * 0.6 + lump * 0.5 - 0.62 + 0.25 * burnt) / 0.25) * (0.35 + 0.65 * (1 - Math.abs(pit * 2 - 1)));
        tint.lerp(colours[3], scorch * 0.8 * (1 - 0.5 * raw));
        if (choco) tint.copy(colours[4]);
        tint.toArray(rgb, i * 3);
        cover[i++] = choco ? 1 : 0;
        return out;
      }).applyMatrix4(m);
      this.cake.mesh(g, rgb, SKIN.cream, (v) => cover[v] === 0);
      this.sweet.mesh(g, rgb, SKIN.chocolate, (v) => cover[v] === 1);
    }
    for (let k = 0; k < salt; k++) {
      const [x, y] = [(this.random() - 0.5) * w * 0.8, (this.random() - 0.5) * h * 0.8];
      if (dip !== undefined && wet(x, y) < 0) continue;
      const s = w * (dip === undefined ? 0.022 : 0.011) * (0.7 + this.random());
      this.add(new OctahedronGeometry(s).scale(1, 0.8, 1.2).rotateX(k).rotateZ(k * 2).translate(x, y, thick * (0.4 + 0.06 * this.random())), PEARL, [0.15, 0, 0], m);
    }
  }

  /** Cake of any shape. */
  bake(g: BufferGeometry, colour: number, m?: Matrix4): void {
    this.cake.solid(g, new Color(colour), SKIN.cream, m);
  }

  /** A smooth shape that is not cake, with a colour for every corner. */
  coat(g: BufferGeometry, rgb: Float32Array, skin: Skin, keep: (corner: number) => boolean = () => true): void {
    this.sweet.mesh(g, rgb, skin, keep);
  }

  /** Anything that is not cake. */
  add(g: BufferGeometry, colour: number, skin: Skin, m?: Matrix4): void {
    this.sweet.solid(g, new Color(colour), skin, m);
  }

  /** A turned swirl of whipped cream. */
  cream(m: Matrix4, r: number): void {
    const line = Array.from({ length: 13 }, (_, k) => {
      const t = k / 12;
      return new Vector2(Math.max(0.001, r * (1 - t) ** 0.75 * (0.86 + 0.18 * Math.sin(t * 19))), t * r * 1.5);
    });
    const g = new LatheGeometry(line, 18);
    const at = g.attributes.position!;
    // Ribs that turn while they climb.
    for (let v = 0; v < at.count; v++) {
      const [x, y, z] = [at.getX(v), at.getY(v), at.getZ(v)];
      const k = 1 + 0.12 * Math.cos((Math.atan2(z, x) + y / r) * 6);
      at.setXYZ(v, x * k, y, z * k);
    }
    g.computeVertexNormals();
    this.add(g, CREAM, SKIN.cream, m);
  }

  berry(m: Matrix4, r: number): void {
    const out = (t: number): number => r * Math.sin(Math.PI * t ** 0.62) ** 0.8;
    this.add(new LatheGeometry(Array.from({ length: 11 }, (_, k) => new Vector2(Math.max(0.001, out(k / 10)), (k / 10) * r * 2.3)), 14), BERRY, SKIN.berry, m);
    for (let k = 0; k < 22; k++) {
      const t = 0.2 + 0.65 * (k / 22);
      this.add(new OctahedronGeometry(r * 0.055), 0xe0b04a, SKIN.berry, then(m, place(Math.cos(k * 2.4) * out(t), t * r * 2.3, Math.sin(k * 2.4) * out(t))));
    }
    for (let k = 0; k < 5; k++) this.add(new BoxGeometry(r * 0.75, r * 0.06, r * 0.3).translate(r * 0.35, 0, 0).rotateZ(0.25).rotateY((k / 5) * Math.PI * 2), 0x4b6b2a, SKIN.leaf, then(m, place(0, r * 0.1, 0)));
  }

  /** A soft heap of icing sugar. */
  heap(m: Matrix4, r: number, high: number): void {
    const seed = this.random() * 50;
    this.add(sheet(14, 5, (u, v, out) => {
      const a = u * Math.PI * 2;
      const k = r * Math.sin(v * Math.PI * 0.5) * (1 + 0.12 * Math.sin(a * 3 + seed) + 0.07 * Math.sin(a * 5 + seed * 2));
      return out.set(Math.cos(a) * k, high * Math.cos(v * Math.PI * 0.5) ** 1.3, -Math.sin(a) * k);
    }), SUGAR, SKIN.sugar, m);
  }

  /** A tube along a straight line, for posts and handles. */
  rod(m: Matrix4, r: number, long: number, colour: number, skin: Skin, foot = r): void {
    this.add(new CylinderGeometry(r, foot, long, 12).translate(0, long / 2, 0), colour, skin, m);
  }

  ball(m: Matrix4, r: number, colour: number, skin: Skin): void {
    this.add(new SphereGeometry(r, 12, 9), colour, skin, m);
  }

  build(grain: DataTexture, time: { value: number }): Mesh<BufferGeometry, MeshStandardMaterial | MeshBasicMaterial>[] {
    const crumb = new MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: 2 });
    crumb.onBeforeCompile = (shader) => {
      shader.uniforms.uGrain = { value: grain };
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vCake;\nvarying float vUp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCake = position;\nvUp = normal.y;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>\nuniform sampler2D uGrain;\nvarying vec3 vCake;\nvarying float vUp;\n${BUMP_GLSL}`)
        .replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
          // Seen along the side that a crumb looks at, so that nothing is drawn out into stripes.
          vec3 facing = abs(cross(dFdx(vCake), dFdy(vCake)));
          vec2 across = facing.y > max(facing.x, facing.z) ? vCake.xz : facing.x > facing.z ? vCake.zy : vCake.xy;
          float brown = texture2D(uGrain, across * 0.045).r;
          vec3 crumbs = relief(uGrain, across * 0.31);
          vec3 pores = relief(uGrain, across * 1.7 + 0.3);
          // Bubbles that burst while it baked, and patches that caught more heat.
          float hole = smoothstep(0.42, 0.24, pores.z);
          float toast = smoothstep(0.42, 0.72, brown + 0.35 * (crumbs.z - 0.5));
          diffuseColor.rgb *= (0.68 + 0.4 * brown + 0.36 * crumbs.z) * mix(vec3(1.0), vec3(0.74, 0.58, 0.42), toast) * (1.0 - 0.5 * hole);
          // Icing sugar lies on whatever looks up.
          float dust = smoothstep(0.3, 0.62, vUp * 0.62 + 0.5 * (crumbs.z - 0.5) + 0.5 * (pores.z - 0.5) + 0.2 * (brown - 0.5));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.83, 0.78), dust * 0.85);`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(0.42 + 0.42 * crumbs.z, 1.0, max(dust, hole));')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = embossed(-vViewPosition, normal, crumbs.xy * 0.09 + pores.xy * 0.018);');
    };
    crumb.customProgramCacheKey = () => 'waffle';
    const waffles = new Mesh(this.cake.build(), crumb);
    waffles.name = 'Waffles';
    const sauce = new MeshStandardMaterial({ vertexColors: true, side: 2 });
    sauce.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, { uGrain: { value: grain }, uTime: time });
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aSkin;\nvarying vec3 vSkin, vCake;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSkin = aSkin;\nvCake = position;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>\nuniform sampler2D uGrain;\nuniform float uTime;\nvarying vec3 vSkin, vCake;\nfloat dice(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }\n${BUMP_GLSL}`)
        .replace('#include <lights_pars_begin>', `#include <lights_pars_begin>\n${SCATTER_GLSL}`)
        .replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
          vec3 facing = abs(cross(dFdx(vCake), dFdy(vCake)));
          vec2 across = facing.y > max(facing.x, facing.z) ? vCake.xz : facing.x > facing.z ? vCake.zy : vCake.xy;
          vec3 pocks = relief(uGrain, across * 0.9);
          vec3 lumps = relief(uGrain, across * 0.16);
          float powder = step(0.95, vSkin.x);
          diffuseColor.rgb *= 1.0 - (0.1 + 0.25 * step(0.3, vSkin.y)) * (1.0 - pocks.z) - 0.1 * powder * (1.0 - lumps.z);`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(vSkin.x * (0.72 + 0.56 * pocks.z), 0.05, 1.0);')
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vSkin.y;')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = embossed(-vViewPosition, normal, pocks.xy * (0.012 * vSkin.x + 0.012 * vSkin.y) + lumps.xy * 0.14 * powder);\n// A sliver without a side of its own would shine without end.\nif (!(dot(normal, normal) > 0.5)) normal = vec3(0.0, 0.0, 1.0);')
        .replace('#include <emissivemap_fragment>', /* glsl */ `#include <emissivemap_fragment>
          // The fire under the iron breathes.
          // Cream, icing and fruit let light in; sugar, wood and metal do not.
          float milky = smoothstep(0.04, 0.12, vSkin.x) * (1.0 - smoothstep(0.5, 0.6, vSkin.x)) * (1.0 - smoothstep(0.0, 0.1, vSkin.y));
          if (milky > 0.01) totalEmissiveRadiance += scattered(normal, normalize(vViewPosition), diffuseColor.rgb, milky * 0.6, 0.35);
          float fire = vSkin.z * (0.8 + 0.35 * sin(uTime * 1.7 + vCake.x * 0.6) * sin(uTime * 1.1 + vCake.z * 0.5)) * (0.65 + 0.7 * lumps.z);
          totalEmissiveRadiance += mix(vec3(0.8, 0.07, 0.005), vec3(2.4, 0.62, 0.08), clamp(fire, 0.0, 1.0)) * fire;
          // A grain of sugar now and then catches the sun.
          vec3 toEye = normalize(vViewPosition);
          float glint = fract(dice(floor(vCake * 34.0)) * 9.0 + dot(toEye, vec3(3.1, 4.7, 2.3)));
          totalEmissiveRadiance += powder * step(0.988, glint) * 0.55 * (1.0 - smoothstep(6.0, 22.0, length(vViewPosition)));`);
    };
    sauce.customProgramCacheKey = () => 'toppings';
    const sweet = new Mesh(this.sweet.build(), sauce);
    sweet.name = 'Toppings';
    const light = new BufferGeometry();
    light.setAttribute('position', new BufferAttribute(new Float32Array(this.glow), 3));
    this.glow.length = 0;
    const windows = new Mesh(light, new MeshBasicMaterial({ color: new Color(0xffa63f).multiplyScalar(1.7), side: 2 }));
    windows.name = 'WaffleWindows';
    for (const mesh of [waffles, sweet]) mesh.receiveShadow = true;
    return [waffles, sweet, windows];
  }
}
