import type { DataTexture, Object3D } from 'three';
import {
  AdditiveBlending, BackSide, BoxGeometry, BufferAttribute, BufferGeometry, CircleGeometry, Color, CatmullRomCurve3, CylinderGeometry, DoubleSide, Euler, ExtrudeGeometry, Group, InstancedBufferAttribute, InstancedMesh, LatheGeometry, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  PlaneGeometry, ShaderMaterial, Shape, SphereGeometry, SRGBColorSpace, TorusGeometry, TubeGeometry, Vector2, Vector3, Vector4,
} from 'three';
import { Picture } from '../core/Picture.ts';
import { Noise, WORLD_SEED } from '../core/Noise.ts';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { weather } from '../shaders/Weather.ts';
import { People, Stance, ANKLE } from '../track/People.ts';
import { SignKit } from '../track/SignKit.ts';
import { BRAND, createSignMaterial, POSTER } from '../track/SponsorBoards.ts';
import { HALF_WIDTH, HALL, KartTrack, TOWER } from './KartTrack.ts';
import { RING, TWIST } from './Kart.ts';
import { FIELD, GRID, LINE } from './KartRace.ts';
import { ARCHES, GROTTO } from './KartMine.ts';
import { COBBLES_GLSL, type KartCobbles } from './KartCobbles.ts';
import { paint } from './Roadside.ts';
import { SHADE_GLSL, SHADED_GLSL, type KartShade } from './KartShade.ts';
import { CRANE, type KartQuay } from './KartQuay.ts';
import { KartScreen } from './KartScreen.ts';
import { chunks } from './KartChunks.ts';
import { BUMP_GLSL, coarsen, farther, pieces, sweep, type Section } from './Sweep.ts';

/** Sober colours: the karts and the bubbles bring the rest. */
const PAINT = { steel: 0x2b2f35, dark: 0x14161a, wall: 0xc4c0b6, beam: 0x8d8b85, black: 0x08080b, seam: 0x1a1b21, truss: 0xc3c8ce, ramp: 0x20242a, red: 0xa8241c, band: 0x1d3f66, cream: 0xe8e2d2, gold: 0xc79a3b, concrete: 0x625f5a, light: 0xfff4dd } as const;
/** Thickness of the bridge floor. */
const DECK = 0.34;
/** Below this height the side of a ramp is closed; higher up it stands on posts. */
const CLOSED = 2.3;
const RAIL = 0.52;
/** Big bottles in the open spaces: x, z, height. */
export const BOTTLES: readonly (readonly [number, number, number])[] = [[-36, 16, 8.6], [-20, 20, 7.2], [29, 25, 8], [17, -23, 6], [-29, -8, 5.2], [54, 4, 9]];
const TUNNEL_RADIUS = 5.5;
/** The building round the tunnel: half its width and its height, and the same of the fronts at both ends. */
const AQUARIUM = { wide: 6, high: 6.1, front: 7, tall: 7.5 } as const;
/** Open part of the roof: from here to the wall on the right. */
const HOLE = { from: 27, low: -23.5, high: -7.5 } as const;

/** Knows how much the lamps of the mine and the port shine on the road, or on what stands `beside` metres from its middle. */
export interface Lamplight {
  shine(way: BufferAttribute, beside?: number): Float32Array;
}

/**
 * What the barriers are made of, theme by theme: `s` metres along the road, `up` metres high, below 0 on top. `as` and `au`
 * are the size of a pixel in both.
 */
const THEMES_GLSL = /* glsl */ `
  float cut(float x, float a) { return smoothstep(0.5 - a, 0.5 + a, x); }
  float seam(float x, float w, float a) { return smoothstep(w, w + a, min(fract(x), 1.0 - fract(x))); }
  vec3 boarding(float theme, float s, float up, float as, float au, inout vec3 shining, inout vec2 finish) {
    float lid = step(up, -0.02);
    float grain = texture2D(uGrain, vec2(s, up * 1.4) * 0.6).r;
    float cloud = texture2D(uGrain, vec2(s * 0.07, up * 0.2)).r;
    float worn = 0.72 + 0.35 * grain + 0.2 * cloud;
    float h = clamp(up / ${RAIL.toFixed(2)}, 0.0, 1.0);
    if (theme > 15.5) {
      // The comic book: a white edge with a fat line above and below, and hatching in between.
      float h_ = abs(fract((s - up * 1.6) / 0.34) - 0.5) * 0.34;
      float bundle = step(0.55, dice(vec2(floor((s - up * 1.6) / 2.72), 4.0)));
      float pen = bundle * (1.0 - smoothstep(0.02, 0.02 + as, h_)) * step(0.14, up) * step(up, 0.36);
      pen = max(pen, max(1.0 - smoothstep(0.05, 0.05 + au, abs(up - 0.44)), step(up, 0.05) * (1.0 - lid)));
      finish.x = 1.0;
      return mix(vec3(0.93, 0.89, 0.8), vec3(0.012), pen);
    }
    if (theme > 14.5) {
      // Old tyres on their side, three high, painted red and white in turn.
      float ring = up / 0.174;
      float stack = s / 0.62;
      vec2 p = vec2(fract(stack) * 2.0 - 1.0, fract(ring) * 2.0 - 1.0);
      float body = sqrt(max(0.0, 1.0 - p.x * p.x)) * sqrt(max(0.0, 1.0 - 0.8 * p.y * p.y));
      float tread = 0.75 + 0.25 * cut(abs(fract(s / 0.055) - 0.5) * 2.0, 2.0 * as * 11.0);
      float own = mod(floor(stack), 6.0);
      vec3 paint = own < 1.0 ? vec3(0.55, 0.05, 0.035) : own < 2.0 ? vec3(0.74, 0.71, 0.64) : own == 3.0 ? vec3(0.72, 0.48, 0.05) : vec3(0.035, 0.035, 0.038);
      finish.x = 0.8;
      return mix(paint * worn * (0.2 + 0.9 * body) * tread, vec3(0.2, 0.11, 0.055), 0.55 * smoothstep(0.5, 0.0, h) * cloud * (1.0 - lid));
    }
    if (theme > 13.5) {
      // The gallery: panels of polished wood between posts, with a brass rail on top.
      float panel = s / 1.4;
      vec2 q = vec2(min(fract(panel), 1.0 - fract(panel)) * 1.4, min(up, 0.44 - up));
      float post = 1.0 - smoothstep(0.05, 0.05 + as, q.x);
      float field = smoothstep(0.13, 0.13 + as, q.x) * smoothstep(0.07, 0.07 + au, q.y);
      float line = field * (1.0 - smoothstep(0.15, 0.15 + as, min(q.x, q.y + 0.08)));
      float brass = max(max(lid, step(0.43, up)), max(line, 0.0));
      vec3 wood = mix(vec3(0.2, 0.07, 0.025), vec3(0.34, 0.14, 0.05), texture2D(uGrain, vec2(s * 0.08, up * 1.9)).r) * (0.75 + 0.35 * field) * (1.0 - 0.35 * post);
      finish = vec2(mix(0.28, 0.24, brass), 0.75 * brass);
      return mix(wood, vec3(0.75, 0.5, 0.17) * (0.8 + 0.2 * grain), brass);
    }
    if (theme > 12.5) {
      // The other world: a night-blue band full of stars, with a light that runs along its top.
      vec2 q = vec2(s, up) / 0.3;
      vec2 cell = floor(q);
      vec2 p = fract(q) - 0.5;
      float a = atan(p.x, p.y);
      float star = 1.0 - cut(0.5 + (length(p) * (1.0 + 0.38 * cos(a * 5.0)) - 0.24) * 5.0, max(as, au) * 9.0);
      float on = step(0.45, dice(cell)) * star * (1.0 - lid);
      shining = vec3(1.0, 0.72, 0.3) * on * (0.45 + 0.55 * sin(uTime * 2.4 + dice(cell + 3.0) * 6.3)) + vec3(0.75, 0.3, 1.0) * lid * (0.3 + 0.7 * step(0.6, fract(s / 6.0 - uTime * 1.5)));
      finish.x = 0.3;
      return mix(vec3(0.035, 0.02, 0.11), vec3(0.6, 0.4, 0.12), on) * worn;
    }
    if (theme > 11.5) {
      // Chequers up to the looping.
      vec2 q = floor(vec2(s / 0.26, up / 0.173));
      return mix(vec3(0.02), vec3(0.75), max(lid, mod(q.x + q.y, 2.0))) * worn;
    }
    if (theme > 10.5) {
      // Waffletown: a rim of whipped cream.
      float swirl = 0.5 + 0.5 * sin(s * 26.0 + up * 9.0);
      return vec3(0.86, 0.82, 0.74) * (0.72 + 0.28 * swirl) * (0.85 + 0.15 * grain);
    }
    if (theme > 9.5) {
      // Round the ice: wafer with a lattice in it, and cream that runs over its edge.
      float lattice = min(abs(fract((s + up) / 0.3) - 0.5), abs(fract((s - up) / 0.3) - 0.5)) * 0.3;
      vec3 wafer = mix(vec3(0.62, 0.34, 0.11), vec3(0.3, 0.125, 0.03), smoothstep(0.018, 0.045 + as, lattice)) * worn;
      float run = 0.33 + 0.07 * sin(s * 3.1) + 0.05 * sin(s * 7.3 + 1.0);
      finish.x = 0.45;
      return mix(wafer, vec3(0.88, 0.8, 0.68), max(lid, smoothstep(run - au, run + au, up)));
    }
    if (theme > 8.5) {
      // The fair: slanting stripes with a row of lamps that run.
      float stripe = cut(abs(fract((s + up * 0.7) / 0.8) - 0.5) * 2.0, 2.0 * as);
      float bulb = length(vec2((fract(s / 0.4) - 0.5) * 0.4, up - 0.43));
      float on = step(0.5, fract(floor(s / 0.4) / 3.0 - floor(uTime * 4.0) / 3.0 + 0.01));
      shining = (1.0 - smoothstep(0.022, 0.036 + as, bulb)) * vec3(1.0, 0.7, 0.3) * (0.5 + 1.6 * on);
      return mix(mix(vec3(0.6, 0.025, 0.03), vec3(0.78, 0.74, 0.66), stripe), vec3(0.7, 0.45, 0.08), max(lid, step(0.36, up))) * worn;
    }
    if (theme > 7.5) {
      // The square of Brussels: carved stone with a gilded edge.
      float panel = s / 1.5;
      vec2 q = vec2(min(fract(panel), 1.0 - fract(panel)) * 1.5, min(up, 0.42 - up));
      float carved = smoothstep(0.05, 0.05 + as, q.x) * smoothstep(0.05, 0.05 + au, q.y);
      float rim = carved * (1.0 - smoothstep(0.075, 0.075 + as, min(q.x, q.y)));
      float rose = 1.0 - smoothstep(0.1, 0.1 + as, length(vec2((fract(panel) - 0.5) * 1.5, up - 0.21)) * (1.0 + 0.16 * cos(6.0 * atan((fract(panel) - 0.5) * 1.5, up - 0.21))));
      vec3 stone = vec3(0.42, 0.385, 0.32) * worn * (1.0 - 0.3 * carved * (1.0 - rose));
      float gold = max(rim, max(rose, step(0.43, up) * (1.0 - lid)));
      finish = vec2(mix(0.8, 0.35, gold), 0.6 * gold);
      return mix(stone, vec3(0.62, 0.38, 0.1) * worn, gold);
    }
    if (theme > 6.5) {
      // Bruges: courses of brick under a coping of blue stone.
      float row = floor(up / 0.068);
      vec2 q = vec2(s / 0.22 + 0.5 * mod(row, 2.0), up / 0.068);
      float close_ = 1.0 - smoothstep(0.03, 0.12, as);
      float joint = mix(0.85, seam(q.x, 0.035, as / 0.22) * seam(q.y, 0.09, au / 0.068), close_);
      vec3 brick = mix(vec3(0.3, 0.1, 0.055), vec3(0.42, 0.19, 0.1), dice(vec2(floor(q.x), row))) * worn;
      finish.x = 0.88;
      return mix(mix(vec3(0.42, 0.38, 0.32), brick, joint), vec3(0.2, 0.215, 0.23) * worn * seam(s / 1.1, 0.008, as), max(lid, step(0.42, up)));
    }
    if (theme > 4.5) {
      // Trunks from the wood, one on top of the other, with moss.
      float log_ = up / 0.175;
      float round_ = sqrt(max(0.0, 1.0 - pow(fract(log_) * 2.0 - 1.0, 2.0)));
      float bark = texture2D(uGrain, vec2(s * 0.35, up * 3.4 + floor(log_) * 0.37)).r;
      float saw = seam(s / 3.2 + 0.4 * floor(log_), 0.006, as);
      finish.x = 0.92;
      vec3 trunk = mix(vec3(0.075, 0.045, 0.027), vec3(0.25, 0.16, 0.095), bark) * (0.25 + 0.85 * max(round_, lid)) * (0.3 + 0.7 * saw);
      return mix(trunk, vec3(0.1, 0.16, 0.035) * worn, smoothstep(0.52, 0.66, cloud + 0.25 * lid));
    }
    if (theme > 3.5) {
      // The lake: planks of a jetty with a white rope along them.
      float plank = s / 0.19;
      float rope = 1.0 - smoothstep(0.022, 0.022 + au, abs(up - 0.34 - 0.03 * cos(s * 2.1)));
      vec3 wood = vec3(0.24, 0.165, 0.105) * (0.55 + 0.7 * dice(vec2(floor(plank), 5.0))) * worn * (0.25 + 0.75 * seam(plank, 0.05, as / 0.19));
      return mix(wood, vec3(0.7, 0.66, 0.56) * (0.65 + 0.35 * sin(s * 95.0 + up * 60.0) * step(as, 0.02)), max(rope, 0.0));
    }
    if (theme > 2.5) {
      // Between the containers: folded steel, and yellow with black below.
      float fold = 0.5 + 0.5 * clamp(3.0 * sin(s * 21.0), -1.0, 1.0);
      float hazard = cut(abs(fract((s + up) / 0.62) - 0.5) * 2.0, 2.0 * as / 0.62);
      float tone = dice(vec2(floor(s / 6.1), 9.0));
      vec3 steel = (tone < 0.33 ? vec3(0.05, 0.16, 0.25) : tone < 0.66 ? vec3(0.36, 0.09, 0.035) : vec3(0.1, 0.2, 0.13)) * mix(0.6, 1.05, mix(fold, 0.5, smoothstep(0.03, 0.12, as)));
      finish = vec2(0.5, 0.25);
      steel = mix(steel, vec3(0.2, 0.08, 0.03), smoothstep(0.58, 0.7, cloud));
      return mix(steel, mix(vec3(0.02), vec3(0.75, 0.46, 0.03), hazard), max(lid, step(up, 0.15))) * worn;
    }
    if (theme > 1.5) {
      // The mine: rough boards in frames of rusty iron.
      float board = up / 0.17;
      float post = 1.0 - seam(s / 1.9, 0.045, as);
      vec3 wood = vec3(0.17, 0.105, 0.06) * (0.5 + 0.9 * texture2D(uGrain, vec2(s * 0.09, up * 2.2)).r) * (0.3 + 0.7 * seam(board, 0.05, au / 0.17));
      float bolt = 1.0 - smoothstep(0.014, 0.014 + as, length(vec2(min(fract(s / 1.9), 1.0 - fract(s / 1.9)) * 1.9 - 0.04, abs(up - 0.26) - 0.14)));
      finish = vec2(0.8, 0.5 * post);
      return mix(wood, vec3(0.17, 0.085, 0.05) * worn + 0.15 * bolt, max(post, lid));
    }
    if (theme > 0.5) {
      // The disco: bars of light that jump with the music.
      float bar = floor(s / 0.3);
      float level = 0.15 + 0.85 * abs(sin(uTime * 3.2 + dice(vec2(bar, 1.0)) * 6.3)) * (0.55 + 0.45 * sin(s * 0.5 + uTime * 2.0));
      float lamp = step(h, level) * seam(s / 0.3, 0.1, as / 0.3) * seam(h * 7.0, 0.12, au * 14.0);
      vec3 hue = clamp(abs(fract(s * 0.02 + uTime * 0.07 + 0.25 * h + vec3(0.0, 0.667, 0.333)) * 6.0 - 3.0) - 1.0, 0.0, 1.0);
      shining = hue * (lamp * 0.9 * (1.0 - lid) + 0.5 * lid);
      finish.x = 0.25;
      return vec3(0.012);
    }
    // The hall: black rubber with arrows that point the way, in the colours of the house.
    float arrow = fract((s + abs(up - 0.26) * 1.1) / 1.4);
    float band = step(0.1, up) * step(up, 0.44);
    vec3 paint = mix(vec3(0.02, 0.021, 0.024), vec3(0.72, 0.7, 0.66), step(0.72, arrow));
    paint = mix(paint, vec3(0.75, 0.27, 0.03), step(0.44, arrow) * step(arrow, 0.6));
    return mix(vec3(0.02, 0.021, 0.024), paint, band * (1.0 - lid)) * worn;
  }`;

/** The town and the other world share their place on the map: from the one, the road of the other does not show. */
const apart = (track: KartTrack): string => `if (uBeyond < 0.5 ? vWay.y > ${(track.throat + 5).toFixed(1)} && vWay.y < ${(track.loop[0] - 12).toFixed(1)} : vWay.y > ${(track.throat - 420).toFixed(1)} && vWay.y < ${(track.throat - 14).toFixed(1)}) discard;`;

/** The indoor circuit: hall, track, barriers, bridge, tunnel and the giant bottles. */
export class KartHall {
  /** How clearly the seams, dashes and courses show on the road, 0..1. */
  readonly marks = { value: 1 };
  readonly group = new Group();
  /** Runs on for everything that moves by itself. */
  readonly time = { value: 0 };
  /** 1 while the player is in the other world: only then the road there shows what it is made of. */
  private readonly beyond = { value: 0 };
  /** Above the line, facing the grid. */
  readonly screen = new KartScreen(3.7);
  private readonly track: KartTrack;
  /** Where the floor is open: from, to and the middle, for the shaft and for the climb. */
  private readonly holes: readonly (readonly [number, number, number])[];

  constructor(track: KartTrack, grain: DataTexture, mine: Lamplight, shade: KartShade, cobbles: KartCobbles, quay: KartQuay) {
    this.track = track;
    this.holes = this.openings();
    const kit = new SignKit();
    this.group.add(this.floor(grain), this.road(grain, mine, shade, cobbles, quay), this.rails(grain, mine), this.tunnel(kit), this.lights(), this.springs(), ...this.neon(), this.searchlights(kit), this.boxes(), this.crowd(kit), ...this.bottles());
    this.shell(kit);
    this.supports(kit);
    this.signs(kit);
    this.columns(kit);
    this.gantry(kit);
    const site = new Mesh(kit.build(), weather(createSignMaterial(), { splash: 0.4, dirt: 0.35 }));
    site.name = 'KartSite';
    this.group.add(...chunks(site, 70));
    this.group.traverse((o) => {
      if (o === this.group || o instanceof InstancedMesh) return;
      o.updateMatrix();
      o.matrixAutoUpdate = false;
    });
  }

  update(dt: number): void {
    this.time.value += dt;
  }

  /** What is far away gets by with fewer corners. */
  look(eye: Vector3): void {
    for (const o of this.group.children) if (o.name === 'Road' || o.name === 'Rails') coarsen(o as Group, eye);
  }

  /** Leaves only the road between `from` and `to`, metres along the track, or gives back everything. */
  only(stretch: readonly [number, number] | null): void {
    this.beyond.value = stretch ? 1 : 0;
    for (const o of this.group.children) {
      if (o.name !== 'Road' && o.name !== 'Rails') {
        if (stretch) o.visible = false;
        continue;
      }
      const long = this.track.length / o.children.length;
      o.children.forEach((piece, k) => (piece.visible = !stretch || ((k + 1) * long > stretch[0] && k * long < stretch[1])));
    }
  }

  /** Stretches where the road lies below the floor, but not yet far enough for a tube. */
  private openings(): (readonly [number, number, number])[] {
    const { track } = this;
    const at = (s: number): number => Math.round(s / track.spacing) % track.count;
    return [track.shaft, track.climb].map(([from, to], k) => {
      let low = Infinity;
      let high = -Infinity;
      let z = 0;
      for (let i = at(from) - 20; i <= at(to) + 20; i++) {
        if (track.py[i]! > -0.05 || track.py[i]! < -5.3) continue;
        low = Math.min(low, track.px[i]!);
        high = Math.max(high, track.px[i]!);
        z = track.pz[i]!;
      }
      return [low, high, z, k] as const;
    }).map(([low, high, z]) => [low, high, z] as const);
  }

  private floor(grain: DataTexture): Mesh {
    const material = new MeshStandardMaterial({ color: PAINT.concrete, roughness: 0.42, metalness: 0 });
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uGrain = { value: grain };
      shader.uniforms.uHoles = { value: this.holes.map((h) => new Vector3(...h)) };
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vFloor;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFloor = position.xz;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>\nuniform sampler2D uGrain;\nuniform vec3 uHoles[2];\nvarying vec2 vFloor;\n${BUMP_GLSL}`)
        .replace('#include <map_fragment>', /* glsl */ `
          for (int i = 0; i < 2; i++) if (vFloor.x > uHoles[i].x && vFloor.x < uHoles[i].y && abs(vFloor.y - uHoles[i].z) < ${(HALF_WIDTH + 0.3).toFixed(2)}) discard;
          vec3 pores = relief(uGrain, vFloor * 0.23);
          float grain = pores.z;
          float cloud = texture2D(uGrain, vFloor * 0.021).r;
          vec2 slab = abs(fract(vFloor / 6.0) - 0.5) * 6.0;
          float joint = smoothstep(2.97, 2.99, max(slab.x, slab.y));
          diffuseColor.rgb *= (0.2 + 0.16 * grain + 0.3 * cloud) * (1.0 - 0.5 * joint);`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = 0.18 + 0.34 * cloud;')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = embossed(-vViewPosition, normal, pores.xy * 0.06);');
    };
    const mesh = new Mesh(new PlaneGeometry(HALL.x * 2, HALL.z * 2).rotateX(-Math.PI / 2).translate(0, -0.03, 0), material);
    mesh.receiveShadow = true;
    mesh.name = 'Floor';
    return mesh;
  }

  /** Dark, polished road with a rubbered line, painted edges and the line across at the start. */
  private road(grain: DataTexture, mine: Lamplight, shade: KartShade, cobbles: KartCobbles, quay: KartQuay): Group {
    const { track } = this;
    const material = new MeshStandardMaterial({ color: 0x303236, roughness: 0.4, metalness: 0 });
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uGrain = { value: grain };
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aWay;\nattribute vec3 aGlow;\nattribute float aBend;\nvarying vec3 vWay, vAt, vGlow;\nvarying float vBend;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position;\nvWay = aWay;\nvBend = aBend;\nvGlow = aGlow;');
      Object.assign(shader.uniforms, { uTime: this.time, uMarks: this.marks, uDisco: { value: new Vector2(...track.disco) }, uDeep: { value: new Vector2(track.shaft[0], track.climb[1]) }, uClimb: { value: new Vector2(track.climb[0] - 8, track.air[0]) }, uOut: { value: new Vector2(track.air[0], track.door) }, uPlates: { value: track.plates.map((p) => new Vector2(...p)) }, uBelt: { value: new Vector2(track.loop[0] - RING.belt, track.loop[0]) }, uSling: { value: new Vector2(track.roll[0] - TWIST.belt, track.roll[0]) }, uLoop: { value: new Vector2(...track.loop) }, uRoll: { value: new Vector2(...track.roll) }, uFlip: { value: new Vector2(...track.flip) }, uSling2: { value: new Vector2(track.flip[0] - TWIST.belt, track.flip[0]) }, uArcade: { value: new Vector2(...track.arcade) }, uMount: { value: new Vector2(...track.mount) }, uLake: { value: new Vector2(...track.lake) }, uComic: { value: new Vector2(...track.comic) }, uPages: { value: new Vector2(...track.pages) }, uTown: { value: new Vector2(...track.town) }, uSweet: { value: new Vector2(track.court[0], track.waffles[1]) }, uWood: { value: new Vector2(track.wood[0], track.clay[1]) }, uClay: { value: new Vector2(...track.clay) }, uIcing: { value: new Vector2(track.tower[0] + 12, track.court[0]) }, uDream: { value: new Vector2(track.kid + 3.5, track.door) }, uBeyond: this.beyond, uSyrup: { value: track.syrup.map((p) => new Vector2(...p)) }, ...shade.uniforms(), ...cobbles.uniforms(), uCanal: { value: new Vector2(track.bridge.from, track.bridge.to) }, uTimber: { value: new Vector2(...track.stack) }, uRide: { value: new Vector2(...track.fair) }, uTrestle: { value: new Vector2(track.belfry[0] + 4, track.drop[1] - 3) }, uPort: { value: new Vector2(track.air[1] + 4, track.yard[1] + 10) }, uPools: { value: quay.puddles.map((p) => new Vector4(p.lat, p.s, p.wide, p.long)) }, uLoad: { value: quay.load } });
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>\nuniform sampler2D uGrain;\nuniform float uTime, uBeyond, uMarks;\nuniform vec2 uClay, uTrestle, uDisco, uDeep, uClimb, uOut, uLoop, uRoll, uFlip, uArcade, uMount, uBelt, uSling, uSling2, uLake, uComic, uPages, uRide, uTown, uSweet, uWood, uIcing, uDream, uPlates[${track.plates.length}];\nuniform vec2 uSyrup[${track.syrup.length}], uCanal, uTimber, uPort;\nuniform vec4 uPools[${quay.puddles.length}], uLoad;\nvarying vec3 vWay, vAt, vGlow;\nvarying float vBend;\n${SHADE_GLSL}\nfloat between(vec2 r, float s) { return step(r.x, s) * step(s, r.y); }\nfloat dice(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }\n${BUMP_GLSL}\n${COBBLES_GLSL}`)
        .replace('#include <map_fragment>', /* glsl */ `
          float cosmic_ = uBeyond * between(uDream, vWay.y);
          // Over the canal the leaves of the bridge and a pontoon carry the karts.
          if (vWay.y > uCanal.x && vWay.y < uCanal.y) discard;
          ${apart(track)}
          vec3 stones = relief(uGrain, vWay.xy * 0.47);
          vec3 chips = relief(uGrain, vWay.xy * 0.083);
          float grain = stones.z;
          float deep = between(uDeep, vWay.y);
          float out_ = between(uOut, vWay.y);
          // The tiles do not begin at a line: one by one they light up in the floor before the disco, and go out behind it.
          vec2 tile_ = floor(vec2(vWay.x / 1.5, (vWay.y - uDisco.x) / 1.5));
          float near_d = max(smoothstep(-16.5, -1.0, vWay.y - uDisco.x) * step(vWay.y, uDisco.x), smoothstep(14.0, 1.0, vWay.y - uDisco.y) * step(uDisco.y, vWay.y));
          float disco = max(between(uDisco, vWay.y), step(dice(tile_ + 17.0) + 0.02, near_d));
          float cloud = texture2D(uGrain, vWay.xy * vec2(0.06, 0.017)).r;
          float streak = texture2D(uGrain, vWay.xy * vec2(0.55, 0.012)).r;
          // Rubber where everybody drives, in streaks.
          float beside = vWay.x - vWay.z;
          float rubber = exp(-beside * beside * 0.9) * (0.45 + 0.75 * streak);
          float aa = fwidth(vWay.x) + 1e-4;
          float rim = ${HALF_WIDTH.toFixed(2)} - abs(vWay.x);
          float edge = 1.0 - smoothstep(0.045, 0.045 + aa, abs(rim - 0.5));
          // Which side of the bend: above 0 on the inside.
          float inner = vBend * sign(vWay.x);
          float dirt = 1.0 - smoothstep(0.0, 0.25, rim);
          vec3 road = diffuseColor.rgb * (0.62 + 0.4 * grain + 0.45 * cloud);
          // Trodden dirt in the mine, plain tarmac outside.
          road = mix(road, vec3(0.085, 0.076, 0.068) * (0.3 + 0.9 * grain + 0.7 * chips.z), deep);
          // Pale dust with the tracks of heavy tyres in the grotto.
          float cave = between(vec2(${GROTTO.map((s) => s.toFixed(1)).join()}), vWay.y);
          float lane = abs(abs(vWay.x + 0.9 * sin(vWay.y * 0.045)) - 1.7);
          float tread = smoothstep(0.1, 0.45, abs(fract((vWay.y + lane * 0.7) / 0.36) - 0.5) * 2.0) * (1.0 - smoothstep(0.45, 0.6, lane));
          float faint = 1.0 - smoothstep(0.08, 0.25, fwidth(vWay.y));
          road = mix(road, vec3(0.2, 0.19, 0.175) * (0.4 + 0.6 * grain + 0.5 * cloud) * (1.0 - 0.45 * tread * faint), cave);
          // Slabs with two pairs of rails between the steel arches.
          float slabs = between(vec2(${ARCHES.map((s) => s.toFixed(1)).join()}), vWay.y);
          float track_ = abs(abs(abs(vWay.x) - 1.75) - 0.5);
          float joint_ = smoothstep(0.012, 0.03 + fwidth(vWay.y), min(fract(vWay.y / 3.0), 1.0 - fract(vWay.y / 3.0)) * 3.0);
          float groove = smoothstep(0.05, 0.06 + aa, track_);
          float rail = 1.0 - smoothstep(0.026, 0.03 + aa, track_);
          road = mix(road, mix(vec3(0.02), vec3(0.21, 0.2, 0.175) * (0.45 + 0.4 * grain + 0.75 * cloud) * (0.45 + 0.55 * joint_), groove) + rail * vec3(0.3, 0.3, 0.31), slabs);
          road = mix(road, vec3(0.105, 0.105, 0.11) * (0.5 + 1.0 * grain), out_);
          // The quay after a shower: dark asphalt, and pools in it.
          float port = smoothstep(uPort.x, uPort.x + 6.0, vWay.y) * smoothstep(uPort.y, uPort.y - 6.0, vWay.y);
          float timber = max(between(uTimber, vWay.y), between(uTrestle, vWay.y));
          float damp = port * (1.0 - timber) * smoothstep(0.42, 0.62, 0.65 * cloud + 0.35 * chips.z);
          float pool = 0.0;
          for (int i = 0; i < ${quay.puddles.length}; i++) {
            vec2 at = (vWay.xy - uPools[i].xy) / uPools[i].zw;
            float turn = atan(at.x, at.y);
            pool = max(pool, 1.0 - smoothstep(0.86, 1.0, length(at) + 0.09 * sin(turn * 3.0 + float(i)) + 0.06 * sin(turn * 7.0) + 0.22 * (chips.z - 0.5)));
          }
          pool *= port;
          road *= 1.0 - port * 0.3 - 0.3 * damp;
          road = mix(road, vec3(0.012, 0.016, 0.02), 0.85 * pool);
          float planks = max(between(uLake, vWay.y), timber);
          float paper = between(uComic, vWay.y);
          float ride = between(uRide, vWay.y);
          // In the gallery: slabs of blue stone, worn smooth.
          float marble = between(uArcade, vWay.y);
          float park = step(uArcade.y, vWay.y) * step(vWay.y, uMount.x);
          float stoned = between(uTown, vWay.y) * (1.0 - timber) * (1.0 - marble) * (1.0 - park);
          // Through the wood: trodden earth with two ruts, moss in the middle and needles along the sides.
          float wild = smoothstep(uWood.x, uWood.x + 9.0, vWay.y) * smoothstep(uWood.y, uWood.y - 9.0, vWay.y);
          float rut = exp(-pow((abs(vWay.x + 0.5 * sin(vWay.y * 0.05)) - 1.5) / 0.75, 2.0));
          vec3 earth = mix(vec3(0.2, 0.125, 0.068), vec3(0.115, 0.07, 0.04), 0.75 * rut) * (0.4 + 0.75 * grain + 0.5 * cloud);
          earth = mix(earth, vec3(0.115, 0.15, 0.04) * (0.5 + 0.9 * grain), (1.0 - rut) * smoothstep(0.42, 0.62, 0.55 * chips.z + 0.5 * cloud) * 0.8);
          // On the clay: ochre, swept smooth, with the prints of narrow tyres all over it.
          float clay_ = smoothstep(uClay.x - 4.0, uClay.x + 8.0, vWay.y) * smoothstep(uClay.y, uClay.y - 9.0, vWay.y);
          float prints = 0.0;
          for (int i = 0; i < 3; i++) {
            float at_ = vWay.x - vWay.z * 0.7 + 1.5 * sin(vWay.y * (0.061 + 0.017 * float(i)) + float(i) * 2.1);
            prints = max(prints, (1.0 - smoothstep(0.05, 0.09 + aa, abs(at_))) * (0.45 + 0.55 * step(0.45, fract(vWay.y / 0.16)) * (1.0 - smoothstep(0.05, 0.16, fwidth(vWay.y)))));
          }
          earth = mix(earth, mix(vec3(0.33, 0.175, 0.082), vec3(0.235, 0.118, 0.056), smoothstep(0.35, 0.65, cloud)) * (0.5 + 0.6 * grain + 0.25 * chips.z) * (1.0 - 0.4 * prints), clay_);
          road = mix(road, earth, wild);
          // Up round the ice: strawberry icing with sprinkles in it.
          float iced = smoothstep(uIcing.x, uIcing.x + 1.2 + 0.8 * sin(vWay.x * 2.1), vWay.y) * step(vWay.y, uIcing.y);
          vec2 slab = vWay.xy / 1.125;
          slab.y += 0.5 * mod(floor(slab.x), 2.0);
          vec2 seam = min(fract(slab), 1.0 - fract(slab)) * 1.125;
          float laid_ = 1.0 - smoothstep(0.006, 0.02 + aa, min(seam.x, seam.y));
          road = mix(road, mix(vec3(0.36, 0.33, 0.29), vec3(0.2, 0.17, 0.165), step(0.72, dice(floor(slab)))) * (0.78 + 0.2 * dice(floor(slab) + 7.0) + 0.12 * grain + 0.22 * (cloud - 0.5)) * (1.0 - 0.6 * laid_), marble);
          road = mix(road, vec3(0.62, 0.24, 0.27) * (0.82 + 0.16 * grain + 0.16 * cloud), iced);
          for (int i = 0; i < 2; i++) {
            vec2 q = vWay.xy / 0.42 + float(i) * vec2(0.37, 0.61);
            vec2 cell = floor(q);
            float own = dice(cell + float(i) * 13.0);
            vec2 p = (fract(q) - 0.5) * 0.42;
            float a = own * 6.283;
            p = vec2(cos(a) * p.x + sin(a) * p.y, cos(a) * p.y - sin(a) * p.x);
            float grainy = 1.0 - smoothstep(0.02, 0.02 + aa, length(vec2(max(abs(p.x) - 0.075, 0.0), p.y)));
            vec3 hue = clamp(abs(fract(own * 7.0 + vec3(0.0, 0.667, 0.333)) * 6.0 - 3.0) - 1.0, 0.0, 1.0);
            road = mix(road, mix(hue, vec3(1.0), 0.18) * 0.75, iced * grainy * step(0.35, own));
          }
          // Planks across the road, each of its own tint.
          float plank = vWay.y / 0.24;
          float gapped = smoothstep(0.0, 0.07 + fwidth(plank), min(fract(plank), 1.0 - fract(plank)));
          road = mix(road, vec3(0.2, 0.125, 0.075) * (0.55 + 0.5 * dice(vec2(floor(plank), 3.0)) + 0.5 * texture2D(uGrain, vWay.xy * vec2(0.05, 1.4)).r) * (0.3 + 0.7 * gapped), planks);
          // The ride of the fair: painted boards, worn down to the wood where everybody goes, and a pair of steel rails in them.
          float deal = vWay.y / 0.3;
          float gap_ = mix(0.8, smoothstep(0.0, 0.05 + fwidth(deal), min(fract(deal), 1.0 - fract(deal))), 1.0 - smoothstep(0.3, 0.9, fwidth(deal)));
          float bare = smoothstep(0.3, 0.75, 0.5 * texture2D(uGrain, vWay.xy * vec2(0.05, 1.2)).r + 0.55 * cloud + 0.3 * exp(-beside * beside * 0.5));
          vec3 boards = mix(mix(vec3(0.24, 0.028, 0.03), vec3(0.38, 0.3, 0.2), step(0.5, fract(vWay.y / 9.6))), vec3(0.23, 0.145, 0.085), bare) * (0.7 + 0.45 * dice(vec2(floor(deal), 5.0)) + 0.25 * grain) * (0.25 + 0.75 * gap_);
          float steel_ = 1.0 - smoothstep(0.045, 0.045 + aa, abs(abs(vWay.x) - 1.5));
          float slot_ = 1.0 - smoothstep(0.1, 0.1 + aa, abs(abs(vWay.x) - 1.5));
          road = mix(road, mix(boards * (1.0 - 0.75 * slot_), vec3(0.24, 0.25, 0.28), steel_), ride);
          // The comic book: white paper, and what the pen made of it. Strokes that run along, and a gutter between two pictures.
          if (paper > 0.5) {
            float own_ = floor((vWay.x + 6.0) / 0.36);
            float run_ = vWay.y * 0.045 + dice(vec2(own_, 2.0)) * 9.0;
            float who_ = dice(vec2(own_, floor(run_)));
            float fat_ = (0.03 + 0.07 * who_) * smoothstep(0.0, 0.6, fract(run_)) * smoothstep(0.97, 0.9, fract(run_)) * step(0.62, who_);
            float pen = (1.0 - smoothstep(fat_ - aa, fat_ + aa, abs(fract((vWay.x + 6.0) / 0.36) - 0.5) * 0.36)) * step(0.004, fat_);
            vec2 print_ = mat2(0.7071, 0.7071, -0.7071, 0.7071) * vWay.xy / 0.3;
            float tone_ = smoothstep(1.7, 0.1, rim) * 0.3;
            float fine_ = max(fwidth(print_.x), fwidth(print_.y));
            float size_ = sqrt(tone_) * 0.68;
            pen = max(pen, mix(1.0 - smoothstep(size_ - fine_, size_ + fine_, length(fract(print_) - 0.5)), tone_, smoothstep(0.4, 1.0, fine_)) * step(0.02, tone_));
            float page_ = abs(fract(vWay.y / 24.0) - 0.5) * 24.0;
            float line_ = fwidth(vWay.y);
            pen = max(pen, (1.0 - smoothstep(0.13, 0.13 + line_, abs(page_ - 0.55))));
            pen *= step(0.42, page_);
            pen = max(pen, 1.0 - smoothstep(0.09, 0.09 + aa, abs(rim - 0.34)));
            // White on black at night, and in the last part black on white again, with stripes of two inks along the edge.
            float dark_ = between(uPages, vWay.y);
            vec3 sheet_ = mix(vec3(0.93, 0.89, 0.8) * (0.95 + 0.08 * grain), vec3(0.016, 0.018, 0.028), dark_);
            float party_ = step(uPages.y, vWay.y) * (1.0 - smoothstep(1.02, 1.02 + aa, rim)) * step(0.34, rim);
            sheet_ = mix(sheet_, mix(vec3(0.95, 0.6, 0.02), vec3(0.8, 0.05, 0.03), step(0.5, fract(vWay.y / 2.4 + vWay.x * 0.25))), party_);
            road = mix(sheet_, mix(vec3(0.012), vec3(0.8, 0.77, 0.7), dark_), pen);
          }
          // Real cobbles, scanned in Antwerp; wheels have polished their crowns.
          vec3 laid = settsRelief(vWay.xy);
          float near_ = 1.0 - smoothstep(0.05, 0.2, max(fwidth(vWay.x), fwidth(vWay.y)));
          float stone = mix(0.8, laid.z, near_);
          float polish = near_ * smoothstep(0.5, 0.8, laid.z);
          road = mix(road, setts(vWay.xy) * (0.62 + 0.55 * cloud + 0.2 * grain), stoned);
          // The road down the hill of the arts is a flight of broad steps: a pale edge on every one.
          float stair = fract(vWay.y / 1.4);
          float step_ = between(uMount, vWay.y) * (1.0 - smoothstep(0.13, 0.14 + fwidth(vWay.y) / 1.4, stair)) * (1.0 - smoothstep(0.1, 0.4, fwidth(vWay.y)));
          road *= 1.0 - 0.45 * between(uMount, vWay.y) * smoothstep(0.86, 0.99, stair);
          road = mix(road, vec3(0.5, 0.47, 0.41) * (0.75 + 0.4 * grain), 0.85 * step_);
          // Icing sugar that blew over from Waffletown gathers at the sides and in the joints.
          float blown = stoned * clamp(smoothstep(1.25, 0.15, rim + 1.7 * (cloud - 0.5) + 0.8 * (chips.z - 0.5)) + 0.3 * near_ * (1.0 - stone) * smoothstep(0.5, 0.7, chips.z), 0.0, 1.0);
          road = mix(road, vec3(0.78, 0.72, 0.62) * (0.8 + 0.3 * grain), 0.8 * blown);
          // Over the roof in Bruges it goes on pantiles.
          float tiled = step(abs(vWay.y - ${track.roof.toFixed(1)}), 11.0) * smoothstep(0.04, 0.1, vAt.y);
          vec2 pan = vec2(vWay.x / 0.3, vWay.y / 0.36);
          float panAA = max(fwidth(pan.x), fwidth(pan.y));
          float wave_ = mix(0.6, 0.5 + 0.5 * cos(fract(pan.x) * 6.2832), 1.0 - smoothstep(0.2, 0.6, panAA));
          float lap = mix(0.8, smoothstep(0.0, 0.22, fract(pan.y * sign(vWay.y - ${track.roof.toFixed(1)}))), 1.0 - smoothstep(0.2, 0.6, panAA));
          road = mix(road, mix(vec3(0.36, 0.1, 0.045), vec3(0.22, 0.075, 0.05), dice(floor(pan))) * (0.4 + 0.75 * wave_) * (0.45 + 0.6 * lap) * (0.6 + 0.4 * grain + 0.3 * cloud), tiled);
          // Waffletown is paved with dark cobbles, wet from the steam, with icing sugar in the joints and swept to the sides.
          float baked = between(uSweet, vWay.y);
          vec2 sett = vWay.xy / vec2(0.42, 0.29);
          sett.x += 0.5 * mod(floor(sett.y), 2.0) + 0.12 * sin(floor(sett.y) * 2.3);
          vec2 inSett = fract(sett);
          vec2 joint = min(inSett, 1.0 - inSett) * vec2(0.42, 0.29);
          float setAA = max(fwidth(vWay.x), fwidth(vWay.y));
          float close_ = 1.0 - smoothstep(0.04, 0.16, setAA);
          float round_ = min(joint.x, joint.y) - 0.02 * (chips.z - 0.4);
          float crown = mix(0.84, smoothstep(0.006, 0.06 + setAA, round_), close_);
          float toast = dice(floor(sett));
          vec3 cobbled = mix(mix(vec3(0.07, 0.05, 0.04), vec3(0.21, 0.145, 0.1), toast), vec3(0.13, 0.12, 0.115), step(0.72, dice(floor(sett) + 3.0))) * (0.55 + 0.5 * grain + 0.35 * cloud) * (0.25 + 0.85 * crown);
          float powder = baked * clamp(0.5 * (1.0 - crown) * smoothstep(0.35, 0.7, cloud + 0.2 * chips.z) + smoothstep(1.35, 0.2, rim + 1.7 * (cloud - 0.5) + 0.8 * (chips.z - 0.5)) + 0.16 * smoothstep(0.62, 0.72, chips.z), 0.0, 1.0);
          float wet_ = baked * (1.0 - powder) * smoothstep(0.35, 0.75, 0.55 * cloud + 0.45 * toast + 0.15);
          road = mix(road, mix(cobbled, vec3(0.8, 0.77, 0.71) * (0.8 + 0.3 * grain), powder * 0.92), baked);
          float height_ = baked * 0.6 * crown * close_ * (1.0 - 0.7 * powder);
          // Pools of caramel.
          float syrup = 0.0;
          for (int i = 0; i < ${track.syrup.length}; i++) {
            vec2 at = vec2(vWay.x - uSyrup[i].y, vWay.y - uSyrup[i].x);
            float turn = atan(at.x, at.y);
            syrup = max(syrup, 1.0 - smoothstep(0.93, 1.0, length(at / vec2(1.75, 2.3)) + 0.08 * sin(turn * 5.0 + 1.0) + 0.06 * sin(turn * 3.0)));
          }
          syrup *= baked;
          road = mix(road, vec3(0.3, 0.085, 0.008), syrup);
          float lit_ = mix(1.0, sunlit(vAt), max(step(uSweet.x - 25.0, vWay.y) * step(vWay.y, uSweet.y + 25.0), step(uTown.x - 25.0, vWay.y) * step(vWay.y, uTown.y + 25.0)));
          // What makes the ground run by: seams in the tarmac and dashes along both sides, and a course of pale stones
          // across the cobbles. Worn by noise, and far away they melt into their average instead of flickering.
          float plain_ = (1.0 - planks) * (1.0 - paper) * (1.0 - ride) * (1.0 - wild) * (1.0 - stoned) * (1.0 - baked) * (1.0 - iced) * (1.0 - marble) * (1.0 - disco) * (1.0 - deep) * (1.0 - cosmic_);
          float along = fwidth(vWay.y) + 1e-4;
          float blur_ = clamp(along * 0.6, 0.0, 1.0);
          float worn_ = smoothstep(0.25, 0.6, 0.55 * cloud + 0.45 * chips.z + 0.12);
          float seam_ = abs(fract(vWay.y / 6.0 + 0.012 * sin(vWay.x * 2.3)) - 0.5) * 6.0;
          float tar = 1.0 - smoothstep(0.035, 0.05 + along, seam_);
          float patch_ = step(0.62, dice(floor(vec2(vWay.x / 3.0 + 7.0, vWay.y / 6.0 + 0.5))));
          road *= 1.0 + uMarks * plain_ * (0.16 * patch_ - 0.55 * tar * (1.0 - blur_));
          float dash = mix(smoothstep(0.0, along, 0.8 - abs(fract(vWay.y / 4.0) - 0.5) * 4.0), 0.4, blur_) * (1.0 - smoothstep(0.05, 0.05 + aa, abs(rim - 1.05)));
          road = mix(road, vec3(0.62, 0.6, 0.55) * (0.7 + 0.4 * grain), uMarks * plain_ * dash * worn_ * 0.75);
          float course = 1.0 - smoothstep(0.2, 0.22 + along, abs(fract(vWay.y / 6.0) - 0.5) * 6.0);
          road = mix(road, road * 1.55 + vec3(0.035, 0.03, 0.024), uMarks * max(stoned, baked * 0.8) * mix(course, 0.07, blur_) * (1.0 - 0.6 * blown));
          float ring_ = 1.0 - smoothstep(0.1, 0.5, abs(fract(vWay.y / 7.0) - 0.5) * 7.0);
          road *= 1.0 - uMarks * 0.3 * (deep + wild) * ring_ * (1.0 - blur_) * smoothstep(0.35, 0.6, chips.z);
          road *= 1.0 - 0.62 * rubber * (1.0 - paper) * (1.0 - 0.6 * max(max(max(ride, stoned), iced), max(baked, 1.5 * tiled)));
          // Outside a corner a band in the blue of the water, inside it a kerb.
          float strip = (1.0 - clay_) * (1.0 - paper) * (1.0 - ride) * (1.0 - smoothstep(0.42, 0.42 + aa, rim));
          road = mix(road, vec3(0.09, 0.36, 0.42) * (0.7 + 0.5 * grain), strip * smoothstep(0.24, 0.27, -inner) * (1.0 - baked));
          float block = step(0.5, fract(vWay.y / 1.2));
          road = mix(road, mix(vec3(0.5, 0.03, 0.025), vec3(0.7), block) * (0.7 + 0.45 * grain), strip * smoothstep(0.4, 0.43, inner) * (1.0 - baked));
          // A kerb in red and cream.
          road = mix(road, mix(vec3(0.42, 0.035, 0.03), vec3(0.76, 0.66, 0.5), step(0.5, fract(vWay.y / 0.8))) * (0.75 + 0.4 * grain), strip * baked * (1.0 - 0.75 * powder));
          road = mix(road, vec3(0.72) * (0.75 + 0.4 * grain), edge * 0.9 * (1.0 - clay_) * (1.0 - paper) * (1.0 - ride));
          // The child: over its lower lip and its teeth, and then on the tongue.
          float bite = vWay.y - ${track.kid.toFixed(1)} - 0.02 * vWay.x * vWay.x;
          float inside_ = 1.0 - step(3.9, bite);
          road = mix(road, vec3(0.7, 0.17, 0.155) * (0.85 + 0.2 * grain), smoothstep(-5.75, -5.6, bite) * inside_);
          float tooth = abs(fract(vWay.x / 1.15) - 0.5) * 2.0;
          road = mix(road, mix(vec3(0.42, 0.07, 0.08), vec3(0.9, 0.86, 0.76), 1.0 - smoothstep(0.82, 0.9, tooth)) * (0.9 + 0.12 * grain), smoothstep(-4.75, -4.65, bite) * inside_);
          float tongue = smoothstep(-3.75, -3.6, bite - 0.05 * vWay.x * vWay.x) * inside_;
          road = mix(road, vec3(0.86, 0.29, 0.31) * (0.72 + 0.4 * grain) * (0.62 + 0.38 * smoothstep(0.02, 0.4, abs(vWay.x))), tongue);
          // Under the crane: hatching, and the shadow of what swings there, darker the lower it hangs.
          vec2 under = vec2(vWay.x - uLoad.y, vWay.y - uLoad.x);
          float zone_ = abs(vWay.y - ${(track.crane - CRANE.ahead).toFixed(1)});
          float hatch = step(zone_, 4.2) * max(step(0.5, fract((vWay.x + vWay.y) / 1.5)) * step(3.0, zone_), step(3.95, zone_));
          road = mix(road, vec3(0.55, 0.36, 0.03) * (0.5 + 0.6 * grain), 0.8 * hatch * step(0.5, rim) * smoothstep(0.25, 0.5, stones.z * 0.5 + cloud * 0.6));
          float edge_ = 0.35 + 0.35 * uLoad.z;
          vec2 off_ = max(abs(under) - vec2(1.65, 1.4) + 0.5 * edge_, 0.0);
          float cast_ = uLoad.w * (1.0 - smoothstep(0.0, edge_, length(off_)));
          road *= 1.0 - 0.85 * cast_;
          road *= (1.0 - 0.4 * dirt * (1.0 - paper)) * (1.0 - 0.94 * disco);
          // The other world: dark glass with sugar in it that glitters.
          float cosmic = uBeyond * between(uDream, vWay.y);
          road = mix(road, mix(vec3(0.05, 0.03, 0.12), vec3(0.16, 0.08, 0.25), cloud) * (0.7 + 0.5 * grain) * (1.0 - 0.3 * rubber), cosmic * step(0.55, rim));
          // Chequered line at the start.
          float over = vWay.y - ${LINE.toFixed(2)};
          float on = step(0.0, over) * step(over, 1.0);
          vec2 square = floor(vec2(vWay.x + 40.0, over) / 0.5);
          road = mix(road, mod(square.x + square.y, 2.0) > 0.5 ? vec3(0.7) : vec3(0.02), on);
          diffuseColor.rgb = road;`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(0.12 + 0.26 * cloud + 0.1 * grain + 0.08 + 0.14 * rubber + 0.5 * max(deep, out_) - 0.38 * cosmic + 0.6 * paper - 0.3 * ride * steel_ + baked * (0.12 + 0.4 * powder) - 0.5 * wet_ - 0.1 * syrup + stoned * (0.1 - 0.24 * polish - 0.16 * smoothstep(0.45, 0.7, cloud) + 0.45 * blown) + 0.25 * wild - 0.45 * iced - 0.34 * damp - 0.9 * pool - (0.2 + 0.12 * smoothstep(0.4, 0.65, cloud)) * marble, 0.05, 1.0);')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = embossed(-vViewPosition, normal, (stones.xy * (1.0 - 0.85 * marble) * (0.022 + 0.13 * out_ * (1.0 - 0.85 * iced) + 0.22 * deep + 0.1 * wild) + chips.xy * 0.45 * deep) * (1.0 - disco) * (1.0 - syrup) * (1.0 - paper) + vec2(dFdx(height_), dFdy(height_)) * 0.05 * (1.0 - syrup) + laid.xy * 0.045 * stoned * (1.0 - 0.8 * blown) * (1.0 - tiled) - (stones.xy * 0.15 - relief(uGrain, vWay.xy * 0.21 + uTime * vec2(0.03, 0.05)).xy * 0.012) * pool);')
        .replace('#include <lights_fragment_end>', `${SHADED_GLSL}\n// The pools of the port mirror the port, not the room the rest of the world shines with.\nreflectedLight.indirectSpecular *= 1.0 - 0.9 * max(pool, 0.6 * damp);`)
        .replace('#include <emissivemap_fragment>', /* glsl */ `#include <emissivemap_fragment>
          // In the fair strings of lamps hang over the boards: a warm pool below every one, and a run of light along the rails.
          float below_ = (fract((vWay.y - uRide.x) / 9.0) - 0.5) * 9.0;
          totalEmissiveRadiance += ride * diffuseColor.rgb * vec3(1.0, 0.62, 0.3) * (0.03 + 0.5 * exp(-below_ * below_ * 0.16 - vWay.x * vWay.x * 0.05));
          // Hanging over, the looping has no daylight on it: its own lamps shine on the road.
          totalEmissiveRadiance += between(uLoop, vWay.y) * diffuseColor.rgb * 0.9 * smoothstep(0.0, 0.3, min(vWay.y - uLoop.x, uLoop.y - vWay.y) / (uLoop.y - uLoop.x));
          // The slabs are worn to a shine: the lit shops stand in them upside down, one arch for every bay.
          float bay_ = abs(fract((vWay.y - uArcade.x) / 4.3) - 0.5) * 2.0;
          float shop_ = (1.0 - smoothstep(0.42, 0.72, bay_ + 0.12 * (chips.z - 0.5))) * smoothstep(1.2, 4.3, abs(vWay.x)) * (0.55 + 0.45 * smoothstep(0.35, 0.65, cloud));
          totalEmissiveRadiance += marble * vec3(0.5, 0.25, 0.075) * 0.5 * shop_ * (1.0 - 0.6 * laid_) * (1.0 - between(uFlip, vWay.y));
          totalEmissiveRadiance += marble * vec3(0.2, 0.3, 0.42) * 0.12 * (1.0 - smoothstep(0.5, 2.6, abs(vWay.x + 0.5 * (cloud - 0.5)))) * (1.0 - between(uFlip, vWay.y));
          totalEmissiveRadiance += between(uFlip, vWay.y) * diffuseColor.rgb * 0.5;
          totalEmissiveRadiance += between(uRoll, vWay.y) * diffuseColor.rgb * 0.7 * smoothstep(0.0, 0.3, min(vWay.y - uRoll.x, uRoll.y - vWay.y) / (uRoll.y - uRoll.x));
          // The open iron glows on the road below it.
          float hearth = exp(-pow((vWay.y - ${track.iron.toFixed(1)}) / 9.0, 4.0)) * (0.85 + 0.15 * sin(uTime * 1.7));
          totalEmissiveRadiance += hearth * vec3(1.0, 0.33, 0.07) * diffuseColor.rgb * 1.1;
          if (cosmic > 0.5) {
            vec2 grid = vWay.xy / 0.55;
            vec2 cell = floor(grid);
            float h = dice(cell);
            float fine = 1.0 - smoothstep(0.15, 0.6, max(fwidth(grid.x), fwidth(grid.y)));
            float speck = step(0.72, h) * (1.0 - smoothstep(0.03, 0.09, length(fract(grid) - 0.25 - 0.5 * vec2(h, dice(cell + 5.0)))));
            totalEmissiveRadiance += speck * fine * (0.6 + 0.4 * sin(uTime * 3.0 + h * 50.0)) * mix(vec3(1.0, 0.75, 0.45), vec3(0.6, 0.75, 1.0), step(0.86, h)) * 0.9;
            // Rings of light that run ahead.
            totalEmissiveRadiance += vec3(0.5, 0.16, 0.6) * 0.45 * smoothstep(0.93, 1.0, 1.0 - abs(fract(vWay.y / 14.0 - uTime * 1.1) - 0.5) * 2.0);
          }
          // Arrows in the caramel, as light as honey.
          totalEmissiveRadiance += syrup * vec3(0.8, 0.26, 0.02) * (0.1 + 0.4 * pow(0.5 + 0.5 * sin(vWay.y * 2.4 + sin(vWay.x * 1.7) * 0.9 - mod(uTime, 6.2831853) * 7.0), 3.0));
          totalEmissiveRadiance += vGlow * diffuseColor.rgb * 2.0 * (1.0 - 0.8 * cast_);
          if (port > 0.01) {
            // The lamps of the port, upside down in the wet: long streaks on the asphalt, whole lights in a pool.
            vec3 toEye = normalize(vViewPosition);
            vec3 away = inverseTransformDirection(reflect(-toEye, normal), viewMatrix);
            float glance = pow(1.0 - clamp(dot(toEye, normal), 0.0, 1.0), 4.0);
            vec2 sky = vec2(atan(away.x, away.z) * 7.0, away.y * mix(3.0, 8.0, pool));
            vec2 spot_ = fract(sky) - 0.5;
            float who = dice(floor(sky));
            float shine_ = step(0.62, who) * exp(-dot(spot_ * vec2(7.0, 4.0), spot_ * vec2(7.0, 4.0))) * step(0.0, away.y) * smoothstep(1.0, 0.25, away.y);
            vec3 tint = mix(vec3(1.0, 0.55, 0.2), vec3(0.75, 0.88, 1.0), step(0.85, who));
            vec3 mirrored = mix(vec3(0.16, 0.11, 0.08), vec3(0.025, 0.035, 0.06), smoothstep(0.0, 0.45, away.y)) + tint * shine_ * 1.5 + vGlow * 0.12;
            totalEmissiveRadiance += mirrored * (0.05 + 0.95 * glance) * (0.3 * damp * (1.0 - pool) + pool) * port;
          }
          if (disco > 0.5) {
            // Tiles of light that change with the music.
            vec2 tile = vec2(vWay.x / 1.5, (vWay.y - uDisco.x) / 1.5);
            vec2 cell = floor(tile);
            float beat = floor(uTime * 2.05 + 0.5 * dice(cell + 2.0));
            float h = dice(cell + beat * 7.0);
            vec2 rimmed = abs(fract(tile) - 0.5);
            float pane = 1.0 - smoothstep(0.44, 0.47, max(rimmed.x, rimmed.y));
            vec3 hue = clamp(abs(fract(h + 0.13 * beat + vec3(0.0, 0.667, 0.333)) * 6.0 - 3.0) - 1.0, 0.0, 1.0);
            float lit = step(0.48, dice(cell + beat + 31.0));
            totalEmissiveRadiance += pane * (0.02 + 0.55 * lit * (1.0 - 0.55 * fract(uTime * 2.05)) * (1.15 - 0.9 * max(rimmed.x, rimmed.y))) * mix(hue, vec3(1.0), 0.12);
          }
          // Arrows on the belt that runs up, and the plates that push.
          float up = max(between(uClimb, vWay.y), max(between(uBelt, vWay.y), max(between(uSling, vWay.y), between(uSling2, vWay.y))));
          float arrow = fract((vWay.y - abs(vWay.x) * 0.8 - uTime * 9.0) / 5.0);
          totalEmissiveRadiance += up * smoothstep(0.0, 0.05, arrow) * (1.0 - smoothstep(0.12, 0.17, arrow)) * step(abs(vWay.x), 1.5) * vec3(1.0, 0.5, 0.08) * 0.5;
          for (int i = 0; i < ${track.plates.length}; i++) {
            vec2 on = vec2(vWay.x - uPlates[i].y, vWay.y - uPlates[i].x);
            if (abs(on.x) > 1.25 || abs(on.y) > 1.6) continue;
            float wave = fract((on.y - abs(on.x) * 0.9) / 1.05 - uTime * 2.5);
            totalEmissiveRadiance += vec3(0.05, 0.75, 1.0) * (0.12 + 1.5 * step(0.55, wave) + 1.2 * step(1.13, max(abs(on.x), abs(on.y) * 0.75)));
          }`);
    };
    const road = pieces(track, material, (from, to) => {
      const g = sweep(track, [[-HALF_WIDTH, 0], [-2.6, 0], [-1.3, 0], [0, 0], [1.3, 0], [2.6, 0], [HALF_WIDTH, 0]], from, to);
      return g.setAttribute('aGlow', new BufferAttribute(mine.shine(g.attributes.aWay as BufferAttribute), 3));
    });
    road.name = 'Road';
    return road;
  }

  /** Barriers on both sides, made of whatever belongs to the place they run through. */
  private rails(grain: DataTexture, mine: Lamplight): Group {
    const h = HALF_WIDTH;
    const section: Section = [[h, 0], [h + 0.03, 0.2], [h + 0.07, RAIL - 0.04], [h + 0.1, RAIL], [h + 0.24, RAIL], [h + 0.28, RAIL - 0.04], [h + 0.31, 0], [h + 0.31, -DECK]];
    const both = (from: number, to: number): BufferGeometry => {
      const far: number[] = [];
      const g = mergeGeometries([1, -1].map((side) => {
      const line = section.map(([lat, up]) => [lat * side, up] as const);
      const g = sweep(this.track, side > 0 ? line : line.reverse(), from, to);
      const way = g.attributes.aWay!;
      const n = section.length;
      far.push(...farther(g).map((v) => v + (side > 0 ? 0 : way.count)));
      for (let i = 0; i < way.count; i++) {
        const c = side > 0 ? i % n : n - 1 - (i % n);
        // Height plus 2, with a sign for the way the text runs; it passes through 0 on top.
        // In Waffletown only a low rim of cream is left: half waffles stand in it.
        const tall = section[c]![1];
        // On the wooden road round the belfry there is a fence, and only a beam along the edge of the planks.
        const [icing, planks] = [[this.track.court[0], this.track.waffles[1]], [this.track.belfry[0] + 4, this.track.drop[1] - 3]].map((r) => this.track.within(r as [number, number], way.getY(i)));
        const up = icing || planks ? Math.min(tall, tall >= RAIL ? 0.1 : 0.08) : tall;
        way.setX(i, (up + 2) * side * (c < 4 ? -1 : 1));
        // At the Flemish fair something else stands along the road: a counter, cushions, doughnuts.
        const other = [this.track.shoot, this.track.floor, this.track.balls].some((r) => this.track.within(r, way.getY(i)));
        g.attributes.position!.setY(i, g.attributes.position!.getY(i) + up - tall - (other ? 1.2 : 0));
      }
      return g.setAttribute('aGlow', new BufferAttribute(mine.shine(way as BufferAttribute, (HALF_WIDTH + 0.1) * side), 3));
      }));
      g.userData.far = far;
      return g;
    };
    const material = new MeshStandardMaterial({ roughness: 0.42, metalness: 0 });
    material.onBeforeCompile = (shader) => {
      const { track } = this;
      // From, to and theme of every stretch; the hall itself is theme 0.
      const themes: readonly (readonly [readonly [number, number], number])[] = [
        [track.disco, 1], [[track.shaft[0], track.climb[1]], 2], [track.yard, 3], [track.lake, 4], [track.wood, 5], [track.clay, 15], [track.comic, 16], [track.town, 7], [[track.belfry[0] + 4, track.drop[1] - 3], 4], [[track.square[0], track.town[1]], 8], [[track.arcade[0] - 2, track.arcade[1] + 2], 14], [[track.fair[0], track.sugar], 9], [[track.sugar, track.tower[1]], 10], [[track.court[0], track.waffles[1]], 11], [[track.waffles[1], track.door + 1], 13], [[track.loop[0] - RING.belt, track.loop[1] + 20], 12], [[track.roll[0] - TWIST.belt, track.roll[1] + 14], 12],
      ];
      Object.assign(shader.uniforms, { uGrain: { value: grain }, uTime: this.time, uBeyond: this.beyond, uThemes: { value: themes.map(([r, k]) => new Vector3(r[0], r[1], k)) } });
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aWay, aGlow;\nvarying vec3 vWay, vGlow;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWay = aWay;\nvGlow = aGlow;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>\nuniform sampler2D uGrain;\nuniform float uTime, uBeyond;\nuniform vec3 uThemes[${themes.length}];\nvarying vec3 vWay, vGlow;\nfloat dice(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }\n${THEMES_GLSL}`)
        .replace('#include <map_fragment>', /* glsl */ `
          ${apart(this.track)}
          float theme = 0.0;
          for (int i = 0; i < ${themes.length}; i++) if (vWay.y > uThemes[i].x && vWay.y < uThemes[i].y) theme = uThemes[i].z;
          if (theme > 12.5 && theme < 13.5 && uBeyond < 0.5) theme = 0.0;
          // Height above the road; on top of the barrier it is below 0.
          float up = abs(vWay.x) - 2.0;
          vec3 shining = vec3(0.0);
          vec2 finish = vec2(0.55, 0.0);
          diffuseColor.rgb = boarding(theme, vWay.y, up, max(fwidth(vWay.y), 1e-4), max(fwidth(vWay.x), 1e-4), shining, finish);`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = finish.x;')
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = finish.y;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += shining + vGlow * diffuseColor.rgb * 1.5;');
    };
    const rails = pieces(this.track, weather(material, { splash: 0.2, dirt: 0.4, rubs: 0.8 }), both);
    rails.name = 'Rails';
    return rails;
  }

  /** Walls with a band, columns, and trusses under a dark roof. */
  private shell(kit: SignKit): void {
    const m = new Matrix4();
    const { x, z, roof } = HALL;
    // The wall on the right has a gap high up, where the karts fly out, and a door where they come back.
    const exit = { from: -22, to: -9, low: 8.4 };
    const door = { from: 12, to: 25, high: 5.8 };
    for (const [w, turn, px, pz] of [[x * 2, 0, 0, -z], [x * 2, Math.PI, 0, z], [z * 2, Math.PI / 2, -x, 0], [z * 2, -Math.PI / 2, x, 0]] as const) {
      m.makeRotationY(turn).setPosition(px, 0, pz);
      const right = px > 0;
      const spans: readonly (readonly [number, number, number, number])[] = right
        ? [[-w / 2, exit.from, 0, roof], [exit.from, exit.to, 0, exit.low], [exit.to, door.from, 0, roof], [door.from, door.to, door.high, roof], [door.to, w / 2, 0, roof]] : [[-w / 2, w / 2, 0, roof]];
      for (const [a, b, low, high] of spans) {
        const [mid, wide] = [(a + b) / 2, b - a];
        kit.box(m, [wide, high - low, 0.1], [mid, (low + high) / 2, -0.15], PAINT.wall);
        // Inside everything is black, so that the light has the room to itself.
        kit.box(m, [wide, high - low, 0.1], [mid, (low + high) / 2, -0.05], PAINT.black);
        // Outside: a dark foot, a band in the colour of the house and a roof edge.
        if (low === 0) kit.box(m, [wide, 1.2, 0.06], [mid, 0.6, -0.23], PAINT.dark);
        if (high === roof) kit.box(m, [wide, 1.1, 0.12], [mid, roof - 0.4, -0.25], PAINT.band);
        for (let c = Math.ceil(a / 4) * 4; c < b; c += 4) kit.box(m, [0.12, high - low, 0.05], [c, (low + high) / 2, -0.22], PAINT.beam);
        if (low === 0) kit.box(m, [wide, 1.9, 0.06], [mid, 0.95, 0.03], PAINT.dark);
        // Seams between the wall panels, and a beam on top.
        for (const y of [3.4, 5.4, 7.4]) if (y > low) kit.box(m, [wide, 0.035, 0.02], [mid, y, 0.01], PAINT.seam);
        if (high === roof) kit.box(m, [wide, 1.1, 0.5], [mid, roof - 1.3, 0.25], PAINT.seam);
      }
      for (let c = -w / 2; c <= w / 2 + 0.1; c += w / Math.round(w / 12.2)) {
        if (right && c > door.from && c < door.to) continue;
        const tall = right && c > exit.from && c < exit.to ? exit.low : roof;
        kit.box(m, [0.6, tall, 0.5], [c, tall / 2, 0.25], PAINT.dark);
      }
      if (!right) continue;
      // Frames of the door and of the gap.
      for (const c of [door.from, door.to]) kit.box(m, [0.3, door.high, 0.6], [c, door.high / 2, 0], PAINT.gold);
      kit.box(m, [door.to - door.from + 0.3, 0.3, 0.6], [(door.from + door.to) / 2, door.high, 0], PAINT.gold);
      kit.box(m, [exit.to - exit.from, 0.2, 0.6], [(exit.from + exit.to) / 2, exit.low, 0], PAINT.red);
    }
    m.identity();
    // The roof, open above the last part of the climb.
    const edge = HOLE.from;
    for (const [a, b, c, d] of [[-x, edge, -z, z], [edge, x, -z, exit.from], [edge, x, exit.to, z]] as const) kit.box(m, [b - a, 0.2, d - c], [(a + b) / 2, roof + 0.1, (c + d) / 2], PAINT.dark);
    for (const c of [exit.from, exit.to]) kit.box(m, [x - edge, 0.5, 0.24], [(x + edge) / 2, roof - 0.1, c], PAINT.gold);
    kit.box(m, [0.24, 0.5, exit.to - exit.from], [edge, roof - 0.1, (exit.from + exit.to) / 2], PAINT.gold);
    for (let t = -x + 6.1; t < x; t += 12.2) {
      const parts: readonly (readonly [number, number])[] = t > edge - 2 ? [[-z, exit.from], [exit.to, z]] : [[-z, z]];
      for (const [a, b] of parts) for (const y of [0.25, 1.7]) kit.box(m, [0.16, 0.16, b - a], [t, roof - y, (a + b) / 2], PAINT.steel);
      for (let k = -z + 1.5; k < z; k += 3) {
        if (parts.length > 1 && k > exit.from - 1 && k < exit.to + 1) continue;
        const brace = new Matrix4().makeRotationY(Math.PI / 2).setPosition(t, roof - 0.98, k);
        kit.box(brace, [0.08, 2.05, 0.08], [0, 0, 0], PAINT.steel, Math.round((k + z) / 3) % 2 === 0 ? 0.78 : -0.78);
      }
    }
  }

  /** Rows of fluorescent tubes the length of the hall. */
  private lights(): InstancedMesh {
    const spots: [number, number][] = [];
    for (let b = -HALL.z + 5; b < HALL.z - 3; b += 9) for (let a = -HALL.x + 4; a < HALL.x - 3; a += 4.4) if (a < HOLE.from - 2 || b < HOLE.low || b > HOLE.high) spots.push([a, b]);
    const lamp = new InstancedMesh(new PlaneGeometry(2.7, 0.26).rotateX(Math.PI / 2), new MeshBasicMaterial({ color: new Color(0xaebcff).multiplyScalar(1.5) }), spots.length);
    const m = new Matrix4();
    spots.forEach(([a, b], i) => lamp.setMatrixAt(i, m.makeTranslation(a, HALL.roof - 1.95, b)));
    lamp.name = 'Lamps';
    return lamp;
  }

  /** Black columns wherever there is room between the stretches, with padding below and now and then an extinguisher. */
  private columns(kit: SignKit): void {
    const m = new Matrix4();
    let n = 0;
    for (let x = -HALL.x + 12.2; x < HALL.x - 6; x += 12.2) {
      for (let z = -HALL.z + 9.2; z < HALL.z - 5; z += 9) {
        if (this.below(x, z, 99, HALF_WIDTH + 1.3) || BOTTLES.some(([bx, bz]) => Math.hypot(bx - x, bz - z) < 3)) continue;
        m.makeTranslation(x, 0, z);
        kit.box(m, [0.7, HALL.roof, 0.7], [0, HALL.roof / 2, 0], PAINT.dark);
        kit.box(m, [0.95, 1.5, 0.95], [0, 0.75, 0], PAINT.steel);
        if (n++ % 2 === 0) for (const side of [-1, 1]) kit.box(m, [0.16, 0.5, 0.16], [0, 2.1, side * 0.43], PAINT.red);
      }
    }
  }

  /** White springs that hold the barriers. */
  private springs(): InstancedMesh {
    const { track } = this;
    const spots: [number, number, number][] = [];
    for (let i = 0; i < track.count; i += 4) {
      if (track.within([track.air[0], track.door], i * track.spacing) || Math.abs(track.py[i]!) > 0.04 || Math.abs(track.bank[i]!) > 0.02) continue;
      for (const side of [-1, 1]) {
        const far = side * (HALF_WIDTH + 1.6);
        if (this.below(track.px[i]! - track.tz[i]! * far, track.pz[i]! + track.tx[i]! * far, 3, HALF_WIDTH + 1.1)) continue;
        const out = side * (HALF_WIDTH + 0.33);
        spots.push([track.px[i]! - track.tz[i]! * out, track.pz[i]! + track.tx[i]! * out, Math.atan2(-track.tz[i]! * side, track.tx[i]! * side)]);
      }
    }
    const coil: Vector2[] = [];
    for (let k = 0; k <= 8; k++) coil.push(new Vector2(k % 2 === 0 ? 0.075 : 0.11, k * 0.045));
    const mesh = new InstancedMesh(new LatheGeometry(coil, 7).rotateX(Math.PI / 2).translate(0, 0.27, 0), new MeshStandardMaterial({ color: 0xd9d8d2, roughness: 0.5 }), spots.length);
    const m = new Matrix4();
    spots.forEach(([x, z, turn], i) => mesh.setMatrixAt(i, m.makeRotationY(turn).setPosition(x, 0, z)));
    mesh.name = 'Springs';
    return mesh;
  }

  /** Arches of light over the climb and the big drop, from blue to violet. */
  private neon(): (Mesh | InstancedMesh)[] {
    const { track } = this;
    /** From, to, metres between two arches, and the first and the last colour. */
    const rows: readonly (readonly [number, number, number, number, number])[] = [
      [36, 80, 5.5, 0.5, 0.62], [88, 124, 4, 0.55, 0.88], [132, 164, 8, 0.88, 0.98], [170, 236, 4.4, 0.92, 0.55], [track.door + 6, track.tunnel[0] - 14, 5, 0.47, 0.72], [track.tunnel[1] + 4, track.length - 4, 5, 0.8, 0.9],
    ];
    const spots: [number, number][] = [];
    for (const [from, to, step, a, b] of rows) for (let s = from; s <= to; s += step) spots.push([s, a + ((b - a) * (s - from)) / (to - from)]);
    const [w, h, round] = [HALF_WIDTH + 0.3, 3.7, 1.7];
    const path: Vector3[] = [new Vector3(-w, 0, 0), new Vector3(-w, 1, 0)];
    for (let k = 0; k <= 5; k++) path.push(new Vector3(-w + round - Math.cos((k / 10) * Math.PI) * round, h - round + Math.sin((k / 10) * Math.PI) * round, 0));
    for (let k = 5; k >= 0; k--) path.push(new Vector3(w - round + Math.cos((k / 10) * Math.PI) * round, h - round + Math.sin((k / 10) * Math.PI) * round, 0));
    path.push(new Vector3(w, 1, 0), new Vector3(w, 0, 0));
    // A wave of light runs ahead through the arches, and over the road below them.
    const wave = 'uniform float uTime;\nfloat wave() { return 0.62 + 0.75 * pow(0.5 + 0.5 * sin(float(gl_InstanceID) * 0.55 - uTime * 4.5), 4.0); }';
    const glass = new MeshBasicMaterial();
    glass.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = this.time;
      shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\n${wave}`).replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb *= wave();');
    };
    const arches = new InstancedMesh(new TubeGeometry(new CatmullRomCurve3(path, false, 'catmullrom', 0.3), 30, 0.055, 5), glass, spots.length);
    const pools = new InstancedMesh(new PlaneGeometry(HALF_WIDTH * 2, 5).rotateX(-Math.PI / 2), new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: { uTime: this.time },
      vertexShader: `varying vec2 vAt;\nvarying vec3 vTint;\n${wave}\nvoid main() { vAt = uv * 2.0 - 1.0; vTint = instanceColor * wave(); gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }`,
      fragmentShader: 'varying vec2 vAt;\nvarying vec3 vTint;\nvoid main() { float fall = max(0.0, 1.0 - vAt.y * vAt.y); gl_FragColor = vec4(vTint * fall * fall * (0.035 + 0.13 * min(1.0, vAt.x * vAt.x)), 1.0); }',
    }), spots.length);
    const m = new Matrix4();
    const colour = new Color();
    const spot = KartTrack.createSpot();
    spots.forEach(([s, hue], i) => {
      track.sample(s, spot);
      m.makeRotationY(Math.atan2(spot.tx, spot.tz)).setPosition(spot.x, spot.y + RAIL - 0.1, spot.z);
      arches.setMatrixAt(i, m);
      arches.setColorAt(i, colour.setHSL(hue, 1, 0.5).multiplyScalar(1.7));
      pools.setColorAt(i, colour);
      m.makeRotationFromEuler(new Euler(-Math.atan(spot.slope), Math.atan2(spot.tx, spot.tz), 0, 'YXZ')).setPosition(spot.x, spot.y + 0.035, spot.z);
      pools.setMatrixAt(i, m);
    });
    arches.name = 'Neon';
    pools.name = 'NeonPools';
    pools.renderOrder = 2;
    return [arches, pools, this.lines()];
  }

  /** A line of light round the hall, and one up every other column on the walls. */
  private lines(): Mesh {
    const { x, z, roof } = HALL;
    const m = new Matrix4();
    const parts: BufferGeometry[] = [];
    const add = (size: readonly [number, number, number], at: readonly [number, number, number], hue: number): void => {
      parts.push(paint(new BoxGeometry(...size).translate(...at).applyMatrix4(m), new Color().setHSL(hue, 1, 0.5).getHex()));
    };
    for (const [w, turn, px, pz, hue] of [[x * 2, 0, 0, -z, 0.52], [x * 2, Math.PI, 0, z, 0.88], [z * 2, Math.PI / 2, -x, 0, 0.75], [z * 2, -Math.PI / 2, x, 0, 0.62]] as const) {
      m.makeRotationY(turn).setPosition(px, 0, pz);
      const spans: readonly (readonly [number, number])[] = px > 0 ? [[-w / 2, 11.8], [25.2, w / 2]] : [[-w / 2, w / 2]];
      for (const [a, b] of spans) add([b - a, 0.05, 0.05], [(a + b) / 2, 1.98, 0.07], hue);
      let k = 0;
      for (let c = -w / 2; c <= w / 2 + 0.1; c += w / Math.round(w / 12.2)) {
        if (k++ % 2 === 0 || (px > 0 && c > -23 && c < 26)) continue;
        for (const side of [-0.34, 0.34]) add([0.05, roof - 4, 0.05], [c + side, 2 + (roof - 4) / 2, 0.5], hue + 0.06);
      }
    }
    const mesh = new Mesh(mergeGeometries(parts), new MeshBasicMaterial({ vertexColors: true, color: new Color(1.5, 1.5, 1.5) }));
    mesh.name = 'NeonLines';
    return mesh;
  }

  /** Searchlights: from the floor up into the roof, and from the roof down over the karts, all of them on the move. */
  private searchlights(kit: SignKit): InstancedMesh {
    const { x, z, roof } = HALL;
    const heads: [number, number, number, number][] = [];
    const m = new Matrix4();
    for (let a = -x + 8; a < x - 6; a += 17) {
      for (let b = -z + 7; b < z - 5; b += 13.5) {
        const free = !this.below(a, b, 99, HALF_WIDTH + 3);
        if (!free && (a > HOLE.from - 3 || heads.length % 2 === 0)) continue;
        const from = free ? 0.75 : roof - 2.1;
        m.makeTranslation(a, from, b);
        kit.box(m, [0.5, 0.4, 0.5], [0, free ? -0.2 : 0.2, 0], PAINT.steel);
        if (free) kit.box(m, [0.9, 0.36, 0.9], [0, -0.57, 0], PAINT.dark);
        for (let k = 0; k < (free ? 2 : 1); k++) heads.push([a, from, b, free ? 1 : -1]);
      }
    }
    const long = 17;
    const beam = new CylinderGeometry(0.95, 0.13, long, 16, 1, true).translate(0, long / 2, 0);
    const kind = new Float32Array(heads.length * 3);
    const mesh = new InstancedMesh(beam, new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      blending: AdditiveBlending,
      uniforms: { uTime: this.time },
      vertexShader: /* glsl */ `
        uniform float uTime;
        attribute vec3 aKind;
        varying float vOut, vEdge;
        varying vec3 vTint;
        void main() {
          float a = 0.62 * sin(uTime * (0.55 + 0.3 * aKind.x) + aKind.x * 40.0);
          float b = 0.62 * sin(uTime * (0.42 + 0.25 * aKind.y) + aKind.x * 23.0);
          mat3 lean = mat3(1.0, 0.0, 0.0, 0.0, cos(a), sin(a), 0.0, -sin(a), cos(a)) * mat3(cos(b), sin(b), 0.0, -sin(b), cos(b), 0.0, 0.0, 0.0, 1.0);
          vec3 p = lean * position, n = lean * vec3(normal.x, 0.0, normal.z);
          p.y *= aKind.z;
          n.y *= aKind.z;
          vec4 seen = modelViewMatrix * instanceMatrix * vec4(p, 1.0);
          vEdge = abs(dot(normalize(normalMatrix * n), normalize(-seen.xyz)));
          vOut = position.y / ${long.toFixed(1)};
          vTint = mix(vec3(1.0), clamp(abs(fract(0.45 + 0.5 * aKind.y + vec3(0.0, 0.667, 0.333)) * 6.0 - 3.0) - 1.0, 0.0, 1.0), 0.8);
          gl_Position = projectionMatrix * seen;
        }`,
      fragmentShader: 'varying float vOut, vEdge;\nvarying vec3 vTint;\nvoid main() { float far = 1.0 - vOut; gl_FragColor = vec4(vTint * 0.5 * vEdge * vEdge * (0.18 * far + far * far), 1.0); }',
    }), heads.length);
    heads.forEach(([a, from, b, way], i) => {
      kind.set([(i * 0.381966) % 1, (i * 0.618034) % 1, way], i * 3);
      mesh.setMatrixAt(i, m.makeTranslation(a, from, b));
    });
    beam.setAttribute('aKind', new InstancedBufferAttribute(kind, 3));
    mesh.renderOrder = 4;
    mesh.frustumCulled = false;
    mesh.name = 'Searchlights';
    return mesh;
  }

  /** Painted boxes on the grid with their numbers. */
  private boxes(): Mesh {
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = size * FIELD;
    canvas.height = size;
    const g = canvas.getContext('2d')!;
    g.fillStyle = '#d8d8d4';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = '900 62px "Arial Black", "Helvetica Neue", Arial, sans-serif';
    for (let i = 0; i < FIELD; i++) {
      // The line in front of the kart, a short piece back on both sides, and the number behind it.
      g.fillRect(i * size + 6, 8, size - 12, 9);
      for (const x of [6, size - 15]) g.fillRect(i * size + x, 8, 9, 34);
      g.fillText(String(i + 1), i * size + size / 2, 66, 70);
    }
    const spot = KartTrack.createSpot();
    const parts = Array.from({ length: FIELD }, (_, i) => {
      const [back, lat] = GRID(i);
      this.track.sample(LINE - back + 0.55, spot);
      const plane = new PlaneGeometry(1.9, 1.9).translate(0, 0, 0);
      const uv = plane.attributes.uv!;
      for (let k = 0; k < 4; k++) uv.setX(k, (uv.getX(k) + i) / FIELD);
      // Top of the picture ahead, its right side to the right of the driver.
      const m = new Matrix4().makeBasis(new Vector3(-spot.tz, 0, spot.tx), new Vector3(spot.tx, 0, spot.tz), new Vector3(0, 1, 0));
      return plane.applyMatrix4(m.setPosition(spot.x - spot.tz * lat, spot.y + 0.006, spot.z + spot.tx * lat));
    });
    const mesh = new Mesh(mergeGeometries(parts), new MeshStandardMaterial({ map: new Picture(canvas, SRGBColorSpace, 8), transparent: true, opacity: 0.85, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    mesh.receiveShadow = true;
    mesh.name = 'GridBoxes';
    return mesh;
  }

  /** Is there track within `reach` metres of this spot, lower than `height`? */
  private below(x: number, z: number, height: number, reach: number, from = -1): boolean {
    const { px, py, pz, count } = this.track;
    for (let i = 0; i < count; i++) if (py[i]! < height && py[i]! > from && (px[i]! - x) ** 2 + (pz[i]! - z) ** 2 < reach * reach) return true;
    return false;
  }

  /** Closed sides under the ramps, posts and a floor under the bridge. */
  private supports(kit: SignKit): void {
    const { track } = this;
    const { count, px, py, pz, tx, tz, bank } = track;
    const wide = HALF_WIDTH + 0.29;
    const wall: number[] = [];
    const slab: number[] = [];
    const quad = (out: number[], ...p: [number, number, number][]): void => {
      for (const k of [0, 1, 2, 0, 2, 3]) out.push(...p[k]!);
    };
    for (let i = 0; i < count; i++) {
      const j = (i + 1) % count;
      if (track.looped(i) || track.looped(j) || track.within(track.gap, i * track.spacing) || track.within(track.mount, i * track.spacing) || track.within(track.fair, i * track.spacing) || track.within(track.balls, i * track.spacing) || track.within(track.clay, i * track.spacing) || track.within([track.throat, track.loop[0] - 12], i * track.spacing) || track.within([track.belfry[0] + 4, track.drop[1] - 3], i * track.spacing) || (py[i]! < 0.03 && py[j]! < 0.03 && py[i]! > -0.03)) continue;
      const lean = (k: number, side: number): number => py[k]! + bank[k]! * side * wide;
      const corner = (k: number, side: number, y: number): [number, number, number] => [px[k]! - tz[k]! * side * wide, y, pz[k]! + tx[k]! * side * wide];
      if (py[i]! < 0) {
        // Below the floor: the sides of the cutting, up to where the tube begins.
        if (py[i]! > -5.6) for (const side of [1, -1]) quad(wall, corner(i, side, py[i]! - DECK), corner(j, side, py[j]! - DECK), corner(j, side, 0), corner(i, side, 0));
        continue;
      }
      if (Math.max(py[i]!, py[j]!) < CLOSED) {
        quad(wall, corner(i, 1, lean(i, 1)), corner(j, 1, lean(j, 1)), corner(j, 1, -0.03), corner(i, 1, -0.03));
        quad(wall, corner(j, -1, lean(j, -1)), corner(i, -1, lean(i, -1)), corner(i, -1, -0.03), corner(j, -1, -0.03));
      } else {
        quad(slab, corner(i, 1, lean(i, 1) - DECK), corner(j, 1, lean(j, 1) - DECK), corner(j, -1, lean(j, -1) - DECK), corner(i, -1, lean(i, -1) - DECK));
        if (Math.min(py[i]!, py[(i + count - 1) % count]!) < CLOSED && py[i]! > CLOSED - 0.2) quad(wall, corner(i, -1, lean(i, -1)), corner(i, 1, lean(i, 1)), corner(i, 1, -0.03), corner(i, -1, -0.03));
      }
    }
    const solid = (list: number[]): BufferGeometry => {
      const g = new BufferGeometry();
      g.setAttribute('position', new BufferAttribute(new Float32Array(list), 3));
      g.setAttribute('uv', new BufferAttribute(new Float32Array((list.length / 3) * 2), 2));
      g.computeVertexNormals();
      return g;
    };
    const here = new Matrix4();
    // Seen from either side: a second copy the other way round.
    const both = (list: number[]): number[] => {
      const all = [...list];
      for (let t = 0; t < list.length; t += 9) all.push(...list.slice(t, t + 3), ...list.slice(t + 6, t + 9), ...list.slice(t + 3, t + 6));
      return all;
    };
    kit.shape(solid(both(wall)), here, PAINT.ramp);
    kit.shape(solid(both(slab)), here, PAINT.steel);
    for (let i = 0; i < count; i += 9) {
      const top = py[i]! - DECK;
      // The looping, the roll, the corkscrew and the road round the belfry stand on their own frames.
      if (py[i]! < CLOSED || track.within(track.comic, i * track.spacing) || track.within([track.belfry[0], track.drop[1]], i * track.spacing) || track.looped(i) || track.within(track.gap, i * track.spacing) || track.within(track.mount, i * track.spacing) || track.within(track.fair, i * track.spacing) || track.within(track.clay, i * track.spacing) || track.within([track.throat, track.loop[0] - 12], i * track.spacing) || Math.hypot(px[i]! - TOWER.x, pz[i]! - TOWER.z) < TOWER.r + 1.5) continue;
      const m = new Matrix4().makeBasis(new Vector3(-tz[i]!, 0, tx[i]!), new Vector3(0, 1, 0), new Vector3(-tx[i]!, 0, -tz[i]!)).setPosition(px[i]!, 0, pz[i]!);
      const free = [1, -1].filter((side) => !this.below(px[i]! - tz[i]! * side * 3.4, pz[i]! + tx[i]! * side * 3.4, 2.6 < top ? 1.5 : 0, HALF_WIDTH + 0.9));
      if (free.length === 2) kit.box(m, [7.6, 0.24, 0.2], [0, top - 0.12, 0], PAINT.dark);
      for (const side of free) {
        kit.box(m, [0.2, top, 0.2], [side * 3.4, top / 2, 0], track.within(track.tower, i * track.spacing) ? 0xb9783a : PAINT.steel);
        kit.box(m, [0.5, 0.06, 0.5], [side * 3.4, 0.03, 0], PAINT.dark);
      }
    }
  }

  /** Own brands on the walls, on the bridge, and arrows where the track turns. */
  private signs(kit: SignKit): void {
    const m = new Matrix4();
    const walls: readonly (readonly [number, number, number, number, number])[] = [
      [-42, -HALL.z + 0.4, 0, POSTER.kimchi, 5], [-18, -HALL.z + 0.4, 0, POSTER.stance, 5], [6, -HALL.z + 0.4, 0, POSTER.daddy, 5], [30, -HALL.z + 0.4, 0, POSTER.flavieRacing, 5],
      [42, HALL.z - 0.4, Math.PI, POSTER.hendrix, 5], [18, HALL.z - 0.4, Math.PI, POSTER.stanceRacing, 5], [-6, HALL.z - 0.4, Math.PI, POSTER.millbrooks, 5], [-30, HALL.z - 0.4, Math.PI, POSTER.flavie, 5],
      [HALL.x - 0.4, -20, -Math.PI / 2, POSTER.stanceWorks, 5], [HALL.x - 0.4, -1, -Math.PI / 2, POSTER.kimchi, 5], [-HALL.x + 0.4, 12, Math.PI / 2, POSTER.daddy, 5], [-HALL.x + 0.4, -14, Math.PI / 2, POSTER.hendrix, 5],
    ];
    for (const [x, z, turn, cell] of walls) {
      m.makeRotationY(turn).setPosition(x, 4.7, z);
      kit.board(m, 8.6, 4.84, cell);
      kit.box(m, [8.9, 5.1, 0.08], [0, 0, -0.06], PAINT.dark);
    }
    // Banners on both sides of the bridge, over the road that passes below.
    const { track } = this;
    let deck = 0;
    for (let i = 0; i < track.count; i++) if (track.py[i]! > 3 && Math.abs(track.px[i]! - 0.6) < 0.4) deck = i;
    for (const [side, cell] of [[1, BRAND.brace], [-1, BRAND.stance]] as const) {
      const out = HALF_WIDTH + 0.42;
      const nx = -track.tz[deck]! * side;
      const nz = track.tx[deck]! * side;
      m.makeRotationY(Math.atan2(nx, nz)).setPosition(track.px[deck]! + nx * out, track.py[deck]! - 0.05, track.pz[deck]! + nz * out);
      kit.board(m, 5.6, 1.1, cell);
      kit.box(m, [5.7, 1.2, 0.05], [0, 0, -0.04], PAINT.dark);
    }
    this.arrows(kit);
  }

  /** Chevron boards on the outside of the slow corners. */
  private arrows(kit: SignKit): void {
    const { track } = this;
    const { count, px, py, pz, tx, tz } = track;
    const m = new Matrix4();
    for (let i = 0, last = -99; i < count; i++) {
      const j = (i + 10) % count;
      const k = (i + count - 10) % count;
      const turn = tx[k]! * tz[j]! - tz[k]! * tx[j]!;
      if (Math.abs(turn) < 0.85 || i - last < 7) continue;
      last = i;
      // Positive when the road bends to the right, so the outside is on the left.
      const out = -Math.sign(turn) * (HALF_WIDTH + 0.6);
      const nx = -tz[i]! * out;
      const nz = tx[i]! * out;
      if (this.below(px[i]! + nx * 1.1, pz[i]! + nz * 1.1, py[i]! + 0.5, HALF_WIDTH, py[i]! - 6) || Math.abs(Math.abs(px[i]! + nx) - HALL.x) < 1) continue;
      m.makeRotationY(Math.atan2(-nx, -nz)).setPosition(px[i]! + nx, py[i]! + 1.12, pz[i]! + nz);
      kit.box(m, [1.7, 0.7, 0.05], [0, 0, 0], PAINT.dark);
      // The kart comes from the side; seen from the road the arrow points along the bend.
      const way = Math.sign(turn);
      for (const x of [-0.42, 0.14]) {
        kit.box(m, [0.42, 0.13, 0.03], [x * way + 0.12 * way, 0.115, 0.03], PAINT.gold, -0.72 * way);
        kit.box(m, [0.42, 0.13, 0.03], [x * way + 0.12 * way, -0.115, 0.03], PAINT.gold, 0.72 * way);
      }
      kit.box(m, [0.07, 1.6, 0.07], [0.6, -0.5, -0.06], PAINT.steel);
      kit.box(m, [0.07, 1.6, 0.07], [-0.6, -0.5, -0.06], PAINT.steel);
    }
  }

  /** Lattice beam from `a` to `b` in the space of `matrix`, both on one line along x or y. */
  private static truss(kit: SignKit, matrix: Matrix4, a: Vector3, b: Vector3): void {
    const upright = a.x === b.x;
    const length = upright ? b.y - a.y : b.x - a.x;
    const m = matrix.clone().multiply(new Matrix4().makeTranslation(a.x, a.y, a.z));
    if (upright) m.multiply(new Matrix4().makeRotationZ(Math.PI / 2));
    const r = 0.17;
    for (const y of [-r, r]) for (const z of [-r, r]) kit.box(m, [length, 0.05, 0.05], [length / 2, y, z], PAINT.truss);
    const n = Math.round(length / 0.42);
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) / n) * length;
      const turn = i % 2 === 0 ? 0.68 : -0.68;
      for (const z of [-r, r]) kit.box(m, [0.52, 0.024, 0.024], [x, 0, z], PAINT.truss, turn);
    }
  }

  /** Aluminium arch over the line that carries the screen. */
  private gantry(kit: SignKit): void {
    const spot = this.track.sample(LINE + 1.5, KartTrack.createSpot());
    // Faces the grid.
    const m = new Matrix4().makeBasis(new Vector3(-spot.tz, 0, spot.tx), new Vector3(0, 1, 0), new Vector3(-spot.tx, 0, -spot.tz)).setPosition(spot.x, 0, spot.z);
    const [w, h] = [4.75, 4.6];
    for (const x of [-w, w]) KartHall.truss(kit, m, new Vector3(x, 0, 0), new Vector3(x, h - 0.2, 0));
    KartHall.truss(kit, m, new Vector3(-w - 0.2, h, 0), new Vector3(w + 0.2, h, 0));
    const { mesh } = this.screen;
    kit.box(m, [3.86, 2.24, 0.16], [0, h - 0.15, 0.27], PAINT.dark);
    mesh.position.set(0, h - 0.15, 0.36).applyMatrix4(m);
    mesh.quaternion.setFromRotationMatrix(m);
    this.group.add(mesh);
    const back = m.clone().multiply(new Matrix4().makeRotationY(Math.PI)).multiply(new Matrix4().makeTranslation(0, h - 0.15, -0.18));
    kit.board(back, 3.8, 0.95, BRAND.brace);
  }

  /** Round tube with rings of light, and bubbles that rise along its wall. */
  private tunnel(kit: SignKit): Group {
    const { track } = this;
    const [from, to] = track.tunnel.map((s) => Math.round(s / track.spacing)) as [number, number];
    const group = new Group();
    const arch: [number, number][] = [];
    const steps = 22;
    for (let k = 0; k <= steps; k++) {
      const a = Math.PI * (k / steps);
      arch.push([-Math.cos(a) * TUNNEL_RADIUS, Math.sin(a) * TUNNEL_RADIUS * 0.94]);
    }
    const shell = sweep(track, arch, from, to);
    const count = shell.attributes.aWay!.count;
    for (let i = 0; i < count; i++) shell.attributes.aWay!.setX(i, (i % (steps + 1)) / steps);
    const inside = new ShaderMaterial({
      side: 2,
      uniforms: { uTime: this.time },
      vertexShader: /* glsl */ `
        attribute vec3 aWay;
        varying vec2 vAt;
        void main() {
          vAt = aWay.xy;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        varying vec2 vAt;
        float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        /* Rings of light in cells that drift upwards from both sides. */
        float bubbles(vec2 p, float seed) {
          vec2 cell = floor(p);
          float h = hash(cell + seed);
          vec2 c = vec2(0.5) + 0.22 * vec2(hash(cell + seed + 3.1) - 0.5, hash(cell + seed + 7.7) - 0.5);
          float r = 0.1 + 0.2 * h;
          vec2 q = fract(p) - c;
          float d = length(q);
          float w = fwidth(d) + 0.012;
          float ring = smoothstep(r - 0.05 - w, r, d) * (1.0 - smoothstep(r, r + w, d));
          float glint = 1.0 - smoothstep(0.03, 0.03 + w, length(q + r * 0.4));
          return step(0.45, h) * (ring + 0.8 * glint);
        }
        void main() {
          float up = min(vAt.x, 1.0 - vAt.x) * 2.0;
          float side = vAt.x < 0.5 ? 0.0 : 17.0;
          vec3 water = mix(vec3(0.012, 0.05, 0.11), vec3(0.03, 0.16, 0.3), up);
          float b = bubbles(vec2(vAt.y * 0.9, up * 6.0 - uTime * 0.55), side) + 0.6 * bubbles(vec2(vAt.y * 1.9 + 0.4, up * 13.0 - uTime * 0.8), side + 5.0);
          float hoop = abs(fract(vAt.y / 3.25) - 0.5) * 3.25;
          float light = 1.0 - smoothstep(0.05, 0.06 + fwidth(hoop), hoop);
          float halo = exp(-hoop * 2.2);
          vec3 colour = water * (0.7 + 1.6 * halo) + vec3(0.35, 0.7, 0.95) * b * 0.55 + vec3(0.75, 0.95, 1.1) * light * 1.25;
          if (gl_FrontFacing) colour = vec3(0.018, 0.06, 0.13) + vec3(0.2, 0.5, 0.7) * light * 0.35;
          gl_FragColor = vec4(colour, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    const tube = new Mesh(shell, inside);
    tube.name = 'Tunnel';
    group.add(tube, ...this.aquarium(kit, inside));
    return group;
  }

  /** The black building round the tunnel: a front with an arch of light at both ends, and portholes in its sides. */
  private aquarium(kit: SignKit, water: ShaderMaterial): Mesh[] {
    const { track } = this;
    const [from, to] = track.tunnel;
    const { wide, high, front, tall } = AQUARIUM;
    const black = new Mesh(sweep(track, [[-wide, 0], [-wide, high], [wide, high], [wide, 0]], Math.round(from / track.spacing), Math.round(to / track.spacing)), new MeshStandardMaterial({ color: PAINT.black, roughness: 0.9, envMapIntensity: 0.25, side: DoubleSide }));
    black.name = 'AquariumWalls';
    black.receiveShadow = true;
    const spot = KartTrack.createSpot();
    const glow: BufferGeometry[] = [];
    const [cyan, blue] = [0x2fd4ff, 0x2f6bff];
    const rim = (r: number): Vector3[] => Array.from({ length: 25 }, (_, k) => new Vector3(-Math.cos((k / 24) * Math.PI) * r, Math.sin((k / 24) * Math.PI) * r * 0.94, 0.36));
    const wall = new Shape();
    wall.moveTo(-front, 0);
    wall.lineTo(-front, tall);
    wall.lineTo(front, tall);
    wall.lineTo(front, 0);
    wall.lineTo(TUNNEL_RADIUS - 0.04, 0);
    for (let k = 1; k <= 24; k++) wall.lineTo(Math.cos((k / 24) * Math.PI) * (TUNNEL_RADIUS - 0.04), Math.sin((k / 24) * Math.PI) * (TUNNEL_RADIUS - 0.04) * 0.94);
    wall.closePath();
    const m = new Matrix4();
    for (const [s, way] of [[from, -1], [to, 1]] as const) {
      track.sample(s, spot);
      m.makeRotationY(Math.atan2(spot.tx * way, spot.tz * way)).setPosition(spot.x, spot.y, spot.z);
      kit.shape(new ExtrudeGeometry(wall, { depth: 0.3, bevelEnabled: false }), m, PAINT.black);
      for (const [r, colour] of [[TUNNEL_RADIUS + 0.1, cyan], [TUNNEL_RADIUS + 0.42, blue]] as const) glow.push(paint(new TubeGeometry(new CatmullRomCurve3(rim(r)), 48, 0.06, 5), colour).applyMatrix4(m));
      for (const side of [-1, 1]) glow.push(paint(new BoxGeometry(0.06, tall, 0.06).translate(side * (front - 0.03), tall / 2, 0.32), blue).applyMatrix4(m));
      glow.push(paint(new BoxGeometry(front * 2, 0.06, 0.06).translate(0, tall, 0.32), blue).applyMatrix4(m));
    }
    // Portholes: the same water, seen from the side.
    const panes: BufferGeometry[] = [];
    for (let s = from + 3.2; s < to - 2; s += 4.1) {
      track.sample(s, spot);
      for (const side of [-1, 1]) {
        m.makeRotationY(Math.atan2(-spot.tz * side, spot.tx * side)).setPosition(spot.x - spot.tz * side * (wide + 0.05), spot.y + 2.75, spot.z + spot.tx * side * (wide + 0.05));
        // The shader keeps the water for the back of a surface: that is the inside of the tunnel.
        const pane = new CircleGeometry(1.25, 28).rotateY(Math.PI);
        const at = pane.attributes.position!;
        const way = new Float32Array(at.count * 3);
        for (let i = 0; i < at.count; i++) way.set([0.24 + at.getY(i) * 0.075, s + at.getX(i), 0], i * 3);
        pane.setAttribute('aWay', new BufferAttribute(way, 3));
        panes.push(pane.applyMatrix4(m));
        glow.push(paint(new TorusGeometry(1.27, 0.05, 5, 32), cyan).applyMatrix4(m));
      }
    }
    // A line of light along the foot and the edge of the roof.
    for (const side of [-1, 1]) {
      for (const [up, colour] of [[0.9, blue], [high, cyan]] as const) {
        const path: Vector3[] = [];
        for (let s = from; s <= to; s += 1.6) {
          track.sample(s, spot);
          path.push(new Vector3(spot.x - spot.tz * side * (wide + 0.04), spot.y + up, spot.z + spot.tx * side * (wide + 0.04)));
        }
        glow.push(paint(new TubeGeometry(new CatmullRomCurve3(path), 40, 0.035, 4), colour));
      }
    }
    const lights = new Mesh(mergeGeometries(glow), new MeshBasicMaterial({ vertexColors: true, color: new Color(1.6, 1.6, 1.6) }));
    lights.name = 'AquariumLights';
    const portholes = new Mesh(mergeGeometries(panes), water);
    portholes.name = 'Portholes';
    return [black, lights, portholes, this.name(from, tall - 0.95)];
  }

  /** What the building is called, in neon over the way in. */
  private name(s: number, up: number): Mesh {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 160;
    const g = canvas.getContext('2d')!;
    g.fillStyle = '#000';
    g.fillRect(0, 0, 1024, 160);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = 'italic 800 116px "Avenir Next Condensed", "Roboto Condensed", "Arial Narrow", Arial, sans-serif';
    g.lineJoin = 'round';
    for (const [width, colour, blur] of [[8, '#1fb4ff', 30], [3, '#e2f8ff', 8]] as const) {
      Object.assign(g, { lineWidth: width, strokeStyle: colour, shadowColor: '#1fb4ff', shadowBlur: blur });
      g.strokeText('AQUARIUM', 512, 84, 960);
    }
    const spot = this.track.sample(s, KartTrack.createSpot());
    const mesh = new Mesh(new PlaneGeometry(8.4, 1.31), new MeshBasicMaterial({ map: new Picture(canvas, SRGBColorSpace, 4), color: new Color(1.6, 1.6, 1.6), blending: AdditiveBlending, transparent: true, depthWrite: false }));
    mesh.position.set(spot.x - spot.tx * 0.34, spot.y + up, spot.z - spot.tz * 0.34);
    mesh.rotation.y = Math.atan2(-spot.tx, -spot.tz);
    mesh.name = 'AquariumSign';
    return mesh;
  }

  /** Giant bottles of the house water, with bubbles that keep rising in them. */
  private bottles(): Object3D[] {
    // Radius and height of a slender bottle, 1 high.
    const outline = [[0, 0], [0.105, 0], [0.118, 0.012], [0.12, 0.03], [0.12, 0.54], [0.112, 0.62], [0.085, 0.7], [0.055, 0.78], [0.043, 0.85], [0.041, 0.93]] as const;
    const smooth = outline.map(([r, y]) => new Vector2(r, y));
    const glassShape = new LatheGeometry(smooth, 40);
    const glass = new InstancedMesh(glassShape, new MeshStandardMaterial({ color: 0x9fd4e6, roughness: 0.06, metalness: 0.1, transparent: true, opacity: 0.34, depthWrite: false }), BOTTLES.length);
    const water = new InstancedMesh(new LatheGeometry(outline.slice(0, 8).map(([r, y]) => new Vector2(r * 0.93, 0.008 + y * 0.985)), 28), new MeshStandardMaterial({
      color: 0x3f93b8, roughness: 0.15, transparent: true, opacity: 0.55, emissive: 0x0b3a55, emissiveIntensity: 0.7, side: BackSide,
    }), BOTTLES.length);
    const cap = new InstancedMesh(new CylinderGeometry(0.048, 0.048, 0.055, 28).translate(0, 0.945, 0), new MeshStandardMaterial({ color: PAINT.gold, roughness: 0.32, metalness: 0.75 }), BOTTLES.length);
    const label = new InstancedMesh(new CylinderGeometry(0.1215, 0.1215, 0.27, 48, 1, true).translate(0, 0.33, 0), new MeshStandardMaterial({ map: KartHall.label(), roughness: 0.6 }), BOTTLES.length);
    const m = new Matrix4();
    BOTTLES.forEach(([x, z, h], i) => {
      m.makeRotationY(i * 1.3).scale(new Vector3(h * 1.15, h, h * 1.15)).setPosition(x, 0, z);
      for (const mesh of [glass, water, cap, label]) mesh.setMatrixAt(i, m);
    });
    water.renderOrder = 1;
    glass.renderOrder = 3;
    return [water, cap, label, glass, this.fizz()];
  }

  private static label(): Picture {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 360;
    const g = canvas.getContext('2d')!;
    g.fillStyle = '#efe8d6';
    g.fillRect(0, 0, 1024, 360);
    g.fillStyle = '#173a60';
    g.fillRect(0, 0, 1024, 34);
    g.fillRect(0, 326, 1024, 34);
    g.fillStyle = '#c79a3b';
    g.fillRect(0, 40, 1024, 5);
    g.fillRect(0, 315, 1024, 5);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    // Twice round the bottle, so it reads from every side.
    for (const x of [256, 768]) {
      g.fillStyle = '#173a60';
      g.font = '900 96px "Avenir Next Condensed", "Roboto Condensed", "Arial Narrow", Arial, sans-serif';
      g.fillText('BARIKART', x, 186, 440);
      g.font = '700 44px "Avenir Next Condensed", "Roboto Condensed", "Arial Narrow", Arial, sans-serif';
      g.fillText('S P A', x, 106, 400);
      g.fillStyle = '#a3382c';
      g.fillText('racing with bubbles', x, 262, 420);
    }
    return new Picture(canvas, SRGBColorSpace, 4);
  }

  /** Bubbles in the bottles and a few that got away. All movement is in the shader. */
  private fizz(): InstancedMesh {
    const each = 34;
    const n = BOTTLES.length * each;
    const noise = new Noise(WORLD_SEED + 72);
    const material = new MeshBasicMaterial({ transparent: true, depthWrite: false, color: 0xdff4ff });
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = this.time;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uTime;\nattribute vec4 aRise;\nvarying float vRim, vShow;')
        .replace('#include <begin_vertex>', /* glsl */ `
          float t = fract(uTime * aRise.x + aRise.y);
          vec3 transformed = position * aRise.w * (0.6 + 0.6 * t);
          transformed.y += t * aRise.z;
          transformed.x += 0.07 * sin(uTime * 2.1 + aRise.y * 40.0);
          vShow = smoothstep(0.0, 0.06, t) * (1.0 - smoothstep(0.9, 1.0, t));
          vec3 look = normalize(normalMatrix * mat3(instanceMatrix) * normal);
          vRim = pow(1.0 - abs(look.z), 1.6);`);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vRim, vShow;')
        .replace('#include <color_fragment>', 'diffuseColor.a = (0.12 + 0.75 * vRim) * vShow;');
    };
    const g = new SphereGeometry(1, 8, 6);
    const rise = new Float32Array(n * 4);
    const mesh = new InstancedMesh(g, material, n);
    const m = new Matrix4();
    let d = 0;
    const dice = (): number => noise.hash(d++);
    BOTTLES.forEach(([x, z, h], b) => {
      for (let k = 0; k < each; k++) {
        const i = b * each + k;
        const a = dice() * Math.PI * 2;
        const free = k % 6 === 0;
        const r = Math.sqrt(dice()) * h * (free ? 0.05 : 0.115);
        mesh.setMatrixAt(i, m.makeTranslation(x + Math.cos(a) * r, free ? h * 0.97 : h * 0.03, z + Math.sin(a) * r));
        const way = free ? HALL.roof - 2.5 - h * 0.97 : h * 0.66;
        rise.set([(0.7 + dice()) / way, dice(), way, (free ? 0.1 : 0.05) + 0.09 * dice()], i * 4);
      }
    });
    g.setAttribute('aRise', new InstancedBufferAttribute(rise, 4));
    mesh.frustumCulled = false;
    mesh.renderOrder = 2;
    mesh.name = 'Fizz';
    return mesh;
  }

  /** Family and friends on a platform beside the start. */
  private crowd(kit: SignKit): InstancedMesh {
    const spot = this.track.sample(LINE + 3, KartTrack.createSpot());
    const length = 26;
    const m = new Matrix4().makeBasis(new Vector3(spot.tx, 0, spot.tz), new Vector3(0, 1, 0), new Vector3(-spot.tz, 0, spot.tx)).setPosition(spot.x + spot.tz * 7, 0, spot.z - spot.tx * 7);
    for (let step = 0; step < 2; step++) kit.box(m, [length, 0.55 * (step + 1), 1.1], [0, 0.275 * (step + 1), -step * 1.1], PAINT.dark);
    kit.box(m, [length, 0.06, 0.06], [0, 1.35, 0.6], PAINT.gold);
    for (let x = -length / 2; x <= length / 2; x += 2) kit.box(m, [0.05, 0.85, 0.05], [x, 0.95, 0.6], PAINT.steel);
    const count = 26;
    const people = new People('cap', count);
    const noise = new Noise(WORLD_SEED + 73);
    let d = 0;
    const dice = (): number => noise.hash(d++);
    const cloth = [0x7d2b2b, 0x20406b, 0xbdb6a4, 0x2b2d31, 0x9a7431, 0x4f5a66, 0xc9c4b8];
    const skins = [0xd9a883, 0xc58c66, 0x8a5a3c, 0xe6bd9c];
    const stance = new Stance();
    const base = new Matrix4();
    people.begin();
    for (let i = 0; i < count; i++) {
      const row = i % 2;
      const x = -length / 2 + 0.8 + (i / count) * (length - 1.4) + dice() * 0.3;
      base.makeTranslation(x, 0.55 * (row + 1), -row * 1.1).premultiply(m);
      stance.heading = (dice() - 0.5) * 0.7;
      stance.lean = 0.02 + dice() * 0.1;
      stance.look = (dice() - 0.5) * 0.8;
      stance.hip = 0.965;
      stance.ankles[0].set(0.14, ANKLE, 0);
      stance.ankles[1].set(-0.14, ANKLE, 0.03);
      const cheer = dice() < 0.3;
      stance.hands.forEach((hand, k) => {
        const side = k === 0 ? 1 : -1;
        if (cheer) hand.set(side * (0.3 + 0.1 * dice()), 1.86 + 0.1 * dice(), 0.12);
        else hand.set(side * 0.27, 0.86 + 0.25 * dice(), 0.16 + 0.12 * dice());
      });
      const pick = (list: readonly number[]): Color => new Color(list[Math.floor(dice() * list.length)]);
      people.add(base, stance, { suit: pick(cloth), sleeves: pick(cloth), helmet: pick(cloth), skin: pick(skins), brand: [BRAND.stance, BRAND.flavie, BRAND.brace, BRAND.kimchi][i % 4]! });
    }
    people.end();
    people.mesh.castShadow = false;
    people.mesh.computeBoundingSphere();
    people.mesh.frustumCulled = true;
    return people.mesh;
  }
}
