import type { Mesh} from 'three';
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, Color, CylinderGeometry, DoubleSide, IcosahedronGeometry, InstancedMesh, Matrix4, MeshStandardMaterial, PlaneGeometry, Points, ShaderMaterial, Vector3,
  type DataTexture, type Object3D,
} from 'three';
import { Batter, place, sheet, SKIN, then, type Skin } from './KartBatter.ts';
import { chunks } from './KartChunks.ts';
import { SUN } from './KartOutside.ts';
import { HALF_WIDTH, KartTrack } from './KartTrack.ts';
import type { Roadside } from './Roadside.ts';

const CAP: Skin = [0.24, 0, 0];
const FLESH: Skin = [0.6, 0, 0];
const BARK: Skin = [0.86, 0, 0];
const MOSS = 0x4a6420;
/** Metres past the beginning of the wood: toadstools over the road, on which side, how high and how wide; the hollow trunk; the snails. */
const OVER = [[62, 1, 8.4, 9.2, 0], [146, -1, 7.6, 8.2, 1], [292, -1, 8.8, 9.6, 0], [368, 1, 7.8, 8.4, 2]] as const;
const TRUNK = { at: 214, long: 24, r: HALF_WIDTH + 2.3 } as const;
const SNAILS = [[112, -1, 1], [334, 1, 0.8]] as const;

/** Where the large things of the wood stand: x, z and how far trees keep away. */
export function glades(track: KartTrack): (readonly [number, number, number])[] {
  const spot = KartTrack.createSpot();
  const at = (s: number, lat: number, r: number): readonly [number, number, number] => {
    track.sample(track.wood[0] + s, spot);
    return [spot.x - spot.tz * lat, spot.z + spot.tx * lat, r];
  };
  return [
    ...OVER.map(([s, side, , r]) => at(s, side * (HALF_WIDTH + 2.4), r * 0.8)),
    ...SNAILS.map(([s, side]) => at(s, side * (HALF_WIDTH + 5.4), 6.5)),
    ...Array.from({ length: 5 }, (_, k) => at(TRUNK.at + k * 6, 0, TRUNK.r + 2.2)),
  ];
}

/** A colour for every corner of a shape, from where it lies. */
function tinted(g: BufferGeometry, colour: (x: number, y: number, z: number, out: Color) => Color): Float32Array {
  const at = g.attributes.position!;
  const rgb = new Float32Array(at.count * 3);
  const c = new Color();
  for (let v = 0; v < at.count; v++) colour(at.getX(v), at.getY(v), at.getZ(v), c).toArray(rgb, v * 3);
  return rgb;
}

/** `kind` 0 is red with white flakes, 1 a brown cep, 2 violet and 3 a yellow one that opens upwards. */
function toadstool(b: Batter, m: Matrix4, h: number, r: number, kind: number, lean = 0): void {
  const seed = b.random() * 40;
  const big = r > 3;
  const thick = h * (kind === 1 ? 0.2 : 0.105) + r * 0.03;
  const bend = (v: number): number => lean * v * v;
  const stem = sheet(big ? 20 : 9, big ? 14 : 6, (u, v, out) => {
    const a = u * Math.PI * 2;
    const foot = Math.exp(-v * 7) * (0.55 + 0.12 * Math.sin(a * 5 + seed));
    const q = thick * (1 - 0.32 * v + foot + (v > 0.93 ? (v - 0.93) * 5 : 0)) * (1 + 0.03 * Math.sin(a * 7 + seed + v * 3));
    return out.set(Math.cos(a) * q + bend(v), v * h * 0.97, -Math.sin(a) * q);
  });
  const white = new Color(0xe6dcc3);
  const earth = new Color(0x5a4227);
  const rgb = tinted(stem, (_x, y, _z, c) => c.copy(earth).lerp(white, Math.min(1, 0.15 + (y / h) * 2.6)));
  stem.applyMatrix4(m);
  b.coat(stem, rgb, FLESH);
  const top = then(m, new Matrix4().makeTranslation(lean, h, 0));
  const [mid, rim] = ([[0xb3170c, 0x8a0f08], [0x7a4418, 0xa36a30], [0x5a2f86, 0x8a5fb0], [0xe0951f, 0xd07a12]] as const)[kind]!.map((c) => new Color(c)) as [Color, Color];
  const dome = kind === 3 ? -0.22 : kind === 1 ? 0.52 : 0.46;
  const wave = (a: number): number => 1 + 0.03 * Math.sin(a * 5 + seed) + 0.02 * Math.sin(a * 9 + seed * 2);
  const n = big ? 44 : 16;
  const hat = sheet(n, big ? 12 : 6, (u, v, out) => {
    const a = u * Math.PI * 2;
    const t = v * Math.PI * 0.53;
    const q = Math.sin(t) * r * wave(a);
    return out.set(Math.cos(a) * q, Math.cos(t) * r * dome + (kind === 3 ? r * 0.2 * v : 0), -Math.sin(a) * q);
  });
  const skin = tinted(hat, (x, _y, z, c) => c.copy(mid).lerp(rim, Math.min(1, (Math.hypot(x, z) / r) ** 2)));
  hat.applyMatrix4(top);
  b.coat(hat, skin, kind === 3 ? FLESH : CAP);
  // Gills below, one light and one dark in turn; a cep has a sponge.
  const below = kind === 1 ? new Color(0xd9c072) : kind === 3 ? new Color(0xe8b04a) : new Color(0xf0e2c0);
  const folds = big ? 96 : 20;
  const gills = sheet(folds, 2, (u, v, out) => {
    const a = u * Math.PI * 2;
    const q = thick * 0.6 + (r * 0.985 * wave(a) - thick * 0.6) * v;
    return out.set(Math.cos(a) * q, Math.cos(Math.PI * 0.53) * r * dome + (kind === 3 ? r * 0.2 * v : r * 0.1 * Math.sin(v * Math.PI)) - 0.02, Math.sin(a) * q);
  });
  let rib_ = 0;
  const shade = tinted(gills, (x, _y, z, c) => c.copy(below).multiplyScalar((0.55 + 0.45 * Math.min(1, Math.hypot(x, z) / r)) * (kind !== 1 && (rib_++ % (folds + 1)) % 2 === 0 ? 0.5 : 1)));
  gills.applyMatrix4(top);
  b.coat(gills, shade, FLESH);
  if (kind !== 0) return;
  for (let k = 0; k < (big ? 46 : 12); k++) {
    const [t, a] = [Math.acos(1 - 0.98 * ((k + 0.5) / (big ? 46 : 12))), k * 2.4];
    const size = r * (0.045 + 0.05 * b.random()) * (big ? 1 : 1.5);
    const g = new IcosahedronGeometry(size, big ? 1 : 0).scale(1, 0.42, 1).rotateZ(-t).rotateY(a);
    b.add(g.translate(Math.cos(a) * Math.sin(t) * r, Math.cos(t) * r * dome, -Math.sin(a) * Math.sin(t) * r), 0xf2ead6, FLESH, top);
  }
  if (big) b.add(sheet(26, 4, (u, v, out) => {
    // The ring round the stem hangs in folds.
    const a = u * Math.PI * 2;
    const q = thick * (0.72 + 1.15 * v) * (1 + 0.07 * v * Math.sin(a * 8));
    return out.set(Math.cos(a) * q + bend(0.74), h * 0.74 - v * h * 0.075, -Math.sin(a) * q);
  }), 0xeee3c8, FLESH, m);
}

/** A snail as high as a house, on its way across. */
function snail(b: Batter, m: Matrix4, size: number): void {
  const at = then(m, new Matrix4().makeScale(size, size, size));
  // The shell is one pipe that turns inwards and grows thinner.
  const shell = sheet(150, 12, (u, v, out) => {
    const a = u * Math.PI * 2 * 3.4;
    const grow = Math.exp(-a * 0.118);
    const [ring, pipe] = [2.05 * grow, 1.02 * grow];
    const t = v * Math.PI * 2;
    const q = ring + Math.cos(t) * pipe * (1 + 0.03 * Math.sin(a * 22));
    return out.set(Math.cos(a) * q, Math.sin(a) * q, Math.sin(t) * pipe * 1.05 + (2.05 - ring) * 0.42);
  });
  const [pale, dark] = [new Color(0xd8a45c), new Color(0x5c2c10)];
  const n = 151;
  const rgb = new Float32Array(shell.attributes.position!.count * 3);
  const c = new Color();
  for (let v = 0; v < rgb.length / 3; v++) {
    const [i, j] = [v % n, Math.floor(v / n)];
    const band = Math.abs(((j / 12 + 0.12) % 1) - 0.4) < 0.1 ? 1 : 0;
    c.copy(pale).lerp(dark, Math.min(1, band * 0.85 + 0.28 * Math.max(0, Math.sin(i * 0.9)))).toArray(rgb, v * 3);
  }
  const lie = then(at, new Matrix4().makeTranslation(-0.5, 3.25, 0), new Matrix4().makeRotationZ(-0.5));
  shell.applyMatrix4(lie);
  b.coat(shell, rgb, [0.2, 0, 0]);
  // The foot: broad on the ground, with a neck that rises.
  const [skin, wet] = [0xa88a62, [0.18, 0, 0] as const];
  b.add(sheet(16, 34, (u, v, out) => {
    const a = u * Math.PI * 2;
    const along = -4.6 + 9.4 * v;
    const up = Math.max(0, (v - 0.72) / 0.28);
    const wide = 1.35 * Math.sin(Math.PI * Math.min(1, v * 1.02 + 0.02)) ** 0.55 * (1 - 0.42 * up) * (1 + 0.05 * Math.sin(v * 60 + Math.sin(a) * 2));
    const y = Math.sin(a) * wide * 0.62;
    return out.set(along, Math.max(0.03 + up * up * 2.5, 0.5 + up * up * 2.9 + y), Math.cos(a) * wide);
  }), skin, wet, at);
  b.ball(then(at, new Matrix4().makeTranslation(4.6, 3.35, 0)), 0.8, skin, wet);
  for (const side of [-1, 1]) {
    const horn = then(at, new Matrix4().makeTranslation(4.7, 3.7, side * 0.42), new Matrix4().makeRotationX(side * 0.34), new Matrix4().makeRotationZ(-0.3));
    b.rod(horn, 0.1, 1.9, skin, wet, 0.17);
    b.ball(then(horn, place(0, 2, 0)), 0.3, 0xf4efe2, [0.08, 0, 0]);
    b.ball(then(horn, place(0.17, 2.05, 0)), 0.17, 0x14100c, [0.05, 0, 0]);
    b.rod(then(at, new Matrix4().makeTranslation(5.15, 3.05, side * 0.35), new Matrix4().makeRotationZ(-1.5)), 0.06, 0.7, skin, wet, 0.1);
  }
}

/** A tree that fell long ago, as wide as the road, hollow from end to end. */
function hollow(b: Batter, track: KartTrack): void {
  const lie = new Matrix4();
  const from = track.wood[0] + TRUNK.at;
  const wall = (out_: boolean): BufferGeometry => sheet(52, 26, (u, v, out) => {
    const a = (out_ ? u : 1 - u) * Math.PI * 1.24 - Math.PI * 0.12;
    const [s, bark] = [v * TRUNK.long, b.noise];
    // Torn at the ends, ribbed all along.
    const torn = (v < 0.5 ? -1 : 1) * Math.max(0, 1 - Math.min(v, 1 - v) * 14) * (1.4 * bark.simplex2(a * 2.3, v < 0.5 ? 3 : 9) - 0.2);
    const rib = 0.17 * Math.abs(Math.sin(a * 13 + 1.6 * bark.simplex2(s * 0.09, a * 2)));
    const q = TRUNK.r + (out_ ? 0.72 + rib + 0.2 * bark.simplex2(s * 0.16, a * 1.7) : 0.06 * Math.sin(a * 21 + s * 0.4) + 0.1 * bark.simplex2(s * 0.2, a * 2 + 9));
    const { elements } = track.frame(from + s + torn, Math.cos(a) * q, Math.sin(a) * q * 0.98, lie);
    return out.set(elements[12], Math.max(elements[13], -0.3), elements[14]);
  });
  const spot = KartTrack.createSpot();
  const [brown, pale, moss] = [new Color(0x46301d), new Color(0x7a5a38), new Color(MOSS)];
  const outside = wall(true);
  b.coat(outside, tinted(outside, (x, y, z, c) => {
    track.sample(track.nearest(x, z), spot);
    const up = Math.max(0, (y - spot.y) / (TRUNK.r + 0.8));
    return c.copy(brown).lerp(pale, 0.5 + 0.5 * b.noise.simplex2(x * 1.3 + z, y * 0.4)).lerp(moss, Math.min(0.95, Math.max(0, (up - 0.52 + 0.3 * b.noise.simplex2(x * 0.5, z * 0.5)) * 3)));
  }), BARK);
  const inside = wall(false);
  b.coat(inside, tinted(inside, (x, y, z, c) => c.copy(pale).lerp(brown, 0.45 + 0.45 * Math.sin(y * 7 + x * 0.6 + z * 0.4)).multiplyScalar(1.1)), BARK);
  // Little lanterns inside, and toadstools that grow on it.
  for (let k = 0; k < 7; k++) {
    const m = track.frame(from + 2.5 + k * 3.2, (k % 2 === 0 ? 1 : -1) * 2.3, TRUNK.r * 0.8, new Matrix4());
    b.rod(m, 0.015, 0.5, 0x1a140e, SKIN.iron);
    b.lamp(then(m, place(0, -0.12, 0)), 0.17);
  }
  for (let k = 0; k < 11; k++) {
    const a = 0.5 + 2.2 * b.random();
    const m = track.frame(from + 2 + b.random() * (TRUNK.long - 4), Math.cos(a) * (TRUNK.r + 0.7), Math.sin(a) * (TRUNK.r + 0.7), new Matrix4());
    toadstool(b, then(m, new Matrix4().makeRotationZ((a - Math.PI / 2) * 0.6)), 0.8 + b.random(), 0.45 + 0.5 * b.random(), k % 3 === 0 ? 2 : 0, 0.1);
  }
}

function boulder(b: Batter, m: Matrix4, r: number): void {
  const seed = b.random() * 90;
  const g = sheet(12, 8, (u, v, out) => {
    const [a, t] = [u * Math.PI * 2, v * Math.PI];
    out.set(Math.cos(a) * Math.sin(t), Math.cos(t), -Math.sin(a) * Math.sin(t));
    const q = r * (1 + 0.3 * b.noise.simplex2(out.x * 1.4 + seed, out.y * 1.4 + out.z * 1.7));
    return out.set(out.x * q * 1.25, out.y * q * 0.8 + r * 0.25, out.z * q);
  });
  const [rock, moss] = [new Color(0x6b6a64), new Color(MOSS)];
  const rgb = tinted(g, (x, y, z, c) => c.copy(rock).multiplyScalar(0.8 + 0.3 * b.noise.simplex2(x, z + y)).lerp(moss, Math.min(0.9, Math.max(0, (y / r - 0.35 + 0.35 * b.noise.simplex2(x * 1.3, z * 1.3)) * 2.2))));
  g.applyMatrix4(m);
  b.coat(g, rgb, BARK);
}

/** One fern: fronds that arch over, with leaves like a saw. */
function fern(): BufferGeometry {
  const at: number[] = [];
  const rgb: number[] = [];
  const [root, tip] = [new Color(0x24380f), new Color(0x7f9a35)];
  const c = new Color();
  for (let k = 0; k < 8; k++) {
    const a = k * 2.4;
    const [dx, dz] = [Math.cos(a), Math.sin(a)];
    const long = 0.85 + 0.3 * Math.sin(k * 5);
    const point = (t: number, side: number): void => {
      const w = side * 0.2 * Math.sin(Math.PI * Math.min(1, t * 0.95 + 0.08)) ** 0.8;
      at.push(dx * t * long - dz * w, 0.95 * Math.sin(t * 2.1) * long * 0.8 - Math.abs(w) * 0.35, dz * t * long + dx * w);
      c.copy(root).lerp(tip, t).toArray(rgb, rgb.length);
    };
    for (let i = 0; i < 5; i++) for (const side of [-1, 1]) {
      point(i / 5, 0);
      point((i + 0.75) / 5, side);
      point((i + 1) / 5, 0);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(at), 3));
  g.setAttribute('color', new BufferAttribute(new Float32Array(rgb), 3));
  // Lit from above, whichever way a leaf hangs.
  g.setAttribute('normal', new BufferAttribute(new Float32Array(at.map((v, i) => (i % 3 === 1 ? 0.9 : v * 0.4))), 3));
  return g;
}

/** Rays of the low sun between the trunks. */
function rays(track: KartTrack, time: { value: number }): Mesh {
  const g = new PlaneGeometry(1, 1);
  const at: Vector3[] = [];
  const spot = KartTrack.createSpot();
  for (let s = track.wood[0] + 12, k = 0; s < track.wood[1] - 6; s += 8.5, k++) {
    track.sample(s, spot);
    const lat = [-6.5, 2, 7, -2, 5, -8][k % 6]!;
    at.push(new Vector3(spot.x - spot.tz * lat, spot.y, spot.z + spot.tx * lat));
  }
  const mesh = new InstancedMesh(g, new ShaderMaterial({
    transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending,
    uniforms: { uTime: time, uSun: { value: SUN } },
    vertexShader: /* glsl */ `
      uniform vec3 uSun;
      varying vec2 vAt;
      varying float vFar, vOwn;
      void main() {
        vAt = uv;
        vec3 foot = instanceMatrix[3].xyz;
        vOwn = fract(foot.x * 0.37 + foot.z * 0.61);
        vec3 p = foot + uSun * uv.y * 17.0;
        vec3 aside = normalize(cross(uSun, cameraPosition - p));
        p += aside * position.x * (1.6 + 2.4 * vOwn);
        vFar = distance(cameraPosition, p);
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vAt;
      varying float vFar, vOwn;
      void main() {
        float across = 1.0 - abs(vAt.x * 2.0 - 1.0);
        float lines = 0.6 + 0.4 * sin(vAt.x * 13.0 + vOwn * 20.0 + uTime * 0.25);
        float a = across * across * lines * smoothstep(0.0, 0.16, vAt.y) * smoothstep(1.0, 0.55, vAt.y);
        a *= smoothstep(4.0, 11.0, vFar) * smoothstep(110.0, 50.0, vFar) * (0.75 + 0.25 * sin(uTime * 0.6 + vOwn * 30.0));
        gl_FragColor = vec4(vec3(1.0, 0.8, 0.48) * a * 0.3, 1.0);
        #include <colorspace_fragment>
      }`,
  }), at.length);
  at.forEach((p, i) => mesh.setMatrixAt(i, new Matrix4().setPosition(p)));
  mesh.frustumCulled = false;
  mesh.renderOrder = 6;
  mesh.name = 'Rays';
  return mesh;
}

function fireflies(b: Batter, track: KartTrack, time: { value: number }): Points {
  const n = 420;
  const at = new Float32Array(n * 3);
  const spot = KartTrack.createSpot();
  for (let i = 0; i < n; i++) {
    track.sample(track.wood[0] + b.random() * (track.wood[1] - track.wood[0]), spot);
    const lat = (b.random() < 0.5 ? -1 : 1) * (1.5 + 11 * b.random());
    at.set([spot.x - spot.tz * lat, spot.y + 0.5 + 3.4 * b.random() ** 1.5, spot.z + spot.tx * lat], i * 3);
  }
  const g = new BufferGeometry().setAttribute('position', new BufferAttribute(at, 3));
  const points = new Points(g, new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending,
    uniforms: { uTime: time },
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying float vOn;
      void main() {
        float own = fract(position.x * 7.13 + position.z * 3.77) * 6.283;
        vec3 p = position + 0.6 * vec3(sin(uTime * 0.7 + own * 3.0), 0.5 * sin(uTime * 1.1 + own), cos(uTime * 0.6 + own * 5.0));
        vOn = 0.35 + 0.65 * smoothstep(-0.2, 0.8, sin(uTime * 2.3 + own * 9.0));
        vec4 q = viewMatrix * vec4(p, 1.0);
        gl_PointSize = clamp(150.0 / -q.z, 2.0, 16.0);
        gl_Position = projectionMatrix * q;
      }`,
    fragmentShader: /* glsl */ `
      varying float vOn;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        gl_FragColor = vec4(vec3(1.0, 0.86, 0.36) * (exp(-d * d * 5.0) * 0.6 + smoothstep(0.34, 0.1, d) * 1.6) * vOn * step(d, 1.0), 1.0);
        #include <colorspace_fragment>
      }`,
  }));
  points.name = 'Fireflies';
  return points;
}

/** The wood behind the lake: toadstools as high as a house, a hollow trunk to drive through, snails, ferns and boulders. */
export function buildForest(side: Roadside, grain: DataTexture, time: { value: number }): Object3D[] {
  const { track } = side;
  const b = new Batter();
  const spot = KartTrack.createSpot();
  const beside = (s: number, lat: number, turn = 0): Matrix4 => {
    track.sample(s, spot);
    return place(spot.x - spot.tz * lat, -0.1, spot.z + spot.tx * lat, Math.atan2(spot.tz * Math.sign(lat), -spot.tx * Math.sign(lat)) + turn);
  };
  const [from, to] = track.wood;
  const kept = glades(track);
  /** Nothing grows through the walls of the comic book. */
  const book = (x: number, z: number, r: number): boolean => {
    const { track } = side;
    for (let i = Math.round(track.comic[0] / track.spacing); i * track.spacing < track.comic[1]; i += 4) if (Math.hypot(track.px[i]! - x, track.pz[i]! - z) < 10.4 + r) return true;
    return false;
  };
  const free = (x: number, z: number, r: number): boolean => !side.road(x, z, HALF_WIDTH + 0.7 + r) && !book(x, z, r) && !kept.some(([a, c, q]) => Math.hypot(a - x, c - z) < q * 0.72 + r);
  for (const [s, hand, h, r, kind] of OVER) {
    const m = beside(from + s, hand * (HALF_WIDTH + 2.4));
    // Its foot stands at the side, its hat hangs over the road.
    toadstool(b, then(m, place(0, spot.y, 0, -Math.PI / 2)), h, r, kind, 1.9);
    for (let k = 0; k < 5; k++) toadstool(b, then(m, place((b.random() - 0.5) * 7, 0, -1.4 - 2.4 * b.random())), 1 + 1.8 * b.random(), 0.6 + 0.9 * b.random(), kind, 0.2);
  }
  hollow(b, track);
  for (const [s, hand, size] of SNAILS) snail(b, beside(from + s, hand * (HALF_WIDTH + 5.4), hand * 0.5), size);
  // Along the road: clumps of toadstools, mossy rocks and stumps with rings.
  const small: Vector3[] = [];
  let n = 0;
  for (const { m, x, z } of side.beside([from + 6, to - 4], 7.5, HALF_WIDTH + 2.5)) {
    const kind = n++ % 5;
    const put = then(m, place((b.random() - 0.5) * 3, -0.1, -1.6 * b.random(), (b.random() - 0.5) * 2));
    if (!free(x, z, 1)) continue;
    if (kind === 0 || kind === 3) {
      const look = Math.floor(b.random() * 4);
      for (let k = 0; k < 3; k++) toadstool(b, then(put, place((k - 1) * 1.3, 0, -0.9 * b.random())), 1 + (k === 1 ? 2.4 : 1.1) * (0.5 + b.random()), 0.7 + (k === 1 ? 1 : 0.4) * (0.4 + b.random()), look, 0.3 * (k - 1));
    } else if (kind === 1) boulder(b, put, 0.9 + 0.8 * b.random());
    else if (kind === 2) {
      const r = 0.7 + 0.5 * b.random();
      b.add(new CylinderGeometry(r, r * 1.3, 1, 12), 0x4a3422, BARK, then(put, place(0, 0.45, 0)));
      for (const [q, c] of [[0.96, 0xc09a62], [0.66, 0x9a7442], [0.36, 0xc9a56c]] as const) b.add(new CylinderGeometry(r * q, r * q, 0.02, 14), c, BARK, then(put, place(0, 0.96 + (1 - q) * 0.02, 0)));
      toadstool(b, then(put, place(r * 0.9, 0.2, 0.4)), 0.9, 0.5, 0, 0.1);
    }
  }
  // And larger ones further back, that show between the trunks.
  for (const { m, x, z } of side.beside([from + 14, to - 10], 26, HALF_WIDTH + 12)) if (free(x, z, 4)) toadstool(b, then(m, place(0, 0, 0, b.random() * 6)), 5 + 3 * b.random(), 3.4 + 2.2 * b.random(), Math.floor(b.random() * 4), 0.6);
  // In driving order, so that a group of them lies together.
  for (let d = 0; d < 760; d++) {
    track.sample(from + (d / 760) * (to - from), spot);
    const lat = (b.random() < 0.5 ? -1 : 1) * (HALF_WIDTH + 1.3 + 9 * b.random() ** 1.6);
    const [x, z] = [spot.x - spot.tz * lat, spot.z + spot.tx * lat];
    if (!side.road(x, z, HALF_WIDTH + 1.1)) small.push(new Vector3(x, 0.7 + 0.9 * b.random(), z));
  }
  const leaf = fern();
  const green = new MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: DoubleSide });
  const ferns: Object3D[] = [];
  for (let k = 0; k < 6; k++) {
    const list = small.slice(Math.floor((k * small.length) / 6), Math.floor(((k + 1) * small.length) / 6));
    const mesh = new InstancedMesh(leaf, green, list.length);
    list.forEach((p, i) => mesh.setMatrixAt(i, new Matrix4().makeRotationY(i * 1.9).scale(new Vector3(p.y * 1.25, p.y, p.y * 1.25)).setPosition(p.x, -0.08, p.z)));
    mesh.name = 'Ferns';
    ferns.push(mesh);
  }
  return [...b.build(grain, time).filter((o) => o.geometry.attributes.position!.count > 0).flatMap((o) => chunks(o, 55)), ...ferns, rays(track, time), fireflies(b, track, time)];
}

/** For the needles on the ground: where the wood grows. */
export const WOOD_GLSL = /* glsl */ `
  float wooded(vec2 p) { return smoothstep(-58.0, -40.0, p.x) * smoothstep(262.0, 246.0, p.x) * smoothstep(196.0, 206.0, p.y) + smoothstep(222.0, 230.0, p.x) * smoothstep(262.0, 250.0, p.x) * smoothstep(128.0, 140.0, p.y) * (1.0 - smoothstep(196.0, 206.0, p.y)); }`;

