import type { DataTexture } from 'three';
import { BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, Group, InstancedMesh, MathUtils, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, TubeGeometry, Vector3 } from 'three';
import { Noise, WORLD_SEED } from '../core/Noise.ts';
import { chunks } from './KartChunks.ts';
import { crew, kitMaterial, LIT, MineKit, MineLight } from './KartMineLight.ts';
import { furnish, type Site } from './KartMineSite.ts';
import { KartMineTrain } from './KartMineTrain.ts';
import { HALF_WIDTH, KartTrack, MINE } from './KartTrack.ts';
import { BUMP_GLSL, sweep, type Section } from './Sweep.ts';

/** The cave is a net of one metre; where there is a floor, a roof or neither follows from the road. */
const FIELD = { x0: -88, x1: 146, z0: -32, z1: 56 } as const;
/** Metres beside the road that stay flat, and how steep the walls are behind it. */
const FLAT = 8.4;
const STEEP = 2.3;
/** The tubes run along x at these places; there they cut through the rock of the cave. */
const SHAFT_Z = 32;
const CLIMB_Z = -15.5;
const TUBE = HALF_WIDTH + 0.75;
const TUBE_TOP = 5.2;

/** The hall of rock with the machines, the gallery of steel arches and the one of timber: metres along the track. */
export const GROTTO = [366, 452] as const;
export const ARCHES = [468, 546] as const;
export const TIMBER = [624, 690] as const;
/** Inside of a gallery: half its width, where the curve begins and how high it is above that. */
const GALLERY = { wide: 7.1, foot: 0.3, high: 5.7 } as const;
/** Open floor away from the road: x, y, z. The machines stand there. */
const ROOMS = [[111, MINE, 13], [104, MINE, 14], [117, MINE, 10], [115, MINE, 18], [106, MINE, 9]] as const;

/** Everything below the floor of the hall: the shaft, the coal mine, and the climb back to the light. */
export class KartMine {
  readonly group = new Group();
  private readonly track: KartTrack;
  private readonly noise = new Noise(WORLD_SEED + 81);
  readonly light = new MineLight();
  readonly train: KartMineTrain;
  private readonly posts: Site['posts'] = { dig: [], wave: [] };

  constructor(track: KartTrack, grain: DataTexture) {
    this.track = track;
    const kit = new MineKit();
    furnish({ track, kit, light: this.light, noise: this.noise, posts: this.posts, free: (x, z, y, reach) => this.free(x, z, y, reach), inside: (step) => this.inside(step) });
    this.banks(kit);
    const site = new Mesh(kit.build(this.light), kitMaterial(grain));
    site.name = 'MineSite';
    const rock = KartMine.rock(grain);
    this.group.add(this.cave(rock), ...this.tubes(rock), this.gallery(ARCHES, KartMine.lining(grain, 'blocks')), this.gallery(TIMBER, KartMine.lining(grain, 'planks')), this.rings(), ...chunks(site, 34), this.light.glare());
    this.still();
    this.train = new KartMineTrain(track, this.light, grain);
    this.group.add(this.train.group);
  }

  /** The miners arrive later: they are a file of their own. */
  man(model: Group, time: { value: number }): void {
    for (const [name, places, sway] of [['Dig', this.posts.dig, 0.13], ['Wave', this.posts.wave, 0.045]] as const) {
      const figure = model.getObjectByName(name);
      if (figure instanceof Mesh) this.group.add(crew(figure, places, this.light, time, sway));
    }
    this.still();
  }

  /** Leaves out what cannot be seen from `s`: once in the tube up to the hall there is only the tube. */
  show(s: number): void {
    const { track, group } = this;
    group.visible = track.within([track.shaft[0] - 45, track.climb[1]], s);
    const tube = s > track.climb[0] + 34 || s < track.shaft[0] - 4;
    for (const o of group.children) if (o !== this.train.group) o.visible = !tube || o.name === 'Shaft' || o.name === 'ShaftRings';
  }

  private still(): void {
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

  /** Is there no road within `reach` metres of a spot at height `y`? */
  private free(x: number, z: number, y: number, reach: number): boolean {
    const { track } = this;
    for (const i of this.inside(2)) if ((track.px[i]! - x) ** 2 + (track.pz[i]! - z) ** 2 < reach * reach && Math.abs(track.py[i]! - y) < 6) return false;
    return true;
  }

  /** Broken rock: pale and full of edges in the grotto, with layers of coal everywhere else. */
  private static rock(grain: DataTexture): MeshStandardMaterial {
    const material = new MeshStandardMaterial({ color: 0x6c6b69, roughness: 0.85, side: 2 });
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uGrain = { value: grain };
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>\nattribute vec2 aCut;\nvarying vec2 vCut;\nvarying vec3 vRock, vUp;\n${LIT.vertexHead}`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>\nvCut = aCut;\nvRock = position;\nvUp = normal;\n${LIT.vertex}`);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>\nuniform sampler2D uGrain;\nvarying vec2 vCut;\nvarying vec3 vRock, vUp;\n${LIT.head}\n${BUMP_GLSL}`)
        .replace('#include <map_fragment>', /* glsl */ `
          // The mouths of the shaft and the climb.
          if (abs(vCut.x) < ${(TUBE + 0.05).toFixed(2)} && vRock.y > vCut.y - 0.6 && vRock.y < vCut.y + ${(TUBE_TOP + 0.1).toFixed(2)}) discard;
          float flat_ = smoothstep(0.45, 0.8, abs(normalize(vUp).y));
          vec2 wall = vec2(vRock.x + vRock.z * 0.8, vRock.y * 1.5);
          vec3 stone = mix(relief(uGrain, wall * 0.085), relief(uGrain, vRock.xz * 0.085), flat_);
          vec3 chips = mix(relief(uGrain, wall * 0.41), relief(uGrain, vRock.xz * 0.41), flat_);
          float pale = smoothstep(86.0, 98.0, vRock.x);
          // Cracks run through it, dark and thin.
          float crack = smoothstep(0.035, 0.0, abs(texture2D(uGrain, wall * 0.047 + 0.2 * stone.z).r - 0.5)) * (1.0 - flat_);
          float layer = vRock.y * 0.55 + stone.z * 2.4 + 0.25 * sin(vRock.x * 0.11) + 0.3 * sin(vRock.z * 0.13);
          float seam = smoothstep(0.52, 0.6, fract(layer)) * (1.0 - smoothstep(0.86, 0.92, fract(layer))) * (1.0 - 0.75 * flat_) * (1.0 - pale);
          vec3 tone = diffuseColor.rgb * (0.3 + 0.75 * stone.z + 0.6 * chips.z) * mix(vec3(1.0, 0.94, 0.86), vec3(0.86, 0.9, 1.0), stone.z) * mix(1.0, 1.45, pale) * (1.0 - 0.6 * crack);
          // Trodden dust on the floor.
          tone *= mix(vec3(1.0), vec3(0.72, 0.62, 0.52), flat_ * step(0.0, vUp.y));
          diffuseColor.rgb = mix(tone, vec3(0.012, 0.013, 0.016), seam);`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(0.74 + 0.2 * chips.z, 0.3 + 0.3 * chips.z, seam);')
        .replace('#include <normal_fragment_maps>', /* glsl */ `#include <normal_fragment_maps>
          // Half of the light sees flat, broken faces.
          vec3 broken = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition)));
          broken *= sign(dot(broken, normal) + 1e-5);
          normal = normalize(mix(normal, broken, 0.55 * (1.0 - flat_)));
          normal = embossed(-vViewPosition, normal, stone.xy * 0.9 + chips.xy * 0.24);`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${LIT.fragment}`);
    };
    material.customProgramCacheKey = () => 'mine-rock';
    return material;
  }

  /** What lies between the ribs of a gallery: rows of pale blocks, or planks. `aLay` is metres along the arch and along the track. */
  private static lining(grain: DataTexture, kind: 'blocks' | 'planks'): MeshStandardMaterial {
    const material = new MeshStandardMaterial({ roughness: 0.9, side: 2 });
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uGrain = { value: grain };
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>\nattribute vec2 aLay;\nvarying vec2 vLay;\n${LIT.vertexHead}`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>\nvLay = aLay;\n${LIT.vertex}`);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>\nuniform sampler2D uGrain;\nvarying vec2 vLay;\nfloat dice(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }\n${LIT.head}\n${BUMP_GLSL}`)
        .replace('#include <map_fragment>', kind === 'blocks' ? /* glsl */ `
          // Blocks behind the arches, every one set by hand; here and there one is missing.
          vec2 q = vec2(vLay.x / 0.3, vLay.y / 0.75);
          vec2 id = floor(q);
          vec2 rim = min(fract(q), 1.0 - fract(q)) * vec2(0.3, 0.75);
          vec2 soft = fwidth(vLay) + 1e-4;
          float near_ = 1.0 - smoothstep(0.06, 0.24, max(soft.x, soft.y));
          float gap = mix(0.7, smoothstep(0.018, 0.034 + soft.x, rim.x + 0.012 * (dice(id) - 0.5)) * smoothstep(0.05, 0.075 + soft.y, rim.y), near_);
          float gone = step(0.94, dice(id + 5.0)) * near_;
          vec3 chips = relief(uGrain, vLay.yx * 0.9 + dice(id));
          vec3 cloud = relief(uGrain, vLay.yx * 0.11);
          float block = gap * (1.0 - gone);
          vec3 bump = chips * 0.05 + vec3(dFdx(block), dFdy(block), 0.0) * 0.03;
          vec3 tone = mix(vec3(0.3, 0.3, 0.29), vec3(0.56, 0.54, 0.5), dice(id + 2.0)) * (0.55 + 0.6 * chips.z) * (0.55 + 0.75 * cloud.z);
          diffuseColor.rgb = mix(vec3(0.012), tone, block);` : /* glsl */ `
          // Rough planks along the gallery, one board wide, sawn off at the ribs.
          float board = vLay.x / 0.34;
          float row = floor(board);
          float piece = floor(vLay.y / 2.0);
          float softX = fwidth(vLay.x) + 1e-4;
          float side_ = min(fract(board), 1.0 - fract(board)) * 0.34;
          float end_ = min(fract(vLay.y / 2.0), 1.0 - fract(vLay.y / 2.0)) * 2.0;
          float near_ = 1.0 - smoothstep(0.08, 0.3, softX);
          float block = mix(0.75, smoothstep(0.006, 0.024 + softX, side_), near_) * smoothstep(0.02, 0.05 + fwidth(vLay.y), end_);
          vec3 chips = relief(uGrain, vec2(vLay.y * 0.09 + dice(vec2(row, piece)), vLay.x * 1.7));
          vec3 cloud = relief(uGrain, vLay.yx * vec2(0.07, 0.2));
          float knot = smoothstep(0.03, 0.0, abs(texture2D(uGrain, vec2(vLay.y * 0.21, vLay.x * 0.8 + row)).r - 0.62));
          vec3 bump = chips * 0.08 + vec3(dFdx(block), dFdy(block), 0.0) * 0.045;
          vec3 tone = mix(vec3(0.36, 0.25, 0.13), vec3(0.6, 0.44, 0.24), dice(vec2(row, piece) + 3.0)) * (0.45 + 0.8 * chips.z) * (0.5 + 0.8 * cloud.z) * (1.0 - 0.45 * knot);
          diffuseColor.rgb = mix(vec3(0.012, 0.009, 0.006), tone, block);`)
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = embossed(-vViewPosition, normal, bump.xy);')
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n// From outside it is a bank of dark rock.\nif (gl_FrontFacing) diffuseColor.rgb = vec3(0.05, 0.048, 0.045) * (0.3 + chips.z);\n${LIT.fragment}`);
    };
    material.customProgramCacheKey = () => `mine-${kind}`;
    return material;
  }

  /** Light of the lamps on the road, for every point of a cross-section swept along the whole track, or all of it `beside` metres from the middle. */
  shine(way: BufferAttribute, beside?: number): Float32Array {
    const { track } = this;
    const out = new Float32Array(way.count * 3);
    for (let v = 0; v < way.count; v++) {
      const s = way.getY(v);
      const i = Math.round(s / track.spacing) % track.count;
      if (track.py[i]! > -3) continue;
      const lat = beside ?? way.getX(v);
      if (track.py[i]! > -24.2 && Math.abs(track.slope[i]!) > 0.3) {
        const much = KartMine.ringed(s);
        out.set([much, much * 0.7, much * 0.42], v * 3);
        continue;
      }
      const { sum, way: from } = this.light.at(track.px[i]! - track.tz[i]! * lat, track.py[i]!, track.pz[i]! + track.tx[i]! * lat, false);
      sum.multiplyScalar(0.12 + 0.62 * Math.max(0, from.y)).toArray(out, v * 3);
    }
    return out;
  }

  /** The light of the rings in the tubes, one every six metres. */
  private static ringed(s: number): number {
    const d = Math.abs(((s / 6) % 1) - 0.5) * 6;
    return 0.35 + 1.1 / (1 + (3 - d) ** 2 * 1.4);
  }

  /** Floor and roof of the cave: the ground lies at the road and climbs away from it, the roof comes down to meet it. */
  private cave(rock: MeshStandardMaterial): Mesh {
    const { track, noise } = this;
    const spots: (readonly [x: number, y: number, z: number, high: number])[] = [...this.inside(3)].map((i) => {
      const s = i * track.spacing;
      const big = MathUtils.smoothstep(s, GROTTO[0] - 6, GROTTO[0] + 8) * (1 - MathUtils.smoothstep(s, GROTTO[1] - 6, GROTTO[1] + 8));
      return [track.px[i]!, track.py[i]!, track.pz[i]!, 7.8 + 5 * big] as const;
    });
    const all = [...spots, ...ROOMS.map(([x, y, z]) => [x, y, z, 14] as const)];
    const nx = FIELD.x1 - FIELD.x0 + 1;
    const nz = FIELD.z1 - FIELD.z0 + 1;
    const n = nx * nz;
    const position = new Float32Array(n * 6);
    const cut = new Float32Array(n * 4);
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
    const shut = new Uint8Array(n);
    for (let k = 0; k < nz; k++) {
      for (let i = 0; i < nx; i++) {
        const x = FIELD.x0 + i;
        const z = FIELD.z0 + k;
        let floor = Infinity;
        let roof = -Infinity;
        let near = Infinity;
        for (const [px, py, pz, high] of all) {
          const d = Math.hypot(px - x, pz - z);
          near = Math.min(near, d);
          floor = Math.min(floor, py - 0.28 + Math.max(0, d - FLAT) * STEEP);
          roof = Math.max(roof, py + high - Math.max(0, d - 5.5) * 0.6);
        }
        const o = k * nx + i;
        const away = MathUtils.clamp((near - FLAT) * 0.5, 0, 1);
        // Ledges: rock breaks off in steps.
        const rough = noise.fbm2(x * 0.09, z * 0.09, 3) * 2.4 + (Math.abs(noise.simplex2(x * 0.23, z * 0.23)) - 0.4) * 2.2 + noise.simplex2(x * 0.51 + 9, z * 0.51) * 0.7;
        floor = Math.min(floor + rough * away, -9);
        const hung = (noise.fbm2(x * 0.13 + 40, z * 0.13, 3) - 0.2) * 2.4 + Math.abs(noise.simplex2(x * 0.19 + 70, z * 0.19)) * 1.8 + noise.simplex2(x * 0.47, z * 0.47 + 30) * 0.5;
        roof = Math.max(-40, roof + Math.max(hung, near < 6.5 ? -0.3 : -3));
        shut[o] = floor > roof + 1.5 ? 1 : 0;
        // The walls lean and bulge.
        const [dx, dz] = [noise.simplex2(x * 0.31 + 3, z * 0.31) * 0.45 * away, noise.simplex2(x * 0.31, z * 0.31 + 50) * 0.45 * away];
        position.set([x + dx, floor, z + dz], o * 3);
        position.set([x, roof, z], (n + o) * 3);
        // Beside which tube, and how high its road is.
        const shaft = z > 14 && x > 60 && x < 72;
        const climb = z < -4 && x > -20 && x < 0;
        const at = shaft ? SHAFT_Z : CLIMB_Z;
        const key = `${at}:${x}`;
        if ((shaft || climb) && !heights.has(key)) heights.set(key, KartMine.along(track, at, x) ?? road(at, x));
        cut.set(shaft || climb ? [z + dz - at, heights.get(key)!] : [99, 0], o * 2);
        cut.set(shaft || climb ? [z - at, heights.get(key)!] : [99, 0], (n + o) * 2);
      }
    }
    const index: number[] = [];
    for (let k = 0; k < nz - 1; k++) {
      for (let i = 0; i < nx - 1; i++) {
        const a = k * nx + i;
        if (shut[a]! && shut[a + 1]! && shut[a + nx]! && shut[a + nx + 1]!) continue;
        index.push(a, a + nx, a + 1, a + 1, a + nx, a + nx + 1);
        const b = a + n;
        index.push(b, b + 1, b + nx, b + 1, b + nx + 1, b + nx);
      }
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(position, 3));
    g.setAttribute('aCut', new BufferAttribute(cut, 2));
    g.setIndex(index);
    g.computeVertexNormals();
    // Walls and roof do not see the lamps in the galleries; the floor runs on into them.
    const flat = new Set<number>();
    for (const [from, to] of [ARCHES, TIMBER]) for (let i = this.index(from); i <= this.index(to); i++) {
      for (let lat = -7; lat <= 7; lat++) flat.add(Math.round(track.pz[i]! + track.tx[i]! * lat - FIELD.z0) * nx + Math.round(track.px[i]! - track.tz[i]! * lat - FIELD.x0));
    }
    const mesh = new Mesh(this.light.bake(g, (v) => !flat.has(v)), rock);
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
      const glow = new Float32Array(count * 3);
      for (let v = 0; v < count; v++) {
        // Uneven walls, but nothing that comes into the road.
        const bulge = this.noise.fbm3(position!.getX(v) * 0.35, position!.getY(v) * 0.35, position!.getZ(v) * 0.35, 2) * 0.5;
        const side = Math.sign(position!.getZ(v) - (position!.getZ(v) > 10 ? SHAFT_Z : CLIMB_Z));
        position!.setZ(v, position!.getZ(v) + side * Math.max(0, bulge));
        const much = KartMine.ringed(g.attributes.aWay!.getY(v)) * 1.6;
        glow.set([much, much * 0.7, much * 0.42], v * 3);
      }
      g.setAttribute('aGlow', new BufferAttribute(glow, 3));
      g.setAttribute('aFrom', new BufferAttribute(new Float32Array(count * 3), 3));
      g.setAttribute('aCut', new BufferAttribute(new Float32Array(count * 2).fill(99), 2));
      g.computeVertexNormals();
      const mesh = new Mesh(g, rock);
      mesh.receiveShadow = true;
      mesh.name = 'Shaft';
      return mesh;
    });
  }

  /** A point on the inside of a gallery; `t` runs from the foot on the left, 0, over the top to the foot on the right, 1. */
  static arch(t: number, inset = 0): [lat: number, up: number] {
    const a = Math.PI * (1.06 - 1.12 * t);
    return [(GALLERY.wide - inset) * Math.cos(a), GALLERY.foot + (GALLERY.high - inset) * Math.sin(a)];
  }

  /** The skin of a gallery, with a wall round either mouth. */
  private gallery([from, to]: readonly [number, number], skin: MeshStandardMaterial): Mesh {
    const across = 26;
    const section: Section = Array.from({ length: across + 1 }, (_, k) => KartMine.arch(k / across));
    const [a, b] = [this.index(from), this.index(to)];
    const g = sweep(this.track, section, a, b);
    const way = g.attributes.aWay!;
    const lay = new Float32Array(way.count * 2);
    for (let v = 0; v < way.count; v++) lay.set([((v % (across + 1)) / across) * 20.4, way.getY(v)], v * 2);
    g.setAttribute('aLay', new BufferAttribute(lay, 2));
    const mouths = [[a, 0], [b, 1]].map(([i]) => {
      const ring: Section = section.flatMap(([lat, up]) => [[lat, up], [lat * 1.75, up < 0.2 ? -0.6 : up * 1.75 + 0.4]] as const);
      const wall = new BufferGeometry();
      const flat = sweep(this.track, ring, i, i! + 1);
      wall.setAttribute('position', new BufferAttribute((flat.attributes.position!.array as Float32Array).slice(0, ring.length * 3), 3));
      wall.setAttribute('aLay', new BufferAttribute(new Float32Array(ring.flatMap(([lat, up]) => [up, lat])), 2));
      const index: number[] = [];
      for (let k = 0; k < ring.length - 2; k += 2) index.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
      wall.setIndex(index);
      wall.computeVertexNormals();
      return wall;
    });
    const whole = [g, ...mouths].map((part) => this.light.bake(part, part === g ? () => false : () => true));
    const merged = new BufferGeometry();
    for (const [name, size] of [['position', 3], ['normal', 3], ['aGlow', 3], ['aFrom', 3], ['aLay', 2]] as const) merged.setAttribute(name, new BufferAttribute(Float32Array.from(whole.flatMap((part) => [...(part.attributes[name]!.array as Float32Array)])), size));
    const index: number[] = [];
    let base = 0;
    for (const part of whole) {
      for (const v of part.index!.array) index.push(v + base);
      base += part.attributes.position!.count;
    }
    merged.setIndex(index);
    const mesh = new Mesh(merged, skin);
    mesh.name = 'Gallery';
    return mesh;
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

  /** Closed sides below the road where the ground lies lower. */
  private banks(kit: MineKit): void {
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
    g.computeVertexNormals();
    kit.add(g, 0x4a3524, [0.85, 0]);
  }
}
