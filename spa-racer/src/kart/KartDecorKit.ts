import type { DataTexture } from 'three';
import {
  BufferGeometry,
  BoxGeometry, BufferAttribute, CatmullRomCurve3, CircleGeometry, Color, ConeGeometry, CylinderGeometry, IcosahedronGeometry, LatheGeometry, Matrix4, MeshBasicMaterial, MeshStandardMaterial, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Noise, WORLD_SEED } from '../core/Noise.ts';
import { cards, crown, LEAF_GLSL, leafPicture } from './KartLeaves.ts';
import { SCATTER_GLSL } from './KartScatter.ts';
import { BUMP_GLSL } from './Sweep.ts';

/** How rough and how metallic each stuff is; what is not in here is plain wood, stone or cloth. */
const STUFF: ReadonlyMap<number, readonly [rough: number, metal: number]> = new Map([
  [0x1f2624, [0.42, 0.75]], [0xc99a45, [0.24, 1]], [0x23262c, [0.38, 0]], [0xf26a1b, [0.3, 0]], [0xe8b21c, [0.4, 0]], [0xd2a13c, [0.2, 1]], [0xc08f2f, [0.24, 1]], [0x1b2c4d, [0.14, 0]], [0x1c2230, [0.18, 0]], [0xe39a45, [0.4, 0]],
  [0x3a1c0e, [0.22, 0]], [0xcfa24a, [0.34, 0.8]], [0xa97c2e, [0.4, 0.8]], [0xbcd8e2, [0.06, 0]], [0x8fc4d6, [0.05, 0]], [0xcf2f3c, [0.16, 0]], [0xf7f0e4, [0.18, 0]], [0xd03a44, [0.3, 0]], [0xf4ead9, [0.34, 0]], [0x50575c, [0.5, 0.7]], [0x2b5f7a, [0.5, 0.3]], [0xb5462a, [0.62, 0.3]],
  [0x17161a, [0.88, 0]], [0x1d1c21, [0.86, 0]], [0x22252d, [0.62, 0]],
]);

/** In place of light of its own, for stuff such as sugar that lets light through; a leaf has -1. */
const MILKY = -0.5;
const THROUGH: ReadonlySet<number> = new Set([0xcf2f3c, 0xf7f0e4, 0xf0bd48, 0xe3a432, 0xf6cd68, 0xf0e2c8, 0xe8c27a, 0xe39a45]);

/** Puts a shape together: every part has its colour, and how much light it gives by itself. */
class Shape {
  private readonly parts: BufferGeometry[] = [];

  add(g: BufferGeometry, colour: number, x = 0, y = 0, z = 0, lit = 0, turn: readonly [number, number, number] = [0, 0, 0]): this {
    const part = g.index ? g.toNonIndexed() : g;
    for (const key of Object.keys(part.attributes)) if (key !== 'position' && key !== 'normal') part.deleteAttribute(key);
    part.applyMatrix4(new Matrix4().makeRotationX(turn[0]).premultiply(new Matrix4().makeRotationY(turn[1])).premultiply(new Matrix4().makeRotationZ(turn[2])).setPosition(x, y, z));
    const { count } = part.attributes.position!;
    const c = new Color(colour);
    const data = new Float32Array(count * 4);
    const stuff = new Float32Array(count * 3);
    const [rough, metal] = STUFF.get(colour) ?? [0.8, 0];
    for (let i = 0; i < count; i++) {
      data.set([c.r, c.g, c.b, lit === 0 && THROUGH.has(colour) ? MILKY : lit], i * 4);
      stuff.set([rough, metal, 1], i * 3);
    }
    part.setAttribute('aTone', new BufferAttribute(data, 4));
    part.setAttribute('aStuff', new BufferAttribute(stuff, 3));
    this.parts.push(part);
    return this;
  }

  box(w: number, h: number, d: number, colour: number, x = 0, y = 0, z = 0, lit = 0, turn?: readonly [number, number, number]): this {
    return this.add(new BoxGeometry(w, h, d), colour, x, y, z, lit, turn);
  }

  /** A round post from `y` up. */
  post(r: number, h: number, colour: number, x = 0, y = 0, z = 0, top = r, sides = 7, lit = 0): this {
    return this.add(new CylinderGeometry(top, r, h, sides), colour, x, y + h / 2, z, lit);
  }

  ball(r: number, colour: number, x: number, y: number, z: number, lit = 0, flat = 1, sides = 8): this {
    return this.add(new SphereGeometry(r, sides, Math.max(4, sides - 2)).scale(1, flat, 1), colour, x, y, z, lit);
  }

  /** From one point to another. */
  rod(a: readonly [number, number, number], b: readonly [number, number, number], r: number, colour: number, end = r, sides = 6): this {
    const [from, to] = [new Vector3(...a), new Vector3(...b)];
    const way = to.clone().sub(from);
    const g = new CylinderGeometry(end, r, way.length(), sides).translate(0, way.length() / 2, 0);
    // A cylinder stands along Y.
    const up = way.normalize();
    const side = Math.abs(up.y) > 0.99 ? new Vector3(1, 0, 0) : new Vector3(0, 1, 0).cross(up).normalize();
    g.applyMatrix4(new Matrix4().makeBasis(side, up, side.clone().cross(up)));
    return this.add(g, colour, ...a);
  }

  turned(outline: readonly (readonly [number, number])[], colour: number, x = 0, y = 0, z = 0, sides = 14, lit = 0): this {
    return this.add(new LatheGeometry(outline.map(([r, h]) => new Vector2(r, h)), sides), colour, x, y, z, lit);
  }

  /** A lump: a ball that noise has pulled out of shape. */
  lump(r: number, colour: number, x: number, y: number, z: number, tall = 1, seed = 1, detail = 2): this {
    const noise = new Noise(WORLD_SEED + 900 + seed);
    const g = new IcosahedronGeometry(r, detail);
    const at = g.attributes.position!;
    const normal = g.attributes.normal!;
    for (let i = 0; i < at.count; i++) {
      const [px, py, pz] = [at.getX(i) / r, at.getY(i) / r, at.getZ(i) / r];
      const k = 0.74 + 0.42 * noise.value2(px * 2.3 + pz * 1.7 + seed, py * 2.3 - pz * 1.1) + 0.24 * noise.value2(px * 6.1 - pz * 4.7 + seed, py * 6.1 + pz * 3.3);
      // A crown is lit as one round mass, not facet by facet.
      const n = new Vector3(px, py / tall + 0.15, pz).normalize();
      normal.setXYZ(i, n.x, n.y, n.z);
      at.setXYZ(i, px * r * k, py * r * k * tall, pz * r * k);
    }
    return this.add(g, colour, x, y, z);
  }

  /** Twigs with loose leaves round a few branches: one sees the sky through it. */
  leaves(r: number, colour: number, x: number, y: number, z: number, tall = 1, seed = 1, many = Math.round(20 + 18 * r)): this {
    const { position, normal, tone, stuff } = cards(crown(r, tall, seed, many), new Color(colour));
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(position, 3));
    g.setAttribute('normal', new BufferAttribute(normal, 3));
    g.setAttribute('aTone', new BufferAttribute(tone, 4));
    g.setAttribute('aStuff', new BufferAttribute(stuff, 3));
    this.parts.push(g.translate(x, y, z));
    if (many < 14 || r < 0.5) return this;
    for (let i = 0; i < 4; i++) {
      const turn = i * 1.9 + seed;
      this.rod([x, y - r * tall * 0.75, z], [x + Math.cos(turn) * r * 0.6, y + r * tall * (0.1 + 0.16 * i), z + Math.sin(turn) * r * 0.6], 0.035 + 0.02 * r, BARK, 0.012, 4);
    }
    return this;
  }

  /** A bowler hat with its brim at `y`. */
  bowler(x: number, y: number, z: number, size: number): this {
    return this.add(new CylinderGeometry(size, size, size * 0.1, 16), 0x17161a, x, y, z)
      .add(new SphereGeometry(size * 0.62, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.15, 1), 0x1d1c21, x, y, z)
      .add(new CylinderGeometry(size * 0.64, size * 0.64, size * 0.18, 16, 1, true), 0x4a1216, x, y + size * 0.13, z);
  }

  build(): BufferGeometry {
    const g = mergeGeometries(this.parts);
    for (const part of this.parts) part.dispose();
    this.parts.length = 0;
    return occluded(g);
  }
}

const WOOD = 0x6b4a2c;
const BARK = 0x4d3b2a;
const IRON = 0x1f2624;
const BRASS = 0xc99a45;
const STONE = 0xa99c86;

/** Places on the half of a ball, evenly spread. */
const WAYS = Array.from({ length: 14 }, (_, i) => {
  const up = (i + 0.5) / 14;
  const out = Math.sqrt(1 - up * up);
  return [Math.cos(i * 2.39996) * out, up, Math.sin(i * 2.39996) * out] as const;
});

/**
 * Ambient occlusion, worked out once for every corner: how much of the sky the shape itself and the ground keep away.
 * The shape is laid out in small blocks, and from every corner fourteen short ways lead through them.
 */
function occluded(g: BufferGeometry): BufferGeometry {
  g.computeBoundingBox();
  const { min, max } = g.boundingBox!;
  const long = Math.max(max.x - min.x, max.y - min.y, max.z - min.z);
  const cell = Math.max(0.035, long / 44);
  const at = g.attributes.position!;
  const normal = g.attributes.normal!;
  const stuff = g.attributes.aStuff!;
  const key = (x: number, y: number, z: number): number => (Math.floor(x / cell) + 128) * 65536 + (Math.floor(y / cell) + 128) * 256 + Math.floor(z / cell) + 128;
  const full = new Set<number>();
  const [a, b, c] = [new Vector3(), new Vector3(), new Vector3()];
  const tone = g.attributes.aTone!;
  for (let i = 0; i < at.count; i += 3) {
    // Leaves bring their own shade with them.
    if (tone.getW(i) < -0.75) continue;
    a.fromBufferAttribute(at, i);
    b.fromBufferAttribute(at, i + 1).sub(a);
    c.fromBufferAttribute(at, i + 2).sub(a);
    const n = Math.min(14, Math.ceil(Math.max(b.length(), c.length()) / cell));
    for (let u = 0; u <= n; u++) for (let v = 0; v <= n - u; v++) full.add(key(a.x + (b.x * u + c.x * v) / n, a.y + (b.y * u + c.y * v) / n, a.z + (b.z * u + c.z * v) / n));
  }
  for (let i = 0; i < at.count; i++) {
    if (tone.getW(i) < -0.75) continue;
    a.fromBufferAttribute(at, i);
    b.fromBufferAttribute(normal, i);
    let open = 0;
    for (const way of WAYS) {
      c.set(...way);
      // Away from the surface, whichever way that looks.
      if (c.dot(b) < 0) c.addScaledVector(b, -2 * c.dot(b));
      let free = 1;
      for (let k = 2; k <= 7; k++) {
        const [x, y, z] = [a.x + c.x * k * cell, a.y + c.y * k * cell, a.z + c.z * k * cell];
        if (y < 0 || full.has(key(x, y, z))) {
          free = (k - 2) / 6;
          break;
        }
      }
      open += free;
    }
    stuff.setZ(i, 0.3 + 0.7 * (open / WAYS.length));
  }
  return g;
}

/** Everything faces +Z and stands on the ground at 0; whoever places it turns +Z to the road. */
const SHAPES = {
  // ------------------------------------------------------------------ in front: slim, on top of the barrier or right behind it
  beacon: () => new Shape().post(0.045, 0.85, 0x23262c).post(0.05, 0.12, 0xf26a1b, 0, 0.62, 0, 0.05, 7, 1.1).post(0.05, 0.08, 0xf4f1e8, 0, 0.5).ball(0.06, 0x23262c, 0, 0.86, 0, 0, 0.6, 6).build(),
  stake: () => new Shape().box(0.07, 0.55, 0.07, 0x3a332c, 0, 0.27).box(0.1, 0.1, 0.1, 0xffa637, 0, 0.58, 0, 1.6).box(0.13, 0.03, 0.13, 0x1c1a18, 0, 0.65).build(),
  quayPost: () => new Shape().post(0.07, 0.26, 0xe8b21c, 0, 0, 0, 0.07, 7, 0.1).post(0.07, 0.26, 0x1a1b1d, 0, 0.26).post(0.07, 0.26, 0xe8b21c, 0, 0.52, 0, 0.07, 7, 0.16).post(0.07, 0.14, 0x1a1b1d, 0, 0.78).ball(0.1, 0xff8f2a, 0, 1, 0, 2.6, 1, 7).build(),
  birch: () => new Shape().post(0.07, 2.4, 0xd9d4c6, 0, -0.5, 0, 0.045, 6).box(0.1, 0.05, 0.1, 0x2b2826, 0.01, 0.7, 0.03).box(0.09, 0.04, 0.09, 0x2b2826, -0.02, 1.25, 0.03).box(0.08, 0.05, 0.08, 0x2b2826, 0.02, 1.7, 0.02)
    .leaves(0.55, 0xb9a23c, 0, 2.35, 0, 1.3, 3).leaves(0.34, 0xd0a93a, 0.32, 1.95, 0.1, 1, 5).leaves(0.32, 0x93983a, -0.3, 2.1, -0.1, 1.1, 7).build(),
  rail: () => new Shape().post(0.06, 1, WOOD, 0, -0.1, 0, 0.05, 5).rod([0, 0.72, 0], [0, 0.66, -8.2], 0.035, 0x85603a, 0.03, 5).rod([0, 0.42, 0], [0, 0.45, -8.2], 0.03, 0x7a5735, 0.035, 5).build(),
  bollard: () => new Shape().turned([[0.085, 0], [0.085, 0.06], [0.05, 0.1], [0.045, 0.42], [0.07, 0.46], [0.07, 0.5], [0.03, 0.54]], IRON, 0, 0, 0, 9).ball(0.065, BRASS, 0, 0.59, 0, 0.12, 1, 8).build(),
  lantern: () => new Shape().turned([[0.11, 0], [0.1, 0.1], [0.055, 0.2], [0.04, 0.7], [0.05, 0.74], [0.032, 0.8], [0.026, 2.5]], IRON, 0, 0, 0, 8).rod([-0.16, 2.35, 0], [0.16, 2.35, 0], 0.014, IRON)
    .add(new CylinderGeometry(0.15, 0.09, 0.3, 4), 0xffd489, 0, 2.66, 0, 1.5).add(new ConeGeometry(0.2, 0.16, 4), IRON, 0, 2.89).ball(0.03, BRASS, 0, 2.99, 0, 0, 1, 5).build(),
  globe: () => new Shape().box(0.16, 0.42, 0.16, STONE, 0, 0.21).box(0.22, 0.05, 0.22, 0xc6baa2, 0, 0.44).ball(0.11, 0xfff0cc, 0, 0.56, 0, 1.1, 1, 9).build(),
  pole: () => {
    const shape = new Shape();
    for (let i = 0; i < 9; i++) shape.post(0.05, 0.17, i % 2 ? 0xf4ead9 : 0xd03a44, 0, i * 0.17, 0, 0.05, 7);
    return shape.ball(0.12, 0xffcf57, 0, 1.63, 0, 0.9, 1, 9).build();
  },
  candy: () => {
    const shape = new Shape();
    const curve = new CatmullRomCurve3([new Vector3(0, 0, 0), new Vector3(0, 0.5, 0), new Vector3(0, 0.95, 0), new Vector3(0.05, 1.16, 0), new Vector3(0.19, 1.24, 0), new Vector3(0.32, 1.15, 0), new Vector3(0.35, 1, 0)]);
    // Red and white pieces, one after the other.
    for (let i = 0; i < 12; i++) shape.add(new TubeGeometry(new CatmullRomCurve3([0, 1, 2].map((k) => curve.getPointAt((i + k / 2) / 12))), 2, 0.055, 7), i % 2 ? 0xf7f0e4 : 0xcf2f3c);
    return shape.build();
  },

  // ------------------------------------------------------------------ behind that: trees, animals, carts
  /** A pollard willow: a thick, knotty trunk with a head of thin branches. */
  willow: () => {
    const shape = new Shape().post(0.34, 2.1, BARK, 0, -0.2, 0, 0.3, 8).lump(0.52, 0x57452f, 0, 2.05, 0, 0.75, 11);
    for (let i = 0; i < 17; i++) {
      const turn = i * 2.4;
      const out = 0.35 + 0.95 * ((i * 0.618) % 1);
      shape.rod([Math.cos(turn) * 0.2, 2.1, Math.sin(turn) * 0.2], [Math.cos(turn) * out, 3.6 + 0.8 * ((i * 0.37) % 1), Math.sin(turn) * out], 0.05, 0x7d6b34, 0.012, 4);
      shape.leaves(0.5, i % 3 ? 0x8f9a46 : 0xa9a14a, Math.cos(turn) * out * 0.85, 3.25 + 0.7 * ((i * 0.37) % 1), Math.sin(turn) * out * 0.85, 1.5, i, 12);
    }
    return shape.build();
  },
  poplar: () => new Shape().post(0.2, 2.4, BARK, 0, -0.3, 0, 0.14, 6).leaves(1.05, 0x6f7f35, 0, 3.6, 0, 1.9, 21).leaves(0.95, 0x7f8a3a, 0.1, 6, 0.1, 2, 22).leaves(0.62, 0x97974a, 0, 8.4, 0, 2.2, 23).build(),
  round: () => new Shape().post(0.2, 2.1, BARK, 0, -0.2, 0, 0.14, 7).rod([0, 1.5, 0], [0.7, 2.7, 0.1], 0.08, BARK, 0.04).rod([0, 1.4, 0], [-0.6, 2.6, -0.2], 0.08, BARK, 0.04)
    .leaves(1.35, 0xa8742c, 0, 3.4, 0, 0.85, 31).leaves(0.9, 0xc08a33, 0.95, 2.95, 0.2, 0.9, 32).leaves(0.95, 0x8f6527, -0.85, 3, -0.3, 0.9, 33).leaves(0.75, 0xd09c3e, 0.1, 4.2, 0.2, 0.9, 34).build(),
  cypress: () => new Shape().post(0.13, 0.8, BARK, 0, -0.2).leaves(0.72, 0x2f4a2c, 0, 1.7, 0, 1.9, 41).leaves(0.58, 0x38563a, 0, 3.3, 0, 2, 42).leaves(0.32, 0x426342, 0, 4.9, 0, 2.3, 43).build(),
  bush: () => new Shape().leaves(0.7, 0x556a30, 0, 0.45, 0, 0.8, 51).leaves(0.5, 0x6d7d38, 0.55, 0.35, 0.15, 0.85, 52).leaves(0.45, 0x88803a, -0.5, 0.35, 0.1, 0.8, 53).build(),
  cart: () => {
    const shape = new Shape().box(1.9, 0.5, 1, 0x7c5230, 0, 0.85).box(2, 0.07, 1.1, 0x9c6b3e, 0, 1.12);
    for (const x of [-0.6, 0.6]) shape.add(new TorusGeometry(0.42, 0.05, 6, 16), 0x3a2a1c, x, 0.42, 0.56).add(new CylinderGeometry(0.05, 0.05, 0.1, 6), BRASS, x, 0.42, 0.58, 0, [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 12; i++) shape.leaves(0.22, [0xd8444c, 0xf0c04a, 0xf3e9dc, 0xb64a86][i % 4]!, -0.8 + (i % 6) * 0.32, 1.28 + 0.06 * (i % 3), i < 6 ? 0.22 : -0.22, 0.9, 60 + i, 9);
    for (const x of [-0.9, 0.9]) shape.post(0.03, 1.5, WOOD, x, 1.1, -0.4);
    for (let i = 0; i < 6; i++) shape.box(0.34, 0.05, 1.3, i % 2 ? 0xf2e8d6 : 0x8e1f27, -0.85 + i * 0.34, 2.6, 0, 0, [0.22, 0, 0]);
    return shape.build();
  },
  crates: () => new Shape().box(1.2, 0.9, 1, 0x8b6a42, 0, 0.45).box(1.24, 0.08, 1.04, 0x5e452a, 0, 0.84).box(1.24, 0.08, 1.04, 0x5e452a, 0, 0.1).box(0.9, 0.7, 0.8, 0x9c7a4e, 0.12, 1.25, 0.05, 0, [0, 0.3, 0]).post(0.34, 0.95, 0x2b5f7a, 1.1, 0, 0.2, 0.34, 12).post(0.35, 0.06, 0xd9d3c4, 1.1, 0.44, 0.2, 0.35, 12)
    .post(0.34, 0.95, 0xb5462a, -1.1, 0, -0.1, 0.34, 12).post(0.35, 0.06, 0xd9d3c4, -1.1, 0.44, -0.1, 0.35, 12).build(),
  floodlight: () => {
    const shape = new Shape().post(0.11, 7.4, 0x50575c, 0, 0, 0, 0.07, 7).box(1.5, 0.1, 0.1, 0x50575c, 0, 7.4);
    for (const x of [-0.55, 0, 0.55]) shape.box(0.42, 0.34, 0.16, 0x2b2f33, x, 7.2, 0.12, 0, [0.5, 0, 0]).box(0.34, 0.26, 0.03, 0xffe2b0, x, 7.16, 0.22, 2.4, [0.5, 0, 0]);
    return shape.build();
  },

  // ------------------------------------------------------------------ one in every bend, to be recognised from far
  windmill: () => {
    const shape = new Shape().turned([[2.3, 0], [2.1, 1.4], [1.75, 4.4], [1.45, 7.2], [1.5, 7.3]], 0xd9cdb7, 0, 0, 0, 12).turned([[1.6, 7.3], [1.55, 7.7], [1.1, 8.6], [0.4, 9.1], [0, 9.15]], 0x5a2c22, 0, 0, 0, 12)
      .box(0.9, 1.7, 0.2, 0x26513f, 0, 0.85, 2.1).box(0.6, 0.7, 0.16, 0xffc874, 0, 4.3, 1.68, 0.7).box(0.5, 0.6, 0.16, 0xffc874, 0, 6.2, 1.5, 0.7).rod([0, 7.9, 1], [0, 7.9, 2.3], 0.16, WOOD);
    for (let i = 0; i < 4; i++) {
      const turn = i * (Math.PI / 2) + 0.35;
      const [c, s] = [Math.cos(turn), Math.sin(turn)];
      shape.rod([0, 7.9, 2.2], [c * 5.2, 7.9 + s * 5.2, 2.2], 0.1, 0x8a2a22, 0.05);
      const side = (along: number, out: number): readonly [number, number, number] => [c * along - s * out, 7.9 + s * along + c * out, 2.24];
      for (let k = 0; k < 8; k++) shape.rod(side(1.1 + k * 0.55, 0), side(1.1 + k * 0.55, 0.95), 0.03, 0xe9ddc4, 0.03, 4);
      shape.rod(side(1.1, 0.95), side(4.95, 0.95), 0.035, 0xe9ddc4, 0.035, 4);
      shape.box(3.9, 0.55, 0.03, 0xf0e3c9, ...side(3, 0.55), 0, [0, 0, turn]);
    }
    return shape.bowler(0, 9.05, 0, 0.9).build();
  },
  lighthouse: () => {
    const shape = new Shape();
    for (let i = 0; i < 6; i++) shape.post(1.35 - i * 0.12, 1.5, i % 2 ? 0xe9e5dc : 0xa3261f, 0, i * 1.5, 0, 1.23 - i * 0.12, 14);
    return shape.post(1.05, 0.14, IRON, 0, 9, 0, 1.05, 14).post(0.5, 1, 0xffe6a8, 0, 9.14, 0, 0.5, 10, 3).add(new ConeGeometry(0.85, 0.8, 12), IRON, 0, 10.5).ball(0.12, BRASS, 0, 10.95, 0).build();
  },
  /** An umbrella that stands by itself, with a glass of water on top of it. */
  umbrella: () => {
    const shape = new Shape().rod([0, 0, 0], [0, 5.4, 0], 0.09, WOOD).add(new TorusGeometry(0.35, 0.09, 7, 12, Math.PI), WOOD, 0.35, 0.02, 0, 0, [Math.PI, 0, 0]);
    shape.turned([[2.6, 3.9], [2.35, 4.5], [1.7, 5.1], [0.8, 5.5], [0, 5.62]], 0x22252d, 0, 0, 0, 10).turned([[0, 5.5], [0.8, 5.4], [1.7, 5], [2.3, 4.45], [2.6, 3.9]], 0x3b2a2c, 0, 0, 0, 10);
    for (let i = 0; i < 10; i++) shape.ball(0.06, BRASS, Math.cos((i / 5) * Math.PI) * 2.6, 3.88, Math.sin((i / 5) * Math.PI) * 2.6, 0, 1, 5);
    return shape.turned([[0.42, 5.6], [0.5, 6.7]], 0xbcd8e2, 0, 0, 0, 12, 0.15).turned([[0, 6.3], [0.46, 6.3]], 0x8fc4d6, 0, 0, 0, 12, 0.3).build();
  },
  /** A paper cone of chips, as high as a house. */
  cone: () => {
    const shape = new Shape().turned([[0.3, 0.4], [1.7, 5]], 0xf3ece0, 0, 0, 0, 14).turned([[1.62, 4.95], [0.3, 0.5]], 0xd8cdbb, 0, 0, 0, 14).post(0.9, 0.5, STONE, 0, 0, 0, 0.7, 10);
    for (let i = 0; i < 3; i++) shape.turned([[0.66 + i * 0.3, 1.5 + i], [0.78 + i * 0.3, 1.9 + i]], [0x17161a, 0xe5b52b, 0xb02a25][i]!, 0, 0, 0, 14);
    for (let i = 0; i < 26; i++) {
      const [turn, out] = [i * 2.4, 1.35 * Math.sqrt((i + 0.5) / 26)];
      shape.box(0.26, 2.1, 0.26, [0xf0bd48, 0xe3a432, 0xf6cd68][i % 3]!, Math.cos(turn) * out, 5.1 + 0.5 * ((i * 0.37) % 1), Math.sin(turn) * out, 0, [Math.sin(turn) * 0.3, turn, -Math.cos(turn) * 0.3]);
    }
    return shape.lump(0.8, 0xf6edd2, 0.2, 6.35, 0.3, 0.55, 71).build();
  },
  /** A pot of mussels with the lid against it. */
  mussels: () => {
    const shape = new Shape().turned([[1.9, 0.2], [2.1, 0.5], [2.1, 2.5], [2.2, 2.6]], 0x1b2c4d, 0, 0, 0, 16).turned([[2.12, 1.9], [2.12, 2.1]], 0xe9e3d2, 0, 0, 0, 16);
    for (const x of [-2.25, 2.25]) shape.add(new TorusGeometry(0.34, 0.09, 6, 10), 0x1b2c4d, x, 2, 0, 0, [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 24; i++) {
      const [turn, out] = [i * 2.4, 1.8 * Math.sqrt((i + 0.5) / 24)];
      shape.add(new SphereGeometry(0.5, 7, 5).scale(0.55, 0.3, 1.05), i % 3 ? 0x1c2230 : 0xe39a45, Math.cos(turn) * out, 3.1 - 0.28 * out + 0.1 * (i % 3), Math.sin(turn) * out, 0, [0.5 * Math.sin(i), turn, 0.5 * Math.cos(i * 1.7)]);
    }
    return shape.build();
  },
  /** A praline in its paper cup. */
  praline: () => {
    const shape = new Shape();
    for (let i = 0; i < 18; i++) shape.box(0.66, 1.5, 0.1, i % 2 ? 0xcfa24a : 0xa97c2e, Math.cos((i / 9) * Math.PI) * 1.9, 0.75, Math.sin((i / 9) * Math.PI) * 1.9, 0, [0.16, Math.PI / 2 - (i / 9) * Math.PI, 0]);
    return shape.turned([[1.75, 0.3], [1.85, 1.4], [1.6, 2.3], [0.9, 2.9], [0, 3.05]], 0x3a1c0e, 0, 0, 0, 16).add(new TorusGeometry(1.2, 0.1, 6, 20), 0xf0e2c8, 0, 2.66, 0, 0, [Math.PI / 2, 0, 0]).ball(0.42, 0xe8c27a, 0, 3.2, 0, 0, 0.8).build();
  },
  /** A tuba that grew like a flower. */
  tuba: () => new Shape().turned([[0.16, 0], [0.16, 2.6], [0.24, 3.6], [0.55, 4.7], [1.3, 5.7], [2, 6.05]], 0xd2a13c, 0, 0, 0, 16).turned([[1.95, 6.02], [1.25, 5.62], [0.5, 4.6], [0, 4.3]], 0x6e4a12, 0, 0, 0, 16).add(new TorusGeometry(0.7, 0.13, 8, 18), 0xc08f2f, 0.62, 2.1, 0).post(0.1, 0.9, 0xe9d9a8, 0.35, 2, 0.22).post(0.1, 0.9, 0xe9d9a8, 0.62, 2, 0.22).post(0.1, 0.9, 0xe9d9a8, 0.89, 2, 0.22)
    .leaves(0.7, 0x5d7434, 0, 0.3, 0, 0.5, 81).build(),

  // ------------------------------------------------------------------ far away: a shape against the sky
  village: () => {
    const shape = new Shape().box(3.2, 9, 3.2, 0x9a8a76, 0, 4.5).add(new ConeGeometry(2.4, 9, 4), 0x4d5360, 0, 13.5, 0, 0, [0, Math.PI / 4, 0]).box(0.9, 1.6, 3.3, 0x2e2b2e, 0, 7.4).box(3.3, 1.6, 0.9, 0x2e2b2e, 0, 7.4).box(9, 5.4, 5, 0x8d7c68, 6, 2.7)
      .add(new CylinderGeometry(3.6, 3.6, 9, 3, 1).scale(1, 1, 0.7), 0x6d3a2e, 6, 6.4, 0, 0, [Math.PI / 2, Math.PI / 2, 0]);
    for (let i = 0; i < 7; i++) {
      const x = -17 + i * 5.3;
      const tall = 3 + 1.2 * ((i * 0.618) % 1);
      shape.box(4.2, tall, 4, [0xb8a287, 0xa26a52, 0xc8b89c][i % 3]!, x, tall / 2, 5 + (i % 2) * 2).add(new CylinderGeometry(2.7, 2.7, 4.3, 3, 1).scale(1, 1, 0.75), [0x7a3b2b, 0x5b4038][i % 2]!, x, tall + 1, 5 + (i % 2) * 2, 0, [Math.PI / 2, Math.PI / 2, 0]).box(0.6, 0.7, 0.1, 0xffc060, x, tall * 0.55, 7.05 + (i % 2) * 2, 0.9);
    }
    return shape.build();
  },
  row: () => {
    const shape = new Shape();
    for (let i = 0; i < 9; i++) {
      const tall = 1.5 + 0.35 * ((i * 0.618) % 1);
      shape.post(0.22, 3, BARK, -20 + i * 5, 0, 0, 0.16, 5).leaves(1.7, i % 2 ? 0x66733a : 0x77803f, -20 + i * 5, 3.4 + 2.4 * tall, 0, 2.3 * tall * 0.75, 90 + i, 34);
    }
    return shape.build();
  },
} as const satisfies Record<string, () => BufferGeometry>;

export type Kind = keyof typeof SHAPES;

/** How much room each needs, metres round its middle, and how high it is. */
export const ROOM: Readonly<Record<Kind, readonly [radius: number, high: number]>> = {
  beacon: [0.1, 0.9], stake: [0.1, 0.7], quayPost: [0.1, 0.9], birch: [0.25, 3], rail: [0.1, 0.9], bollard: [0.1, 0.65], lantern: [0.2, 3], globe: [0.15, 0.7], pole: [0.1, 1.7], candy: [0.2, 1.2],
  willow: [1.3, 4.4], poplar: [1.2, 10], round: [1.9, 5], cypress: [0.8, 6], bush: [1, 1], cart: [1.3, 2.7], crates: [1.5, 1.6], floodlight: [0.8, 7.5],
  windmill: [3.2, 13], lighthouse: [1.6, 11], umbrella: [2.6, 6.7], cone: [2, 7.3], mussels: [2.6, 3.6], praline: [2.1, 3.5], tuba: [2, 6.1], village: [14, 18], row: [14, 11],
};

export function shape(kind: Kind): BufferGeometry {
  return SHAPES[kind]();
}

/** One material for everything: the colour of each part times that of the copy, and noise over it for dirt, moss and wear. */
export function decorMaterial(grain: DataTexture): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ roughness: 0.72, metalness: 0, side: 2 });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uGrain = { value: grain };
    shader.uniforms.uLeaf = { value: leafPicture() };
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aTone;\nattribute vec3 aStuff;\nvarying vec4 vTone;\nvarying vec3 vAt, vStuff;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvTone = aTone;\nvStuff = aStuff;\nvAt = position + instanceMatrix[3].xyz * vec3(0.37, 0.0, 0.61);');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform sampler2D uGrain, uLeaf;\nvarying vec4 vTone;\nvarying vec3 vAt, vStuff;\n${BUMP_GLSL}\n${LEAF_GLSL}`)
      .replace('#include <map_fragment>', /* glsl */ `
        vec2 cloth = abs(normalize(vNormal).x) > 0.6 ? vAt.zy : vAt.xy;
        vec3 fine = relief(uGrain, cloth * 0.33);
        float patches = texture2D(uGrain, (vAt.xz + vAt.y) * 0.031).r;
        float leaf = step(vTone.a, -0.75);
        vec4 spray = texture2D(uLeaf, vStuff.xy);
        if (leaf > 0.5 && holed(spray, vStuff.xy)) discard;
        // For leaves the first two numbers are a place in the picture.
        vec3 stuff = mix(vStuff, vec3(0.62, 0.0, vStuff.z), leaf);
        vec3 tone = vTone.rgb * (0.66 + 0.38 * fine.z + 0.34 * patches) * mix(1.0, 0.55 + 0.85 * spray.g, leaf);
        // Damp and moss climb up from the ground.
        tone = mix(tone, tone * vec3(0.5, 0.54, 0.4), (1.0 - smoothstep(0.0, 0.55, vAt.y + 0.5 * (patches - 0.5))) * 0.7 * step(abs(vTone.a), 0.05));
        diffuseColor.rgb *= tone;`)
      .replace('#include <roughnessmap_fragment>', /* glsl */ `
        // The roughness map is made here: every stuff its own, rubbed bright in places and dull where dirt lies.
        float worn = texture2D(uGrain, cloth * 0.09 + 0.37).r;
        float roughnessFactor = clamp(stuff.x * (0.72 + 0.56 * worn) + 0.16 * (fine.z - 0.5) + 0.2 * smoothstep(0.55, 0.75, patches) * (1.0 - stuff.x), 0.05, 1.0);`)
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = stuff.y * (1.0 - 0.5 * smoothstep(0.6, 0.8, patches));')
      // Corners that see little of the sky get little of its light; the sun still reaches them.
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= stuff.z * stuff.z;\nreflectedLight.indirectSpecular *= stuff.z;\nreflectedLight.directDiffuse *= 0.55 + 0.45 * stuff.z;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = embossed(-vViewPosition, normal, fine.xy * 0.03);\nif (leaf > 0.5) normal = normalize(vNormal);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vTone.rgb * max(0.0, vTone.a);\nif (vTone.a < -0.25) totalEmissiveRadiance += scattered(normal, normalize(vViewPosition), diffuseColor.rgb, -vTone.a, leaf * (0.4 + 0.6 * spray.g));')
      .replace('#include <lights_pars_begin>', `#include <lights_pars_begin>\n${SCATTER_GLSL}`);
  };
  material.customProgramCacheKey = () => 'decor';
  return material;
}

/** The dark patch on the ground under a thing, where no light from the sky comes: soft, and nowhere quite black. */
export function groundShade(): { readonly geometry: BufferGeometry; readonly material: MeshBasicMaterial } {
  const material = new MeshBasicMaterial({ color: 0x0d0b08, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vFrom;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFrom = position.xz;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vFrom;').replace('#include <color_fragment>', 'float near_ = max(0.0, 1.0 - dot(vFrom, vFrom));\ndiffuseColor.a = 0.62 * near_ * near_;');
  };
  material.customProgramCacheKey = () => 'decor-shade';
  return { geometry: new CircleGeometry(1, 20).rotateX(-Math.PI / 2), material };
}
