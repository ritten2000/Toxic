import type { BufferAttribute, DataTexture, Object3D } from 'three';
import { BoxGeometry, BufferGeometry, Float32BufferAttribute, Group, Matrix4, Mesh, MeshStandardMaterial, PlaneGeometry, SphereGeometry, Vector3 } from 'three';
import { Noise, WORLD_SEED } from '../core/Noise.ts';
import { SignKit } from '../track/SignKit.ts';
import { BRAND, createSignMaterial } from '../track/SponsorBoards.ts';
import { place, then } from './KartBatter.ts';
import { chunks } from './KartChunks.ts';
import { kitMaterial, LIT, MineKit, MineLight, STUFF } from './KartMineLight.ts';
import { bar, box } from './KartMineSite.ts';
import type { KartQuay } from './KartQuay.ts';
import { KartQuayside, TIDE } from './KartQuayside.ts';
import { HALF_WIDTH, HALL, KartTrack } from './KartTrack.ts';
import type { Roadside } from './Roadside.ts';
import { BUMP_GLSL } from './Sweep.ts';

/** Asphalt of the port, and the water beyond the quay: from and to x, from and to z. */
export const APRON = [[-70, 256, -124, -46], [64, 200, -46, -4]] as const;
export const BASIN = [[-400, 520, -420, -124], [256, 520, -124, -36]] as const;
const PAINT = { steel: 0x3a4048, dark: 0x1c2026, yellow: 0xd09a1c, red: 0xa8281c, blue: 0x1c4f86, white: 0xb9c0c6, lamp: 0xffffff, warm: 0xffc98a, warn: 0xff2a14, hull: 0x10243c, teal: 0x0e3a3c, boot: 0x6e1a14 } as const;
/** Height, width and the two lengths of a container. */
const TALL = 2.59;
const WIDE = 2.44;
const SHORT = 6.06;
const LONG = 12.19;
/** Paint without the rust that eats steel in the mine. */
const COAT = [0.45, 0.06] as const;
const STREET = [1, 0.56, 0.2] as const;

const inside = (areas: readonly (readonly [number, number, number, number])[], x: number, z: number, room = 0): boolean => areas.some(([a, b, c, d]) => x > a + room && x < b - room && z > c + room && z < d - room);
/** True in GLSL for a point `v` in one of the areas. */
export const areaGlsl = (areas: readonly (readonly [number, number, number, number])[], v: string): string => `(${areas.map(([a, b, c, d]) => `(${v}.x > ${a.toFixed(1)} && ${v}.x < ${b.toFixed(1)} && ${v}.y > ${c.toFixed(1)} && ${v}.y < ${d.toFixed(1)})`).join(' || ')})`;

/** Blocks of containers. A block is one box; its shader draws every container in it, so a ship with thousands costs next to nothing. */
class Stacks {
  private readonly at: number[] = [];
  private readonly nrm: number[] = [];
  private readonly cell: number[] = [];
  private readonly kind: number[] = [];
  /** Corners on the outside of the tunnel, which its lamps do not reach. */
  private readonly shut: boolean[] = [];

  /** `n` containers long, high and deep, standing on the origin of `m` with the long side along X. */
  add(m: Matrix4, n: readonly [number, number, number], long: number, seed: number, shut = true): void {
    const size = [n[0] * long, n[1] * TALL, n[2] * WIDE] as const;
    const g = new BoxGeometry(...size, Math.ceil(size[0] / 5), Math.ceil(size[1] / 4), Math.ceil(size[2] / 5)).toNonIndexed().translate(0, size[1] / 2, 0);
    const { position, normal } = g.attributes as unknown as { position: BufferAttribute; normal: BufferAttribute };
    const p = new Vector3();
    for (let v = 0; v < position.count; v += 3) {
      // Nobody sees the underside of what stands on the ground.
      if (normal.getY(v) < -0.5 && shut) continue;
      for (let k = v; k < v + 3; k++) {
        p.fromBufferAttribute(position, k);
        const way = [normal.getX(k), normal.getY(k), normal.getZ(k)] as const;
        this.cell.push(p.x + size[0] / 2 - way[0] * 0.02, p.y - way[1] * 0.02, p.z + size[2] / 2 - way[2] * 0.02);
        this.kind.push(Math.abs(way[0]) > 0.5 ? 1 : Math.abs(way[1]) > 0.5 ? 2 : 0, long, seed);
        p.applyMatrix4(m).toArray(this.at, this.at.length);
        p.set(...way).transformDirection(m).toArray(this.nrm, this.nrm.length);
        this.shut.push(shut);
      }
    }
  }

  build(light: MineLight): BufferGeometry {
    const g = new BufferGeometry();
    for (const [name, list] of [['position', this.at], ['normal', this.nrm], ['aCell', this.cell], ['aKind', this.kind]] as const) g.setAttribute(name, new Float32BufferAttribute(list, 3));
    return light.bake(g, (v) => this.shut[v]!);
  }
}

/** Painted steel in folds, doors with their bars at the ends, and dark gaps between one and the next. */
function stackMaterial(grain: DataTexture, night: { value: number }): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ roughness: 0.55, metalness: 0.2 });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uGrain: { value: grain }, uNight: night });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nuniform float uNight;\nattribute vec3 aCell, aKind;\nvarying vec3 vCell;\nflat varying vec3 vKind;\n${LIT.vertexHead}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvCell = aCell;\nvKind = aKind;\n${LIT.vertex}\nvGlow *= uNight;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform sampler2D uGrain;\nvarying vec3 vCell;\nflat varying vec3 vKind;\nfloat dice(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }\n${LIT.head}\n${BUMP_GLSL}`)
      .replace('#include <map_fragment>', /* glsl */ `
        vec3 size = vec3(vKind.y, ${TALL.toFixed(2)}, ${WIDE.toFixed(2)});
        vec3 q = vCell / size;
        vec3 id = floor(q);
        vec3 part = (q - id) * size;
        float h = dice(vec2(id.x * 7.0 + id.z * 31.0 + vKind.z, id.y * 17.0 + vKind.z * 0.37));
        float h2 = dice(vec2(h * 91.0, id.y + 3.0));
        const vec3 PAINTS[10] = vec3[10](vec3(0.27, 0.045, 0.03), vec3(0.03, 0.1, 0.24), vec3(0.4, 0.12, 0.03), vec3(0.09, 0.115, 0.14), vec3(0.45, 0.45, 0.41), vec3(0.03, 0.17, 0.15), vec3(0.27, 0.2, 0.11), vec3(0.02, 0.26, 0.42), vec3(0.42, 0.29, 0.03), vec3(0.2, 0.03, 0.06));
        vec3 paint_ = PAINTS[int(floor(h * 9.99))];
        // Along and up on this face, and how large the face is.
        vec2 on = vKind.x < 0.5 ? part.xy : vKind.x < 1.5 ? part.zy : part.xz;
        vec2 face_ = vKind.x < 0.5 ? size.xy : vKind.x < 1.5 ? size.zy : size.xz;
        vec2 rim = min(on, face_ - on);
        float edge = min(rim.x, rim.y);
        float soft_ = max(fwidth(on.x), fwidth(on.y)) + 1e-4;
        float near_ = 1.0 - smoothstep(0.05, 0.16, soft_);
        float gap = smoothstep(0.02, 0.05 + soft_, edge);
        float sheet = smoothstep(0.1, 0.12 + soft_, edge);
        float fold = abs(fract(on.x / 0.28) - 0.5) * 2.0;
        float ridge = vKind.x > 0.5 && vKind.x < 1.5 ? 0.0 : smoothstep(0.25, 0.5, fold) * sheet;
        // The doors: a seam in the middle and four bars.
        float ends = vKind.x > 0.5 && vKind.x < 1.5 ? 1.0 : 0.0;
        float bars = ends * sheet * (1.0 - smoothstep(0.018, 0.022 + soft_, min(abs(abs(on.x - face_.x * 0.5) - 0.28), abs(abs(on.x - face_.x * 0.5) - 0.78))));
        float seam = ends * (1.0 - smoothstep(0.012, 0.015 + soft_, abs(on.x - face_.x * 0.5)));
        vec3 pits = relief(uGrain, (on + h * 40.0) * 0.31);
        float rust = smoothstep(0.55, 0.72, texture2D(uGrain, (on + h * 9.0) * vec2(0.23, 0.07)).r + 0.16 * (1.0 - sheet));
        // Some carry a wide band, or a pale panel with a number on it.
        float band = step(0.72, h2) * step(abs(on.y - 1.75), 0.24) * (1.0 - ends);
        vec2 digit = (on - vec2(face_.x - 2.0, 2.0)) / vec2(0.17, 0.28);
        const int BARS[10] = int[10](119, 36, 93, 109, 46, 107, 123, 37, 127, 111);
        int code_ = BARS[int(dice(vec2(floor(digit.x), h * 77.0)) * 9.99)];
        vec2 glyph = vec2(fract(digit.x) / 0.72, digit.y);
        int bar_ = glyph.y > 0.84 ? 1 : glyph.y < 0.16 ? 64 : abs(glyph.y - 0.5) < 0.08 ? 8 : glyph.x < 0.24 ? (glyph.y > 0.5 ? 2 : 16) : glyph.x > 0.76 ? (glyph.y > 0.5 ? 4 : 32) : 0;
        float figures = (1.0 - ends) * step(vKind.x, 0.5) * near_ * step(0.0, digit.x) * step(digit.x, 9.0) * step(0.0, digit.y) * step(digit.y, 1.0) * step(glyph.x, 1.0) * ((code_ & bar_) != 0 ? 1.0 : 0.0) * step(0.5, abs(floor(digit.x) - 4.0));
        paint_ = mix(paint_, vec3(0.62), 0.85 * max(band, figures));
        paint_ *= (0.72 + 0.5 * pits.z) * (vKind.x > 1.5 ? 0.7 : 1.0);
        paint_ = mix(paint_, vec3(0.12, 0.05, 0.025), rust * 0.65);
        paint_ *= mix(0.82, 1.0, sheet) * mix(0.84, 1.0 - 0.34 * ridge * (1.0 - fold * 0.4), near_);
        diffuseColor.rgb = mix(vec3(0.006), mix(paint_, vec3(0.36), bars * 0.8), gap * (1.0 - 0.85 * seam));`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(0.42 + 0.25 * pits.z, 0.95, rust * 0.8);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = embossed(-vViewPosition, normal, vec2(dFdx(ridge + bars), dFdy(ridge + bars)) * 0.028 * near_ + pits.xy * 0.01);')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${LIT.fragment}`);
  };
  material.customProgramCacheKey = () => 'stacks';
  return material;
}

/** Wet asphalt with lines, puddles and the rails of the cranes. */
function apronMaterial(grain: DataTexture, night: { value: number }, canal: string): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ roughness: 0.6 });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uGrain: { value: grain }, uNight: night });
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\nuniform float uNight;\nvarying vec2 vYard;\n${LIT.vertexHead}`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvYard = position.xz;\n${LIT.vertex}\nvGlow *= uNight;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform sampler2D uGrain;\nvarying vec2 vYard;\n${LIT.head}\n${BUMP_GLSL}`)
      .replace('#include <map_fragment>', /* glsl */ `
        if (abs(vYard.x) < ${HALL.x.toFixed(1)} && abs(vYard.y) < ${HALL.z.toFixed(1)}) discard;
        if (${canal}) discard;
        vec3 stones = relief(uGrain, vYard * 0.47);
        float cloud = texture2D(uGrain, vYard * 0.021).r;
        float patch_ = texture2D(uGrain, vYard * 0.0063 + 0.3).r;
        float wet = smoothstep(0.5, 0.58, 0.6 * cloud + 0.4 * patch_ + 0.04 * (stones.z - 0.5));
        float aa = max(fwidth(vYard.x), fwidth(vYard.y)) + 1e-4;
        vec3 tar = vec3(0.075, 0.077, 0.08) * (0.5 + 0.6 * stones.z + 0.5 * cloud);
        // Joints of the slabs, lanes for the trucks, a striped edge along the water, and the rails.
        vec2 slab = min(fract(vYard / 7.5), 1.0 - fract(vYard / 7.5)) * 7.5;
        tar *= mix(0.45, 1.0, smoothstep(0.02, 0.05 + aa, min(slab.x, slab.y)));
        float worn = 0.35 + 0.65 * smoothstep(0.35, 0.6, stones.z * 0.5 + cloud * 0.6);
        float lane = 1.0 - smoothstep(0.07, 0.08 + aa, abs(abs(vYard.y + 78.0) - 7.0));
        float slot = (1.0 - smoothstep(0.05, 0.06 + aa, abs(fract(vYard.x / 13.0) - 0.5) * 13.0)) * step(abs(vYard.y + 40.0), 5.5);
        tar = mix(tar, vec3(0.5, 0.36, 0.05) * (0.6 + 0.5 * stones.z), max(lane, slot) * worn);
        float brink = step(vYard.y, -122.7) + step(254.7, vYard.x);
        tar = mix(tar, mix(vec3(0.015), vec3(0.55, 0.4, 0.04), step(0.5, fract((vYard.x + vYard.y) / 1.6))) * (0.6 + 0.5 * stones.z), min(1.0, brink) * worn);
        float rail = min(abs(vYard.y + 121.0), abs(vYard.y + 90.0));
        tar = mix(tar, vec3(0.012), (1.0 - smoothstep(0.16, 0.18 + aa, rail)));
        tar = mix(tar, vec3(0.3), (1.0 - smoothstep(0.05, 0.06 + aa, rail)));
        diffuseColor.rgb = tar * (1.0 - 0.6 * wet);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(0.55 + 0.3 * stones.z, 0.09, wet);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = embossed(-vViewPosition, normal, stones.xy * 0.06 * (1.0 - wet));')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${LIT.fragment}`);
  };
  material.customProgramCacheKey = () => 'apron';
  return material;
}

/** Black water in which the lamps of the port break up. */
function basinMaterial(grain: DataTexture, time: { value: number }, night: { value: number }): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ color: 0x0a1a22, roughness: 0.16 });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uGrain: { value: grain }, uTime: time, uNight: night });
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\nuniform float uNight;\nvarying vec2 vSea;\nvarying float vDark;\n${LIT.vertexHead}`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvSea = position.xz;\nvDark = uNight;\n${LIT.vertex}\nvGlow *= uNight;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform sampler2D uGrain;\nuniform float uTime;\nvarying vec2 vSea;\nvarying float vDark;\n${LIT.head}\n${BUMP_GLSL}`)
      .replace('#include <map_fragment>', 'vec3 swell = relief(uGrain, vSea * 0.031 + uTime * vec2(0.008, 0.005)) + relief(uGrain, vSea * 0.083 - uTime * vec2(0.012, -0.008));')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = embossed(-vViewPosition, normal, swell.xy * 0.4);')
      .replace('#include <emissivemap_fragment>', /* glsl */ `#include <emissivemap_fragment>
        totalEmissiveRadiance += lampLight(normal, normalize(vViewPosition), vec3(0.05, 0.08, 0.09), 0.2, 0.0);
        float glance = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 3.0);
        totalEmissiveRadiance += (0.04 + 0.4 * glance) * mix(mix(vec3(0.26, 0.4, 0.58), vec3(0.8, 0.62, 0.5), glance * 0.6), vec3(0.1, 0.085, 0.08), vDark) * (0.7 + 0.35 * swell.z);`);
  };
  material.customProgramCacheKey = () => 'basin';
  return material;
}

/** The port at night: ships as long as the whole circuit is wide, cranes over the road, streets between containers. */
export class KartHarbour {
  readonly group = new Group();
  /** 1 while it is night here; by day the lamps are out. */
  readonly night = { value: 0 };
  readonly light = new MineLight(0.42);
  private readonly track: KartTrack;
  private readonly side: Roadside;
  private readonly noise = new Noise(WORLD_SEED + 131);
  private readonly stacks = new Stacks();
  private readonly kit = new MineKit();
  private readonly signs = new SignKit();
  /** Where something stands: x, z, and the room it needs. */
  private readonly taken: [number, number, number][] = [[164, -24, 7], [104, -29, 7]];
  private readonly quayside: KartQuayside;
  private seed = 1;

  constructor(side: Roadside, quay: KartQuay) {
    this.side = side;
    this.track = side.track;
    this.quayside = new KartQuayside(this.track, quay, this.kit, this.light, this.taken);
    this.street();
    this.masts();
    for (const x of [70, 135, 205]) this.quayCrane(x, x === 135 ? PAINT.red : PAINT.blue);
    this.gantry(172);
    // Alongside the quay, one that points at the road, and one out on the water.
    this.ship(place(326, TIDE, -160, Math.PI), 336, 58, PAINT.hull, BRAND.brace, -1, 9);
    // It has not noticed that the tide went out: it hangs above the water.
    this.ship(place(612, 7, -92, Math.PI), 342, 52, PAINT.teal, BRAND.stance, -1, 9);
    this.ship(place(-396, TIDE, -268, 0), 340, 56, PAINT.red, BRAND.daddy, 1, 8);
    for (const [s, high] of [[1231, 3], [1378, 2]] as const) this.portal(s, high);
    this.ramp();
    this.tunnel();
    this.rows();
  }

  /** Metres along the track where the tunnel of containers begins and ends. Behind it the day begins. */
  static tunnel(track: KartTrack): readonly [number, number] {
    return [track.yard[1] - 26, track.yard[1] + 13];
  }

  /** The meshes; everything has its place by now, so the light can fall on it. */
  build(grain: DataTexture, time: { value: number }): Object3D[] {
    const { light, night } = this;
    const metal = kitMaterial(grain, night);
    const blocks = new Mesh(this.stacks.build(light), stackMaterial(grain, night));
    blocks.name = 'Containers';
    const steel = new Mesh(this.kit.build(light), metal);
    steel.name = 'HarbourSteel';
    const lit = createSignMaterial();
    const before = lit.onBeforeCompile;
    lit.onBeforeCompile = (shader, renderer) => {
      before(shader, renderer);
      shader.uniforms.uNight = night;
      shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\nuniform float uNight;\n${LIT.vertexHead}`).replace('#include <begin_vertex>', `#include <begin_vertex>\n${LIT.vertex}\nvGlow *= uNight;`);
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\n${LIT.head}`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * (0.35 + 0.7 * vGlow) * min(1.0, 40.0 * length(vGlow));');
    };
    lit.customProgramCacheKey = () => 'harbour-signs';
    const boards = new Mesh(light.bake(this.signs.build(), () => true), lit);
    boards.name = 'HarbourSigns';
    const flat = ([a, b, c, d]: readonly [number, number, number, number], y: number, step: number): BufferGeometry => light.bake(new PlaneGeometry(b - a, d - c, Math.ceil((b - a) / step), Math.ceil((d - c) / step)).rotateX(-Math.PI / 2).translate((a + b) / 2, y, (c + d) / 2), () => true);
    const ground = apronMaterial(grain, night, this.quayside.digGlsl('vYard'));
    const sea = basinMaterial(grain, time, night);
    const floors = APRON.map((area) => {
      const mesh = new Mesh(flat(area, -0.05, 3.2), ground);
      mesh.receiveShadow = true;
      mesh.name = 'Apron';
      return mesh;
    });
    const water = BASIN.map((area) => {
      const mesh = new Mesh(flat(area, TIDE, 8), sea);
      mesh.name = 'Basin';
      return mesh;
    });
    const { size, m: lie } = this.quayside.water();
    const cut = new Mesh(light.bake(new PlaneGeometry(...size, 6, 14).rotateX(-Math.PI / 2).applyMatrix4(lie)), sea);
    cut.name = 'Canal';
    this.group.add(this.quayside.build(grain, night, KartHarbour.tunnel(this.track)), cut, ...chunks(blocks, 70), ...chunks(steel, 110), boards, ...floors, ...water, light.glare(night));
    return [this.group];
  }

  /** What moves on the quay. */
  update(time: number, eye: Vector3): void {
    this.quayside.update(time, eye);
  }

  /** What the lamps do on the road: added to `out`, which has light for every corner of `way`. */
  shine(way: BufferAttribute, out: Float32Array, beside?: number): Float32Array {
    const { track } = this;
    for (let v = 0; v < way.count; v++) {
      const s = way.getY(v);
      if (s < track.air[0] + 28 || s > track.yard[1] + 32) continue;
      const i = Math.round(s / track.spacing) % track.count;
      const lat = beside ?? way.getX(v);
      const { sum, way: from } = this.light.at(track.px[i]! - track.tz[i]! * lat, track.py[i]!, track.pz[i]! + track.tx[i]! * lat, false);
      sum.multiplyScalar(0.06 + 0.42 * Math.max(0, from.y)).toArray(out, v * 3);
    }
    return out;
  }

  private free(x: number, z: number, room: number, half = room): boolean {
    return inside(APRON, x, z, 1.5) && z > -115 && !(Math.abs(x) < HALL.x + 4 + room && Math.abs(z) < HALL.z + 4 + room) && !this.taken.some(([a, b, r]) => Math.hypot(a - x, b - z) < r + room) && !this.side.road(x, z, HALF_WIDTH + 0.9 + half);
  }

  /** Upright beside the road: X along it, Z to the left. */
  private along(s: number, lat: number): Matrix4 {
    const spot = this.track.sample(s, KartTrack.createSpot());
    const m = new Matrix4().makeRotationY(Math.atan2(-spot.tz, spot.tx));
    return m.setPosition(spot.x - spot.tz * lat, spot.y, spot.z + spot.tx * lat);
  }

  // -------------------------------------------------------------------------------------------------------- lamps

  /** Sodium lamps along the road, by turns left and right. */
  private street(): void {
    const { track, kit, light } = this;
    const [enter] = KartHarbour.tunnel(track);
    let k = 0;
    for (let s = track.air[1] + 12; s < enter - 5; s += 27) {
      const side = k++ % 2 === 0 ? 1 : -1;
      // The gate, the bridge and the crane bring their own.
      if (Math.abs(s - track.gate) < 7 || (s > track.bridge.from - 5 && s < track.bridge.to + 4) || Math.abs(s - track.crane + 4) < 13 || s > track.arch - 9) continue;
      const foot = this.along(s, side * (HALF_WIDTH + 0.75));
      const head = this.along(s, side * (HALF_WIDTH - 1.7));
      const a = new Vector3().setFromMatrixPosition(foot);
      const b = new Vector3().setFromMatrixPosition(head);
      const top = a.y + 8.6;
      bar(kit, new Vector3(a.x, Math.min(0, a.y), a.z), new Vector3(a.x, top, a.z), 0.17, PAINT.steel, COAT);
      bar(kit, new Vector3(a.x, top, a.z), new Vector3(b.x, top + 0.5, b.z), 0.12, PAINT.steel, COAT);
      kit.add(new BoxGeometry(0.9, 0.12, 0.34), PAINT.warm, STUFF.lamp, head.clone().setPosition(b.x, top + 0.42, b.z));
      this.taken.push([a.x, a.z, 0.4]);
      light.add('amber', new Vector3(b.x, top + 0.2, b.z), 12, 22, false, 2.1, STREET);
    }
  }

  /** Tall masts with a crown of floodlights. */
  private masts(): void {
    const { kit, light } = this;
    for (const [x, z] of [[34, -62], [112, -83], [176, -66], [188, -26], [84, -46], [232, -118], [20, -112], [150, -116], [250, -62]] as const) {
      for (const [a, b, r] of [[0, 14, 0.5], [14, 27, 0.32]] as const) bar(kit, new Vector3(x, a, z), new Vector3(x, b, z), r, PAINT.steel, COAT);
      for (let k = 0; k < 6; k++) {
        const turned = place(x, 27, z, (k * Math.PI) / 3);
        box(kit, turned, [0.7, 0.45, 0.16], [0, 0, 1], PAINT.lamp, STUFF.lamp);
        box(kit, turned, [0.08, 0.08, 1], [0, 0.1, 0.5], PAINT.steel, COAT);
      }
      this.taken.push([x, z, 1.2]);
      light.add('flood', new Vector3(x, 26.4, z), 17, 58, false, 4.2);
    }
  }

  // ------------------------------------------------------------------------------------------------------- cranes

  /** From the quay over the ship: legs on both sides of the road, and a boom of a hundred metres. */
  private quayCrane(x: number, colour: number): void {
    const { kit, light } = this;
    const [sea, land] = [-121, -90];
    const v = (dx: number, y: number, z: number): Vector3 => new Vector3(x + dx, y, z);
    const girder = (a: Vector3, b: Vector3, thick: number, paint: number = colour): void => { bar(kit, a, b, thick, paint, COAT); };
    for (const dx of [-9, 9]) {
      for (const z of [sea, land]) {
        girder(v(dx, 1.3, z), v(dx * 0.72, 46, z), 1.5);
        box(kit, place(x + dx, 0, z), [4.4, 1.2, 1.3], [0, 0.65, 0], PAINT.dark, COAT);
        this.taken.push([x + dx, z, 2.6]);
      }
      girder(v(dx * 0.93, 13.5, sea), v(dx * 0.93, 13.5, land), 1.3);
      girder(v(dx * 0.93, 13.5, land), v(dx * 0.74, 44, sea), 0.8);
      girder(v(dx * 0.42, 47, -76), v(dx * 0.42, 47, -196), 1.5);
      girder(v(dx * 0.72, 46, sea), v(dx * 0.2, 72, sea + 4), 1);
      girder(v(dx * 0.72, 46, land), v(dx * 0.2, 72, sea + 4), 0.8);
      girder(v(dx * 0.2, 72, sea + 4), v(dx * 0.42, 47.6, -158), 0.34);
      girder(v(dx * 0.2, 72, sea + 4), v(dx * 0.42, 47.6, -192), 0.34);
    }
    for (const z of [sea, land]) for (const y of [13.5, 46]) girder(v(-8.4, y, z), v(8.4, y, z), 1.3);
    for (let z = -78; z > -196; z -= 9.5) girder(v(-3.8, 47, z), v(3.8, 47, z), 0.5);
    box(kit, place(x, 0, 0), [9, 5, 13], [0, 50.4, -84], PAINT.white, COAT);
    // The cabin of the driver, with the light on, under the trolley.
    box(kit, place(x, 0, 0), [3, 2.6, 3], [2.4, 44, -146], PAINT.white, COAT);
    box(kit, place(x, 0, 0), [2.6, 1.3, 0.1], [2.4, 43.9, -144.4], PAINT.warm, STUFF.lamp);
    for (const [dx, z] of [[-6, -106], [6, -106], [0, -84], [0, -118]] as const) {
      box(kit, place(x + dx, 0, z), [1.1, 0.3, 0.6], [0, 13, 0], PAINT.lamp, STUFF.lamp);
      light.add('flood', new Vector3(x + dx, 12.7, z), z === -106 ? 8 : 6, 24, false, 1.7);
    }
    for (const z of [-124, -150, -178]) light.add('flood', new Vector3(x, 45.5, z), 90, 60, false, 2.6);
    for (const [dx, y, z] of [[0, 73, sea + 4], [0, 48.6, -196], [0, 48.6, -76]] as const) light.add('warn', new Vector3(x + dx, y, z), 0, 0, false, 1.5);
  }

  /** On wheels over the rows of containers and the road beside them. */
  private gantry(x: number): void {
    const { kit, light, signs } = this;
    const m = new Matrix4().makeRotationY(Math.PI / 2).setPosition(x, 0, -82);
    for (const side of [-1, 1]) {
      for (const leg of [-2.6, 2.6]) {
        box(kit, m, [0.7, 15, 0.7], [side * 12.5, 7.5, leg], PAINT.yellow, COAT);
        this.taken.push([x + leg, -82 - side * 12.5, 1.2]);
      }
      box(kit, m, [0.5, 0.5, 5.6], [side * 12.5, 4.5, 0], PAINT.yellow, COAT);
      box(kit, m, [54, 1.2, 0.6], [0, 15.4, side * 2.6], PAINT.yellow, COAT);
    }
    box(kit, m, [3.2, 2, 5.6], [-6, 16.9, 0], PAINT.white, COAT);
    for (const far of [-18, 18]) {
      box(kit, m, [0.6, 0.3, 1.1], [far, 14.6, 0], PAINT.lamp, STUFF.lamp);
      light.add('flood', new Vector3(far, 14.3, 0).applyMatrix4(m), 7, 26, false, 1.6);
    }
    signs.board(then(m, place(3, 15.4, 2.95)), 8, 1.1, BRAND.brace);
    signs.board(then(m, place(3, 15.4, -2.95, Math.PI)), 8, 1.1, BRAND.brace);
  }

  // -------------------------------------------------------------------------------------------------------- ships

  /** A ship with its stern on the origin of `m` and its bow at +X. `quay` is the side, along Z, that the port lights. */
  private ship(m: Matrix4, long: number, beam: number, colour: number, brand: number, quay: number, tiers: number): void {
    const { kit, light, stacks, signs, noise } = this;
    const deep = 17;
    const at = (x: number, y: number, z: number): Vector3 => new Vector3(x, y, z).applyMatrix4(m);
    // The hull: full in the middle, sharp at the water in front, and wide again up at the deck.
    const skin = (from: number, to: number, paint: number): void => {
      const [cols, rows] = [44, to - from > 0.5 ? 6 : 1];
      const points: number[] = [];
      const index: number[] = [];
      for (const side of [-1, 1]) {
        const first = points.length / 3;
        for (let c = 0; c <= cols; c++) for (let r = 0; r <= rows; r++) {
          const v = from + ((to - from) * r) / rows;
          const t = 1 - (1 - c / cols) ** 1.5;
          const bow = Math.max(0, (t - 0.8) / 0.2);
          const stern = Math.max(0, 1 - t / 0.05);
          const half = (beam / 2) * ((1 - bow ** 1.7) * (1 - v * v) + (1 - bow ** 5) * v * v) * (1 - 0.16 * stern * (1 - v));
          points.push(t * long - 9 * (1 - v) ** 1.5 * bow ** 3 + stern * (1 - v) * 5, v * deep, side * Math.max(half, 0.02));
          if (c < cols && r < rows) {
            const a = first + c * (rows + 1) + r;
            const b = a + rows + 1;
            index.push(...(side > 0 ? [a, b, a + 1, b, b + 1, a + 1] : [a, a + 1, b, b, a + 1, b + 1]));
          }
        }
      }
      const g = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(points, 3)).setIndex(index);
      g.computeVertexNormals();
      kit.add(g, paint, [0.45, 0.06], m);
    };
    skin(0, 0.2, PAINT.boot);
    skin(0.2, 0.225, PAINT.white);
    skin(0.225, 1, colour);
    // The flat stern, the deck, a rail round it, anchors, and a bulb that breaks the water.
    box(kit, m, [0.4, deep * 0.94, beam * 0.93], [2.2, deep * 0.5, 0], colour, [0.45, 0.06]);
    // Its bottom, which nobody should be able to see.
    if (m.elements[13] > 0) box(kit, m, [long * 0.8, 0.4, beam * 0.94], [long * 0.41, 0.2, 0], PAINT.boot, COAT);
    box(kit, m, [long * 0.87, 0.6, beam - 0.6], [long * 0.44, deep - 0.4, 0], PAINT.dark, COAT);
    for (const side of [-1, 1]) {
      box(kit, m, [long * 0.8, 0.14, 0.14], [long * 0.41, deep + 1.1, side * (beam / 2 - 0.1)], PAINT.white, COAT);
      box(kit, m, [2.6, 3, 0.5], [long * 0.955, deep * 0.66, side * beam * 0.27], PAINT.dark, STUFF.steel);
    }
    kit.add(new SphereGeometry(4, 14, 10).scale(2.4, 0.9, 0.9), PAINT.boot, COAT, then(m, place(long - 9, 0.4, 0)));
    // Rows of containers from side to side; the house stands between them, the funnel further back.
    const [house, funnel] = [long * 0.66, long * 0.2];
    const across = Math.floor((beam - 2) / WIDE / 3);
    for (let x = long * 0.05 + 8; x < long * 0.89; x += 14.6) {
      if (Math.abs(x - house) < 14 || Math.abs(x - funnel) < 13) continue;
      const narrow = x > long * 0.83 ? 2 : 3;
      for (let k = 0; k < narrow; k++) {
        const high = Math.max(3, tiers - Math.floor(noise.hash(this.seed) * 3.4) - (x > long * 0.8 ? 2 : 0));
        stacks.add(then(m, place(x, deep, (k - (narrow - 1) / 2) * across * WIDE)), [1, high, across], LONG, this.seed++ * 13);
      }
      // The bridge of steel between two rows.
      box(kit, m, [0.7, tiers * TALL * 0.62, beam - 1.4], [x + 7.3, deep + tiers * TALL * 0.31, 0], PAINT.steel, COAT);
    }
    const top = deep + tiers * TALL + 9;
    box(kit, m, [13, top - deep, beam - 8], [house, (top + deep) / 2, 0], PAINT.white, COAT);
    box(kit, m, [9, 3.6, beam + 3], [house + 2, top + 1.8, 0], PAINT.white, COAT);
    box(kit, m, [9.2, 1.1, beam + 2.4], [house + 2, top + 2.4, 0], 0x8fb4c8, [1, 0, 0.22]);
    box(kit, m, [11, tiers * TALL + 12, 15], [funnel, deep + (tiers * TALL + 12) / 2, 0], colour, COAT);
    box(kit, m, [11.2, 3, 15.2], [funnel, deep + tiers * TALL + 7, 0], PAINT.white, COAT);
    bar(kit, at(house, top + 3.6, 0), at(house, top + 15, 0), 0.6, PAINT.white, COAT);
    // Windows with somebody still up behind them.
    for (let y = deep + 3; y < top - 2; y += 3) for (let z = -beam / 2 + 7; z < beam / 2 - 6; z += 2.6) {
      if (noise.hash(this.seed++) < 0.45) continue;
      const own = [1, 0, 0.35 + 0.5 * noise.hash(this.seed)] as const;
      box(kit, m, [0.1, 1, 1.2], [house + 6.55, y, z], PAINT.warm, own);
    }
    for (const side of [-1, 1]) for (let y = deep + 3; y < top - 2; y += 3) for (const x of [-4, -1, 2, 5]) if (noise.hash(this.seed++) > 0.5) box(kit, m, [1.2, 1, 0.1], [house + x, y, side * (beam / 2 - 3.95)], PAINT.warm, [1, 0, 0.7]);
    // The name, as large as a house, and the light of the port on it.
    for (const side of [-1, 1]) signs.board(then(m, place(long * 0.42, deep * 0.62, side * (beam / 2 + 0.12), side > 0 ? 0 : Math.PI)), 40, 10, brand);
    signs.board(then(m, place(long * 0.89 + 1, deep + 12, 0, Math.PI / 2)), 26, 6.5, brand);
    box(kit, m, [0.5, 14, 28], [long * 0.89 + 0.6, deep + 9, 0], PAINT.dark, COAT);
    light.add('flood', at(long * 0.89 + 9, deep + 7, 0), 26, 34, false, 1.6);
    light.add('flood', at(long * 0.93, deep + 6, quay * beam * 0.42), 22, 40, false, 1.6);
    light.add('strip', at(long + 20, deep + 4, quay * 8), 110, 75, false, 0);
    for (let x = long * 0.06; x < long * 0.9; x += 34) {
      light.add('strip', at(x, deep + tiers * TALL * 0.55, quay * (beam / 2 + 15)), 34, 48, false, 0);
      light.add('strip', at(x + 17, 13, quay * (beam / 2 + 13)), 15, 34, false, 0);
      light.add('strip', at(x, deep + tiers * TALL + 5, 0), 26, 40, false, 0);
      light.add('flood', at(x + 8, deep + 2.2, quay * (beam / 2 + 0.2)), 0, 0, false, 1.2);
    }
    light.add('warn', at(house, top + 15.4, 0), 0, 0, false, 2);
    light.add('flood', at(house + 7, top + 4, 0), 30, 60, false, 2.4);
  }

  // --------------------------------------------------------------------------------------------------- containers

  /** Two stacks beside the road and long ones across on top. */
  private portal(s: number, high: number): void {
    const { stacks, light, kit, signs } = this;
    for (const side of [-1, 1]) {
      const m = this.along(s, side * (HALF_WIDTH + 1.75));
      stacks.add(m, [1, high, 1], SHORT, this.seed++ * 13);
      this.taken.push([m.elements[12], m.elements[14], 3.1]);
    }
    const over = then(this.along(s, 0), place(0, high * TALL, 0, Math.PI / 2));
    for (const z of [-1.24, 1.24]) stacks.add(then(over, place(0, 0.01, z)), [1, 1, 1], LONG, this.seed++ * 13, false);
    stacks.add(then(over, place(1.4, TALL + 0.02, 1.24)), [1, high - 1, 1], SHORT, this.seed++ * 13);
    signs.board(then(over, place(0, TALL * 0.5, 2.56)), 7.2, 1.8, [BRAND.kimchi, BRAND.flavie, BRAND.hendrix, BRAND.daddy][this.seed % 4]!);
    signs.board(then(over, place(0, TALL * 0.5, -2.56, Math.PI)), 7.2, 1.8, [BRAND.kimchi, BRAND.flavie, BRAND.hendrix, BRAND.daddy][this.seed % 4]!);
    const lamp = new Vector3(0, -0.25, 0).applyMatrix4(over);
    kit.add(new BoxGeometry(2.4, 0.12, 0.3), PAINT.lamp, STUFF.lamp, then(over, place(0, -0.08, 0)));
    light.add('strip', lamp, 5, 16, false, 1.1);
  }

  /** Containers across under the timber ramp, each leaning with the road. */
  private ramp(): void {
    const { stacks, track } = this;
    const spot = KartTrack.createSpot();
    for (let s = track.stack[0] + 5; s < track.stack[1] - 4; s += WIDE + 0.1) {
      track.sample(s, spot);
      if (spot.y < 0.5) continue;
      const m = then(this.along(s, 0), new Matrix4().makeRotationZ(Math.atan(spot.slope)), place(0, -TALL - 0.12, 0, Math.PI / 2));
      stacks.add(m, [1, 1, 1], LONG, this.seed++ * 13);
      this.taken.push([m.elements[12], m.elements[14], 1]);
      for (const side of [-1, 1]) {
        const end = this.along(s, side * 5.4);
        this.taken.push([end.elements[12], end.elements[14], 1.4]);
      }
    }
  }

  /** The way out of the night: a street with a roof of containers. */
  private tunnel(): void {
    const { stacks, light, kit, track, noise, signs } = this;
    const [from, to] = KartHarbour.tunnel(track);
    for (const lat of [-9, -6.8, 6.8, 9]) for (const ds of [-3, 3]) {
      const { elements: e } = this.along(track.arch + ds, lat);
      this.taken.push([e[12], e[14], 2.6]);
    }
    for (let s = from + SHORT / 2; s < to - 1; s += SHORT + 0.1) {
      for (const side of [-1, 1]) {
        const m = this.along(s, side * (HALF_WIDTH + 1.65));
        stacks.add(m, [1, 2, 1], SHORT, this.seed++ * 13, false);
        stacks.add(then(m, place(0, 0, -side * (WIDE + 0.12))), [1, 2 + Math.floor(noise.hash(this.seed) * 3), 1], SHORT, this.seed++ * 13);
        this.taken.push([m.elements[12], m.elements[14], 4.6]);
      }
    }
    let k = 0;
    for (let s = from + 1.3; s < to; s += WIDE + 0.08) {
      const m = then(this.along(s, 0), place(0, 2 * TALL + (k % 2) * 0.03, 0, Math.PI / 2));
      stacks.add(m, [1, 1, 1], LONG, this.seed++ * 13, false);
      if (noise.hash(this.seed++) > 0.35) stacks.add(then(m, place(3.2 * (k % 3) - 3.2, TALL + 0.01, 0)), [1, 1 + (k % 2), 1], SHORT, this.seed++ * 13);
      if (k++ % 3 !== 1) continue;
      kit.add(new BoxGeometry(3, 0.1, 0.26), PAINT.lamp, STUFF.lamp, then(m, place(0, -0.07, 0)));
      light.add('strip', new Vector3(0, -0.3, 0).applyMatrix4(m), 3.2, 14, true, 0.9);
    }
    signs.board(then(this.along(from, 0), place(-0.2, 2.5 * TALL, 0, -Math.PI / 2)), 9.6, 2.4, BRAND.brace);
  }

  /** Streets between walls of containers: loose ones along the road, high blocks behind them. */
  private rows(): void {
    const { stacks, side, track, noise, signs } = this;
    let d = 0;
    for (const { m, x, z } of side.beside([track.air[1] + 34, track.yard[1] - 24], 6.7, HALF_WIDTH + 2.5)) {
      if (!this.free(x, z, 2.9, 1.25)) continue;
      this.taken.push([x, z, 3.1]);
      // Along the water it stays open: there lie the ships.
      const quay = z < -106 || x > 232;
      if (quay && noise.hash(d++) < 0.6) continue;
      const high = quay ? 1 : 1 + Math.floor(noise.hash(d++) * 3.4);
      for (let k = 0; k < high; k++) stacks.add(then(m, place((noise.hash(d++) - 0.5) * 0.3, TALL * k, 0)), [1, 1, 1], SHORT, this.seed++ * 13);
      if (this.taken.length % 5 === 0) signs.board(then(m, place(0, TALL / 2, WIDE / 2 + 0.06)), 5.2, 1.3, [BRAND.stance, BRAND.daddy, BRAND.kimchi, BRAND.flavie, BRAND.hendrix][(this.taken.length / 5) % 5]!);
    }
    for (let z = -112; z < -8; z += 9.4) for (let x = -62; x < 252; x += 15.4) {
      if (!this.free(x, z, 6.4)) continue;
      this.taken.push([x, z, 6.4]);
      for (const row of [-1, 0, 1]) stacks.add(place(x, 0, z + row * (WIDE + 0.06)), [1, 2 + Math.floor(noise.hash(d++) * 4.6), 1], LONG, this.seed++ * 13);
    }
  }
}
