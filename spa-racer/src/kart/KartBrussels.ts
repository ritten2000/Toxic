import type { DataTexture } from 'three';
import {
  BoxGeometry, BufferAttribute, BufferGeometry, CircleGeometry, Color, CylinderGeometry, ConeGeometry, ExtrudeGeometry, IcosahedronGeometry, InstancedBufferAttribute, InstancedMesh, LatheGeometry, Matrix4, type Mesh,
  MeshBasicMaterial, MeshStandardMaterial, type Object3D, Path, PlaneGeometry, RepeatWrapping, Shape, SRGBColorSpace, TorusGeometry, TubeGeometry, CatmullRomCurve3, Vector2, Vector3,
} from 'three';
import { Noise, WORLD_SEED } from '../core/Noise.ts';
import { Picture } from '../core/Picture.ts';
import { Batter, place, type Skin, SKIN, then } from './KartBatter.ts';
import { spread } from './KartChunks.ts';
import { cloudHouse, colonnade } from './KartFacades.ts';
import { SHADED_GLSL } from './KartShade.ts';
import { SUN } from './KartOutside.ts';
import { KartTrack } from './KartTrack.ts';
import { BUMP_GLSL } from './Sweep.ts';

const STONE: Skin = [0.86, 0, 0];
const GILT: Skin = [0.34, 0.55, 0];
const PAINT: Skin = [0.4, 0, 0];
const GOLD = 0xd9a53c;
const PALE = 0xe9dfc8;
const SLATE = 0x3b4048;
const IRON = 0x1d3a33;
const TEAL = 0x2c7a78;

/** A house of 6.1 metres wide; its front is DEEP / 2 before the middle. */
const [WIDE, DEEP] = [6.1, 6.5];
const FRONT = DEEP / 2;
/** The town hall looks south, over the square. */
const HALL = { x: 20, z: 147, bays: 16, ends: 4, bay: 2.06, deep: 8 } as const;

/** What the plaster of a house is multiplied by. */
const YEARS = [0xffffff, 0xf8e4cf, 0xdcb5a3, 0xc9dcd0, 0xc3d1e2, 0xead4a4, 0xe2c6c9, 0xd8d2c0, 0xf2f0ff] as const;

/** Where a front stands, and which kind of street it is in. */
export interface Front {
  readonly m: Matrix4;
  readonly avenue: boolean;
}

/** Glass, kept apart from the stone: it has the sky of Magritte in it, or a lamp, or nothing. */
class Glass {
  private readonly at: number[] = [];
  /** For every corner the number of its window, and how high it is in it, 0..1. */
  private readonly own: number[] = [];
  private panes = 0;

  add(g: BufferGeometry, m?: Matrix4): void {
    if (m) g.applyMatrix4(m);
    const { position } = g.attributes;
    g.computeBoundingBox();
    const { min, max } = g.boundingBox!;
    this.panes++;
    for (let i = 0; i < (g.index?.count ?? position!.count); i++) {
      const v = g.index ? g.index.getX(i) : i;
      this.at.push(position!.getX(v), position!.getY(v), position!.getZ(v));
      this.own.push(this.panes, (position!.getY(v) - min.y) / (max.y - min.y));
    }
  }

  pane(w: number, h: number, x: number, y: number, z: number, m?: Matrix4): void {
    this.add(new PlaneGeometry(w, h).translate(x, y + h / 2, z), m);
  }

  build(): BufferGeometry {
    return new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(this.at), 3)).setAttribute('aOwn', new BufferAttribute(new Float32Array(this.own), 2));
  }
}

/** Clear noon with round clouds, without seams: every window shows its own part of the same sky. */
function heaven(noise: Noise): Picture {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  g.fillStyle = '#5b93cf';
  g.fillRect(0, 0, size, size);
  let n = 0;
  const dice = (): number => noise.hash(9000 + n++);
  for (let k = 0; k < 15; k++) {
    // On a crooked grid, so that no part of the sky stays empty.
    const [cx, cy, big] = [((k % 4) + 0.2 + 0.6 * dice() + (Math.floor(k / 4) % 2) * 0.5) * 128, (Math.floor(k / 4) + 0.25 + 0.5 * dice()) * 128, 24 + 20 * dice()];
    const puffs = Array.from({ length: 15 }, () => {
      const out = dice() * 2 - 1;
      return [cx + out * big * 1.75, cy - dice() * big * 0.75 * (1 - Math.abs(out)), big * (0.34 + 0.36 * dice()) * (1 - 0.45 * Math.abs(out))] as const;
    });
    // Grey below, white above.
    for (const [down, colour, much] of [[5, '176 190 208', 0.62], [0, '236 240 245', 0.75], [-4, '255 255 252', 0.8]] as const) {
      for (const [px, py, r] of puffs) for (const ox of [-size, 0, size]) for (const oy of [-size, 0, size]) {
        const [x, y] = [px + ox, py + oy + down];
        if (x < -r || y < -r || x > size + r || y > size + r) continue;
        const soft = g.createRadialGradient(x, y, r * 0.25, x, y, r);
        soft.addColorStop(0, `rgb(${colour} / ${much})`);
        soft.addColorStop(1, `rgb(${colour} / 0)`);
        g.fillStyle = soft;
        g.fillRect(x - r, y - r, r * 2, r * 2);
      }
    }
  }
  const sky = new Picture(c, SRGBColorSpace, 4);
  sky.wrapS = sky.wrapT = RepeatWrapping;
  return sky;
}

/** The sky hangs far behind the wall and stays where it is while the kart goes by. `aSky` is 1 for a house with that sky in all its windows, and 2 for a shop. */
function glazing(sky: Picture): MeshBasicMaterial {
  const material = new MeshBasicMaterial({ side: 2 });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uSky = { value: sky };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aSky;\nattribute vec2 aOwn;\nvarying vec3 vWhere, vWall, vPart, vIn;\nvarying vec2 vOwn;\nvarying float vSky;')
      .replace('#include <begin_vertex>', /* glsl */ `#include <begin_vertex>
        mat4 house = modelMatrix * instanceMatrix;
        vWhere = (house * vec4(position, 1.0)).xyz;
        vWall = normalize(house[2].xyz);
        vPart = position;
        vIn = transpose(mat3(house)) * (vWhere - cameraPosition);
        vSky = aSky;
        // Every window of every house is a room of its own.
        vOwn = vec2(fract(sin(aOwn.x * 12.9898 + dot(house[3].xz, vec2(3.17, 7.23))) * 43758.5453), aOwn.y);`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D uSky;\nvarying vec3 vWhere, vWall, vPart, vIn;\nvarying float vSky;\nvarying vec2 vOwn;')
      .replace('#include <color_fragment>', /* glsl */ `
        vec3 ray = normalize(vWhere - cameraPosition);
        vec3 aside = vec3(vWall.z, 0.0, -vWall.x);
        // Through the wall, on to a sky 24 metres behind it.
        vec3 far = vWhere + ray * 24.0 / max(abs(dot(ray, vWall)), 0.3);
        vec2 there = vec2(dot(far, aside), far.y) / 46.0;
        vec3 day = texture2D(uSky, there).rgb;
        vec3 dark = vec3(0.018, 0.021, 0.026) + vec3(0.16, 0.19, 0.23) * smoothstep(0.1, 1.1, vOwn.y) * (0.35 + textureLod(uSky, vec2(dot(vWhere + ray * 9.0, aside), vWhere.y) / 60.0, 2.0).r);
        vec3 lamp = mix(vec3(0.95, 0.47, 0.13), vec3(0.42, 0.17, 0.05), smoothstep(0.1, 1.0, vOwn.y)) * (0.8 + 0.2 * sin(vPart.x * 9.0));
        // Curtains to both sides of some of them.
        lamp *= mix(1.0, 0.55 + 0.25 * sin(vPart.x * 31.0), step(0.8, vOwn.x));
        vec3 plain = mix(dark, lamp, step(0.6, vOwn.x) * 0.8);
        diffuseColor.rgb = mix(plain, day * 1.02, min(vSky, 1.0));
        if (vSky > 1.5) {
          // A shop: shelves against the back wall, a metre behind the glass, full of boxes and bottles.
          vec2 at = vPart.xy + vIn.xy / max(0.12, -vIn.z) * 1.1;
          float row = at.y / 0.52;
          vec2 cell = vec2(floor(at.x / 0.17), floor(row));
          float who = fract(sin(dot(cell, vec2(12.99, 78.23)) + vOwn.x * 40.0) * 43758.5453);
          float other = fract(who * 57.3);
          vec2 in_ = vec2(abs(fract(at.x / 0.17) - 0.5) * 2.0, fract(row));
          float thing = step(in_.x, 0.45 + 0.4 * other) * step(in_.y, 0.3 + 0.5 * who) * step(0.12, who);
          float board = step(0.9, in_.y);
          vec3 ware = mix(mix(vec3(0.75, 0.42, 0.1), vec3(0.5, 0.08, 0.05), step(0.55, other)), mix(vec3(0.9, 0.78, 0.5), vec3(0.1, 0.22, 0.16), step(0.86, other)), step(0.7, other));
          vec3 back = vec3(0.62, 0.3, 0.09) * (0.55 + 0.6 * exp(-2.5 * abs(fract(row) - 0.8)));
          float close_ = 1.0 - smoothstep(0.05, 0.17, fwidth(at.x));
          vec3 shelf = mix(back, ware * 0.9, thing * close_ + 0.35 * (1.0 - close_));
          shelf = mix(shelf, vec3(0.13, 0.06, 0.02), board * 0.8);
          // Lamps in the ceiling, and the side walls in the dark.
          shelf *= (0.5 + 0.8 * smoothstep(0.0, 3.6, at.y)) * smoothstep(1.75, 1.2, abs(at.x));
          float glint = pow(max(0.0, 1.0 - abs(normalize(vIn).z)), 5.0);
          diffuseColor.rgb = shelf * 1.35 + day * glint * 0.4;
        }`);
  };
  material.customProgramCacheKey = () => 'heaven';
  return material;
}

/** Carved stone in blocks, darker where the rain runs down and close under a ledge, and in the shadow of whatever stands before it. */
function masonry(grain: DataTexture): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ vertexColors: true, side: 2 });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uGrain = { value: grain };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aSkin;\nattribute float aDim;\nvarying vec3 vSkin, vCut;\nvarying float vOld, vSun;')
      .replace('#include <begin_vertex>', /* glsl */ `#include <begin_vertex>
        vSkin = aSkin;
        vCut = position;
        mat4 stand = modelMatrix;
        #ifdef USE_INSTANCING
          stand = stand * instanceMatrix;
        #endif
        // Height above the shadow of the houses across the street.
        vSun = (stand * vec4(position, 1.0)).y - aDim;
        vOld = fract(dot(stand[3].xz, vec2(0.137, 0.291)));`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform sampler2D uGrain;\nvarying vec3 vSkin, vCut;\nvarying float vOld, vSun;\n${BUMP_GLSL}`)
      .replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
        float lit_ = smoothstep(-0.5, 0.5, vSun);
        vec3 facing = abs(cross(dFdx(vCut), dFdy(vCut)));
        vec2 across = facing.y > max(facing.x, facing.z) ? vCut.xz : facing.x > facing.z ? vCut.zy : vCut.xy;
        float upright = step(facing.y, max(facing.x, facing.z));
        vec3 pocks = relief(uGrain, across * 0.55 + vOld);
        float cloud = texture2D(uGrain, across * 0.035 + vOld * 7.0).r;
        float stone_ = step(0.8, vSkin.x);
        // Bricks are what is rougher than any stone.
        float brick = step(0.935, vSkin.x);
        vec2 size_ = mix(vec2(0.78, 0.36), vec2(0.25, 0.085), brick);
        vec2 large_ = mix(vec2(2.34, 1.08), vec2(0.5, 0.34), brick);
        // Blocks of 78 by 36 centimetres, no two of the same shade; the joints fade before they flicker.
        vec2 cell = across / size_;
        cell.x += 0.5 * mod(floor(cell.y), 2.0);
        vec2 edge = min(fract(cell), 1.0 - fract(cell)) * size_;
        float near_ = 1.0 - smoothstep(0.012 - 0.006 * brick, 0.05 - 0.03 * brick, max(fwidth(across.x), fwidth(across.y)));
        float joint = stone_ * upright * near_ * (1.0 - smoothstep(0.005, 0.018, min(edge.x, edge.y)));
        float own = fract(sin(dot(floor(cell), vec2(127.1, 311.7))) * 43758.5453);
        // Rain draws stripes downwards, and the street leaves its dirt on the lowest metre.
        float run = texture2D(uGrain, vec2(across.x * 0.42 + vOld, across.y * 0.028)).r;
        float dirt = smoothstep(0.42, 0.78, run * 0.75 + cloud * 0.45) * upright;
        float foot = upright * exp(-max(0.0, vCut.y) * 1.5);
        // Large courses, that still show from afar when the small blocks have run together.
        vec2 big_ = across / large_;
        big_.x += 0.5 * mod(floor(big_.y), 2.0);
        vec2 side_ = min(fract(big_), 1.0 - fract(big_)) * large_;
        float wide_ = max(fwidth(across.x), fwidth(across.y));
        float course = (1.0 - 0.45 * brick) * stone_ * upright * (1.0 - near_) * (1.0 - smoothstep(0.06, 0.3, wide_));
        float tone_ = fract(sin(dot(floor(big_), vec2(41.3, 289.1))) * 43758.5453);
        dirt *= mix(0.35, 1.0, near_);
        // Marble: veins that split and run together, dark ones and a few of rust.
        float vein_ = step(0.3, vSkin.x) * step(vSkin.x, 0.4) * step(vSkin.y, 0.1);
        vec2 bent = across * 0.11 + 0.12 * vec2(texture2D(uGrain, across * 0.09 + vOld).r, texture2D(uGrain, across * 0.083 + 0.41).r);
        float line_ = abs(texture2D(uGrain, bent).r - 0.5);
        float thin_ = abs(texture2D(uGrain, bent * 2.3 + 0.37).r - 0.5);
        float sharp_ = 0.012 + wide_ * 0.4;
        diffuseColor.rgb *= 1.0 - vein_ * (1.0 - smoothstep(0.05, 0.22, wide_)) * (0.24 * (1.0 - smoothstep(0.0, 0.03 + sharp_, line_)) + 0.09 * (1.0 - smoothstep(0.0, 0.02 + sharp_, thin_)) + 0.22 * (cloud - 0.4));
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.05, 0.72, 0.5), vein_ * 0.2 * (1.0 - smoothstep(0.0, 0.05, abs(line_ - 0.09))));
        diffuseColor.rgb *= 1.0 + course * (0.24 * (tone_ - 0.55) - 0.4 * (1.0 - smoothstep(0.03, 0.05 + wide_, min(side_.x, side_.y))));
        float worn = 1.0 - 0.3 * dirt - 0.36 * foot * (0.5 + cloud) - 0.16 * (1.0 - pocks.z);
        diffuseColor.rgb *= mix(1.0 - 0.18 * (1.0 - pocks.z), worn * (0.9 + 0.18 * own * near_) * (1.0 - 0.45 * joint) * 0.9, stone_);
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.9, 0.86, 0.78), stone_ * cloud);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.5, 0.45, 0.38), 0.55 * brick * joint) * (1.0 + 0.45 * brick * (own - 0.5) * near_);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(vSkin.x * mix(0.72 + 0.56 * pocks.z, 0.42 + 0.3 * cloud, vein_), 0.05, 1.0);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vSkin.y;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = embossed(-vViewPosition, normal, pocks.xy * (0.012 + 0.03 * stone_) * (1.0 - vein_));')
      .replace('#include <lights_fragment_end>', SHADED_GLSL);
  };
  material.customProgramCacheKey = () => 'masonry';
  return material;
}

/** Walls and windows of one house. */
export class Mason {
  readonly b = new Batter();
  readonly glass = new Glass();

  box(w: number, h: number, d: number, x: number, y: number, z: number, colour: number, skin: Skin = STONE, m?: Matrix4): void {
    this.b.add(new BoxGeometry(w, h, d).translate(x, y, z), colour, skin, m);
  }

  /** Bars, jambs, a lintel and a sill round a pane that lies back in the wall; `y` is its foot. */
  window(x: number, y: number, w: number, h: number, z: number, colour: number, bars: number, m?: Matrix4): void {
    this.glass.pane(w, h, x, y, z, m);
    for (const side of [-1, 1]) this.box(0.1, h + 0.1, 0.3, x + side * (w / 2 + 0.05), y + h / 2, z + 0.14, colour, STONE, m);
    this.box(w + 0.34, 0.15, 0.4, x, y + h + 0.07, z + 0.17, colour, STONE, m);
    this.box(w + 0.4, 0.1, 0.5, x, y - 0.05, z + 0.2, colour, STONE, m);
    this.box(0.055, h, 0.07, x, y + h / 2, z + 0.04, bars, PAINT, m);
    for (const t of [0.36, 0.7]) this.box(w, 0.045, 0.06, x, y + h * t, z + 0.04, bars, PAINT, m);
  }

  /** A moulding along a line of points in the plane of the wall. */
  moulding(line: readonly Vector2[], thick: number, deep: number, z: number, colour: number, skin: Skin = STONE): void {
    for (let k = 1; k < line.length; k++) {
      const [p, q] = [line[k - 1]!, line[k]!];
      const [dx, dy] = [q.x - p.x, q.y - p.y];
      const long = Math.hypot(dx, dy);
      if (long < 0.01) continue;
      this.b.add(new BoxGeometry(long + thick * 0.6, thick, deep).rotateZ(Math.atan2(dy, dx)).translate((p.x + q.x) / 2, (p.y + q.y) / 2, z), colour, skin);
    }
  }

  /** A turned vase or figure of `h` metres. */
  urn(x: number, y: number, z: number, h: number, colour: number, skin: Skin, m?: Matrix4): void {
    const line = ([[0.24, 0], [0.24, 0.08], [0.1, 0.14], [0.12, 0.24], [0.27, 0.42], [0.29, 0.56], [0.17, 0.68], [0.2, 0.73], [0.08, 0.8], [0.1, 0.9], [0.001, 1]] as const).map(([r, t]) => new Vector2(r * h, t * h));
    this.b.add(new LatheGeometry(line, 10).translate(x, y, z), colour, skin, m);
  }

  /** Someone of stone, too far away to see who. */
  saint(x: number, y: number, z: number, h: number, colour: number, m?: Matrix4): void {
    const line = ([[0.2, 0], [0.17, 0.2], [0.13, 0.5], [0.18, 0.7], [0.12, 0.8], [0.06, 0.84], [0.085, 0.92], [0.001, 1]] as const).map(([r, t]) => new Vector2(r * h, t * h));
    this.b.add(new LatheGeometry(line, 8).scale(1, 1, 0.75).translate(x, y, z), colour, STONE, m);
  }

  /** Iron that grows like a plant, through points in the plane of the wall. */
  tendril(points: readonly (readonly [number, number, number])[], r: number, colour = IRON): void {
    this.b.add(new TubeGeometry(new CatmullRomCurve3(points.map((p) => new Vector3(...p))), points.length * 5, r, 5), colour, SKIN.iron);
  }
}

/** The line of a gable from the left to the right, above the last cornice. */
function gable(kind: number): Vector2[] {
  const sides: readonly (readonly (readonly [number, number])[])[] = [
    // Two scrolls and a round head.
    [[2.95, 0], [2.95, 0.35], [2.6, 0.42], [2.34, 0.7], [2.28, 1.1], [2.36, 1.4], [2.02, 1.44], [1.72, 1.62], [1.5, 1.98], [1.44, 2.4], [1.5, 2.7], [1.16, 2.74], [1.02, 3.05], [0.76, 3.34], [0.4, 3.52], [0, 3.58]],
    // Two storeys of pilasters under a pediment.
    [[2.95, 0], [2.95, 0.3], [2.3, 0.36], [2.02, 0.62], [1.92, 1.05], [1.92, 1.72], [2.02, 1.78], [1.6, 1.86], [1.34, 2.08], [1.24, 2.5], [1.24, 2.92], [1.42, 2.98], [0, 3.72]],
    // A bell.
    [[2.95, 0], [2.95, 0.5], [2.72, 0.6], [2.5, 0.98], [2.1, 1.42], [1.62, 1.78], [1.32, 2.2], [1.24, 2.7], [1.3, 2.92], [0.98, 2.98], [0.88, 3.24], [0.62, 3.5], [0, 3.66]],
    // Steps with a hollow in each.
    [[2.95, 0], [2.95, 0.72], [2.42, 0.76], [2.3, 0.98], [2.24, 1.44], [1.78, 1.48], [1.66, 1.7], [1.6, 2.16], [1.14, 2.2], [1.02, 2.42], [0.96, 2.92], [0.5, 2.98], [0.4, 3.3], [0, 3.6]],
  ];
  const half = sides[kind]!;
  return [...half.map(([x, y]) => new Vector2(-x, y)), ...half.slice(0, -1).reverse().map(([x, y]) => new Vector2(x, y))];
}

/** A house of a guild: a shop under three arches, three storeys between pilasters, and a gable full of gold. */
function guildHouse(kind: number): Mason {
  const k = new Mason();
  const { b, glass } = k;
  const wall = [0xcdbf9f, 0xb39c78, 0xd9cdb4, 0xbfa98a][kind]!;
  const trim = [PALE, 0xd9c8a6, 0xf0e8d6, 0xe2d3b4][kind]!;
  const wood = [0x223f35, 0x5a1f1a, 0x24364e, 0x43301f][kind]!;
  const top = 11.7;
  const z = FRONT - 0.42;
  k.box(WIDE - 0.04, top, DEEP - 0.5, 0, top / 2, -0.25 + 0.02, wall);

  // The shop: a wall with three arches, and wood and glass behind it.
  const front = new Shape([new Vector2(-WIDE / 2 + 0.02, 0), new Vector2(WIDE / 2 - 0.02, 0), new Vector2(WIDE / 2 - 0.02, 3.55), new Vector2(-WIDE / 2 + 0.02, 3.55)]);
  for (const x of [-1.96, 0, 1.96]) {
    const arch = new Path();
    arch.moveTo(x - 0.74, 0.02);
    arch.lineTo(x - 0.74, 2.2);
    arch.absarc(x, 2.2, 0.74, Math.PI, 0, true);
    arch.lineTo(x + 0.74, 0.02);
    front.holes.push(arch);
    b.add(new BoxGeometry(0.26, 0.46, 0.62).translate(x, 3.03, z + 0.24), GOLD, GILT);
    const open = x !== 0;
    if (open) glass.pane(1.5, 2.2, x, 0.72, z + 0.03);
    else glass.pane(1.5, 0.75, x, 2.2, z + 0.03);
    k.box(1.5, open ? 0.72 : 2.2, 0.1, x, open ? 0.36 : 1.1, z + 0.02, wood, PAINT);
    k.box(1.5, 0.08, 0.12, x, 2.2, z + 0.06, wood, PAINT);
    if (open) for (const at of [-0.25, 0.25]) k.box(0.05, 2.3, 0.1, x + at, 1.8, z + 0.06, wood, PAINT);
    else for (const at of [-0.34, 0.34]) for (const y of [0.62, 1.55]) k.box(0.5, 0.72, 0.06, x + at, y, z + 0.09, 0x141a18, PAINT);
  }
  b.add(new ExtrudeGeometry(front, { depth: 0.42, bevelEnabled: false, curveSegments: 9 }).translate(0, 0, z + 0.02), trim, STONE);

  // Three storeys: windows that lie back, columns before them, and a cornice on top of each.
  const bays = [4, 3, 4, 3][kind]!;
  const bay = 5.72 / bays;
  const storeys = [[4.05, 1.85], [6.75, 1.75], [9.35, 1.6]] as const;
  k.box(WIDE + 0.12, 0.2, 0.78, 0, 3.64, z + 0.2, trim);
  k.box(WIDE + 0.02, 0.06, 0.82, 0, 3.77, z + 0.2, GOLD, GILT);
  storeys.forEach(([y, h], floor) => {
    const next = [6.3, 8.92, top][floor]!;
    for (let c = 0; c < bays; c++) {
      const x = (c + 0.5) * bay - 2.86;
      k.window(x, y + 0.22, bay * 0.55, h, z, trim, [0xece4d0, wood][kind % 2]!);
      // A garland under the sill, a shell above the lintel.
      if (floor > 0) b.add(new TorusGeometry(bay * 0.2, 0.04, 5, 9, Math.PI).rotateZ(Math.PI).translate(x, y + 0.02, z + 0.12), GOLD, GILT);
      if ((c + floor) % 2 === 0) b.add(new CylinderGeometry(0.15, 0.15, 0.1, 9, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2).translate(x, y + h + 0.37, z + 0.36), GOLD, GILT);
    }
    for (let c = 0; c <= bays; c++) {
      const x = c * bay - 2.86;
      const tall = next - y - 0.05;
      if (kind === 1 || floor === 0) b.add(new CylinderGeometry(0.115, 0.14, tall, 9).translate(x, y + tall / 2, z + 0.27), trim, STONE);
      else k.box(0.24, tall, 0.26, x, y + tall / 2, z + 0.13, trim);
      k.box(0.36, 0.2, 0.42, x, y + 0.08, z + 0.22, trim);
      k.box(0.36, 0.1, 0.44, x, next - 0.14, z + 0.22, GOLD, GILT);
      b.add(new TorusGeometry(0.09, 0.04, 5, 8).translate(x - 0.13, next - 0.26, z + 0.38), GOLD, GILT);
      b.add(new TorusGeometry(0.09, 0.04, 5, 8).translate(x + 0.13, next - 0.26, z + 0.38), GOLD, GILT);
    }
    k.box(WIDE + 0.08, 0.17, 0.72, 0, next, z + 0.18, trim);
    k.box(WIDE + 0.02, 0.05, 0.76, 0, next + 0.11, z + 0.18, GOLD, GILT);
    for (let c = 0; c < 16; c++) k.box(0.14, 0.11, 0.2, c * 0.38 - 2.85, next - 0.13, z + 0.46, trim);
  });

  // The gable, with a moulding all along its edge.
  const line = gable(kind);
  const tall = Math.max(...line.map((p) => p.y));
  b.add(new ExtrudeGeometry(new Shape(line), { depth: 0.36, bevelEnabled: false }).translate(0, top + 0.05, z - 0.02), wall, STONE);
  k.moulding(line.map((p) => new Vector2(p.x, p.y + top + 0.07)), 0.13, 0.6, z + 0.18, trim);
  k.window(0, top + 0.42, 0.95, 1.15, z + 0.36, trim, wood);
  for (const side of [-1, 1]) {
    k.window(side * 1.42, top + 0.42, 0.5, 0.72, z + 0.36, trim, wood);
    b.add(new TorusGeometry(0.2, 0.055, 6, 14, 4.6).rotateZ(side > 0 ? 2.6 : 2.1).translate(side * 1.02, top + 1.95, z + 0.4), GOLD, GILT);
    k.urn(side * 2.66, top + (kind === 3 ? 0.75 : 0.42), z + 0.2, 0.95, kind === 1 ? trim : GOLD, kind === 1 ? STONE : GILT);
  }
  // A sun, a wreath or a medal.
  b.add(new CylinderGeometry(0.33, 0.33, 0.1, 18).rotateX(Math.PI / 2).translate(0, top + 2.36, z + 0.4), GOLD, GILT);
  b.add(new TorusGeometry(0.42, 0.06, 6, 20).translate(0, top + 2.36, z + 0.4), trim, STONE);
  if (kind % 2 === 0) for (let c = 0; c < 12; c++) b.add(new ConeGeometry(0.05, 0.22, 4).translate(0, 0.58, 0).rotateZ((c / 12) * Math.PI * 2).translate(0, top + 2.36, z + 0.4), GOLD, GILT);
  if (kind === 0) k.saint(0, top + tall + 0.05, z + 0.18, 1.5, GOLD);
  else k.urn(0, top + tall + 0.05, z + 0.18, 1.15, GOLD, GILT);

  behind(k, top);
  roof(k, top, 3.05);
  return k;
}

/** The back, that only shows from the tower: plain windows and a drainpipe. */
function behind(k: Mason, top: number): void {
  const m = place(0, 0, 0, Math.PI);
  const z = DEEP / 2 + 0.02;
  for (let y = 0.9; y < top - 1.6; y += 2.75) for (const x of [-1.8, 0, 1.8]) {
    k.glass.pane(0.95, 1.6, x, y, z, m.clone());
    k.box(1.2, 0.1, 0.16, x, y - 0.05, z, PALE, STONE, m);
    k.box(1.2, 0.14, 0.12, x, y + 1.66, z, PALE, STONE, m);
    k.box(0.06, 1.6, 0.05, x, y + 0.8, z + 0.02, 0xe9e2d2, PAINT, m);
  }
  k.box(0.1, top, 0.1, 2.75, top / 2, z + 0.03, 0x5b5f5e, SKIN.iron, m);
}

/** Slates to both sides behind a gable, with a chimney. */
function roof(k: Mason, y: number, high: number): void {
  const run = Math.hypot(WIDE / 2, high);
  for (const lean of [-1, 1]) {
    k.box(run + 0.06, 0.12, DEEP - 0.75, 0, 0, 0, SLATE, [0.6, 0, 0], new Matrix4().makeRotationZ(-lean * Math.atan2(high, WIDE / 2)).setPosition(lean * (WIDE / 4), y + high / 2 + 0.04, -0.32));
  }
  k.b.add(new ExtrudeGeometry(new Shape([new Vector2(-WIDE / 2, 0), new Vector2(WIDE / 2, 0), new Vector2(0, high)]), { depth: 0.1, bevelEnabled: false }).translate(0, y, -FRONT + 0.02), 0x8d6a55, STONE);
  k.box(0.62, 1.7, 0.8, 1.7, y + high * 0.72, -1.2, 0x8a4a38);
  for (const x of [1.55, 1.85]) k.b.rod(place(x, y + high * 0.72 + 0.85, -1.2), 0.1, 0.4, 0xa9573a, STONE);
}

/** A house from 1900: glazed bricks, iron that grows like a plant, and a door like a keyhole. */
function flowerHouse(kind: number): Mason {
  const k = new Mason();
  const { b, glass } = k;
  const wall = [0xe4dac2, 0xc4cfbd, 0xd9b594][kind]!;
  const band = [TEAL, 0xb9863a, 0x7c2f2a][kind]!;
  const trim = 0xf1e9d8;
  const top = 12.3;
  const z = FRONT - 0.4;
  k.box(WIDE - 0.04, top, DEEP - 0.5, 0, top / 2, -0.23, wall);
  for (const y of [3.62, 4.02, 7.2, 7.42, 10.55]) k.box(WIDE, 0.1, 0.12, 0, y, z + 0.02, band, SKIN.china);

  // The ground floor: a wall with one round opening for the shop, and a door beside it.
  const shop = [0.85, -0.85, 0.85][kind]!;
  const door = -Math.sign(shop) * 2.12;
  const front = new Shape([new Vector2(-WIDE / 2 + 0.02, 0), new Vector2(WIDE / 2 - 0.02, 0), new Vector2(WIDE / 2 - 0.02, 3.5), new Vector2(-WIDE / 2 + 0.02, 3.5)]);
  const round = new Path();
  round.moveTo(shop - 1.35, 0.5);
  round.bezierCurveTo(shop - 2.25, 1.6, shop - 1.75, 3.2, shop, 3.22);
  round.bezierCurveTo(shop + 1.75, 3.2, shop + 2.25, 1.6, shop + 1.35, 0.5);
  round.closePath();
  const hole = new Path();
  hole.moveTo(door - 0.5, 0.02);
  hole.lineTo(door - 0.56, 1.9);
  hole.absellipse(door, 1.95, 0.62, 0.85, Math.PI, 0, true);
  hole.lineTo(door + 0.5, 0.02);
  hole.closePath();
  front.holes.push(round, hole);
  b.add(new ExtrudeGeometry(front, { depth: 0.36, bevelEnabled: false, curveSegments: 14 }).translate(0, 0, z + 0.02), trim, STONE);
  glass.pane(4.3, 2.8, shop, 0.45, z + 0.04);
  k.box(1.24, 1.95, 0.08, door, 0.97, z + 0.03, IRON, PAINT);
  glass.pane(1.3, 0.95, door, 1.92, z + 0.04);
  b.add(new TorusGeometry(0.2, 0.03, 5, 12).translate(door, 1.4, z + 0.09), GOLD, GILT);
  const edge = round.getPoints(12).map((p) => new Vector2(p.x, p.y));
  k.moulding(edge, 0.09, 0.14, z + 0.4, band, SKIN.china);
  // Bars that fan out from the foot of the window.
  for (let c = -3; c <= 3; c++) {
    const a = c * 0.36;
    k.tendril([[shop + c * 0.1, 0.5, z + 0.14], [shop + Math.sin(a) * 1.15, 1.55, z + 0.14], [shop + Math.sin(a) * 1.5, 1.7 + Math.cos(a) * 1.35, z + 0.14]], 0.035);
  }

  // The first floor: a bay of iron and glass with a balcony on top.
  const [rx, rz, low, high] = [1.75, 0.72, 4.2, 2.65];
  glass.add(new CylinderGeometry(1, 1, high, 14, 1, true, -Math.PI / 2, Math.PI).scale(rx, 1, rz).translate(0, low + high / 2, z + 0.05));
  for (const [y, thick, wide, colour, skin] of [[low - 0.08, 0.2, 0.12, trim, STONE], [low + high * 0.7, 0.07, 0.03, IRON, SKIN.iron], [low + high + 0.08, 0.2, 0.16, trim, STONE]] as const) {
    b.add(new CylinderGeometry(1, 1, thick, 16, 1, false, -Math.PI / 2, Math.PI).scale(rx + wide, 1, rz + wide).translate(0, y, z + 0.05), colour, skin);
  }
  for (let c = 0; c <= 8; c++) {
    const a = (c / 8) * Math.PI;
    b.add(new CylinderGeometry(0.04, 0.04, high, 5).translate(Math.cos(a) * (rx + 0.02), low + high / 2, z + 0.05 + Math.sin(a) * (rz + 0.02)), IRON, SKIN.iron);
    if (c < 8) b.add(new TorusGeometry(0.19, 0.025, 4, 8, Math.PI).rotateY(Math.PI / 2 - (a + Math.PI / 16)).translate(Math.cos(a + 0.196) * rx, low + high - 0.3, z + 0.07 + Math.sin(a + 0.196) * rz), IRON, SKIN.iron);
  }
  // Brackets that carry it, and the railing round its top.
  for (const side of [-1, 1]) {
    k.tendril([[side * 1.5, 3.05, z + 0.4], [side * 1.75, 3.35, z + 0.55], [side * 1.6, 3.75, z + 0.68], [side * 1.2, 4.05, z + 0.62]], 0.06);
    k.window(side * 2.46, 4.75, 0.62, 1.85, z, trim, IRON);
    k.window(side * 2.36, 7.95, 0.78, 1.95, z, trim, IRON);
  }
  const rail = (y: number, r: number): void => {
    b.add(new TorusGeometry(1, r, 5, 20, Math.PI).rotateX(-Math.PI / 2).rotateY(Math.PI).scale(rx + 0.1, 1, rz + 0.1).translate(0, y, z + 0.05), IRON, SKIN.iron);
  };
  rail(7.85, 0.035);
  rail(7.1, 0.022);
  for (let c = 0; c < 9; c++) {
    const a = ((c + 0.5) / 9) * Math.PI;
    const ring = new Matrix4().makeRotationY(Math.PI / 2 - a).setPosition(Math.cos(a) * (rx + 0.1), 7.46, z + 0.05 + Math.sin(a) * (rz + 0.1));
    b.add(new TorusGeometry(0.17, 0.02, 4, 10, 4.7).rotateZ(c % 2 === 0 ? 0.3 : 3.4), c % 3 === 1 ? GOLD : IRON, c % 3 === 1 ? GILT : SKIN.iron, ring);
  }

  // The second floor: a tall door to that balcony under a painted arch.
  k.window(0, 7.55, 1.7, 2.1, z, trim, IRON);
  glass.add(new CircleGeometry(0.85, 14, 0, Math.PI).translate(0, 9.65, z + 0.01));
  b.add(new TorusGeometry(0.93, 0.1, 5, 16, Math.PI).translate(0, 9.7, z + 0.12), trim, STONE);
  b.add(new TorusGeometry(1.16, 0.07, 5, 16, Math.PI).translate(0, 9.7, z + 0.06), GOLD, GILT);
  // Stems of iron and gold that climb along the whole front.
  for (const side of [-1, 1]) {
    k.tendril([[side * 2.95, 3.7, z + 0.1], [side * 2.88, 5.6, z + 0.14], [side * 3, 7.4, z + 0.1], [side * 2.72, 9.2, z + 0.14], [side * 2.9, 10.7, z + 0.1], [side * 2.2, 11.6, z + 0.12], [side * 1.62, 11.2, z + 0.12], [side * 1.75, 10.8, z + 0.12]], 0.045);
    for (const [x, y] of [[2.94, 6.6], [2.8, 8.7], [2.95, 10.2], [2.5, 11.35]] as const) b.add(new CylinderGeometry(0.17, 0.17, 0.05, 7).scale(0.6, 1, 1.25).rotateX(Math.PI / 2).rotateZ(side * 0.7).translate(side * x, y, z + 0.15), GOLD, GILT);
  }
  // Under the roof an eye of glass in a ring of tiles, below a front that waves.
  glass.add(new CircleGeometry(0.72, 20).translate(0, 11.72, z + 0.14));
  b.add(new TorusGeometry(0.8, 0.12, 6, 22).translate(0, 11.72, z + 0.16), trim, STONE);
  b.add(new TorusGeometry(1.02, 0.09, 5, 22).translate(0, 11.72, z + 0.08), band, SKIN.china);
  const wave = Array.from({ length: 23 }, (_, i) => {
    const x = (i / 22) * 2 - 1;
    return new Vector2(x * (WIDE / 2 - 0.05), top - 0.1 + 1.15 * Math.cos(x * Math.PI * 0.5) ** 2 + 0.22 * Math.cos(x * Math.PI * 3) * (1 - x * x) + 0.12);
  });
  b.add(new ExtrudeGeometry(new Shape([new Vector2(-WIDE / 2 + 0.05, top - 0.9), new Vector2(WIDE / 2 - 0.05, top - 0.9), ...[...wave].reverse()]), { depth: 0.3, bevelEnabled: false }).translate(0, 0, z - 0.2), wall, STONE);
  k.moulding(wave, 0.14, 0.62, z, trim);
  for (const side of [-1, 1]) k.urn(side * 2.8, top + 0.05, z, 0.8, band, SKIN.china);
  behind(k, top - 1);
  roof(k, top - 0.3, 1.9);
  return k;
}

/** A window that ends in a point, with a bar and a ring of stone; `y` is its foot. */
function pointed(k: Mason, x: number, y: number, w: number, h: number, z: number, m?: Matrix4, open = false): void {
  const line = (r: number, foot: number): Vector2[] => {
    const spring = y + h - w * 0.95;
    const half = w / 2 + r;
    return [new Vector2(x - half, y - foot), new Vector2(x - half, spring), ...[0.35, 0.7].map((t) => new Vector2(x - half * Math.cos(t * 1.45), spring + (w * 0.95 + r) * Math.sin(t * 1.45) ** 0.85)), new Vector2(x, y + h + r)];
  };
  const both = (l: Vector2[]): Vector2[] => [...l, ...l.slice(0, -1).reverse().map((p) => new Vector2(2 * x - p.x, p.y))];
  const outer = new Shape(both(line(0.17, 0.12)));
  outer.holes.push(new Path(both(line(0, 0))));
  k.b.add(new ExtrudeGeometry(outer, { depth: 0.3, bevelEnabled: false }).translate(0, 0, z), PALE, STONE, m);
  if (!open) k.glass.add(new PlaneGeometry(w, h).translate(x, y + h / 2, z + 0.05), m);
  k.box(0.07, h * 0.94, 0.1, x, y + h * 0.47, z + 0.1, PALE, STONE, m);
  k.box(w, 0.07, 0.1, x, y + h * 0.42, z + 0.1, PALE, STONE, m);
  // Tracery in its head.
  if (h > 2) k.b.add(new TorusGeometry(w * 0.2, 0.045, 4, 10).translate(x, y + h - w * 0.72, z + 0.12), PALE, STONE, m);
}

/** One of the bays of the town hall; the wall is z 0. */
function hallBay(): Mason {
  const k = new Mason();
  const { b } = k;
  const wide = HALL.bay;
  const stone = 0xd3c7ab;
  k.box(wide + 0.02, 8.9, 0.5, 0, 8.25, -0.45, stone);
  // An open gallery below, dark behind its pillars.
  k.box(wide + 0.02, 3.9, 0.2, 0, 1.95, -1.9, 0x4c4336);
  k.box(wide + 0.02, 0.1, 1.8, 0, 3.86, -1, 0x8a7d66);
  const arch = new Shape([new Vector2(-wide / 2, 0), new Vector2(wide / 2, 0), new Vector2(wide / 2, 4), new Vector2(-wide / 2, 4)]);
  const hole = new Path();
  hole.moveTo(-0.76, 0.01);
  hole.lineTo(-0.76, 2.2);
  hole.quadraticCurveTo(-0.72, 3.1, 0, 3.6);
  hole.quadraticCurveTo(0.72, 3.1, 0.76, 2.2);
  hole.lineTo(0.76, 0.01);
  hole.closePath();
  arch.holes.push(hole);
  b.add(new ExtrudeGeometry(arch, { depth: 0.55, bevelEnabled: false, curveSegments: 6 }).translate(0, 0, -0.35), PALE, STONE);
  b.lamp(place(0, 2.75, -1), 0.13);
  for (const y of [4.12, 8.25, 12.6]) {
    k.box(wide + 0.02, 0.2, 0.5, 0, y, 0.05, PALE);
    k.box(wide + 0.02, 0.09, 0.62, 0, y + 0.14, 0.05, 0xf2ead6);
  }
  pointed(k, 0, 4.85, 0.98, 2.75, -0.22);
  pointed(k, 0, 8.95, 0.98, 2.9, -0.22);
  // A buttress between the bays with a saint on every floor, under a roof of her own.
  const x = wide / 2;
  k.box(0.3, 12.6, 0.42, x, 6.3, 0.02, 0xdfd4ba);
  for (const y of [4.75, 9.05]) {
    k.box(0.34, 0.14, 0.4, x, y, 0.38, PALE);
    k.saint(x, y + 0.07, 0.38, 1.25, 0xc9bb9b);
    b.add(new ConeGeometry(0.24, 0.85, 6).translate(x, y + 1.85, 0.36), PALE, STONE);
  }
  b.add(new ConeGeometry(0.2, 1.9, 6).translate(x, 14.2, 0.05), PALE, STONE);
  k.box(0.32, 0.7, 0.4, x, 13.05, 0.05, PALE);
  // The balustrade before the roof.
  k.box(wide, 0.1, 0.16, 0, 13.5, 0.05, PALE);
  for (let c = 0; c < 4; c++) b.add(new TorusGeometry(0.17, 0.045, 4, 9).translate((c + 0.5) * (wide / 4) - wide / 2 + (c - 1.5) * -0.04, 13.2, 0.05), PALE, STONE);
  return k;
}

/** The roof of the town hall and its tower, that does not stand in the middle. */
function hallTop(): Mason {
  const k = new Mason();
  const { b } = k;
  const [w, d] = [HALL.bays * HALL.bay, HALL.deep];
  const rise = 4.6;
  const run = Math.hypot(d / 2, rise);
  k.box(w - 0.4, 1, d - 0.4, 0, 12.3, 0, 0x8d8271);
  for (const lean of [-1, 1]) {
    k.box(w - 0.3, 0.14, run, 0, 0, 0, SLATE, [0.55, 0, 0], new Matrix4().makeRotationX(lean * Math.atan2(rise, d / 2)).setPosition(0, 12.7 + rise / 2, lean * (d / 4)));
    // Two rows of small dormers with gold on their tips.
    for (let row = 0; row < 2; row++) for (let c = 0; c < 11 - row; c++) {
      const [x, y] = [(c - (10 - row) / 2) * 2.75, 13.35 + row * 1.6];
      const z = lean * (d / 2 - ((y - 12.7) / rise) * (d / 2) + 0.1);
      k.box(0.62, 0.8, 0.8, x, y + 0.3, z - lean * 0.35, PALE);
      b.add(new ConeGeometry(0.52, 1.25, 4).rotateY(Math.PI / 4).translate(x, y + 1.3, z - lean * 0.3), SLATE, [0.55, 0, 0]);
      b.add(new ConeGeometry(0.07, 0.5, 6).translate(x, y + 2.1, z - lean * 0.3), GOLD, GILT);
      k.glass.add(new PlaneGeometry(0.36, 0.52).rotateY(lean > 0 ? 0 : Math.PI).translate(x, y + 0.3, z + lean * 0.06));
    }
  }
  for (const end of [-1, 1]) {
    b.add(new ExtrudeGeometry(new Shape([new Vector2(-d / 2, 0), new Vector2(d / 2, 0), new Vector2(0, rise)]), { depth: 0.3, bevelEnabled: false }).rotateY(Math.PI / 2).translate(end * (w / 2 - 0.25) - 0.15, 12.7, 0), 0xcbbf9f, STONE);
    for (const side of [-1, 1]) {
      const [x, z] = [end * (w / 2), side * (d / 2)];
      b.add(new CylinderGeometry(0.85, 0.95, 15.5, 8).translate(x, 7.75, z), 0xdfd4ba, STONE);
      for (const y of [4.2, 8.3, 12.6, 15.4]) b.add(new CylinderGeometry(1.02, 1.02, 0.2, 8).translate(x, y, z), PALE, STONE);
      b.add(new ConeGeometry(0.98, 4.4, 8).translate(x, 17.7, z), SLATE, [0.55, 0, 0]);
      b.ball(place(x, 20, z), 0.16, GOLD, GILT);
    }
  }
  // The tower, not quite in the middle: part of the front below, three storeys of nothing but arches above, a spire, and a hat.
  const m = place(2.4, 0, 2.4);
  k.box(5.4, 13, 5.4, 0, 6.5, 0, 0xd3c7ab, STONE, m);
  /** A storey that one can see through: a pillar on every corner, an open arch on every side, a gallery on top. */
  const storey = (sides: number, r: number, y: number, h: number, wide: number, pin: number): void => {
    for (let side = 0; side < sides; side++) {
      const step = (Math.PI * 2) / sides;
      const face = then(m, place(0, 0, 0, side * step), place(0, 0, r));
      const run = 2 * r * Math.tan(step / 2);
      for (const x of sides === 4 ? [-run / 4, run / 4] : [0]) pointed(k, x, y + 0.5, wide, h - 1.2, -0.12, face, true);
      if (sides === 4) k.box(0.24, h, 0.4, 0, y + h / 2, 0, PALE, STONE, face);
      k.box(run + 0.3, 0.26, 0.6, 0, y + h, 0.08, PALE, STONE, face);
      k.box(run + 0.3, 0.4, 0.4, 0, y + 0.25, 0.05, 0xdfd4ba, STONE, face);
      const n = Math.max(3, Math.round(run / 0.5));
      for (let c = 0; c < n; c++) b.add(new TorusGeometry(0.17, 0.045, 4, 8).translate(((c + 0.5) / n - 0.5) * run, y + h + 0.42, 0.2), PALE, STONE, face);
      k.box(run + 0.2, 0.09, 0.14, 0, y + h + 0.68, 0.2, PALE, STONE, face);
      const edge = then(m, place(0, 0, 0, (side + 0.5) * step), place(0, 0, r / Math.cos(step / 2)));
      b.add(new CylinderGeometry(pin * 0.8, pin, h, 6).translate(0, y + h / 2, 0), 0xdfd4ba, STONE, edge);
      b.add(new ConeGeometry(pin * 1.05, pin * 7, 6).translate(0, y + h + pin * 3.6, 0), PALE, STONE, edge);
      b.ball(then(edge, place(0, y + h + pin * 7.2, 0)), pin * 0.35, GOLD, GILT);
      for (let c = 1; c < 4; c++) b.add(new TorusGeometry(pin * (1.05 - c * 0.25), pin * 0.16, 4, 6).rotateX(Math.PI / 2).translate(0, y + h + pin * c * 1.7, 0), PALE, STONE, edge);
    }
  };
  storey(4, 2.45, 13, 8.2, 1.35, 0.52);
  storey(8, 1.95, 21.4, 8.6, 1.0, 0.24);
  storey(8, 1.42, 30.2, 6.6, 0.72, 0.18);
  // Bells hang in it.
  for (const [y, r] of [[18, 0.95], [27, 0.75]] as const) {
    b.add(new CylinderGeometry(r * 0.45, r, r * 1.5, 14, 1, true).translate(0, y, 0), 0x7d5a2a, [0.4, 0.7, 0], m);
    k.box(r * 4.4, 0.24, 0.24, 0, y + r * 0.85, 0, 0x4a3423, SKIN.wood, m);
  }
  // Round turrets on the corners of the first storey.
  for (const [x, z] of [[-2.75, 2.75], [2.75, 2.75], [2.75, -2.75], [-2.75, -2.75]] as const) {
    b.add(new CylinderGeometry(0.62, 0.7, 24, 8).translate(x, 12, z), 0xdfd4ba, STONE, m);
    for (const y of [4.12, 8.25, 12.6, 20.8, 23.9]) b.add(new CylinderGeometry(0.82, 0.74, 0.26, 8).translate(x, y, z), PALE, STONE, m);
    b.add(new ConeGeometry(0.68, 4.4, 8).translate(x, 26.2, z), 0xcdbfa1, STONE, m);
    b.ball(then(m, place(x, 28.5, z)), 0.18, GOLD, GILT);
  }
  for (const y of [4.12, 8.25, 12.6]) for (let side = 0; side < 4; side++) k.box(5.5, 0.24, 0.5, 0, y, 2.75, PALE, STONE, then(m, place(0, 0, 0, (side * Math.PI) / 2)));
  // The spire: eight ribs with leaves of stone, rings between them, air for the rest.
  for (let side = 0; side < 8; side++) {
    const edge = then(m, place(0, 36.8, 0, ((side + 0.5) * Math.PI) / 4));
    const lean = Math.atan2(1.35, 9.6);
    b.add(new CylinderGeometry(0.06, 0.11, 9.7, 5).translate(0, 4.85, 0).rotateX(-lean).translate(0, 0, 1.4), PALE, STONE, edge);
    for (let c = 0; c < 6; c++) b.add(new ConeGeometry(0.1, 0.3, 4).rotateX(1.2).translate(0, 0.8 + c * 1.45, 1.42 - c * 0.2), PALE, STONE, edge);
  }
  for (const [y, r] of [[38.4, 1.2], [40.4, 0.92], [42.4, 0.64], [44.4, 0.36]] as const) b.add(new TorusGeometry(r, 0.09, 5, 8).rotateX(Math.PI / 2).rotateY(Math.PI / 8).translate(0, y, 0), PALE, STONE, m);
  b.add(new ConeGeometry(0.3, 2.4, 8).translate(0, 47.2, 0), GOLD, GILT, m);
  b.ball(then(m, place(0, 46.2, 0)), 0.4, GOLD, GILT);
  // The hat of gold that can be seen from all of the city.
  const hat = ([[0, 0.98], [0.3, 0.95], [0.52, 0.82], [0.62, 0.6], [0.65, 0.06], [0.7, 0.02], [0.9, 0.02], [1, 0.12], [0.98, 0.04], [0.86, -0.03], [0.001, -0.02]] as const).map(([a, y]) => new Vector2(a * 1.35, y * 1.35));
  b.add(new LatheGeometry(hat, 24).translate(0, 48.5, 0), GOLD, GILT, m);
  // The front of the tower: a door, a window, and in a niche above them someone under a golden umbrella.
  const front = then(m, place(0, 0, 2.7));
  pointed(k, 0, 0.1, 2.1, 3.7, 0.02, front);
  k.box(1.9, 2.7, 0.1, 0, 1.4, 0.12, 0x5a3218, PAINT, front);
  pointed(k, 0, 4.9, 1.5, 2.8, 0.02, front);
  b.add(new CylinderGeometry(1.1, 1.1, 2.8, 14, 1, true, Math.PI / 2, Math.PI).scale(1, 1, 0.4).translate(0, 10.1, 0.42), 0x8d7f67, STONE, front);
  pointed(k, 0, 8.7, 2.1, 3.6, 0.1, front, true);
  k.box(1.7, 0.3, 0.9, 0, 8.75, 0.4, PALE, STONE, front);
  k.saint(0, 8.9, 0.5, 2.1, 0xe8dfca, front);
  b.add(new CylinderGeometry(0.02, 0.02, 1.7, 5).translate(0.42, 10.3, 0.62), GOLD, GILT, front);
  b.add(new ConeGeometry(0.85, 0.42, 10, 1, true).translate(0.2, 11.35, 0.62), GOLD, GILT, front);
  return k;
}

/** Brussels: the houses of the guilds, the town hall, a street full of iron flowers, and what floats above it. */
export class KartBrussels {
  readonly parts: Object3D[] = [];
  /** Glass and stone, for whoever else builds here. */
  readonly panes: MeshBasicMaterial;
  readonly stone: MeshStandardMaterial;
  private readonly stones: InstancedMesh;
  private readonly castle: Mesh;
  private readonly hang: readonly { readonly at: Vector3; readonly r: number; readonly turn: number }[];
  private readonly time: { value: number };
  private readonly m = new Matrix4();
  private readonly size = new Vector3();

  constructor(track: KartTrack, fronts: readonly Front[], grain: DataTexture, time: { value: number }) {
    this.time = time;
    const noise = new Noise(WORLD_SEED + 1701);
    const panes = glazing(heaven(noise));
    const stone = masonry(grain);
    [this.panes, this.stone] = [panes, stone];
    const cast = (b: Batter): Mesh<BufferGeometry, MeshStandardMaterial> => {
      const mesh = b.build(grain, time)[1] as Mesh<BufferGeometry, MeshStandardMaterial>;
      mesh.material = stone;
      return mesh;
    };
    /** How high the shadow of the other houses comes on the front of this one, metres. */
    const rows = fronts.map(({ m }) => new Vector3().setFromMatrixPosition(m));
    const flat = Math.hypot(SUN.x, SUN.z);
    const dim = (m: Matrix4): number => {
      const { elements: e } = m;
      const [x, z] = [e[12]! + e[8]! * FRONT, e[14]! + e[10]! * FRONT];
      let most = 0;
      for (let far = 2; far < 24; far++) {
        const [a, c] = [x + (SUN.x / flat) * far, z + (SUN.z / flat) * far];
        if (rows.some((p) => Math.hypot(p.x - a, p.z - c) < 3.4 && Math.hypot(p.x - e[12]!, p.z - e[14]!) > 1)) most = Math.max(most, 13.6 - (far * SUN.y) / flat);
      }
      return most;
    };
    /** A house in one go for every place that it stands; `sky` tells which of them have the sky in their windows. */
    const raise = (k: Mason, name: string, at: readonly Matrix4[], sky: (i: number) => boolean, paint = false): void => {
      if (at.length === 0) return;
      const walls = cast(k.b);
      walls.geometry.setAttribute('aDim', new InstancedBufferAttribute(Float32Array.from(at, dim), 1));
      const glass = k.glass.build().setAttribute('aSky', new InstancedBufferAttribute(Float32Array.from(at, (_, i) => (sky(i) ? 1 : 0)), 1));
      for (const [part, mesh] of [['', new InstancedMesh(walls.geometry, walls.material, at.length)], ['Glass', new InstancedMesh(glass, panes, at.length)]] as const) {
        at.forEach((m, i) => mesh.setMatrixAt(i, m));
        // Every house was painted in another year.
        if (paint && part === '') at.forEach((m, i) => mesh.setColorAt(i, new Color(YEARS[Math.floor(noise.hash(Math.round(m.elements[12]! * 7 + m.elements[14]! * 13) + 9000) * YEARS.length)]!)));
        mesh.receiveShadow = part === '';
        mesh.name = name + part;
        this.parts.push(...spread(mesh, 40));
      }
    };
    const kinds = (avenue_: boolean, n: number): Matrix4[][] => {
      const all: Matrix4[][] = Array.from({ length: n }, () => []);
      // Never the same house twice in a row.
      // And no two of the same height.
      fronts.filter((f) => f.avenue === avenue_).forEach(({ m }, i) => all[(i + Math.floor(i / n)) % n]!.push(then(m, new Matrix4().makeScale(1, 0.88 + 0.3 * noise.hash(i * 3 + 700), 1))));
      return all;
    };
    kinds(false, 4).forEach((at, kind) => raise(guildHouse(kind), `Guild${kind}`, at, (i) => (i + kind) % 3 === 0, true));
    // Among the houses of the avenue stand others: one with the sky in every window, and a piece of a palace that is never finished.
    const avenue = kinds(true, 5);
    [0, 2, 4].forEach((slot, kind) => raise(flowerHouse(kind), `Flower${kind}`, avenue[slot]!, (i) => (i + kind) % 4 !== 3, true));
    raise(cloudHouse(), 'CloudHouse', avenue[1]!, () => true);
    raise(colonnade(), 'Colonnade', avenue[3]!, () => true);

    // The town hall, bay by bay, all the way round.
    const hall = place(HALL.x, 0, HALL.z, Math.PI);
    const [w, d] = [HALL.bays * HALL.bay, HALL.deep];
    const bays: Matrix4[] = [];
    for (const [turn, count, out] of [[0, HALL.bays, d / 2], [Math.PI, HALL.bays, d / 2], [Math.PI / 2, HALL.ends, w / 2], [-Math.PI / 2, HALL.ends, w / 2]] as const) {
      for (let k = 0; k < count; k++) bays.push(then(hall, place(0, 0, 0, turn), place((k - (count - 1) / 2) * (count === HALL.ends ? d / HALL.ends : HALL.bay), 0, out)));
    }
    const bay = hallBay();
    const lamps = bay.b.build(grain, time)[2] as Mesh<BufferGeometry, MeshBasicMaterial>;
    const lit = new InstancedMesh(lamps.geometry, lamps.material, bays.length);
    bays.forEach((m, i) => lit.setMatrixAt(i, m));
    lit.name = 'HallLamps';
    this.parts.push(lit);
    raise(bay, 'HallBay', bays, (i) => i % 5 === 3);
    raise(hallTop(), 'HallTop', [hall], () => false);

    const spot = KartTrack.createSpot();
    const at = (s: number, lat: number, y = 0): Matrix4 => {
      track.sample(s, spot);
      return place(spot.x - spot.tz * lat, y, spot.z + spot.tx * lat, Math.atan2(-spot.tx, -spot.tz));
    };
    // Blocks of rock that weigh nothing, and the largest of them has a castle on it.
    const rock = new IcosahedronGeometry(1, 12);
    const p = rock.attributes.position!;
    const rgb = new Float32Array(p.count * 3);
    const v = new Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const cube = Math.max(Math.abs(v.x), Math.abs(v.y), Math.abs(v.z));
      const cut = Math.floor((noise.simplex2(v.x * 1.4 + v.y, v.z * 1.4 - v.y) + 1) * 3) / 6;
      const lump = 0.86 / (0.5 + 0.5 * cube) + 0.14 * cut + 0.07 * noise.simplex2(v.x * 4 + 9, v.y * 4 + v.z * 3) + 0.03 * noise.simplex2(v.x * 11, v.y * 11 + v.z * 8);
      // Flat on top, pointed below.
      p.setXYZ(i, v.x * lump, Math.min(0.62, v.y * lump * (v.y < 0 ? 1.18 : 0.95)), v.z * lump);
      const tone = 0.32 + 0.13 * cut + 0.07 * noise.simplex2(v.x * 6, v.y * 9 + v.z * 5);
      rgb.set([tone, tone * 0.96, tone * 0.88], i * 3);
    }
    const pebble = new Batter();
    rock.setIndex(Array.from({ length: p.count }, (_, i) => i));
    rock.computeVertexNormals();
    pebble.coat(rock, rgb, [0.92, 0, 0]);
    const block = cast(pebble);
    const floats: { at: Vector3; r: number; turn: number }[] = [];
    const big = at(track.summit + 34, 16, 27);
    floats.push({ at: new Vector3().setFromMatrixPosition(big), r: 5.2, turn: 0.4 });
    for (let k = 0; k < 9; k++) {
      const m = at(track.summit + 12 + k * 9, (k % 2 === 0 ? 1 : -1) * (9 + 9 * noise.hash(k + 60)), 17 - k * 0.6 + 7 * noise.hash(k + 80));
      floats.push({ at: new Vector3().setFromMatrixPosition(m), r: 0.55 + 0.75 * noise.hash(k + 100), turn: k * 1.7 });
    }
    this.hang = floats;
    this.stones = new InstancedMesh(block.geometry, block.material, floats.length);
    this.stones.frustumCulled = false;
    this.stones.name = 'FloatingStones';

    const keep = new Mason();
    const grey = 0xb6ab97;
    const tower = (x: number, z: number, r: number, h: number): void => {
      keep.b.add(new CylinderGeometry(r, r * 1.12, h, 12).translate(x, h / 2, z), grey, STONE);
      for (let c = 0; c < 8; c++) keep.b.add(new BoxGeometry(r * 0.4, 0.22, r * 0.25).translate(0, h + 0.1, r * 0.95).rotateY((c / 8) * Math.PI * 2).translate(x, 0, z), grey, STONE);
      for (const y of [0.4, 0.7]) keep.b.lamp(new Matrix4().makeScale(0.6, 1.4, 0.6).setPosition(x, h * y, z + r * 1.02), 0.07);
    };
    tower(0, 0, 0.75, 3.3);
    tower(1.5, 0.5, 0.5, 2.1);
    tower(-1.4, 0.7, 0.52, 2.4);
    tower(-0.6, -1.3, 0.46, 1.9);
    keep.box(2.8, 1.2, 0.9, 0, 0.6, 0.5, grey);
    keep.box(1, 1.5, 1.6, -1, 0.75, -0.4, grey);
    this.castle = cast(keep.b);
    this.castle.name = 'Castle';
    this.parts.push(this.stones, this.castle);
    this.update();
  }

  /** The stones breathe up and down. */
  update(): void {
    const { m, size } = this;
    const t = this.time.value;
    this.hang.forEach(({ at, r, turn }, i) => {
      const y = at.y + 0.22 * Math.sqrt(r) * Math.sin(t * 0.5 + i * 2.1);
      m.makeRotationY(turn + 0.05 * Math.sin(t * 0.21 + i)).scale(size.setScalar(r)).setPosition(at.x, y, at.z);
      this.stones.setMatrixAt(i, m);
      if (i > 0) return;
      this.castle.matrix.makeRotationY(turn - 1).setPosition(at.x, y + r * 0.58, at.z);
      this.castle.matrixWorldNeedsUpdate = true;
    });
    this.stones.instanceMatrix.needsUpdate = true;
  }
}
