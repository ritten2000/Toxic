import {
  BoxGeometry, BufferAttribute, BufferGeometry, ConeGeometry, CylinderGeometry, DynamicDrawUsage, Group, InstancedBufferAttribute, InstancedBufferGeometry, MathUtils, Matrix4, Mesh, PlaneGeometry, ShaderMaterial, SphereGeometry, Vector3,
  type DataTexture, type Object3D,
} from 'three';
import { Noise, WORLD_SEED } from '../core/Noise.ts';
import type { Kart } from './Kart.ts';
import { place, then } from './KartBatter.ts';
import { chunks } from './KartChunks.ts';
import { FIGURE, FIGURES, figures, PANEL, PANELS, panels, WORDS, WORD, words } from './KartComicArt.ts';
import { KartGags } from './KartGags.ts';
import type { KartSlapstick } from './KartSlapstick.ts';
import { KartToons } from './KartToons.ts';
import { HALF_WIDTH, KartTrack } from './KartTrack.ts';

/** Inside of the book: half its width at the ends and in the middle, over how many metres it opens, and its height. */
const ROOM = { near: 6.9, wide: 9.2, ease: 24, wall: 6.6, high: 10 } as const;
/** The open book that one drives into: half its width, its height, how far its pages come towards the road, and the hole in it. */
const BOOK = { half: 13, high: 13.6, fold: 3.6, hole: 5.7, square: 4.4, arch: 2.9 } as const;
/** The hole in the last page. */
const TEAR = { rx: 5.5, ry: 4.3, y: 2.2, flaps: 12, rows: 5 } as const;

/** What the pen does with a face. */
const STYLE = { plain: 0, brick: 1, pane: 2, black: 3, tiles: 4, panel: 5, figure: 6, lines: 7, shell: 8, bark: 9, chevron: 10 } as const;
type Style = (typeof STYLE)[keyof typeof STYLE];

/** Three numbers 0..1 for what is printed in colour; without them the printer has black ink only. */
type Tint = readonly [number, number, number];
const NONE: Tint = [-1, -1, -1];
const [YELLOW, RED, BLUE, GREEN, PINK] = [[0.98, 0.7, 0.06], [0.86, 0.1, 0.07], [0.12, 0.45, 0.72], [0.28, 0.62, 0.3], [0.9, 0.3, 0.5]] as const satisfies readonly Tint[];
/** The three parts of the story: black ink on white paper, white ink on black paper, and every ink there is. */
const LOOK = { white: 0, night: 1, pop: 2 } as const;
type Look = (typeof LOOK)[keyof typeof LOOK];

const PAPER_GLSL = 'const vec3 PAPER = vec3(0.72, 0.69, 0.625);\nconst vec3 INK = vec3(0.012, 0.012, 0.016);';
/** Dots of ink that cover the share `much` of the paper; far away they melt into a grey. */
const DOTS_GLSL = /* glsl */ `
  float dots(vec2 at, float much, float size) {
    vec2 p = mat2(0.7071, 0.7071, -0.7071, 0.7071) * at / size;
    float aa = max(fwidth(p.x), fwidth(p.y));
    float r = sqrt(clamp(much, 0.0, 1.0)) * 0.68;
    float d = length(fract(p) - 0.5);
    return mix(1.0 - smoothstep(r - aa * 0.7, r + aa * 0.7, d), much, smoothstep(0.35, 0.9, aa)) * step(0.02, much);
  }`;

/** Shapes for the pen: every face knows how large it is, so that a line can run along its edge. */
class InkKit {
  private readonly at: number[] = [];
  private readonly nrm: number[] = [];
  private readonly ink: number[] = [];
  private readonly tone: number[] = [];
  private readonly tint: number[] = [];
  private readonly turn: number[] = [];
  private readonly p = new Vector3();
  private readonly n = new Vector3();
  /** What the next boxes and round things are printed on. */
  paint: Tint = NONE;

  private corner(m: Matrix4, x: number, y: number, z: number, nx: number, ny: number, nz: number, u: number, v: number, w: number, h: number, style: Style, shade: number, cell: number, beat: number, tint: Tint): number {
    this.p.set(x, y, z).applyMatrix4(m);
    this.n.set(nx, ny, nz).transformDirection(m);
    this.at.push(this.p.x, this.p.y, this.p.z);
    this.nrm.push(this.n.x, this.n.y, this.n.z);
    this.ink.push(u, v, w, h);
    this.tone.push(style, shade, cell, beat);
    this.tint.push(...tint);
    return this.at.length / 3 - 1;
  }

  /** A box; with flat faces and a line round every one of them. */
  box(m: Matrix4, size: readonly [number, number, number], at: readonly [number, number, number], style: Style, shade = 0): void {
    const g = new BoxGeometry(...size);
    const { position, normal, uv } = g.attributes;
    const first = this.at.length / 3;
    for (let i = 0; i < position!.count; i++) {
      const [nx, ny] = [Math.abs(normal!.getX(i)), Math.abs(normal!.getY(i))];
      const [w, h] = nx > 0.5 ? [size[2], size[1]] : ny > 0.5 ? [size[0], size[2]] : [size[0], size[1]];
      this.corner(m, position!.getX(i) + at[0], position!.getY(i) + at[1], position!.getZ(i) + at[2], normal!.getX(i), normal!.getY(i), normal!.getZ(i), uv!.getX(i) * w, uv!.getY(i) * h, w, h, style, shade, 0, 0, this.paint);
    }
    for (let i = 0; i < g.index!.count; i++) this.turn.push(first + g.index!.getX(i));
  }

  /** Something round: the pen follows its outline. */
  solid(m: Matrix4, g: BufferGeometry, style: Style, shade = 0): void {
    const { position, normal, uv, index } = { ...g.attributes, index: g.index } as { position: BufferAttribute; normal: BufferAttribute; uv: BufferAttribute; index: BufferAttribute };
    const first = this.at.length / 3;
    for (let i = 0; i < position.count; i++) this.corner(m, position.getX(i), position.getY(i), position.getZ(i), normal.getX(i), normal.getY(i), normal.getZ(i), uv.getX(i) * 5, uv.getY(i) * 5, -1, -1, style, shade, 0, 0, this.paint);
    for (let i = 0; i < index.count; i++) this.turn.push(first + index.getX(i));
  }

  /** A sheet through `f`, `w` by `h` metres, in so many pieces. */
  sheet(cols: number, rows: number, w: number, h: number, f: (u: number, v: number, out: Vector3) => Vector3, style: Style, shade = 0, cell = 0, beat = 0, tint: Tint = NONE): void {
    const [a, b, c] = [new Vector3(), new Vector3(), new Vector3()];
    const first = this.at.length / 3;
    const still = new Matrix4();
    for (let r = 0; r <= rows; r++) for (let k = 0; k <= cols; k++) {
      const [u, v] = [k / cols, r / rows];
      f(u, v, a);
      b.copy(f(u < 1 ? u + 0.01 : u - 0.01, v, c)).sub(a).multiplyScalar(u < 1 ? 1 : -1);
      c.copy(f(u, v < 1 ? v + 0.01 : v - 0.01, c)).sub(a).multiplyScalar(v < 1 ? 1 : -1);
      b.cross(c).normalize();
      this.corner(still, a.x, a.y, a.z, b.x, b.y, b.z, u * w, v * h, w, h, style, shade, cell, beat, tint);
    }
    for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) {
      const o = first + r * (cols + 1) + k;
      this.turn.push(o, o + 1, o + cols + 1, o + 1, o + cols + 2, o + cols + 1);
    }
  }

  build(): BufferGeometry {
    const g = new BufferGeometry();
    for (const [name, list, size] of [['position', this.at, 3], ['normal', this.nrm, 3], ['aInk', this.ink, 4], ['aTone', this.tone, 4], ['aTint', this.tint, 3]] as const) g.setAttribute(name, new BufferAttribute(new Float32Array(list), size));
    g.setIndex(this.turn);
    return g;
  }
}

/** One word that jumps up beside the kart. */
interface Pop {
  kind: number;
  age: number;
  side: number;
  high: number;
  tilt: number;
}
const LIFE = 0.85;
const POPS = 5;

/**
 * A comic book as large as a church. One drives in through the middle of its open pages; inside there is only ink and paper,
 * and whoever drives there is all the colour that is left. The last page is paper too: one goes straight through it.
 */
export class KartComic {
  readonly parts: Object3D[] = [];
  readonly group = new Group();
  /** How hard the last page was torn since somebody asked, 0..1. */
  torn = 0;
  private readonly track: KartTrack;
  private readonly time: { value: number };
  readonly toons: KartToons;
  /** The pages that one goes through: where they hang, and how far they are open. */
  private readonly pages: { readonly s: number; readonly open: { value: number }; ripped: number }[];
  /** What is only drawn when one is near: everything inside, by part of the story. */
  private readonly acts: { readonly from: number; readonly to: number; readonly parts: Mesh[] }[] = [];
  /** Where the two leaning bends are at their steepest. */
  private readonly bends: readonly [number, number];
  /** Figures that step out of their drawing and run along for a while. */
  private readonly pals: { readonly mesh: Mesh; readonly from: number; readonly to: number; readonly side: number; s: number; out: number }[] = [];
  private flying = false;
  private readonly ahead = new Int8Array(16);
  private readonly pops: Pop[] = Array.from({ length: POPS }, () => ({ kind: 0, age: LIFE, side: 1, high: 1, tilt: 0 }));
  private readonly popAt: InstancedBufferAttribute;
  private readonly popHow: InstancedBufferAttribute;
  private next = 0;
  /** The last word, and how long ago it was: nobody says the same thing twice in a row. */
  private said = -1;
  /** The word that the next picture owes, and what it belongs to. */
  private gag = -1;
  /** When a puddle last had a word of its own. */
  private wetted = -9;
  private readonly props: KartGags;
  private wait = 0;
  private flip = 1;
  private gas = 0;
  private readonly v = new Vector3();

  constructor(track: KartTrack, gags: KartSlapstick, grain: DataTexture, time: { value: number }) {
    this.track = track;
    this.time = time;
    this.bends = [track.nearest(152, 226, 2.5), track.nearest(-6, 202, 2.5)];
    this.pages = [track.pages[0], track.pages[1], track.comic[1] - 1.2].map((s) => ({ s, open: { value: 0 }, ripped: 0 }));
    const sheets = { uGrain: { value: grain }, uTime: this.time, uPanels: { value: panels() }, uFigures: { value: figures() } };
    const shell = new InkKit();
    this.cover(shell);
    const cover = new Mesh(shell.build(), KartComic.ink({ ...sheets }, false, LOOK.white));
    cover.name = 'Comic';
    this.parts.push(...chunks(cover, 45));
    const ends = [track.comic[0], ...track.pages, track.comic[1]];
    for (const look of [LOOK.white, LOOK.night, LOOK.pop]) {
      const [from, to] = [ends[look]!, ends[look + 1]!];
      const material = KartComic.ink({ ...sheets }, false, look);
      const walls = new InkKit();
      this.walls(walls, from, to);
      const wall = new Mesh(walls.build(), material);
      wall.name = 'Comic';
      this.parts.push(...chunks(wall, 45));
      const kit = new InkKit();
      [this.day, this.night, this.pop][look]!.call(this, kit, from, to - from);
      const inside = new Mesh(kit.build(), material);
      inside.name = 'Comic';
      const parts = chunks(inside, 45);
      this.acts.push({ from, to, parts });
      const page = new Mesh(this.sheet(this.pages[look]!.s, [PANEL.jump, PANEL.splash, PANEL.end][look]!), KartComic.ink({ ...sheets, uOpen: this.pages[look]!.open }, true, look));
      page.name = 'LastPage';
      this.parts.push(...parts, page);
    }
    for (const [cell, from, to, side, look, tint] of [[FIGURE.fries, 48, 112, 1, LOOK.night, YELLOW]] as const) {
      const one = new InkKit();
      one.sheet(1, 1, 3, 3, (u, v, out) => out.set((u - 0.5) * 3, v * 3, 0), STYLE.figure, 0, cell, 5.3 + side, tint);
      const mesh = new Mesh(one.build(), KartComic.ink({ ...sheets }, false, look));
      mesh.name = 'Pal';
      mesh.visible = false;
      this.pals.push({ mesh, from: ends[look]! + from, to: ends[look]! + to, side, s: 0, out: 0 });
      this.group.add(mesh);
    }
    this.toons = new KartToons(track);
    this.props = new KartGags(gags);
    this.group.add(this.props.group);
    this.group.add(this.toons.group);

    const g = new InstancedBufferGeometry();
    const quad = new PlaneGeometry(1, 0.5);
    g.index = quad.index;
    g.setAttribute('position', quad.attributes.position!);
    g.setAttribute('uv', quad.attributes.uv!);
    this.popAt = new InstancedBufferAttribute(new Float32Array(POPS * 4), 4).setUsage(DynamicDrawUsage);
    this.popHow = new InstancedBufferAttribute(new Float32Array(POPS * 4), 4).setUsage(DynamicDrawUsage);
    g.setAttribute('aAt', this.popAt);
    g.setAttribute('aHow', this.popHow);
    g.instanceCount = POPS;
    const said = new Mesh(g, new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uMap: { value: words() } },
      vertexShader: /* glsl */ `
        attribute vec4 aAt, aHow;
        varying vec2 vUv;
        varying float vFade;
        void main() {
          // Jumps up past its size, settles, and goes.
          float t = aHow.x;
          float size = aAt.w * (t < 0.13 ? 1.28 * t / 0.13 : mix(1.28, 1.0, smoothstep(0.13, 0.24, t)));
          vFade = 1.0 - smoothstep(0.78, 1.0, t);
          vec2 p = position.xy * size;
          float c = cos(aHow.z), s = sin(aHow.z);
          vec4 eye = viewMatrix * vec4(aAt.xyz, 1.0);
          // On a phone held upright there is little room beside the kart: the word gets smaller and stays on the screen.
          float room = -eye.z / projectionMatrix[0][0];
          float reach = abs(position.x) * aAt.w * 1.06;
          float fit = min(1.0, room * 0.62 / reach);
          eye.x = clamp(eye.x, reach * fit - room * 0.98, room * 0.98 - reach * fit);
          eye.xy += fit * vec2(c * p.x - s * p.y, s * p.x + c * p.y);
          gl_Position = t < 1.0 ? projectionMatrix * eye : vec4(2.0, 2.0, 2.0, 1.0);
          vUv = (vec2(mod(aHow.y + 0.5, ${WORDS.cols.toFixed(1)}) - 0.5, ${(WORDS.rows - 1).toFixed(1)} - floor((aHow.y + 0.5) / ${WORDS.cols.toFixed(1)})) + uv) / vec2(${WORDS.cols.toFixed(1)}, ${WORDS.rows.toFixed(1)});
        }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap;
        varying vec2 vUv;
        varying float vFade;
        void main() {
          vec4 c = texture2D(uMap, vUv);
          if (c.a * vFade < 0.02) discard;
          gl_FragColor = vec4(c.rgb * 1.15, c.a * vFade);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }));
    said.frustumCulled = false;
    said.renderOrder = 6;
    said.name = 'Words';
    this.group.add(said);
    this.group.visible = false;
  }

  private static ink(uniforms: ShaderMaterial['uniforms'], flaps: boolean, look: Look): ShaderMaterial {
    const cells = (c: { cols: number; rows: number }): string => `vec2(${c.cols.toFixed(1)}, ${c.rows.toFixed(1)})`;
    return new ShaderMaterial({
      side: 2,
      uniforms,
      defines: { LOOK: look, ...(flaps ? { FLAPS: '' } : {}) },
      vertexShader: /* glsl */ `
        attribute vec4 aInk, aTone;
        attribute vec3 aTint;
        #ifdef FLAPS
        attribute vec4 aHinge;
        attribute vec3 aAhead;
        uniform float uOpen;
        #endif
        uniform float uTime;
        varying vec4 vInk, vTone;
        varying vec3 vAt, vN, vView, vTint;
        void main() {
          vInk = aInk;
          vTone = aTone;
          vTint = aTint;
          vec3 at = position;
          // Cut-out figures hop where they stand, and balloons hang still but for a breath of air.
          if (aTone.x > 5.5 && aTone.x < 6.5 && aTone.w > -7.5) at.y += aTone.w >= 0.0 ? 0.24 * abs(sin(uTime * (4.0 + mod(aTone.w, 1.7)) + aTone.w * 3.0)) : 0.12 * sin(uTime * 1.3 + aTone.w);
          #ifdef FLAPS
          if (aHinge.w > 0.001) {
            // Every flap folds back round its own edge and curls, with a tremble as long as the wind is in it.
            vec3 inward = (position - aHinge.xyz) / aHinge.w;
            float turn = uOpen * (1.05 + 0.13 * aHinge.w) + 0.09 * uOpen * sin(uTime * 31.0 + aHinge.x * 3.0 + aHinge.w);
            at = aHinge.xyz + aHinge.w * (inward * cos(turn) + aAhead * sin(turn));
          }
          #endif
          vAt = at;
          vec4 p = modelViewMatrix * vec4(at, 1.0);
          vView = -(modelViewMatrix * vec4(at, 1.0)).xyz;
          vN = mat3(modelMatrix) * normal;
          gl_Position = projectionMatrix * p;
        }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D uGrain, uPanels, uFigures;
        uniform float uTime;
        varying vec4 vInk, vTone;
        varying vec3 vAt, vN, vView, vTint;
        ${PAPER_GLSL}
        ${DOTS_GLSL}
        float hash(float n) { return fract(sin(n * 91.7) * 43758.5453); }
        float hash2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        void main() {
          float style = floor(vTone.x + 0.5);
          vec2 at = vInk.xy;
          float px = max(length(vec2(dFdx(at.x), dFdy(at.x))), length(vec2(dFdx(at.y), dFdy(at.y))));
          vec3 eye = normalize((vec4(vView, 0.0) * viewMatrix).xyz);
          vec3 n = normalize(vN);
          // Of the book itself it is known which side is the outside.
          bool outer = (dot(n, eye) > 0.0) == (style != ${STYLE.shell.toFixed(1)} || vTone.w > 0.0);
          float fibre = texture2D(uGrain, vAt.xz * 0.31 + vAt.y * 0.27).r;
          bool drawn = style == ${STYLE.figure.toFixed(1)} || style == ${STYLE.panel.toFixed(1)};
          bool cover = style == ${STYLE.shell.toFixed(1)} && outer;
          vec3 paper = PAPER * (0.95 + 0.1 * fibre);
          vec3 pen = INK;
          vec3 air = PAPER;
          #if LOOK == 1
            // Black paper and white ink; the drawings on the walls and the figures stay as they were printed.
            air = vec3(0.016, 0.018, 0.028);
            if (!drawn) { paper = vec3(0.02, 0.022, 0.034) * (0.7 + 0.6 * fibre); pen = PAPER; }
          #endif
          if (!drawn && vTint.x >= 0.0) paper = vTint * 0.85 * (0.92 + 0.16 * fibre);
          float far = length(vView);
          float ink = 0.0;
          float grey = vTone.y;
          vec3 colour = paper;
          // The hand that holds the pen is not quite steady.
          float shaky = 0.05 * (texture2D(uGrain, at * 0.13 + vAt.xz * 0.05).r - 0.5);
          if (style == ${STYLE.figure.toFixed(1)} || style == ${STYLE.panel.toFixed(1)}) {
            bool cut = style == ${STYLE.figure.toFixed(1)};
            vec2 sheet = cut ? ${cells(FIGURES)} : ${cells(PANELS)};
            vec2 uv = at / vInk.zw;
            // One sign points left, the other right.
            if (cut && vTone.w < -8.5) uv.x = 1.0 - uv.x;
            // On its way here a whole number may have lost a hair, and then it is another drawing.
            float which = floor(vTone.z + 0.5);
            vec2 cell = vec2(which - sheet.x * floor((which + 0.5) / sheet.x), sheet.y - 1.0 - floor((which + 0.5) / sheet.x));
            vec2 on = (cell + clamp(uv, 0.004, 0.996)) / sheet;
            float value;
            if (cut) {
              value = texture2D(uFigures, on).r;
              if (value < 0.17) discard;
              value = (value - 0.3333) * 1.5;
              if (!outer) value = 1.0;
            } else value = texture2D(uPanels, on).r;
            // How many dots of the drawing go into one of the screen: small drawings turn grey, and do not sparkle.
            vec2 tight = fwidth(uv) * ${PANELS.wide.toFixed(1)};
            float soft = clamp(0.055 * max(tight.x, tight.y), 0.04, 0.33);
            ink = 1.0 - smoothstep(0.34 - soft, 0.34 + soft, value);
            float fill = (1.0 - ink) * (1.0 - smoothstep(0.84 - soft, 0.84 + soft, value));
            if (vTint.x >= 0.0) {
              // Out here the book is printed in colour, with the dots of a cheap press in the light parts.
              colour = mix(paper, vTint * (0.92 + 0.12 * fibre), fill);
              colour = mix(colour, mix(vec3(1.0), vTint, 0.75), (1.0 - fill) * dots(at, 0.16, 0.2));
            } else {
              ink = max(ink, fill * dots(at, 0.34, 0.16));
            }
            if (!cut) {
              vec2 rim = min(at, vInk.zw - at);
              ink = max(ink, 1.0 - smoothstep(0.11, 0.11 + px, min(rim.x, rim.y) + shaky));
            }
          } else if (style == ${STYLE.shell.toFixed(1)}) {
            if (outer) {
              // Outside: red linen with gold on it, and at the foot the edges of all its pages.
              float leaves = step(vAt.y, 1.1);
              float gold = 1.0 - smoothstep(0.16, 0.2, abs(abs(fract(at.x / 30.0) - 0.5) * 30.0 - 13.6));
              // Two lines along the back and a row of diamonds between them, pressed into the linen.
              float band_ = abs(at.y - 7.4);
              gold = max(gold, 1.0 - smoothstep(0.1, 0.13 + px, abs(band_ - 1.35)));
              vec2 gem_ = abs(vec2((fract(at.x / 4.2) - 0.5) * 4.2, at.y - 7.4));
              gold = max(gold, 1.0 - smoothstep(0.0, 0.05 + px, abs(gem_.x * 0.7 + gem_.y - 0.72) - 0.1));
              gold = max(gold, 1.0 - smoothstep(0.24, 0.27 + px, gem_.x * 0.7 + gem_.y));
              float sky = 0.45 + 0.4 * max(0.0, n.y) + 0.25 * max(0.0, dot(n, normalize(vec3(-0.5, 0.35, 0.3))));
              vec3 linen = vec3(0.42, 0.035, 0.04) * (0.7 + 0.5 * fibre);
              colour = mix(mix(linen, vec3(0.72, 0.46, 0.13), gold), vec3(0.66, 0.58, 0.44) * (0.6 + 0.4 * smoothstep(0.2, 0.5, abs(fract(vAt.y * 9.0) - 0.5))), leaves) * sky * 1.25;
              colour = mix(colour, vec3(0.62, 0.53, 0.43), 1.0 - exp(-far * far * 0.00002));
            } else {
              // Inside it is all paper; overhead the pen has drawn how fast one goes.
              float up = at.y / vInk.w;
              grey = 0.02 + 0.34 * smoothstep(0.5, 1.0, up);
              float lane = at.y / 0.42;
              float row = floor(lane);
              float from = at.x * 0.06 + hash(row) * 17.0;
              float own = hash2(vec2(row, floor(from)));
              float along = fract(from);
              float thick = (0.1 + 0.34 * own) * smoothstep(0.0, 0.5, along) * smoothstep(0.96, 0.9, along) * step(0.45, own);
              float aa = px / 0.42;
              #if LOOK == 2
                // The sky of the last part: yellow, with red dots that close up overhead.
                colour = mix(PAPER, vec3(0.98, 0.62, 0.05), smoothstep(0.12, 0.42, up)) * (0.95 + 0.1 * fibre);
                colour = mix(colour, vec3(0.86, 0.1, 0.05), dots(at, 0.9 * smoothstep(0.34, 0.95, up), 0.62));
                grey = 0.0;
              #endif
              ink = smoothstep(0.42, 0.56, up) * (1.0 - smoothstep(thick - aa, thick + aa, abs(fract(lane) - 0.5))) * step(0.01, thick);
              ink = max(ink, dots(at, grey, 0.34));
            }
          } else {
            float light = dot(outer ? n : -n, normalize(vec3(-0.45, 0.75, 0.48)));
            grey += 0.3 * smoothstep(0.3, -0.6, light);
            if (style == ${STYLE.brick.toFixed(1)}) {
              // A few bricks here and there tell about all of them.
              vec2 q = vec2(at.x / 0.62 + 0.5 * mod(floor(at.y / 0.24), 2.0), at.y / 0.24);
              float some = step(0.72, hash2(floor(q) + floor(vInk.zw * 7.0)));
              vec2 rim = min(fract(q), 1.0 - fract(q)) * vec2(0.62, 0.24);
              ink = some * (1.0 - smoothstep(0.018, 0.018 + px, min(rim.x, rim.y))) * (1.0 - smoothstep(0.05, 0.11, px));
            } else if (style == ${STYLE.pane.toFixed(1)}) {
              vec2 uv = at / vInk.zw;
              vec2 bar = abs(uv - vec2(0.5, 0.62)) * vInk.zw;
              float glint = step(abs(fract((uv.x * 0.8 + uv.y * 0.6) * 1.15 + 0.1) - 0.5), 0.07) * step(0.45, uv.y);
              #if LOOK == 1
                // Somebody is still up.
                if (hash2(floor(vAt.xz * 0.9) + floor(vAt.y * 0.7)) > 0.45) { colour = vec3(1.0, 0.66, 0.16); pen = vec3(0.012); glint = 1.0; }
              #endif
              ink = (1.0 - glint) * smoothstep(0.035, 0.035 + px, min(bar.x, bar.y)) * smoothstep(0.09, 0.09 + px, min(min(at.x, vInk.z - at.x), min(at.y, vInk.w - at.y)));
            } else if (style == ${STYLE.black.toFixed(1)}) {
              // Black, with a white line where the light catches it.
              pen = INK;
              #if LOOK == 1
                pen = vec3(0.16, 0.17, 0.21);
              #endif
              ink = vInk.z < 0.0 ? 1.0 - smoothstep(0.93, 0.95, dot(reflect(-eye, n), normalize(vec3(-0.45, 0.75, 0.48)))) : 1.0;
            } else if (style == ${STYLE.tiles.toFixed(1)}) {
              vec2 q = vec2(at.x / 0.5 + 0.5 * mod(floor(at.y / 0.42), 2.0), at.y / 0.42);
              float d = length((fract(q) - vec2(0.5, 1.0)) * vec2(0.5, 0.42));
              ink = (1.0 - smoothstep(0.022, 0.022 + px, abs(d - 0.24))) * step(fract(q.y), 0.999) * (1.0 - smoothstep(0.06, 0.13, px));
            } else if (style == ${STYLE.lines.toFixed(1)}) {
              ink = 1.0 - smoothstep(0.08, 0.08 + px * 2.0, abs(fract(at.y * 2.0) - 0.5));
            } else if (style == ${STYLE.chevron.toFixed(1)}) {
              // Arrows that point the way through the bend, one after the other in red.
              float run_ = (at.x - abs(at.y - vInk.w * 0.5) * vTone.w) / 1.7 * vTone.w;
              float lit = step(fract(floor(run_) / 5.0 - floor(uTime * 9.0) / 5.0), 0.19);
              float body = fract(run_);
              float band = smoothstep(0.1, 0.1 + px, body) * smoothstep(0.66, 0.66 - px, body);
              colour = mix(paper, vec3(0.86, 0.06, 0.04), band * lit);
              ink = band * (1.0 - lit);
              grey = 0.0;
            } else if (style == ${STYLE.bark.toFixed(1)}) {
              float w = texture2D(uGrain, vec2(at.x * 0.9, at.y * 0.05)).r;
              ink = 1.0 - smoothstep(0.34, 0.36 + px, w);
            }
            float edge;
            if (vInk.z > 0.0) {
              vec2 rim = min(at, vInk.zw - at);
              edge = 1.0 - smoothstep(0.0, max(px, 0.006), min(rim.x, rim.y) + shaky * 0.5 - max(0.05, 1.3 * px));
            } else edge = 1.0 - smoothstep(0.2, 0.27, abs(dot(n, eye)) + shaky * 2.0);
            if (style != ${STYLE.black.toFixed(1)}) ink = max(ink, edge);
            ink = max(ink, dots(at, grey, 0.24));
          }
          colour = mix(colour, pen, ink);
          // Far away the print is paler.
          if (!cover && vTint.x < 0.0) colour = mix(colour, air, 1.0 - exp(-far * far * 0.00011));
          gl_FragColor = vec4(colour, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
  }

  /** A place `lat` metres right of the middle and `up` above the road; the vector is only good until it is asked again. */
  private readonly spot = KartTrack.createSpot();
  private on(s: number, lat: number, up: number, out: Vector3): Vector3 {
    const { spot } = this;
    this.track.sample(s, spot);
    return out.set(spot.x - spot.tz * lat, spot.y + spot.bank * MathUtils.clamp(lat, -HALF_WIDTH, HALF_WIDTH) + up, spot.z + spot.tx * lat);
  }

  /** On the floor of the book, +Z looks back along the road, turned by `turn` towards the middle. */
  private stand(s: number, lat: number, turn: number): Matrix4 {
    const { spot } = this;
    this.track.sample(s, spot);
    return place(spot.x - spot.tz * lat, spot.y + spot.bank * MathUtils.clamp(lat, -HALF_WIDTH, HALF_WIDTH), spot.z + spot.tx * lat, Math.atan2(-spot.tx, -spot.tz) + turn * Math.sign(lat));
  }

  private halfAt(s: number): number {
    const { track, bends } = this;
    const [from, to] = track.comic;
    // Narrow at both ends, and where the road turns.
    let open = MathUtils.smoothstep(Math.min(s - from, to - s), 2, ROOM.ease);
    for (const bend of bends) open = Math.min(open, MathUtils.smoothstep(Math.abs(track.between(bend, s)), 21, 36));
    return MathUtils.lerp(ROOM.near, ROOM.wide, open);
  }

  /** Both walls curl over and meet overhead. */
  private walls(kit: InkKit, from: number, to: number): void {
    const long = to - from;
    const { wall, high } = ROOM;
    const along = Math.round(long / 1.7);
    for (const side of [-1, 1]) {
      const girth = wall + 11.5;
      kit.sheet(along, 14, long, girth, (u, v, out) => {
        const s = from + u * long;
        const w = this.halfAt(s);
        const t = v * girth;
        // u runs with the road on both sides; the normal has to point out, and the shader looks at that.
        if (t <= wall) {
          this.on(s, side * w, t - 0.5, out);
          // Down to the grass, wherever the road goes up.
          if (v === 0) out.y = Math.min(out.y, -0.4);
          return out;
        }
        const a = ((t - wall) / (girth - wall)) * (Math.PI / 2);
        return this.on(s, side * w * Math.cos(a), wall - 0.5 + (high - wall + 0.5) * Math.sin(a), out);
      }, STYLE.shell, 0, 0, side);
    }
    // White floor between the barrier and the wall, rising a little so the grass below never shows through.
    for (const side of [-1, 1]) kit.sheet(along, 1, long, 1, (u, v, out) => {
      const s = from + u * long;
      this.on(s, side * MathUtils.lerp(HALF_WIDTH + 0.25, this.halfAt(s), v), -0.02 + 0.14 * v, out);
      out.y = Math.max(out.y, -0.02 + 0.1 * v);
      return out;
    }, STYLE.plain, 0.05);
  }

  /** A panel on the wall. */
  private panel(kit: InkKit, s: number, side: number, long: number, cell: number, up = 0.75, tint: Tint = NONE): void {
    const tall = (long * PANELS.high) / PANELS.wide;
    kit.sheet(6, 1, long, tall, (u, v, out) => {
      // Whoever looks to the right sees the far end on the left.
      const at = s + (side > 0 ? 1 - u : u) * long;
      return this.on(at, side * (this.halfAt(at) - 0.12), up + v * tall, out);
    }, STYLE.panel, 0, cell, 0, tint);
  }

  private house(kit: InkKit, m: Matrix4, w: number, h: number, grey: number, door: number): void {
    kit.box(m, [w, h, 2.6], [0, h / 2, -1.3], STYLE.brick, grey);
    const steps = 4;
    for (let k = 0; k < steps; k++) kit.box(m, [w * (0.84 - k * 0.2), 0.52, 0.5], [0, h + 0.26 + k * 0.52, -0.25], STYLE.plain, grey);
    kit.box(m, [w + 0.24, 0.16, 0.2], [0, h * 0.37, 0.08], STYLE.plain);
    for (const y of [0.52, 0.78]) for (const x of [-0.28, 0, 0.28]) {
      kit.box(m, [w * 0.2, h * 0.19, 0.1], [x * w, h * y, 0.03], STYLE.pane);
      kit.box(m, [w * 0.24, 0.1, 0.24], [x * w, h * (y - 0.105), 0.08], STYLE.plain);
    }
    kit.box(m, [0.5, 0.6, 0.1], [0, h + 0.52, 0.03], STYLE.pane);
    kit.box(m, [w * 0.24, h * 0.3, 0.12], [door * w * 0.28, h * 0.15, 0.04], STYLE.black);
    kit.box(m, [w * 0.46, h * 0.2, 0.1], [-door * w * 0.18, h * 0.2, 0.03], STYLE.pane);
  }

  private lantern(kit: InkKit, m: Matrix4): void {
    kit.solid(then(m, place(0, 1.7, 0)), new CylinderGeometry(0.07, 0.1, 3.4, 8), STYLE.black);
    kit.box(m, [0.44, 0.56, 0.44], [0, 3.7, 0], STYLE.plain);
    kit.solid(then(m, place(0, 4.12, 0)), new ConeGeometry(0.42, 0.34, 8), STYLE.black);
  }

  private tree(kit: InkKit, m: Matrix4, h: number): void {
    kit.solid(then(m, place(0, h * 0.25, 0)), new CylinderGeometry(0.14, 0.24, h * 0.5, 9), STYLE.bark);
    for (const [x, y, z, r] of [[0, 0.72, 0, 0.27], [0.19, 0.6, 0.08, 0.2], [-0.2, 0.62, 0.05, 0.19], [0.03, 0.9, 0.02, 0.18]] as const) kit.solid(then(m, place(x * h, y * h, z * h)), new SphereGeometry(r * h, 18, 13), STYLE.plain, 0.1);
  }

  /** A pencil `long` metres long with its point at the origin, along +Y. */
  private pencil(kit: InkKit, m: Matrix4, long: number, r: number): void {
    kit.solid(then(m, place(0, r * 0.5, 0)), new ConeGeometry(r * 0.3, r, 12).rotateX(Math.PI), STYLE.black);
    kit.solid(then(m, place(0, r * 1.9, 0)), new CylinderGeometry(r, r * 0.3, r * 2.2, 18, 1, true), STYLE.plain);
    for (let k = 0; k < 6; k++) {
      const face = then(m, new Matrix4().makeRotationY((k / 6) * Math.PI * 2));
      kit.box(face, [r * 1.02, long - r * 5.4, 0.1], [0, r * 3 + (long - r * 5.4) / 2, r * 0.86], STYLE.plain, k % 2 ? 0.34 : 0);
    }
    kit.solid(then(m, place(0, long - r * 1.9, 0)), new CylinderGeometry(r * 1.03, r * 1.03, r, 18), STYLE.lines);
    kit.solid(then(m, place(0, long - r * 0.8, 0)), new SphereGeometry(r * 0.98, 18, 12), STYLE.plain, 0.3);
  }

  /** A hand that puts figures and drawings along the road from `from` on. */
  private hand(kit: InkKit, from: number, seed: number): { dice: () => number; figure: (far: number, lat: number, cell: number, size: number, up?: number, turn?: number, beat?: number, tint?: Tint) => void; wall: (far: number, side: number, cell: number, long?: number, tint?: Tint) => void } {
    const noise = new Noise(WORLD_SEED + seed);
    let d = 0;
    const dice = (): number => noise.hash(d++);
    return {
      dice,
      figure: (far, lat, cell, size, up = 0, turn = 0.5, beat = dice() * 9, tint = NONE) => {
        const m = this.stand(from + far, lat, turn);
        const p = new Vector3();
        kit.sheet(1, 1, size, size, (u, v, out) => out.copy(p.set((u - 0.5) * size, up + v * size, 0).applyMatrix4(m)), STYLE.figure, 0, cell, beat, tint);
      },
      wall: (far, side, cell, long = 9.6, tint = NONE) => this.panel(kit, from + far, side, long, cell, 0.75, tint),
    };
  }

  /** Houses on both sides of `many` metres of road, with lanterns before them. */
  private street(kit: InkKit, from: number, many: number, dice: () => number, paints: readonly Tint[] = [NONE]): void {
    for (const side of [-1, 1]) for (let k = 0; k < many; k++) {
      const s = from + k * 5.1 + (side > 0 ? 0 : 1.5);
      const m = this.stand(s, side * (this.halfAt(s) - 2.1), 0);
      // Turned to the road.
      const turned = then(m, new Matrix4().makeRotationY(side > 0 ? -Math.PI / 2 : Math.PI / 2));
      kit.paint = paints[(k + (side > 0 ? 2 : 0)) % paints.length]!;
      this.house(kit, turned, 4.9, 4.5 + 1.3 * dice(), [0, 0.3, 0, 0.16][Math.floor(dice() * 4)]!, k % 2 ? 1 : -1);
      kit.paint = NONE;
      if (k % 2 === 0) this.lantern(kit, this.stand(s + 2.5, side * (HALF_WIDTH + 0.95), 0));
    }
  }

  /** Two pencils that lean against each other over the road. */
  private crossed(kit: InkKit, s: number): void {
    for (const side of [-1, 1]) this.pencil(kit, then(this.stand(s + side * 0.9, side * 7.6, 0), new Matrix4().makeRotationZ(side * 0.62)), 13.4, 0.62);
  }

  /** An empty frame that one drives through, a little askew. */
  private frame(kit: InkKit, s: number, lean: number): void {
    const m = then(this.stand(s, 0, 0), new Matrix4().makeRotationZ(lean));
    for (const side of [-1, 1]) kit.box(m, [0.42, 7.4, 0.3], [side * 5.9, 3.3, 0], STYLE.plain);
    kit.box(m, [12.2, 0.42, 0.3], [0, 7.2, 0], STYLE.plain);
  }

  /** Arrows along the outside of a leaning bend, and a sign that tells of it. */
  private arrows(kit: InkKit, bend: number, side: number): void {
    const [from, long] = [bend - 25, 50];
    kit.sheet(50, 1, long, 1.9, (u, v, out) => this.on(from + u * long, side * (this.halfAt(from + u * long) - 0.14), 1.3 + v * 1.9, out), STYLE.chevron, 0, 0, 1);
  }

  /** Page one: black on white. Three panels on either side, a street, and a road through the fields to the first bend. */
  private day(kit: InkKit, from: number, long: number): void {
    const { dice, figure, wall } = this.hand(kit, from, 1409);
    [PANEL.race, PANEL.cow, PANEL.eyes].forEach((cell, k) => wall(4 + k * 9, 1, cell, 8.4));
    [PANEL.baker, PANEL.tram, PANEL.driver].forEach((cell, k) => wall(4 + k * 9, -1, cell, 8.4));
    figure(22, 7.1, FIGURE.pigeon, 2.2);
    this.street(kit, from + 34, 5, dice);
    figure(35, -6.5, FIGURE.baker, 3.3);
    figure(46, 6.5, FIGURE.cow, 3.1);
    figure(53, -6.4, FIGURE.rain, 3.5);
    figure(59, 6.3, FIGURE.fan, 2.8);
    figure(42, -4.9, FIGURE.faster, 3.6, 5, 0.12, -2);
    this.crossed(kit, from + 67);
    // An inkpot that fell over, and the pen that belongs to it.
    for (const [far, a, b] of [[72, PANEL.belfry, PANEL.crash], [83, PANEL.fries, PANEL.rain], [95, PANEL.tram, PANEL.cow], [107, PANEL.driver, PANEL.belfry], [119, PANEL.jump, PANEL.splash]] as const) {
      wall(far, 1, a);
      wall(far, -1, b);
    }
    const pot = this.stand(from + 80, 7.7, 0);
    kit.solid(then(pot, place(0, 0.95, 0)), new CylinderGeometry(1.15, 1.25, 1.9, 24), STYLE.black);
    kit.solid(then(pot, place(0, 2.15, 0)), new CylinderGeometry(0.72, 0.72, 0.5, 20), STYLE.plain);
    this.pencil(kit, then(then(pot, place(0.1, 1.9, 0)), new Matrix4().makeRotationZ(-0.28)), 7, 0.3);
    figure(83, -6.6, FIGURE.fan, 2.9);
    figure(89, 6.5, FIGURE.pigeon, 2.3);
    figure(85, 4.9, FIGURE.mind, 3.6, 5.1, 0.1, -5);
    for (let k = 0; k < 9; k++) {
      const s = from + 95 + k * 3.4;
      const side = k % 2 ? 1 : -1;
      this.tree(kit, this.stand(s, side * (6.7 + 1.5 * dice()), 0), 4.6 + 1.9 * dice());
      if (k % 3 === 0) this.lantern(kit, this.stand(s + 1.4, -side * (HALF_WIDTH + 0.95), 0));
    }
    figure(104, 6.2, FIGURE.cow, 3.2);
    figure(116, -6.2, FIGURE.baker, 3.2);
    // The bend: signs before it, arrows along it, and a crowd that looks on.
    for (const [far, lat] of [[126, 5.7], [133, 5.6], [126, -5.7], [133, -5.6]] as const) figure(far, lat, FIGURE.arrow, 2.1, 0, 0.12, -9, RED);
    this.arrows(kit, this.bends[0], 1);
    wall(long - 14, 1, PANEL.skid);
    wall(long - 14, -1, PANEL.race);
    figure(long - 9, -6.2, FIGURE.fan, 2.8);
  }

  /** Page two: night. White ink, lit windows, and frames that hang over the road. */
  private night(kit: InkKit, from: number, long: number): void {
    const { dice, figure, wall } = this.hand(kit, from, 1427);
    wall(3, 1, PANEL.night);
    wall(3, -1, PANEL.eyes);
    this.street(kit, from + 16, 7, dice);
    figure(18, 6.4, FIGURE.pigeon, 2.3);
    figure(27, -6.4, FIGURE.rain, 3.5);
    figure(37, 6.4, FIGURE.fan, 2.8);
    figure(45, -6.4, FIGURE.cow, 3.1);
    figure(24, 0, FIGURE.star, 2.6, 6.3, 0, -3, YELLOW);
    figure(40, -2.6, FIGURE.star, 2, 6.6, 0, -6, PINK);
    figure(41, 2.9, FIGURE.star, 1.6, 6.9, 0, -4, BLUE);
    [56, 66, 76, 86].forEach((far, k) => this.frame(kit, from + far, k % 2 ? 0.07 : -0.07));
    for (const [far, a, b] of [[55, PANEL.belfry, PANEL.skid], [66, PANEL.crash, PANEL.night], [77, PANEL.tram, PANEL.driver], [88, PANEL.splash, PANEL.belfry]] as const) {
      wall(far, 1, a);
      wall(far, -1, b);
    }
    figure(62, -6.3, FIGURE.pigeon, 2.3);
    figure(72, 6.3, FIGURE.baker, 3.2);
    figure(82, -6.3, FIGURE.cow, 3);
    for (const [far, lat] of [[99, 5.7], [106, 5.6], [99, -5.7], [106, -5.6]] as const) figure(far, lat, FIGURE.arrow, 2.1, 0, 0.12, -8, YELLOW);
    this.arrows(kit, this.bends[1], -1);
    wall(long - 15, 1, PANEL.jump);
    wall(long - 15, -1, PANEL.night);
  }

  /** Page three: in colour, and everybody is there for the end of it. */
  private pop(kit: InkKit, from: number, long: number): void {
    const { dice, figure, wall } = this.hand(kit, from, 1433);
    const inks: readonly Tint[] = [YELLOW, RED, BLUE, GREEN, PINK];
    const ink = (k: number): Tint => inks[((k % 5) + 5) % 5]!;
    [[3, PANEL.title, PANEL.splash], [14, PANEL.race, PANEL.fries], [60, PANEL.driver, PANEL.cow], [71, PANEL.crash, PANEL.baker], [82, PANEL.jump, PANEL.skid], [93, PANEL.tram, PANEL.eyes], [104, PANEL.race, PANEL.crash], [115, PANEL.driver, PANEL.title]].forEach(([far, a, b], k) => {
      wall(far!, 1, a!, 9.6, ink(k));
      wall(far!, -1, b!, 9.6, ink(k + 2));
    });
    figure(10, 6.3, FIGURE.star, 3.2, 1.5, 0.4, -2, RED);
    figure(17, -6.4, FIGURE.star, 2.6, 2.4, 0.4, -5, BLUE);
    this.street(kit, from + 27, 6, dice, inks);
    figure(30, 6.4, FIGURE.baker, 3.3, 0, 0.5, 3, YELLOW);
    figure(38, -6.4, FIGURE.fan, 2.9, 0, 0.5, 5, RED);
    figure(47, 6.4, FIGURE.cow, 3.1, 0, 0.5, 2, PINK);
    figure(41, 0, FIGURE.star, 3, 6.1, 0, -3, PINK);
    figure(35, -4.9, FIGURE.faster, 3.4, 5, 0.12, -2);
    for (let k = 0; k < 11; k++) {
      kit.paint = [GREEN, YELLOW, PINK][k % 3]!;
      this.tree(kit, this.stand(from + 62 + k * 3.6, (k % 2 ? 1 : -1) * (6.8 + 1.3 * dice()), 0), 4.4 + 1.6 * dice());
    }
    kit.paint = RED;
    this.frame(kit, from + 70, 0.08);
    kit.paint = BLUE;
    this.frame(kit, from + 84, -0.08);
    kit.paint = YELLOW;
    this.crossed(kit, from + 98);
    kit.paint = NONE;
    for (const [far, lat, cell, size] of [[34, 6.5, FIGURE.fan, 2.8], [31, -6.5, FIGURE.baker, 3.2], [25, 6.4, FIGURE.fries, 3], [22, -6.3, FIGURE.fan, 2.7], [16, 6.1, FIGURE.rain, 3.1], [13, -6, FIGURE.pigeon, 2.2], [19, -6.2, FIGURE.cow, 2.9], [28, 6.3, FIGURE.cow, 3]] as const) figure(long - far, lat, cell, size, 0, 0.5, dice() * 9, ink(far));
    figure(long - 27, 4.6, FIGURE.faster, 3.4, 5, 0.1, -3);
  }

  /** The open book outside, printed in colour, with a hole where its pages meet. */
  private cover(kit: InkKit): void {
    const s = this.track.comic[0];
    const { half, high, fold, hole, square, arch } = BOOK;
    const noise = new Noise(WORLD_SEED + 1423);
    const spot = this.track.sample(s, KartTrack.createSpot());
    /** x metres to the right of the middle, y up, and z metres towards whoever comes. */
    const at = (x: number, y: number, z: number, out: Vector3): Vector3 => {
      const t = Math.abs(x) / half;
      const back = z + fold * t ** 1.6 + 0.5 * Math.sin(Math.min(1, t * 2.2) * Math.PI) * 0.6;
      return out.set(spot.x - spot.tz * x - spot.tx * back, y - 0.1, spot.z + spot.tx * x - spot.tz * back);
    };
    /** Where the paper begins at this height. */
    const torn = (y: number, side: number): number => {
      const open = y < square ? hole : y < square + arch ? hole * Math.sqrt(1 - ((y - square) / arch) ** 2) : 0;
      return open <= 0 ? 0 : open + 0.16 * noise.simplex2(y * 2.3, side * 7) + 0.07 * noise.simplex2(y * 7, side * 3);
    };
    for (const side of [-1, 1]) {
      const page = (z: number, style: Style, grow: number, tint: Tint): void => kit.sheet(10, 54, half, high, (u, v, out) => {
        const y = v * (high + grow);
        const near = torn(y, side + z) + (z < 0 ? 0.12 : 0);
        return at(side * MathUtils.lerp(near, half + grow, side > 0 ? u : 1 - u), y, z, out);
      }, style, 0.0, 0, 0, tint);
      // A few leaves, one behind the other, and the red boards they are bound in.
      for (const [z, grow] of [[0, 0], [-0.16, 0.07], [-0.32, 0.14]] as const) page(z, STYLE.plain, grow, NONE);
      kit.sheet(10, 54, half, high, (u, v, out) => {
        const y = v * (high + 0.55);
        return at(side * MathUtils.lerp(torn(y, side) + 0.2, half + 0.6, side > 0 ? u : 1 - u), y, -0.6, out);
      }, STYLE.shell, 0, 0, 1);
      const printed = (x: number, y: number, w: number, h: number, cell: number, tint: Tint): void => kit.sheet(10, 2, w, h, (u, v, out) => at(x - w / 2 + u * w, y - h / 2 + v * h, 0.07, out), STYLE.panel, 0, cell, 0, tint);
      const [yellow, red, blue, green] = [YELLOW, RED, BLUE, GREEN];
      if (side < 0) {
        printed(-6.5, 10.35, 8.6, 5.8, PANEL.title, yellow);
        printed(-9.45, 5.2, 6, 4.05, PANEL.baker, red);
        printed(-9.45, 1.95, 6, 2.05, PANEL.tram, blue);
      } else {
        printed(6.5, 10.35, 8.6, 5.8, PANEL.driver, red);
        printed(9.45, 5.2, 6, 4.05, PANEL.cow, green);
        printed(9.45, 1.95, 6, 2.05, PANEL.fries, yellow);
      }
    }
  }

  /** A page right across the road, with a star that opens from the middle. */
  private sheet(s: number, cell: number): BufferGeometry {
    const spot = this.track.sample(s, KartTrack.createSpot());
    const w = this.halfAt(s);
    const { wall, high } = ROOM;
    const [at, ink, tone, tint, hinge, ahead, nrm, turn]: number[][] = [[], [], [], [], [], [], [], []] as unknown as number[][];
    const [wide, tall] = [w * 2, (w * 2 * PANELS.high) / PANELS.wide];
    /** A corner x to the right and y up; it turns round the hinge, when it has one. */
    const corner = (x: number, y: number, hx: number, hy: number, reach: number): number => {
      const world = (a: number, b: number): [number, number, number] => [spot.x - spot.tz * a, spot.y + b, spot.z + spot.tx * a];
      at!.push(...world(x, y));
      // u runs to the right for whoever comes.
      ink!.push(x + w, MathUtils.clamp((y * tall) / (high - 0.4), 0, tall), wide, tall);
      tone!.push(STYLE.panel, 0, cell, 0);
      tint!.push(...NONE);
      nrm!.push(-spot.tx, 0, -spot.tz);
      hinge!.push(...world(hx, hy), reach);
      ahead!.push(spot.tx, 0, spot.tz);
      return at!.length / 3 - 1;
    };
    const n = TEAR.flaps;
    const rim = (k: number): [number, number] => {
      const a = (k / n) * Math.PI * 2 + 0.13;
      return [Math.cos(a) * TEAR.rx, Math.max(-0.05, TEAR.y + Math.sin(a) * TEAR.ry)];
    };
    /** From the middle of the hole outwards, to the wall. */
    const edge = (a: number): [number, number] => {
      let r = 0;
      for (; r < 16; r += 0.05) {
        const [x, y] = [Math.cos(a) * r, TEAR.y + Math.sin(a) * r];
        const limit = y < wall - 0.5 ? w : w * Math.sqrt(Math.max(0, 1 - ((y - wall + 0.5) / (high - wall + 0.5)) ** 2));
        if (Math.abs(x) > limit || y < -0.3) break;
      }
      return [Math.cos(a) * r, TEAR.y + Math.sin(a) * r];
    };
    for (let k = 0; k < n; k++) {
      const [a, b] = [rim(k), rim(k + 1)];
      const [hx, hy] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      // The flap, from its hinge to its point.
      const rows: [number, number][] = [];
      const [px, py] = [0.5 * Math.sin(k * 2.1), TEAR.y + 0.4 * Math.cos(k * 1.7)];
      const reach = Math.hypot(px - hx, py - hy);
      for (let r = 0; r <= TEAR.rows; r++) {
        const t = r / TEAR.rows;
        rows.push([corner(MathUtils.lerp(a[0], px, t), MathUtils.lerp(a[1], py, t), MathUtils.lerp(a[0], hx, t), MathUtils.lerp(a[1], hy, t), t * reach), corner(MathUtils.lerp(b[0], px, t), MathUtils.lerp(b[1], py, t), MathUtils.lerp(b[0], hx, t), MathUtils.lerp(b[1], hy, t), t * reach)]);
      }
      for (let r = 0; r < TEAR.rows; r++) turn!.push(rows[r]![0], rows[r + 1]![0], rows[r]![1], rows[r]![1], rows[r + 1]![0], rows[r + 1]![1]);
      // And the paper that stays, out to the wall.
      const [A, B] = [edge((k / n) * Math.PI * 2 + 0.13), edge(((k + 1) / n) * Math.PI * 2 + 0.13)];
      const mid = edge(((k + 0.5) / n) * Math.PI * 2 + 0.13);
      const [i, j, p, q, c] = [corner(...a, 0, 0, 0), corner(...b, 0, 0, 0), corner(...A, 0, 0, 0), corner(...B, 0, 0, 0), corner(...mid, 0, 0, 0)];
      turn!.push(i, p, c, i, c, j, j, c, q);
    }
    const g = new BufferGeometry();
    for (const [name, list, size] of [['position', at, 3], ['normal', nrm, 3], ['aInk', ink, 4], ['aTone', tone, 4], ['aTint', tint, 3], ['aHinge', hinge, 4], ['aAhead', ahead, 3]] as const) g.setAttribute(name, new BufferAttribute(new Float32Array(list!), size));
    g.setIndex(turn!);
    return g;
  }

  /** Something burst or came down: the word for it, and stars. */
  struck(kind: number, me: Kart): void {
    this.gag = kind;
    this.said = -1;
    this.toons.blow(me, 0.6);
  }

  /** A word beside the player. */
  private say(kind: number): void {
    const p = this.pops[this.next]!;
    this.next = (this.next + 1) % POPS;
    this.flip = -this.flip;
    // A new word takes the place of the one on its side.
    for (const old of this.pops) if (old.side === this.flip) old.age = LIFE;
    p.kind = kind;
    p.age = 0;
    p.side = this.flip;
    p.high = 1.25 + 0.5 * Math.abs(Math.sin(this.next * 2.3));
    p.tilt = -0.12 * this.flip;
  }

  /** Somebody goes through a page; once all are gone there is a fresh one. */
  private tear(dt: number, karts: readonly Kart[], field: number, quiet: boolean): boolean {
    const { track } = this;
    const me = karts[0]!;
    let mine = false;
    this.pages.forEach((page, look) => {
      let near = Infinity;
      for (let i = 0; i < field; i++) {
        const left = track.between(karts[i]!.place.s, page.s);
        if (left < 0.9 && left > -16) near = Math.min(near, Math.abs(left));
      }
      if (near < Infinity) {
        const own = Math.abs(track.between(me.place.s, page.s)) < 2.5;
        if (page.ripped === 0) {
          if (own) this.torn = 1;
          mine ||= own;
          if (!quiet && Math.abs(track.between(me.place.s, page.s)) < 60) this.toons.tear(page.s, own ? me.speed : 14, look > 0);
        }
        page.ripped = Math.min(1, page.ripped + dt * 7);
      } else page.ripped = Math.max(0, page.ripped - dt * 3);
      page.open.value = page.ripped;
    });
    return mine;
  }

  /** Steps out of the wall, runs along ahead of the player, and goes back into it. */
  private run(dt: number, me: Kart): void {
    for (const pal of this.pals) {
      const on = this.track.within([pal.from, pal.to], me.place.s);
      if (on && pal.out <= 0) pal.s = me.place.s + 13;
      pal.out = MathUtils.clamp(pal.out + (on ? dt * 2.2 : -dt * 2.2), 0, 1);
      pal.mesh.visible = pal.out > 0;
      if (pal.out <= 0) continue;
      // It looks back now and then, and then it has to hurry.
      pal.s += (me.place.s + 8 + 1.5 * Math.sin(this.time.value * 1.7) - pal.s) * (1 - Math.exp(-dt * 4)) + me.speed * dt * 0.9;
      const lat = pal.side * MathUtils.lerp(this.halfAt(pal.s) - 0.3, HALF_WIDTH + 0.85, MathUtils.smoothstep(pal.out, 0, 1));
      this.on(pal.s, lat, 0, pal.mesh.position);
      pal.mesh.rotation.y = Math.atan2(-this.spot.tx, -this.spot.tz) + 0.2 * pal.side;
      // Everything in a world stands still, unless it says so.
      pal.mesh.updateMatrix();
    }
  }

  /** What the last second has earned: a word, and how long it takes before the next. */
  private word(me: Kart, throttle: number, bump: number, landing: number, page: boolean, past: boolean): readonly [number, number] {
    const turn = this.next % 2 === 0;
    const up = me.airborne && !this.flying;
    if (page) return [WORD.ratsj, 0.3];
    if (this.gag >= 0) return [this.gag, 0.25];
    if (bump > 0.9) return [bump > 3 || turn ? WORD.kapow : WORD.krak, 0.25];
    // Now and then, or it is all there is to read.
    if (this.toons.splashed > 0 && this.time.value - this.wetted > 7) {
      this.wetted = this.time.value;
      return [WORD.splash, 0.3];
    }
    if (landing > 1.3) return [landing > 3.2 || turn ? WORD.boem : WORD.boing, 0.3];
    if (me.sliding !== 0 && me.slideTime < 0.1) return [turn ? WORD.skrie : WORD.piep, 0.25];
    if (past) return [WORD.zoef, 0.3];
    if (up && me.speed > 12) return [WORD.hopla, 0.25];
    if (throttle > 0.5 && (this.gas <= 0.5 || this.wait < -1.3)) return [me.speed > 17 ? WORD.vrooar : WORD.vroem, 0.5];
    return [-1, 0];
  }

  /** Whether the player has just gone past somebody. */
  private passed(karts: readonly Kart[], field: number): boolean {
    let past = false;
    for (let i = 1; i < Math.min(field, this.ahead.length); i++) {
      const gap = this.track.between(karts[0]!.place.s, karts[i]!.place.s);
      const now = Math.abs(gap) > 12 ? 0 : gap > 0.3 ? 1 : gap < -0.3 ? -1 : this.ahead[i]!;
      if (now === -1 && this.ahead[i] === 1) past = true;
      this.ahead[i] = now;
    }
    return past;
  }

  /** `bump` and `landing` are what the player felt in this picture; `all` shows the whole book, for who walks through it. */
  update(dt: number, karts: readonly Kart[], field: number, throttle: number, bump: number, landing: number, quiet: boolean, all: boolean): void {
    const { track, pops, toons } = this;
    const me = karts[0]!;
    const { s } = me.place;
    const page = this.tear(dt, karts, field, quiet);
    for (const act of this.acts) {
      const near = all || track.within([act.from - 75, act.to + 12], s);
      for (const part of act.parts) part.visible = near;
    }
    const inside = track.within([track.comic[0] - 12, track.comic[1] + 20], s) && !quiet;
    if (!inside) {
      if (this.group.visible) toons.clear();
      this.group.visible = false;
      for (const p of pops) p.age = LIFE;
      this.ahead.fill(0);
      this.wait = 0.25;
      return;
    }
    this.group.visible = true;
    this.props.update(this.time.value);
    toons.update(dt, karts, field, track.within([track.comic[0] + 2, track.comic[1]], s));
    this.run(dt, me);
    this.wait -= dt;
    const [kind, soon] = this.word(me, throttle, bump, landing, page, this.passed(karts, field));
    this.gag = -1;
    this.gas = throttle;
    this.flying = me.airborne;
    if (this.wait < -2) this.said = -1;
    if (kind >= 0 && kind !== this.said && this.wait <= (kind === WORD.vroem || kind === WORD.vrooar ? 0 : 0.3)) {
      this.say(this.said = kind);
      this.wait = soon;
    }
    if (bump > 0.9) toons.blow(me, Math.min(1, bump / 4));
    if (bump > 2.5) toons.stain(1);
    if (landing > 1.3) toons.puff(me, 8, 0.8);
    const { popAt, popHow, v } = this;
    const [c, n] = [Math.cos(me.yaw), Math.sin(me.yaw)];
    for (let i = 0; i < pops.length; i++) {
      const p = pops[i]!;
      p.age = Math.min(LIFE, p.age + dt);
      const t = p.age / LIFE;
      // It stays with the kart, and drifts out and back from it.
      const [left, back] = [p.side * (1.15 + 0.5 * t), 0.5 + 0.3 * t];
      v.set(me.x + c * left - n * back, me.y + p.high + 0.35 * t, me.z - n * left - c * back);
      popAt.setXYZW(i, v.x, v.y, v.z, p.kind === WORD.vroem || p.kind === WORD.vrooar ? 1.75 : 2.1);
      popHow.setXYZW(i, t, p.kind, p.tilt, 0);
    }
    popAt.needsUpdate = popHow.needsUpdate = true;
  }
}
