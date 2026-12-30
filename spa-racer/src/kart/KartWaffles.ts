import type { DataTexture } from 'three';
import { BoxGeometry, BufferAttribute, BufferGeometry, CapsuleGeometry, CircleGeometry, Color, CylinderGeometry, ExtrudeGeometry, LatheGeometry, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, Shape, SphereGeometry, Vector2, Vector3 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Noise, WORLD_SEED } from '../core/Noise.ts';
import { PAVED, placeSign } from './KartTowns.ts';
import { HALF_WIDTH, KartTrack } from './KartTrack.ts';
import { paint, type Roadside } from './Roadside.ts';
import { BUMP_GLSL } from './Sweep.ts';

/** The sugared ground: middle, and half its length and width. */
const GROUND = { x: 84, z: 68, a: 66, b: 31 } as const;
/** Is this spot of the ground sugared? The grass asks the same and leaves it out. */
export const SUGAR_GLSL = /* glsl */ `
  bool sugared(sampler2D grain, vec2 at, out float drift) {
    drift = texture2D(grain, at * 0.021).r;
    float far = length((at - vec2(${GROUND.x.toFixed(1)}, ${GROUND.z.toFixed(1)})) / vec2(${GROUND.a.toFixed(1)}, ${GROUND.b.toFixed(1)}));
    return far + 0.16 * (drift - 0.5) < 0.95 && at.y < (at.x > ${PAVED[1][0].toFixed(1)} ? ${PAVED[1][2].toFixed(1)} : ${PAVED[0][2].toFixed(1)});
  }`;
const CREAM = 0xf3ead8;
const CHOCOLATE = 0x2e1509;
const BERRY = 0xb3121c;
const PEARL = 0xf6f1e6;
/** Ridge, slope and bottom of a pit. */
const BRUSSELS = [0xd89a48, 0xb26d28, 0x94541c] as const;
const LIEGE = [0xb8691f, 0x8c4712, 0x6a300b] as const;
const CRISP = [0xdba552, 0xc48a3a, 0xb0742a] as const;

type Crust = readonly [number, number, number];
/** Turns a place on the waffle, 0..1 both ways, and a depth into a point. */
type Form = (u: number, v: number, depth: number, out: Vector3) => Vector3;

interface Recipe {
  readonly cols: number;
  readonly rows: number;
  readonly crust: Crust;
  /** How deep the pits are, metres. */
  readonly pit: number;
  /** Share of a pit that is ridge, on each side. */
  readonly ridge?: number;
  /** Share of the pits with light in them. */
  readonly lit?: number;
  /** The other side is never looked at, so it stays smooth. */
  readonly smooth?: boolean;
  /** Leaves pits out. */
  readonly skip?: (col: number, row: number) => boolean;
}

/** Bakes waffles into one geometry, with real pits: a drawing on a flat plate does not catch the light. */
class Batter {
  private readonly at: number[] = [];
  private readonly rgb: number[] = [];
  private readonly glow: number[] = [];
  private readonly toppings: BufferGeometry[] = [];
  readonly noise = new Noise(WORLD_SEED + 317);
  private dice = 0;

  random(): number {
    return this.noise.hash(this.dice++);
  }

  private quad(into: number[], a: Vector3, b: Vector3, c: Vector3, d: Vector3, colour?: Color): void {
    for (const p of [a, b, c, a, c, d]) {
      into.push(p.x, p.y, p.z);
      if (colour) this.rgb.push(colour.r, colour.g, colour.b);
    }
  }

  /** One side of a waffle; the pits go away from the side one looks at. */
  face(form: Form, { cols, rows, crust, pit, ridge = 0.13, lit = 0, skip }: Recipe): void {
    const [top, slope, floor] = crust.map((c) => new Color(c)) as [Color, Color, Color];
    const deep = ridge + 0.13;
    const shade = new Color();
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (skip?.(c, r)) continue;
        const bake = 0.86 + 0.28 * this.random();
        const ring = (inset: number, depth: number): Vector3[] => ([[inset, inset], [1 - inset, inset], [1 - inset, 1 - inset], [inset, 1 - inset]] as const).map(([x, y]) => form((c + x) / cols, (r + y) / rows, depth, new Vector3()));
        const [outer, rim, bottom] = [ring(0, 0), ring(ridge, 0), ring(deep, pit)];
        for (let k = 0; k < 4; k++) {
          const n = (k + 1) % 4;
          this.quad(this.at, outer[k]!, outer[n]!, rim[n]!, rim[k]!, shade.copy(top).multiplyScalar(0.94 + 0.12 * this.random()));
          this.quad(this.at, rim[k]!, rim[n]!, bottom[n]!, bottom[k]!, shade.copy(slope).multiplyScalar(bake));
        }
        if (this.random() < lit) this.quad(this.glow, bottom[0]!, bottom[1]!, bottom[2]!, bottom[3]!);
        else this.quad(this.at, bottom[0]!, bottom[1]!, bottom[2]!, bottom[3]!, shade.copy(floor).multiplyScalar(bake));
      }
    }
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
      const [p, q, r, s] = [front(...a, 0, new Vector3()), front(...b, 0, new Vector3()), back(...b, 0, new Vector3()), back(...a, 0, new Vector3())];
      this.quad(this.at, s, r, q, p, colour);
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
      const body = thick / 2 * (1 - 0.45 * rim ** 6);
      return out.set((a * swell * w) / 2, (b * swell * h) / 2, sign * Math.max(0.02, body - depth)).applyMatrix4(m);
    };
    this.face(side(1), recipe);
    this.face(side(-1), recipe.smooth ? { cols: 4, rows: 4, crust: recipe.crust, pit: 0 } : recipe);
    this.edge(side(1), (u, v, depth, out) => side(-1)(1 - u, v, depth, out), recipe.crust, Math.max(recipe.cols, recipe.rows));
  }

  add(g: BufferGeometry, colour: number, m?: Matrix4): void {
    const plain = g.index ? g.toNonIndexed() : g;
    if (m) plain.applyMatrix4(m);
    for (const name of Object.keys(plain.attributes)) if (name !== 'position' && name !== 'normal') plain.deleteAttribute(name);
    this.toppings.push(paint(plain, colour));
  }

  /** A turned swirl of whipped cream. */
  cream(m: Matrix4, r: number): void {
    const line: Vector2[] = [];
    for (let k = 0; k <= 16; k++) {
      const t = k / 16;
      line.push(new Vector2(Math.max(0.001, r * (1 - t) ** 0.75 * (0.86 + 0.18 * Math.sin(t * 19))), t * r * 1.5));
    }
    const g = new LatheGeometry(line, 20);
    const at = g.attributes.position!;
    // Ribs that turn while they climb.
    for (let v = 0; v < at.count; v++) {
      const [x, y, z] = [at.getX(v), at.getY(v), at.getZ(v)];
      const k = 1 + 0.12 * Math.cos((Math.atan2(z, x) + y / r) * 6);
      at.setXYZ(v, x * k, y, z * k);
    }
    g.computeVertexNormals();
    this.add(g, CREAM, m);
  }

  berry(m: Matrix4, r: number): void {
    const line = Array.from({ length: 11 }, (_, k) => {
      const t = k / 10;
      return new Vector2(Math.max(0.001, r * Math.sin(Math.PI * t ** 0.62) ** 0.8), t * r * 2.3);
    });
    this.add(new LatheGeometry(line, 14), BERRY, m);
    const seed = new Matrix4();
    for (let k = 0; k < 26; k++) {
      const t = 0.2 + 0.65 * (k / 26);
      const a = k * 2.4;
      const out = r * Math.sin(Math.PI * t ** 0.62) ** 0.8;
      this.add(new SphereGeometry(r * 0.05, 4, 3), 0xe0b04a, m.clone().multiply(seed.makeTranslation(Math.cos(a) * out, t * r * 2.3, Math.sin(a) * out)));
    }
    for (let k = 0; k < 5; k++) this.add(new BoxGeometry(r * 0.75, r * 0.06, r * 0.3).translate(r * 0.35, 0, 0).rotateZ(0.25).rotateY((k / 5) * Math.PI * 2), 0x4b6b2a, m.clone().multiply(new Matrix4().makeTranslation(0, r * 0.1, 0)));
  }

  build(grain: DataTexture): Mesh[] {
    const cake = new BufferGeometry();
    cake.setAttribute('position', new BufferAttribute(new Float32Array(this.at), 3));
    cake.setAttribute('color', new BufferAttribute(new Float32Array(this.rgb), 3));
    cake.computeVertexNormals();
    const crumb = new MeshStandardMaterial({ vertexColors: true, roughness: 0.62, side: 2 });
    crumb.onBeforeCompile = (shader) => {
      shader.uniforms.uGrain = { value: grain };
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vCake;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCake = position;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>\nuniform sampler2D uGrain;\nvarying vec3 vCake;\n${BUMP_GLSL}`)
        .replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
          // Seen along the side that a crumb looks at, so that nothing is drawn out into stripes.
          vec3 facing = abs(cross(dFdx(vCake), dFdy(vCake)));
          vec2 across = facing.y > max(facing.x, facing.z) ? vCake.xz : facing.x > facing.z ? vCake.zy : vCake.xy;
          float brown = texture2D(uGrain, across * 0.045).r;
          vec3 crumbs = relief(uGrain, across * 0.31);
          diffuseColor.rgb *= 0.62 + 0.42 * brown + 0.36 * crumbs.z;`)
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = embossed(-vViewPosition, normal, crumbs.xy * 0.09);');
    };
    crumb.customProgramCacheKey = () => 'waffle';
    const waffles = new Mesh(cake, crumb);
    waffles.receiveShadow = true;
    waffles.name = 'Waffles';
    const sweet = new Mesh(mergeGeometries(this.toppings), new MeshStandardMaterial({ vertexColors: true, roughness: 0.3, side: 2 }));
    sweet.receiveShadow = true;
    sweet.name = 'Toppings';
    const light = new BufferGeometry();
    light.setAttribute('position', new BufferAttribute(new Float32Array(this.glow), 3));
    const windows = new Mesh(light, new MeshBasicMaterial({ color: new Color(0xffb04a).multiplyScalar(1.5), side: 2 }));
    windows.name = 'WaffleWindows';
    return [waffles, sweet, windows];
  }
}

const place = (x: number, y: number, z: number, turn = 0): Matrix4 => new Matrix4().makeRotationY(turn).setPosition(x, y, z);

/** Chocolate that ran over an edge: `w` metres wide, the drips hang down from the origin. */
function sauce(batter: Batter, w: number): Shape {
  const shape = new Shape();
  shape.moveTo(-w / 2, 0.25);
  shape.lineTo(-w / 2, -0.2);
  const n = Math.max(4, Math.round(w / 0.75));
  for (let k = 0; k < n; k++) {
    const x = -w / 2 + ((k + 0.5) / n) * w;
    const half = (w / n) * 0.36;
    const long = 0.35 + 1.1 * batter.random();
    shape.lineTo(x - half, -0.2);
    shape.lineTo(x - half, -long);
    shape.quadraticCurveTo(x - half, -long - half * 1.5, x, -long - half * 1.5);
    shape.quadraticCurveTo(x + half, -long - half * 1.5, x + half, -long);
    shape.lineTo(x + half, -0.2);
  }
  shape.lineTo(w / 2, -0.2);
  shape.lineTo(w / 2, 0.25);
  shape.closePath();
  return shape;
}

/** A house with walls and a roof of Brussels waffles; the front faces +Z. */
function house(b: Batter, m: Matrix4, w: number, h: number, d: number): void {
  const wall: Omit<Recipe, 'cols' | 'rows'> = { crust: BRUSSELS, pit: 0.34, lit: 0.22, smooth: true };
  const at = (local: Matrix4): Matrix4 => m.clone().multiply(local);
  const cell = 1.15;
  const rows = Math.round(h / cell);
  const slab = (local: Matrix4, wide: number, skip?: Recipe['skip']): void => b.waffle(at(local), wide, h, 0.9, { ...wall, cols: Math.round(wide / cell), rows, ...(skip && { skip }) });
  const cols = Math.round(w / cell);
  const door = Math.floor(cols / 2);
  slab(place(0, h / 2, d / 2), w, (c, r) => r < 2 && (c === door || c === door - 1));
  slab(place(0, h / 2, -d / 2, Math.PI), w);
  for (const side of [-1, 1]) slab(place(side * (w / 2), h / 2, 0, (side * Math.PI) / 2), d);
  b.add(new BoxGeometry(cell * 2.1, cell * 2.1, 0.5).translate((door - cols / 2) * (w / cols), cell * 1.05, d / 2), CHOCOLATE, m);
  b.add(new SphereGeometry(0.12, 8, 6).translate((door - cols / 2) * (w / cols) + 0.7, cell, d / 2 + 0.34), 0xe0b04a, m);
  // Two waffles lean on each other for a roof; chocolate comes over the edges and cream lies on the ridge.
  const lean = 0.78;
  const long = w / 2 / Math.cos(lean) + 0.9;
  for (const side of [-1, 1]) {
    const roof = new Matrix4().makeTranslation(side * (w / 4 + 0.12), h + (w / 4) * Math.tan(lean) + 0.1, 0).multiply(new Matrix4().makeRotationZ(-side * lean)).multiply(new Matrix4().makeRotationX(-Math.PI / 2));
    b.waffle(at(roof), long, d + 1.6, 0.85, { cols: Math.round(long / cell), rows: Math.round((d + 1.6) / cell), crust: BRUSSELS, pit: 0.3, smooth: true });
  }
  const top = h + (w / 2) * Math.tan(lean) + 0.35;
  for (const end of [-1, 1]) for (const side of [-1, 1]) {
    const run = new Matrix4().makeTranslation(side * (w / 4 + 0.05), h + (w / 4) * Math.tan(lean) + 0.35, end * (d / 2 + (end > 0 ? 0.98 : 1.18))).multiply(new Matrix4().makeRotationZ(-side * lean));
    b.add(new ExtrudeGeometry(sauce(b, long - 0.3), { depth: 0.16, bevelEnabled: false, curveSegments: 4 }), CHOCOLATE, at(run));
  }
  for (let k = 0, n = Math.round(d / 1.7); k <= n; k++) {
    const z = -d / 2 + (k / n) * d;
    b.cream(at(place(0, top - 0.35, z)), 0.95);
    if (k % 2 === 0) b.berry(at(place(0, top + 0.45, z)), 0.5);
  }
}

/** A tower of thick Liège waffles with pearl sugar and cream. */
function tower(b: Batter, m: Matrix4, count: number, r: number): void {
  let y = 0;
  for (let k = 0; k < count; k++) {
    const thick = 1.25 + 0.25 * b.random();
    const size = r * 2 * (1 - k * 0.055);
    const lie = m.clone().multiply(new Matrix4().makeTranslation((b.random() - 0.5) * 0.7, y + thick / 2, (b.random() - 0.5) * 0.7)).multiply(new Matrix4().makeRotationY(b.random() * 6)).multiply(new Matrix4().makeRotationX(-Math.PI / 2 + (b.random() - 0.5) * 0.1));
    b.waffle(lie, size, size * 0.86, thick, { cols: 6, rows: 5, crust: LIEGE, pit: 0.36, ridge: 0.16, smooth: k < count - 1 }, 0.9, 0.035);
    for (let s = 0; s < 16; s++) {
      const a = b.random() * Math.PI * 2;
      b.add(new SphereGeometry(0.1 + 0.1 * b.random(), 5, 4).translate(Math.cos(a) * size * 0.44, Math.sin(a) * size * 0.37, thick * 0.42 * (b.random() > 0.5 ? 1 : -1)), PEARL, lie);
    }
    y += thick * 0.93;
  }
  b.cream(m.clone().multiply(place(0, y - 0.2, 0)), r * 0.72);
  b.berry(m.clone().multiply(place(0, y + r * 0.62, 0)), r * 0.36);
}

/** A cone with scoops of ice cream, on its point. */
function cone(b: Batter, m: Matrix4, h: number, scoops: readonly number[]): void {
  const r = h * 0.27;
  // The wafer is baked flat with slanting pits and rolled up.
  const wall: Form = (u, v, depth, out) => {
    const a = u * Math.PI * 2 + v * 1.5;
    const out_ = Math.max(0.03, r * (0.04 + 0.96 * v) - depth * (0.2 + 0.8 * v));
    return out.set(Math.cos(-a) * out_, v * h, Math.sin(-a) * out_).applyMatrix4(m);
  };
  b.face(wall, { cols: 14, rows: 9, crust: CRISP, pit: 0.13, ridge: 0.1 });
  b.add(new CylinderGeometry(r * 1.13, r * 1.02, h * 0.09, 24, 1, true).translate(0, h * 0.99, 0), 0xb9772c, m);
  let y = h * 1.12;
  scoops.forEach((colour, k) => {
    const size = r * (1.02 - k * 0.14);
    const ball = new SphereGeometry(size, 20, 14);
    const at = ball.attributes.position!;
    for (let v = 0; v < at.count; v++) {
      const [x, z] = [at.getX(v), at.getZ(v)];
      const low = at.getY(v) < -size * 0.25 ? 1.1 + 0.07 * Math.sin(Math.atan2(z, x) * 7 + k) : 1 + 0.03 * b.noise.simplex2(x * 2.2 + k * 9, at.getY(v) * 2.2 + z);
      at.setXYZ(v, x * low, at.getY(v), z * low);
    }
    ball.computeVertexNormals();
    b.add(ball, colour, m.clone().multiply(place(0, y, 0)));
    y += size * 1.12;
  });
  // A rolled wafer stuck into the top.
  b.add(new CylinderGeometry(h * 0.035, h * 0.035, h * 0.42, 10).rotateZ(-0.35).translate(h * 0.12, y + h * 0.05, 0), 0xc98f3f, m);
}

/** Waffletown: every kind of waffle as large as a building, along the road, over it and round it. */
export function buildWaffles(side: Roadside, grain: DataTexture): Mesh[] {
  const { track } = side;
  const [from, to] = track.waffles;
  const b = new Batter();
  const spot = KartTrack.createSpot();
  const lie = new Matrix4();

  // In and out through a gate of two Brussels waffles that lean on each other.
  for (const s of [from + 5, to - 6]) {
    track.sample(s, spot);
    const m = place(spot.x, 0, spot.z, Math.atan2(-spot.tx, -spot.tz));
    for (const lean of [-1, 1]) {
      const plate = new Matrix4().makeTranslation(lean * 4.15, 5.6, 0).multiply(new Matrix4().makeRotationZ(lean * 0.56)).multiply(new Matrix4().makeRotationY(Math.PI / 2));
      b.waffle(m.clone().multiply(plate), 8, 13.6, 1.2, { cols: 5, rows: 8, crust: BRUSSELS, pit: 0.42 });
      b.add(new ExtrudeGeometry(sauce(b, 7.8), { depth: 0.2, bevelEnabled: false, curveSegments: 4 }), CHOCOLATE, m.clone().multiply(plate).multiply(new Matrix4().makeTranslation(0, 6.6, lean > 0 ? 0.55 : -0.75)));
    }
    for (const z of [-2.6, 0, 2.6]) b.cream(m.clone().multiply(place(0, 11, z)), 1.5);
    b.berry(m.clone().multiply(place(0, 12.2, 0)), 1.05);
  }

  // Halfway the road goes through a waffle that was rolled while it was warm.
  const middle = track.nearest(83, 50);
  const [enter, length, r] = [middle - 13, 26, HALF_WIDTH + 2];
  const roll = (skin: number): Form => (u, v, depth, out) => {
    const a = Math.PI * (skin > 0 ? 1 - u : u) * 1.08 - 0.04 * Math.PI;
    const out_ = r + skin - (skin > 0 ? depth : -depth);
    const [lat, up] = [Math.cos(a) * out_, Math.max(-0.3, Math.sin(a) * out_ * 1.05)];
    const { elements } = track.frame(enter + v * length, lat, up, lie);
    return out.set(elements[12], elements[13], elements[14]);
  };
  const rolled: Recipe = { cols: 17, rows: 20, crust: CRISP, pit: 0.2, ridge: 0.11 };
  b.face(roll(0.55), rolled);
  b.face(roll(0), { ...rolled, lit: 0.16 });
  b.edge(roll(0.55), (u, v, depth, out) => roll(0)(1 - u, v, depth, out), CRISP, 20);

  // Along the road: houses, towers, cones, and butter crisps on their side.
  const ices = [0xf1ddb0, 0xd8748a, 0x4a2414, 0xf3ead8, 0xe0a24e];
  const taken: [number, number, number][] = [];
  const free = (x: number, z: number, reach: number): boolean => !side.road(x, z, HALF_WIDTH + 0.8 + reach) && !taken.some(([a, c, q]) => Math.hypot(a - x, c - z) < q + reach);
  const claim = (x: number, z: number, reach: number): boolean => free(x, z, reach) && taken.push([x, z, reach]) > 0;
  // First the largest: in the middle of the bend a pile that can be seen from everywhere.
  claim(83, 71, 6);
  tower(b, place(83, 0, 71), 7, 5.6);
  let n = 0;
  for (const { m, x, z } of side.beside([from + 14, to - 13], 5, HALF_WIDTH + 6.6)) {
    if (track.within([enter - 7, enter + length + 7], side.track.nearest(x, z)) || !claim(x, z, 4.7)) continue;
    const kind = n++ % 4;
    if (kind % 2 === 0) house(b, m, 6.9, 5.75 + 1.15 * (n % 3), 6.9);
    else if (kind === 1) tower(b, m, 5, 3.6);
    else for (const [dx, h, k] of [[-2.2, 7.6, 0], [2.1, 6.2, 1]] as const) cone(b, m.clone().multiply(place(dx, 0, k * 1.2, k)), h, [ices[(n + k) % 5]!, ices[(n + k + 2) % 5]!, ...(k === 0 ? [ices[(n + 3) % 5]!] : [])]);
  }
  for (const { m, x, z } of side.beside([from + 12, to - 10], 3.1, HALF_WIDTH + 2.4)) {
    if (!claim(x, z, 1.25)) continue;
    // Thin crisps, a fine grid and an oval edge; three in a row that lean a little.
    for (let k = 0; k < 3; k++) {
      const h = 3.5 - k * 0.3;
      const stand = m.clone().multiply(new Matrix4().makeTranslation((b.random() - 0.5) * 0.5, h / 2 - 0.12, 0.5 - k * 0.5)).multiply(new Matrix4().makeRotationX(-0.13)).multiply(new Matrix4().makeRotationZ((b.random() - 0.5) * 0.12));
      b.waffle(stand, 2.35, h, 0.2, { cols: 6, rows: 9, crust: CRISP, pit: 0.06, ridge: 0.1, smooth: true }, 0.62, 0.008);
    }
  }
  // A fork as high as a house, left in the pile.
  const fork = place(90.6, 0, 66.4, 0.7).multiply(new Matrix4().makeRotationZ(0.42));
  const steel = 0xb9bfc6;
  b.add(new CapsuleGeometry(0.34, 9, 4, 10).scale(1.3, 1, 0.5).translate(0, 11, 0), steel, fork);
  b.add(new BoxGeometry(2.5, 0.9, 0.34).translate(0, 5.8, 0), steel, fork);
  for (const x of [-1.08, -0.36, 0.36, 1.08]) b.add(new CapsuleGeometry(0.15, 3.6, 3, 8).translate(x, 3.7, 0), steel, fork);

  // The ground is icing sugar over caramel.
  const soil = new MeshStandardMaterial({ color: 0xffffff, roughness: 0.75 });
  soil.onBeforeCompile = (shader) => {
    shader.uniforms.uGrain = { value: grain };
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vSoil;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSoil = position.xz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D uGrain;\nvarying vec2 vSoil;\n' + SUGAR_GLSL)
      .replace('#include <map_fragment>', /* glsl */ `
        float fine = texture2D(uGrain, vSoil * 0.27).r;
        float drift;
        if (!sugared(uGrain, vSoil, drift)) discard;
        diffuseColor.rgb = mix(vec3(0.3, 0.125, 0.035), vec3(0.72, 0.67, 0.6), smoothstep(0.36, 0.56, drift + 0.25 * (fine - 0.5))) * (0.72 + 0.4 * fine);`);
  };
  const ground = new Mesh(new CircleGeometry(1, 56).rotateX(-Math.PI / 2).scale(GROUND.a, 1, GROUND.b).translate(GROUND.x, -0.035, GROUND.z), soil);
  ground.receiveShadow = true;
  ground.name = 'SugarGround';
  return [ground, ...b.build(grain), placeSign(side, 'WAFFLETOWN', from - 5, ['#f6e7c4', '#4a2310'])];
}
