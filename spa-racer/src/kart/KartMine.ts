import type { DataTexture } from 'three';
import { weather } from '../shaders/Weather.ts';
import {
  BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, ConeGeometry, Group, InstancedMesh, MathUtils, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, TubeGeometry, Vector3,
} from 'three';
import { Noise, WORLD_SEED } from '../core/Noise.ts';
import { SignKit } from '../track/SignKit.ts';
import { BRAND, createSignMaterial } from '../track/SponsorBoards.ts';
import { HALF_WIDTH, KartTrack, MINE } from './KartTrack.ts';
import { BUMP_GLSL, sweep, type Section } from './Sweep.ts';

const PAINT = { timber: 0x4a3524, beam: 0x5d4530, steel: 0x33373c, rust: 0x6d3a1f, coal: 0x0c0d0f, plate: 0x8a6a24 } as const;
const CELL = 2;
const FIELD = { x0: -86, x1: 144, z0: -30, z1: 54 } as const;
/** The tubes run along x at these places; there they cut through the rock of the cave. */
const SHAFT_Z = 32;
const CLIMB_Z = -15.5;
const TUBE = HALF_WIDTH + 0.75;
const TUBE_TOP = 5.2;
const LAMP = new Color(0xffb35c);

/** Everything below the floor of the hall: the shaft, the coal mine, and the climb back to the light. */
export class KartMine {
  readonly group = new Group();
  private readonly track: KartTrack;
  private readonly noise = new Noise(WORLD_SEED + 81);
  /** Lamps on the frames: x, y, z. */
  private readonly lamps: [number, number, number][] = [];

  constructor(track: KartTrack, grain: DataTexture) {
    this.track = track;
    const kit = new SignKit();
    this.frames(kit);
    this.carts(kit);
    this.banks(kit);
    const rock = KartMine.rock(grain);
    const site = new Mesh(kit.build(), weather(createSignMaterial(), { splash: 0.8, dirt: 0.7 }));
    site.receiveShadow = true;
    site.name = 'MineSite';
    this.group.add(this.cave(rock), ...this.tubes(rock), this.bulbs(), this.rings(), this.heaps(grain), site);
    this.group.traverse((o) => {
      o.updateMatrix();
      o.matrixAutoUpdate = false;
    });
  }

  private index(s: number): number {
    return Math.round(s / this.track.spacing) % this.track.count;
  }

  /** Samples of the track that lie in the cave itself. */
  private *inside(step: number): Generator<number> {
    const { track } = this;
    const [from, to] = [this.index(track.shaft[0]), this.index(track.climb[1])];
    for (let i = from; i < to; i += step) if (track.py[i]! < -20) yield i;
  }

  /** Rock and coal in layers, with relief; `aGlow` is the light of the lamps near by. */
  private static rock(grain: DataTexture): MeshStandardMaterial {
    const material = new MeshStandardMaterial({ color: 0x5a5a5c, roughness: 0.85, side: 2 });
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uGrain = { value: grain };
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float aGlow;\nattribute vec2 aCut;\nvarying float vGlow;\nvarying vec2 vCut;\nvarying vec3 vRock, vUp;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = aGlow;\nvCut = aCut;\nvRock = position;\nvUp = normal;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>\nuniform sampler2D uGrain;\nvarying float vGlow;\nvarying vec2 vCut;\nvarying vec3 vRock, vUp;\n${BUMP_GLSL}`)
        .replace('#include <map_fragment>', /* glsl */ `
          // The mouths of the shaft and the climb.
          if (abs(vCut.x) < ${(TUBE + 0.05).toFixed(2)} && vRock.y > vCut.y - 0.6 && vRock.y < vCut.y + ${(TUBE_TOP + 0.1).toFixed(2)}) discard;
          float flat_ = smoothstep(0.35, 0.75, abs(normalize(vUp).y));
          vec2 wall = vec2(vRock.x + vRock.z * 0.8, vRock.y * 1.7);
          vec3 stone = mix(relief(uGrain, wall * 0.085), relief(uGrain, vRock.xz * 0.085), flat_);
          vec3 chips = mix(relief(uGrain, wall * 0.41), relief(uGrain, vRock.xz * 0.41), flat_);
          // Layers of coal between the stone.
          float layer = vRock.y * 0.55 + stone.z * 2.4 + 0.25 * sin(vRock.x * 0.11) + 0.3 * sin(vRock.z * 0.13);
          float seam = smoothstep(0.52, 0.6, fract(layer)) * (1.0 - smoothstep(0.86, 0.92, fract(layer))) * (1.0 - 0.75 * flat_);
          vec3 tone = diffuseColor.rgb * (0.35 + 0.75 * stone.z + 0.5 * chips.z) * mix(vec3(1.0, 0.94, 0.86), vec3(0.86, 0.9, 1.0), stone.z);
          diffuseColor.rgb = mix(tone, vec3(0.012, 0.013, 0.016), seam);`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(0.82, 0.24 + 0.3 * chips.z, seam);')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = embossed(-vViewPosition, normal, stone.xy * 0.9 + chips.xy * 0.22);')
        .replace('#include <emissivemap_fragment>', /* glsl */ `#include <emissivemap_fragment>
          totalEmissiveRadiance += vGlow * vec3(1.0, 0.7, 0.42) * (diffuseColor.rgb * 1.9 + 0.02 * seam) * (0.55 + 0.45 * clamp(normal.y * 0.5 + 0.7, 0.0, 1.4));`);
    };
    return material;
  }

  /** Light of the lamps on the road, for every point of a cross-section swept along the whole track. */
  shine(way: BufferAttribute): Float32Array {
    const { track } = this;
    const out = new Float32Array(way.count);
    for (let v = 0; v < way.count; v++) {
      const s = way.getY(v);
      const i = Math.round(s / track.spacing) % track.count;
      if (track.py[i]! > -3) continue;
      const lat = way.getX(v);
      const d = Math.abs(((s / 6) % 1) - 0.5) * 6;
      out[v] = track.py[i]! > -24.2 && Math.abs(track.slope[i]!) > 0.3 ? 0.35 + 1.1 / (1 + (3 - d) ** 2 * 1.4) : 0.12 + this.glow(track.px[i]! - track.tz[i]! * lat, track.py[i]!, track.pz[i]! + track.tx[i]! * lat);
    }
    return out;
  }

  private glow(x: number, y: number, z: number): number {
    let sum = 0;
    for (const [a, b, c] of this.lamps) {
      const d = (a - x) ** 2 + (b - y) ** 2 + (c - z) ** 2;
      if (d < 260) sum += 1 / (1 + d * 0.11);
    }
    return Math.min(1.5, sum * 1.25);
  }

  /** Floor and roof of the cave: the ground lies at the road and climbs away from it, the roof comes down to meet it. */
  private cave(rock: MeshStandardMaterial): Mesh {
    const { track, noise } = this;
    const spots = [...this.inside(3)].map((i) => [track.px[i]!, track.py[i]!, track.pz[i]!] as const);
    const nx = (FIELD.x1 - FIELD.x0) / CELL + 1;
    const nz = (FIELD.z1 - FIELD.z0) / CELL + 1;
    const n = nx * nz;
    const position = new Float32Array(n * 6);
    const cut = new Float32Array(n * 4);
    const glow = new Float32Array(n * 2);
    const road = (z: number, x: number): number => {
      let best = Infinity;
      let y = 0;
      for (const [px, py, pz] of spots) {
        const d = Math.abs(px - x) + 100 * Math.min(1, Math.abs(pz - z) / 2);
        if (d < best) [best, y] = [d, py];
      }
      return y;
    };
    const heights = new Map<string, number>();
    for (let k = 0; k < nz; k++) {
      for (let i = 0; i < nx; i++) {
        const x = FIELD.x0 + i * CELL;
        const z = FIELD.z0 + k * CELL;
        let floor = Infinity;
        let roof = -Infinity;
        let near = Infinity;
        for (const [px, py, pz] of spots) {
          const d = Math.hypot(px - x, pz - z);
          near = Math.min(near, d);
          floor = Math.min(floor, py - 0.28 + Math.max(0, d - 7.4) * 1.5);
          roof = Math.max(roof, py + 7.6 - Math.max(0, d - 4.5) * 0.55);
        }
        const rough = noise.fbm2(x * 0.09, z * 0.09, 3);
        const away = MathUtils.clamp((near - 7.6) * 0.3, 0, 1);
        floor = Math.min(floor + rough * 2.2 * away, -9);
        roof = Math.max(-40, roof + (noise.fbm2(x * 0.13 + 40, z * 0.13, 3) - 0.2) * 2.4);
        const o = k * nx + i;
        position.set([x, floor, z], o * 3);
        position.set([x, roof, z], (n + o) * 3);
        glow[o] = this.glow(x, floor, z);
        glow[n + o] = this.glow(x, roof, z);
        // Beside which tube, and how high its road is.
        const shaft = z > 14 && x > 60 && x < 72;
        const climb = z < -4 && x > -20 && x < 0;
        const at = shaft ? SHAFT_Z : CLIMB_Z;
        const key = `${at}:${x}`;
        if ((shaft || climb) && !heights.has(key)) heights.set(key, KartMine.along(track, at, x) ?? road(at, x));
        const pair = shaft || climb ? [z - at, heights.get(key)!] : [99, 0];
        cut.set(pair, o * 2);
        cut.set(pair, (n + o) * 2);
      }
    }
    const index: number[] = [];
    for (let k = 0; k < nz - 1; k++) {
      for (let i = 0; i < nx - 1; i++) {
        const a = k * nx + i;
        const corners = [a, a + 1, a + nx, a + nx + 1];
        if (corners.every((c) => position[c * 3 + 1]! > position[(n + c) * 3 + 1]! + 0.5)) continue;
        index.push(a, a + nx, a + 1, a + 1, a + nx, a + nx + 1);
        const b = a + n;
        index.push(b, b + 1, b + nx, b + 1, b + nx + 1, b + nx);
      }
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(position, 3));
    g.setAttribute('aCut', new BufferAttribute(cut, 2));
    g.setAttribute('aGlow', new BufferAttribute(glow, 1));
    g.setIndex(index);
    g.computeVertexNormals();
    const mesh = new Mesh(g, rock);
    mesh.receiveShadow = true;
    mesh.name = 'Cave';
    return mesh;
  }

  /** Height of the straight road at `z` where it passes `x`. */
  private static along(track: KartTrack, z: number, x: number): number | null {
    for (let i = 0; i < track.count - 1; i++) {
      if (Math.abs(track.pz[i]! - z) < 1.2 && track.py[i]! < -1 && (track.px[i]! - x) * (track.px[i + 1]! - x) <= 0) return track.py[i]!;
    }
    return null;
  }

  /** The two steep tubes, from where their roof is under the floor of the hall. */
  private tubes(rock: MeshStandardMaterial): Mesh[] {
    const { track } = this;
    const section: Section = [[-TUBE, -0.6], [-TUBE, 1.4], [-TUBE - 0.15, 2.8], [-TUBE + 0.5, 4.3], [-2.2, TUBE_TOP - 0.1], [0, TUBE_TOP], [2.2, TUBE_TOP - 0.1], [TUBE - 0.5, 4.3], [TUBE + 0.15, 2.8], [TUBE, 1.4], [TUBE, -0.6]];
    const [mouth, bottom, foot, top] = [...track.shaft, ...track.climb].map((s) => this.index(s)) as [number, number, number, number];
    const range = (from: number, to: number): [number, number] => {
      const list: number[] = [];
      for (let i = from; i <= to; i++) if (track.py[i]! < -TUBE_TOP - 0.05 && track.py[i]! > -24.2) list.push(i);
      return [list[0]!, list[list.length - 1]!];
    };
    return [range(mouth, bottom), range(foot, top)].map(([from, to]) => {
      const g = sweep(track, section, from, to);
      const { position } = g.attributes;
      const count = position!.count;
      const glow = new Float32Array(count);
      const cut = new Float32Array(count * 2).fill(99);
      for (let v = 0; v < count; v++) {
        // Uneven walls, but nothing that comes into the road.
        const bulge = this.noise.fbm3(position!.getX(v) * 0.35, position!.getY(v) * 0.35, position!.getZ(v) * 0.35, 2) * 0.5;
        const side = Math.sign(position!.getZ(v) - (position!.getZ(v) > 10 ? SHAFT_Z : CLIMB_Z));
        position!.setZ(v, position!.getZ(v) + side * Math.max(0, bulge));
        const s = g.attributes.aWay!.getY(v);
        const d = Math.abs(((s / 6) % 1) - 0.5) * 6;
        glow[v] = 0.35 + 1.1 / (1 + (3 - d) ** 2 * 1.4);
      }
      g.setAttribute('aGlow', new BufferAttribute(glow, 1));
      g.setAttribute('aCut', new BufferAttribute(cut, 2));
      g.computeVertexNormals();
      const mesh = new Mesh(g, rock);
      mesh.receiveShadow = true;
      mesh.name = 'Shaft';
      return mesh;
    });
  }

  /** Arches of light, one every six metres, so the drop can be seen coming. */
  private rings(): InstancedMesh {
    const { track } = this;
    const spots: number[] = [];
    for (const [from, to] of [track.shaft, track.climb]) for (let s = Math.ceil(from / 6) * 6; s < to; s += 6) if (track.py[this.index(s)]! < -TUBE_TOP - 0.2 && track.py[this.index(s)]! > -25) spots.push(s);
    const [w, h] = [TUBE - 0.16, TUBE_TOP - 0.2];
    const path = [[-w, 0.6], [-w, 2.6], [-w + 0.55, 4.0], [-2, h - 0.1], [2, h - 0.1], [w - 0.55, 4.0], [w, 2.6], [w, 0.6]].map(([x, y]) => new Vector3(x, y, 0));
    const mesh = new InstancedMesh(new TubeGeometry(new CatmullRomCurve3(path, false, 'catmullrom', 0.2), 30, 0.05, 5), new MeshBasicMaterial({ fog: false }), spots.length);
    const m = new Matrix4();
    const colour = new Color();
    const spot = KartTrack.createSpot();
    spots.forEach((s, i) => {
      track.sample(s, spot);
      m.makeRotationY(Math.atan2(spot.tx, spot.tz)).setPosition(spot.x, spot.y, spot.z);
      mesh.setMatrixAt(i, m);
      // Red on the way down, from amber to daylight on the way up.
      mesh.setColorAt(i, spot.z > 0 ? colour.setRGB(2.4, 0.5, 0.12) : colour.setRGB(2.1, 1.3 + 0.06 * (spot.y + 25), 0.4 + 0.07 * (spot.y + 25)));
    });
    mesh.name = 'ShaftRings';
    return mesh;
  }

  private free(x: number, z: number, y: number, reach: number): boolean {
    const { track } = this;
    for (const i of this.inside(2)) if ((track.px[i]! - x) ** 2 + (track.pz[i]! - z) ** 2 < reach * reach && Math.abs(track.py[i]! - y) < 6) return false;
    return true;
  }

  /** Timber frames over the road with a lamp in the middle. */
  private frames(kit: SignKit): void {
    const { track } = this;
    const m = new Matrix4();
    const list = [...this.inside(1)];
    list.forEach((i, n) => {
      if (n % 24 !== 12) return;
      const [x, y, z, tx, tz] = [track.px[i]!, track.py[i]!, track.pz[i]!, track.tx[i]!, track.tz[i]!];
      const w = HALF_WIDTH + 0.95;
      if (![1, -1].every((side) => this.free(x - tz * side * w, z + tx * side * w, y, HALF_WIDTH + 0.6))) return;
      m.makeBasis(new Vector3(-tz, 0, tx), new Vector3(0, 1, 0), new Vector3(-tx, 0, -tz)).setPosition(x, y, z);
      const tilt = (this.noise.hash(i) - 0.5) * 0.05;
      for (const side of [1, -1]) {
        kit.box(m, [0.36, 6.4, 0.36], [side * w, 1.6, 0], PAINT.timber, side * 0.03 + tilt);
        kit.box(m, [0.22, 2.1, 0.22], [side * (w - 0.75), 3.95, 0], PAINT.beam, side * 0.78);
      }
      kit.box(m, [w * 2 + 1, 0.4, 0.42], [0, 4.85, 0], PAINT.beam, tilt);
      kit.box(m, [0.03, 0.4, 0.03], [0, 4.5, 0], PAINT.steel);
      this.lamps.push([x, y + 4.18, z]);
      if (n % 96 !== 12) return;
      m.multiply(new Matrix4().makeTranslation(0, 5.35, 0.24));
      kit.board(m, 2.8, 0.7, BRAND.brace);
    });
  }

  private bulbs(): InstancedMesh {
    const mesh = new InstancedMesh(new ConeGeometry(0.2, 0.32, 10), new MeshBasicMaterial({ color: LAMP.clone().multiplyScalar(4), fog: false }), this.lamps.length);
    const m = new Matrix4();
    this.lamps.forEach(([x, y, z], i) => mesh.setMatrixAt(i, m.makeTranslation(x, y, z)));
    mesh.name = 'MineLamps';
    return mesh;
  }

  /** Wagons with coal on a stretch of rail wherever there is room beside the road. */
  private carts(kit: SignKit): void {
    const { track } = this;
    const m = new Matrix4();
    let last = -200;
    for (const i of this.inside(6)) {
      if (i - last < 90 || track.py[i]! > MINE + 1.4) continue;
      for (const side of [1, -1]) {
        const out = side * (HALF_WIDTH + 2);
        const [x, z] = [track.px[i]! - track.tz[i]! * out, track.pz[i]! + track.tx[i]! * out];
        if (!this.free(x, z, track.py[i]!, HALF_WIDTH + 1.7)) continue;
        last = i;
        m.makeRotationY(Math.atan2(track.tx[i]!, track.tz[i]!)).setPosition(x, track.py[i]! - 0.1, z);
        for (const rail of [-0.45, 0.45]) kit.box(m, [0.07, 0.1, 9], [rail, 0.05, 0], PAINT.steel);
        for (let k = -4; k <= 4; k++) kit.box(m, [1.5, 0.06, 0.2], [0, 0, k], PAINT.timber);
        for (const at of [-1.6, 0.9]) {
          kit.box(m, [1.15, 0.72, 1.9], [0, 0.72, at], PAINT.rust);
          kit.box(m, [1.27, 0.08, 2.02], [0, 1.1, at], PAINT.steel);
          for (const a of [-0.42, 0.42]) for (const b of [-0.6, 0.6]) kit.box(m, [0.1, 0.34, 0.34], [a, 0.24, at + b], PAINT.steel);
          for (let k = 0; k < 7; k++) kit.box(m, [0.42, 0.36, 0.4], [(this.noise.hash(i + k * 3) - 0.5) * 0.7, 1.15 + 0.12 * this.noise.hash(i + k * 5), at + (k / 6 - 0.5) * 1.4], PAINT.coal, this.noise.hash(i + k) * 2);
        }
        break;
      }
    }
  }

  /** Closed sides below the road where the ground lies lower. */
  private banks(kit: SignKit): void {
    const { track } = this;
    const list: number[] = [];
    const wide = HALF_WIDTH + 0.29;
    for (const i of this.inside(1)) {
      const j = i + 1;
      for (const side of [1, -1]) {
        const p = (k: number, down: number): [number, number, number] => [track.px[k]! - track.tz[k]! * side * wide, track.py[k]! - down, track.pz[k]! + track.tx[k]! * side * wide];
        const [a, b, c, d] = side > 0 ? [p(i, 0), p(j, 0), p(j, 4), p(i, 4)] : [p(j, 0), p(i, 0), p(i, 4), p(j, 4)];
        for (const v of [a, b, c, a, c, d]) list.push(...v);
      }
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(list), 3));
    g.setAttribute('uv', new BufferAttribute(new Float32Array((list.length / 3) * 2), 2));
    g.computeVertexNormals();
    kit.shape(g, new Matrix4(), PAINT.timber);
  }

  /** Heaps of coal along the walls. */
  private heaps(grain: DataTexture): InstancedMesh {
    const { track, noise } = this;
    const shape = new ConeGeometry(1, 0.8, 11, 5);
    const at = shape.attributes.position!;
    for (let v = 0; v < at.count; v++) {
      const k = 1 + 0.35 * noise.value3(at.getX(v) * 3, at.getY(v) * 3, at.getZ(v) * 3);
      at.setXYZ(v, at.getX(v) * k, at.getY(v) * k + 0.32, at.getZ(v) * k);
    }
    shape.computeVertexNormals();
    const spots: [number, number, number, number][] = [];
    for (const i of this.inside(17)) {
      const side = noise.hash(i) < 0.5 ? 1 : -1;
      const out = side * (HALF_WIDTH + 2.3 + noise.hash(i + 1));
      const [x, z] = [track.px[i]! - track.tz[i]! * out, track.pz[i]! + track.tx[i]! * out];
      if (this.free(x, z, track.py[i]!, HALF_WIDTH + 2)) spots.push([x, track.py[i]! - 0.3, z, 1 + 0.9 * noise.hash(i + 2)]);
    }
    const material = new MeshStandardMaterial({ color: 0x141518, roughness: 0.45 });
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uGrain = { value: grain };
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLump;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLump = position;');
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\nuniform sampler2D uGrain;\nvarying vec3 vLump;\n${BUMP_GLSL}`)
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = embossed(-vViewPosition, normal, relief(uGrain, vLump.xz * 0.9 + vLump.y * 0.4).xy * 0.5);');
    };
    const mesh = new InstancedMesh(shape, material, spots.length);
    const m = new Matrix4();
    spots.forEach(([x, y, z, r], i) => mesh.setMatrixAt(i, m.makeRotationY(i * 2.4).scale(new Vector3(r, r, r)).setPosition(x, y, z)));
    mesh.name = 'CoalHeaps';
    return mesh;
  }
}
