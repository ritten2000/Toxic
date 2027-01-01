import { BufferAttribute, BufferGeometry, Color, DataTexture, LinearFilter, LinearMipmapLinearFilter, MeshDepthMaterial, RGBADepthPacking, Vector3 } from 'three';
import { Noise, WORLD_SEED } from '../core/Noise.ts';

const [WIDE, HIGH] = [512, 256];
let picture: DataTexture | null = null;

/** A twig with leaves (left) and a branch of a fir (right): red is where there is a leaf, green how light it is. */
export function leafPicture(): DataTexture {
  if (picture) return picture;
  const noise = new Noise(WORLD_SEED + 977);
  const data = new Uint8Array(WIDE * HIGH * 4);
  // Seven side twigs and the tip, each with small leaves to both sides: root, way, length, light.
  const leaves: { x: number; y: number; c: number; s: number; long: number; light: number }[] = [];
  const twigs = Array.from({ length: 8 }, (_, t) => {
    const way = t === 7 ? 0 : (t % 2 ? 1 : -1) * (0.85 + 0.35 * noise.hash(t * 7 + 40));
    const from = 0.08 + 0.085 * t;
    const long = t === 7 ? 0.28 : 0.4 * (1 - 0.35 * from) * (0.85 + 0.3 * noise.hash(t * 7 + 41));
    for (let k = 0; k < 8; k++) {
      const out = ((k + 1.6) / 9) * long;
      const lean = way + (k === 7 ? 0 : (k % 2 ? 1 : -1) * (0.7 + 0.5 * noise.hash(t * 31 + k * 3)));
      leaves.push({ x: 0.5 + Math.sin(way) * out, y: from + Math.cos(way) * out, c: Math.cos(lean), s: Math.sin(lean), long: 0.115 + 0.05 * noise.hash(t * 31 + k * 3 + 1), light: 0.5 + 0.5 * noise.hash(t * 31 + k * 3 + 2) });
    }
    return { y: from, c: Math.cos(way), s: Math.sin(way), long };
  });
  for (let row = 0; row < HIGH; row++) for (let col = 0; col < WIDE; col++) {
    const y = (row + 0.5) / HIGH;
    const fir = col >= WIDE / 2;
    const x = ((col % (WIDE / 2)) + 0.5) / (WIDE / 2);
    let [there, light] = [0, 0.5];
    if (fir) {
      const out = Math.abs(x - 0.5);
      // Side twigs that lean forward, shorter towards the tip, with needles along them.
      const from = (y - out * 0.75) * 12;
      const k = Math.round(from);
      const reach = k < 0 || k > 11 ? 0 : 0.47 * (1 - k / 12.5) ** 0.75 * (0.8 + 0.2 * noise.hash(k * 2 + (x > 0.5 ? 1 : 0) + 300));
      const needles = 0.23 + 0.15 * Math.sin(out * 210 + k * 2) + 0.08 * Math.sin(out * 97);
      if (out < reach && Math.abs(from - k) < needles * (1.15 - 0.75 * (out / reach))) [there, light] = [1, 0.45 + 0.5 * (out / reach) + 0.2 * (0.5 - Math.abs(from - k))];
      if (out < 0.016 * (1.2 - y) && y < 0.97) [there, light] = [1, 0.25];
    } else {
      if (Math.abs(x - 0.5) < 0.011 * (1.2 - y) && y < 0.72) [there, light] = [1, 0.2];
      for (const twig of twigs) {
        const a = (x - 0.5) * twig.s + (y - twig.y) * twig.c;
        if (a > 0 && a < twig.long && Math.abs((x - 0.5) * twig.c - (y - twig.y) * twig.s) < 0.006) [there, light] = [1, 0.22];
      }
      for (const leaf of leaves) {
        const [dx, dy] = [x - leaf.x, y - leaf.y];
        const a = (dx * leaf.s + dy * leaf.c) / leaf.long;
        const b = (dx * leaf.c - dy * leaf.s) / leaf.long;
        if (a <= 0.02 || a >= 1) continue;
        const half = 0.3 * Math.sin(Math.PI * a ** 0.8) * (1 + 0.07 * Math.sin(a * 60));
        if (Math.abs(b) > half) continue;
        there = 1;
        // The vein in the middle, and the two halves that do not catch the same light.
        light = leaf.light * (b > 0 ? 1 : 0.84) * (Math.abs(b) < 0.02 ? 0.72 : 1);
      }
    }
    data.set([there * 255, Math.min(255, light * 255), 0, 255], (row * WIDE + col) * 4);
  }
  picture = new DataTexture(data, WIDE, HIGH);
  picture.generateMipmaps = true;
  picture.minFilter = LinearMipmapLinearFilter;
  picture.magFilter = LinearFilter;
  picture.anisotropy = 2;
  picture.needsUpdate = true;
  return picture;
}

/** `holed` is true between the leaves. From afar the holes blur, so the limit falls along or the tree would go bald. */
export const LEAF_GLSL = /* glsl */ `
  bool holed(vec4 spray, vec2 at) {
    vec2 step_ = fwidth(at) * vec2(${WIDE}.0, ${HIGH}.0);
    return spray.r < clamp(0.48 - 0.075 * log2(max(1.0, max(step_.x, step_.y))), 0.16, 0.48);
  }`;

/** One twig as a flat card: root, tip, and how far it reaches to either side. */
export interface Twig {
  readonly root: Vector3;
  readonly tip: Vector3;
  readonly side: Vector3;
  /** How much sky it sees. */
  readonly open: number;
  readonly light: number;
}

/** The twigs of a crown: on a shell, pointing out and up, so that the inside stays open and the sky shows through. */
export function crown(r: number, tall: number, seed: number, many: number): Twig[] {
  const noise = new Noise(WORLD_SEED + 900 + seed);
  return Array.from({ length: many }, (_, i) => {
    const h = (n: number): number => noise.hash(i * 11 + n);
    // Evenly round a ball, then shaken.
    const up = 1 - (2 * (i + 0.5)) / many;
    const turn = i * 2.39996 + h(0);
    const flat = Math.sqrt(1 - up * up);
    const out = new Vector3(Math.cos(turn) * flat, up, Math.sin(turn) * flat);
    const deep = 0.3 + 0.38 * h(1);
    const root = out.clone().multiplyScalar(r * deep);
    const way = out.clone().add(new Vector3(h(2) - 0.5, 0.15 + 0.5 * h(3), h(4) - 0.5).multiplyScalar(1.1)).normalize();
    const long = r * (0.62 + 0.3 * h(5));
    const side = new Vector3(h(6) - 0.5, h(7) - 0.5, h(8) - 0.5).cross(way).normalize().multiplyScalar(long * 0.46);
    const tip = root.clone().addScaledVector(way, long);
    root.y *= tall;
    tip.y *= tall;
    return { root, tip, side, open: Math.min(1, 0.55 + 0.25 * deep + 0.28 * (up * 0.5 + 0.5)), light: 0.82 + 0.36 * h(9) };
  });
}

/** Cards as triangles, with their place in the picture in `uv` and the normal of the whole crown, so it is lit as one round mass. */
export function cards(twigs: readonly Twig[], colour: Color): { position: Float32Array; normal: Float32Array; tone: Float32Array; stuff: Float32Array } {
  const n = twigs.length * 6;
  const [position, normal, tone, stuff] = [new Float32Array(n * 3), new Float32Array(n * 3), new Float32Array(n * 4), new Float32Array(n * 3)];
  const [v, out] = [new Vector3(), new Vector3()];
  twigs.forEach(({ root, tip, side, open, light }, t) => {
    ([[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]] as const).forEach(([a, b], k) => {
      const i = t * 6 + k;
      v.copy(b ? tip : root).addScaledVector(side, a * 2 - 1);
      v.toArray(position, i * 3);
      out.copy(v).normalize().setY(out.y + 0.25).normalize().toArray(normal, i * 3);
      tone.set([colour.r * light, colour.g * light, colour.b * light, -1], i * 4);
      stuff.set([a * 0.5, b, open * (b ? 1 : 0.8)], i * 3);
    });
  });
  return { position, normal, tone, stuff };
}

/** What casts the shadow: with holes between the leaves, so specks of sun fall through. */
export function leafShadow(): MeshDepthMaterial {
  const material = new MeshDepthMaterial({ depthPacking: RGBADepthPacking, side: 2 });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uLeaf = { value: leafPicture() };
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aTone;\nattribute vec3 aStuff;\nvarying vec3 vLeaf;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLeaf = vec3(aStuff.xy, step(aTone.a, -0.75));');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uLeaf;\nvarying vec3 vLeaf;').replace('#include <map_fragment>', 'if (vLeaf.z > 0.5 && texture2D(uLeaf, vLeaf.xy).r < 0.35) discard;');
  };
  material.customProgramCacheKey = () => 'leaf-shadow';
  return material;
}

/** A fir of height 1: whorls of hanging branches round a trunk, darker inside. `uv` is the place in the leaf picture. */
export function fir(noise: Noise): BufferGeometry {
  const at: number[] = [];
  const normals: number[] = [];
  const uv: number[] = [];
  const rgb: number[] = [];
  const [low, high] = [new Color(0x0e170c), new Color(0x3c5629)];
  const [c, v, n] = [new Color(), new Vector3(), new Vector3()];
  const put = (x: number, y: number, z: number, u: number, w: number, light: number, lift: number): void => {
    at.push(x, y, z);
    n.set(x, 0, z).normalize().setY(lift).normalize();
    normals.push(n.x, n.y, n.z);
    uv.push(u, w);
    c.copy(low).lerp(high, light);
    rgb.push(c.r, c.g, c.b);
  };
  // The trunk; u below 0 means no holes.
  for (let k = 0; k < 6; k++) {
    const corner = (i: number, top: boolean): [number, number, number] => [Math.cos((i * Math.PI) / 3) * (top ? 0.003 : 0.02), top ? 0.95 : 0, Math.sin((i * Math.PI) / 3) * (top ? 0.003 : 0.02)];
    for (const [i, top] of [[k, false], [k, true], [k + 1, true], [k, false], [k + 1, true], [k + 1, false]] as const) {
      const [x, y, z] = corner(i, top);
      put(x, y, z, -1, 0, 0, 0.1);
      rgb.splice(-3, 3, 0.07, 0.042, 0.025);
    }
  }
  const TIERS = 11;
  for (let k = 0; k < TIERS; k++) {
    const t = k / TIERS;
    const arms = 6 - Math.floor(t * 3.2);
    for (let arm = 0; arm < arms; arm++) {
      const h = (i: number): number => noise.hash(k * 97 + arm * 13 + i);
      const turn = ((arm + 0.5 * (k % 2) + 0.35 * (h(0) - 0.5)) / arms) * Math.PI * 2;
      const long = (0.215 * (1 - t) ** 0.8 + 0.025) * (0.82 + 0.34 * h(1));
      const y = 0.25 + t * 0.71 + 0.02 * (h(2) - 0.5);
      const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
      // It rises a little or hangs, more so low down.
      const fall = long * (0.42 - 0.5 * t + 0.14 * h(3));
      const half = long * 0.5;
      const point = (a: number, b: number): void => {
        // The sides hang from the spine like a roof.
        v.set(cos * long * b - sin * half * a, y - fall * b * b - Math.abs(a) * half * 0.55, sin * long * b + cos * half * a);
        put(v.x, v.y, v.z, 0.75 + a * 0.25, b, 0.1 + 0.62 * b + 0.2 * t + 0.12 * h(4), 0.55);
      };
      for (const a of [-1, 1]) for (const [p, q] of [[0, 0], [a, 0], [a, 1], [0, 0], [a, 1], [0, 1]] as const) point(p, q);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(at), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(normals), 3));
  g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
  g.setAttribute('color', new BufferAttribute(new Float32Array(rgb), 3));
  return g;
}
