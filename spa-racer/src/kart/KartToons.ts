import { BufferAttribute, BufferGeometry, Color, DynamicDrawUsage, Group, InstancedBufferAttribute, InstancedBufferGeometry, MathUtils, Mesh, PlaneGeometry, ShaderMaterial, Vector4, type PerspectiveCamera } from 'three';
import { Noise, WORLD_SEED } from '../core/Noise.ts';
import type { Kart } from './Kart.ts';
import { HALF_WIDTH, KartTrack } from './KartTrack.ts';

/** The inks of the press, as light. */
const INKS = [0xf2b418, 0xcf2a1e, 0x1f78b4, 0x3f8f4a, 0xc9487c, 0x7446a6].map((hex) => new Color(hex));
const PAPER = new Color(0xffffff);

const KIND = { drop: 0, scrap: 1, puff: 2, star: 3 } as const;
type Kind = (typeof KIND)[keyof typeof KIND];
const BITS = 150;

/** Half the size of the square that a puddle has to spread in, and how many faces that takes either way, for it follows the road. */
const POOL = { half: 3, cells: 8, before: 0.34, lasts: 30 } as const;
/** The marks of tyres in ink: how many pieces there are, how long one is, and how wide. */
const MARKS = { many: 260, step: 0.55, wide: 0.13, left: 0.5, back: 0.55, run: 15 } as const;
/** How many blots stick to the glass at a time, and for how long. */
const BLOTS = 3;
const STAYS = 1.1;
const FIELD = 8;

interface Puddle {
  readonly s: number;
  readonly lat: number;
  readonly ink: number;
}

/** A round shape with a rim that is never the same twice, for blots and puffs. */
const BLOB_GLSL = /* glsl */ `
  float rim(float a, float seed, float wild) {
    return 1.0 + wild * (0.5 * sin(a * 3.0 + seed * 7.1) + 0.35 * sin(a * 7.0 + seed * 3.3) + 0.3 * sin(a * 11.0 + seed * 9.7));
  }`;

/**
 * What splashes, tears, smokes and smears in the comic book: puddles of ink that burst open in colour, scraps of paper,
 * the marks of tyres, and the speed lines and blots at the edge of the picture. All of it flat and with a black line round it.
 */
export class KartToons {
  readonly group = new Group();
  /** How hard the player went through a puddle since somebody asked, 0..1. */
  splashed = 0;
  private readonly track: KartTrack;
  private readonly clock = { value: 0 };
  private readonly noise = new Noise(WORLD_SEED + 1451);
  private d = 0;

  private readonly from: InstancedBufferAttribute;
  private readonly go: InstancedBufferAttribute;
  private readonly look: InstancedBufferAttribute;
  private readonly sort: InstancedBufferAttribute;
  private next = 0;
  private fresh = false;

  private readonly pools: Puddle[];
  private readonly hit: Float32Array;

  private readonly marks: Mesh;
  private readonly markAt: BufferAttribute;
  private readonly markInk: BufferAttribute;
  private mark = 0;
  /** Of every kart: the ink on its tyres, how many metres it lasts, and where its two rear wheels were. */
  private readonly wet = Array.from({ length: FIELD }, () => ({ ink: 0, left: 0, on: false, x: 0, z: 0, edge: new Float32Array(12), now: new Float32Array(12) }));

  private readonly lens: ShaderMaterial;
  private readonly glass: Mesh;
  private readonly blots = Array.from({ length: BLOTS }, () => new Vector4(0, 0, 0, STAYS));
  private readonly blotInk = Array.from({ length: BLOTS }, () => new Color());
  private blot = 0;
  private readonly spot = KartTrack.createSpot();
  private readonly tone = new Color();

  constructor(track: KartTrack) {
    this.track = track;
    const quad = new PlaneGeometry(1, 1);
    const g = new InstancedBufferGeometry();
    g.index = quad.index;
    g.setAttribute('position', quad.attributes.position!);
    const list = (): InstancedBufferAttribute => new InstancedBufferAttribute(new Float32Array(BITS * 4), 4).setUsage(DynamicDrawUsage);
    [this.from, this.go, this.look, this.sort] = [list(), list(), list(), list()];
    for (let i = 0; i < BITS; i++) this.from.setW(i, -99);
    for (const [name, attribute] of [['aFrom', this.from], ['aGo', this.go], ['aLook', this.look], ['aSort', this.sort]] as const) g.setAttribute(name, attribute);
    g.instanceCount = BITS;
    const bits = new Mesh(g, KartToons.bits(this.clock));
    bits.name = 'ToonBits';

    this.pools = this.puddles();
    this.hit = new Float32Array(this.pools.length).fill(-1);
    const pools = new Mesh(this.stains(), KartToons.ink(this.hit));
    pools.name = 'InkPools';

    const m = new BufferGeometry();
    this.markAt = new BufferAttribute(new Float32Array(MARKS.many * 4 * 3), 3).setUsage(DynamicDrawUsage);
    this.markInk = new BufferAttribute(new Float32Array(MARKS.many * 4 * 3), 3).setUsage(DynamicDrawUsage);
    m.setAttribute('position', this.markAt);
    m.setAttribute('aInk', this.markInk);
    m.setIndex(Array.from({ length: MARKS.many }, (_, i) => [0, 1, 2, 1, 3, 2].map((k) => i * 4 + k)).flat());
    this.marks = new Mesh(m, new ShaderMaterial({
      side: 2, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
      vertexShader: 'attribute vec3 aInk;\nvarying vec3 vInk;\nvoid main() { vInk = aInk; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'varying vec3 vInk;\nvoid main() {\ngl_FragColor = vec4(vInk, 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
    }));
    this.marks.name = 'InkMarks';

    this.lens = this.glassInk();
    this.glass = new Mesh(new PlaneGeometry(2, 2), this.lens);
    this.glass.name = 'ToonGlass';
    this.glass.renderOrder = 9;
    this.glass.onBeforeRender = (_r, _s, camera) => {
      const p = (camera as PerspectiveCamera).projectionMatrix.elements;
      this.lens.uniforms.uAspect!.value = p[5]! / p[0]!;
    };
    for (const mesh of [pools, this.marks, bits, this.glass]) {
      mesh.frustumCulled = false;
      this.group.add(mesh);
    }
    bits.renderOrder = 5;
  }

  private dice(): number {
    return this.noise.hash(this.d++);
  }

  // --------------------------------------------------------------------------------------------------------- what it is made of

  private static bits(clock: { value: number }): ShaderMaterial {
    return new ShaderMaterial({
      side: 2,
      uniforms: { uClock: clock },
      vertexShader: /* glsl */ `
        attribute vec4 aFrom, aGo, aLook, aSort;
        uniform float uClock;
        varying vec2 vAt;
        varying vec3 vInk;
        varying vec3 vHow;
        void main() {
          float t = uClock - aFrom.w;
          float life = aGo.w;
          float kind = aSort.x, seed = aSort.y;
          if (t < 0.0 || t > life) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
          float k = t / life;
          vAt = position.xy * 2.0;
          vInk = aLook.rgb;
          vHow = vec3(kind, seed, k);
          vec3 at = aFrom.xyz;
          float size = aLook.w;
          if (kind < 0.5) {
            at += aGo.xyz * t + vec3(0.0, -5.6, 0.0) * t * t;
            vec3 way = aGo.xyz + vec3(0.0, -11.2, 0.0) * t;
            vec4 eye = viewMatrix * vec4(at, 1.0);
            vec2 to = (viewMatrix * vec4(way, 0.0)).xy;
            float fast = length(to);
            to = fast > 0.01 ? to / fast : vec2(0.0, 1.0);
            size *= 1.0 - 0.35 * k;
            eye.xy += (to * position.y * (1.0 + 0.09 * fast) + vec2(to.y, -to.x) * position.x) * size;
            gl_Position = projectionMatrix * eye;
          } else if (kind < 1.5) {
            // Paper is light: it soon stops, and then sails down.
            at += aGo.xyz * (1.0 - exp(-2.2 * t)) / 2.2 + vec3(0.3 * sin(t * 3.0 + seed), -0.55 * t * t, 0.3 * cos(t * 2.6 + seed));
            float a = seed * 5.0 + t * (4.0 + 3.0 * fract(seed)), b = seed * 3.0 + t * 3.1;
            vec3 u = vec3(cos(a), sin(a) * cos(b), sin(a) * sin(b));
            vec3 w = vec3(-sin(a), cos(a) * cos(b), cos(a) * sin(b));
            at += (u * position.x + w * position.y * 1.3) * size;
            gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0);
          } else {
            at += aGo.xyz * (1.0 - exp(-3.0 * t)) / 3.0;
            vec4 eye = viewMatrix * vec4(at, 1.0);
            size *= kind < 2.5 ? 0.45 + 0.8 * sqrt(k) : k < 0.25 ? 1.3 * k / 0.25 : 1.3 - 0.4 * k;
            eye.xy += position.xy * size;
            gl_Position = projectionMatrix * eye;
          }
        }`,
      fragmentShader: /* glsl */ `
        varying vec2 vAt;
        varying vec3 vInk, vHow;
        ${BLOB_GLSL}
        void main() {
          float r = length(vAt), a = atan(vAt.y, vAt.x);
          vec3 colour = vInk;
          if (vHow.x < 0.5) {
            if (r > 0.96) discard;
            if (r > 0.66) colour = vec3(0.012);
            else if (length(vAt - vec2(-0.22, 0.24)) < 0.15) colour = vec3(0.95);
          } else if (vHow.x < 1.5) {
            // A torn corner of a page, with a bit of the drawing still on it.
            float torn = 0.86 + 0.1 * sin(a * 5.0 + vHow.y * 9.0);
            float far = max(abs(vAt.x + 0.25 * vAt.y), abs(vAt.y));
            if (far > torn || r > 1.02) discard;
            vec2 dot_ = fract(mat2(0.707, 0.707, -0.707, 0.707) * vAt * 3.2) - 0.5;
            if (fract(vHow.y * 3.7) > 0.5 && length(dot_) < 0.26) colour *= vec3(0.05);
            if (abs(vAt.x * 0.6 + vAt.y + fract(vHow.y) - 0.5) < 0.09) colour = vec3(0.012);
            if (far > torn - 0.1) colour = vec3(0.012);
          } else if (vHow.x < 2.5) {
            float bumps = 0.74 + 0.16 * abs(sin(a * 2.5 + vHow.y * 6.0));
            // It does not fade: it is eaten up from the inside, as a puff in a cartoon.
            float hole = smoothstep(0.45, 1.0, vHow.z) * 0.9;
            if (r > bumps || length(vAt - vec2(0.2 * sin(vHow.y * 8.0), 0.18)) < hole) discard;
            if (r > bumps - 0.1 || (r > bumps - 0.26 && vAt.y < -0.25 && fract(a * 5.0) < 0.5)) colour = vec3(0.012);
          } else {
            float spikes = abs(fract(a / 6.28318 * 9.0 + vHow.y) - 0.5) * 2.0;
            float edge = mix(0.42, 0.8 + 0.18 * sin(floor(a / 6.28318 * 9.0 + vHow.y) * 4.7), spikes);
            if (r > edge) discard;
            if (r > edge - 0.1) colour = vec3(0.012);
            else if (r < edge * 0.45) colour = vec3(0.95);
          }
          gl_FragColor = vec4(colour, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
  }

  /** Where the ink lies: never in a bend, and on the side that one does not have to drive on. */
  private puddles(): Puddle[] {
    const { track } = this;
    const [from, to] = track.comic;
    const list: Puddle[] = [];
    for (let s = from + 26, k = 0; s < to - 14; s += 17 + 8 * this.dice(), k++) {
      track.sample(s, this.spot);
      const close = track.pages.some((p) => Math.abs(track.between(p, s)) < 9);
      if (Math.abs(this.spot.bank) > 0.06 || close) continue;
      list.push({ s, lat: (k % 2 ? 1 : -1) * (1 + 1.1 * this.dice()), ink: k % INKS.length });
    }
    return list;
  }

  private stains(): BufferGeometry {
    const { track, spot } = this;
    const [at, uv, who, ink, turn]: number[][] = [[], [], [], [], []] as unknown as number[][];
    const n = POOL.cells;
    this.pools.forEach(({ s, lat, ink: i }, index) => {
      const night = track.within(track.pages, s) ? 1 : 0;
      const first = at!.length / 3;
      for (let r = 0; r <= n; r++) for (let c = 0; c <= n; c++) {
        const [u, v] = [(c / n) * 2 - 1, (r / n) * 2 - 1];
        const side = MathUtils.clamp(lat + u * POOL.half, -HALF_WIDTH + 0.12, HALF_WIDTH - 0.12);
        track.sample(s + v * POOL.half, spot);
        at!.push(spot.x - spot.tz * side, spot.y + spot.bank * side + 0.02, spot.z + spot.tx * side);
        uv!.push((side - lat) / POOL.half, v);
        who!.push(index, night);
        ink!.push(INKS[i]!.r, INKS[i]!.g, INKS[i]!.b);
      }
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
        const o = first + r * (n + 1) + c;
        turn!.push(o, o + 1, o + n + 1, o + 1, o + n + 2, o + n + 1);
      }
    });
    const g = new BufferGeometry();
    for (const [name, values, size] of [['position', at, 3], ['uv', uv, 2], ['aWho', who, 2], ['aInk', ink, 3]] as const) g.setAttribute(name, new BufferAttribute(new Float32Array(values!), size));
    g.setIndex(turn!);
    return g;
  }

  private static ink(hit: Float32Array): ShaderMaterial {
    return new ShaderMaterial({
      side: 2, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      uniforms: { uHit: { value: hit } },
      vertexShader: /* glsl */ `
        attribute vec2 aWho;
        attribute vec3 aInk;
        uniform float uHit[${hit.length}];
        varying vec2 vUv;
        varying vec3 vInk, vWho;
        void main() {
          vUv = uv;
          vInk = aInk;
          vWho = vec3(aWho, uHit[int(aWho.x + 0.5)]);
          gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        varying vec2 vUv;
        varying vec3 vInk, vWho;
        ${BLOB_GLSL}
        void main() {
          float seed = vWho.x * 1.7 + 0.4;
          float r = length(vUv), a = atan(vUv.y, vUv.x);
          float aa = fwidth(r);
          float t = vWho.z;
          float burst = t < 0.0 ? 0.0 : 1.0 - exp(-t * 11.0);
          // Long fingers, as of something that fell from high up.
          float finger = pow(abs(sin(a * 4.5 + seed * 5.0)), 5.0) * (0.5 + 0.5 * sin(a * 2.0 + seed));
          float edge = ${POOL.before.toFixed(2)} * rim(a, seed, 0.13) * (1.0 + 0.85 * burst) + 0.26 * burst * max(0.0, finger);
          bool in_ = r < edge;
          // Drops that flew further.
          for (int k = 0; k < 7; k++) {
            float f = float(k);
            float way = f * 0.9 + seed * 2.3;
            vec2 c = vec2(cos(way), sin(way)) * (0.55 + 0.33 * fract(f * 0.37 + seed)) * burst;
            if (length(vUv - c) < (0.035 + 0.045 * fract(f * 0.71 + seed)) * burst) in_ = true;
          }
          if (!in_) discard;
          vec3 dark = vec3(0.012), light = vec3(0.72, 0.69, 0.625);
          vec3 colour = t < 0.0 ? (vWho.y > 0.5 ? light : dark) : vInk;
          // A black line round it, and the light of a window in it.
          if (r > edge - 0.03 - aa && r < edge) colour = t < 0.0 && vWho.y < 0.5 ? dark : t < 0.0 ? vec3(0.1, 0.5, 0.8) : dark;
          float shine = length((vUv - vec2(-0.1, 0.12)) * vec2(1.0, 2.1));
          if (shine < 0.1 && shine > 0.055 && vUv.x < -0.02) colour = t < 0.0 && vWho.y > 0.5 ? dark : vec3(0.95);
          gl_FragColor = vec4(colour, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
  }

  /** Lines of speed round the edge of the picture, and blots with the dots of the press round them. */
  private glassInk(): ShaderMaterial {
    return new ShaderMaterial({
      transparent: true, depthTest: false, depthWrite: false,
      uniforms: { uClock: this.clock, uRush: { value: 0 }, uNight: { value: 0 }, uAspect: { value: 1.8 }, uBlots: { value: this.blots }, uInks: { value: this.blotInk } },
      vertexShader: 'varying vec2 vAt;\nvoid main() { vAt = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: /* glsl */ `
        uniform float uClock, uRush, uNight, uAspect;
        uniform vec4 uBlots[${BLOTS}];
        uniform vec3 uInks[${BLOTS}];
        varying vec2 vAt;
        ${BLOB_GLSL}
        float hash(float n) { return fract(sin(n * 91.7) * 43758.5453); }
        void main() {
          float far = length(vAt * vec2(0.82, 0.9));
          vec4 colour = vec4(0.0);
          if (uRush > 0.01 && far > 0.66) {
            // Drawn anew twelve times a second, as by hand.
            float frame = floor(uClock * 12.0);
            float a = atan(vAt.y * 0.8, vAt.x) / 6.28318 * 150.0;
            float line = floor(a), own = hash(line + frame * 7.0);
            float from = 1.32 - 0.5 * uRush * own;
            float thick = clamp((far - from) * 1.5, 0.0, 0.42) * step(0.52, own);
            float soft = fwidth(a);
            // Where the angle jumps round there is no line.
            float on = soft > 4.0 ? 0.0 : smoothstep(thick + soft * 0.6, thick - soft * 0.6, abs(fract(a) - 0.5)) * step(0.001, thick);
            colour = vec4(mix(vec3(0.0), vec3(0.95), uNight), on * 0.8);
          }
          for (int k = 0; k < ${BLOTS}; k++) {
            vec4 b = uBlots[k];
            float t = b.w / ${STAYS.toFixed(1)};
            if (t >= 1.0) continue;
            vec2 p = (vAt - b.xy) * vec2(uAspect, 1.0) / b.z;
            p.y += 0.25 * t * t;
            float r = length(p), a = atan(p.y, p.x);
            if (r > 1.7) continue;
            float seed = b.x * 3.1 + b.z * 7.0;
            float keep = 1.0 - smoothstep(0.6, 1.0, t);
            float finger = pow(abs(sin(a * 3.5 + seed)), 6.0);
            float edge = (0.56 * rim(a, seed, 0.14) + 0.42 * finger * (0.5 + 0.5 * sin(a * 2.0 + seed * 3.0))) * smoothstep(0.0, 0.07, t) * keep;
            float aa = fwidth(r);
            vec2 cell = fract(mat2(0.707, 0.707, -0.707, 0.707) * p * 8.0) - 0.5;
            float dots_ = step(length(cell), 0.5 * clamp(1.25 - r, 0.0, 1.0) * keep);
            if (r > edge && dots_ > 0.5) colour = vec4(uInks[k], 1.0);
            if (r < edge) colour = vec4(r > edge - 0.05 - aa ? vec3(0.0) : length(p - vec2(-0.2, 0.22)) < 0.07 ? vec3(1.0) : uInks[k], 1.0);
          }
          if (colour.a < 0.02) discard;
          gl_FragColor = colour;
          #include <colorspace_fragment>
        }`,
    });
  }

  // --------------------------------------------------------------------------------------------------------- what happens

  private bit(kind: Kind, x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number, size: number, ink: Color): void {
    const i = this.next;
    this.next = (i + 1) % BITS;
    this.from.setXYZW(i, x, y, z, this.clock.value);
    this.go.setXYZW(i, vx, vy, vz, life);
    this.look.setXYZW(i, ink.r, ink.g, ink.b, size);
    this.sort.setXYZW(i, kind, Math.random() * 10, 0, 0);
    this.fresh = true;
  }

  /** Ink that flies up on both sides of a kart. */
  private splash(kart: Kart, ink: number, many: number): void {
    const [c, n] = [Math.cos(kart.yaw), Math.sin(kart.yaw)];
    for (let k = 0; k < many; k++) {
      const side = k % 2 ? 1 : -1;
      const out = side * (1.2 + 3.4 * Math.random());
      const on = kart.speed * (0.45 + 0.5 * Math.random());
      const ahead = 0.3 + 0.9 * Math.random();
      this.bit(KIND.drop, kart.x + c * side * 0.55 + n * ahead, kart.y + 0.12, kart.z - n * side * 0.55 + c * ahead, c * out + n * on, 2.2 + 3.6 * Math.random(), -n * out + c * on, 0.7 + 0.35 * Math.random(), 0.1 + 0.2 * Math.random() ** 2, k % 5 === 4 ? INKS[(ink + 1) % INKS.length]! : INKS[ink]!);
    }
  }

  /** Scraps of a page that somebody goes through. */
  tear(s: number, speed: number, coloured: boolean): void {
    const { track, spot } = this;
    track.sample(s, spot);
    for (let k = 0; k < 46; k++) {
      const a = Math.random() * Math.PI * 2;
      const r = 1.2 + 3.2 * Math.random();
      const [lat, up] = [Math.cos(a) * r, Math.max(0.3, 2.2 + Math.sin(a) * r * 0.8)];
      const on = speed * (0.7 + 1.5 * Math.random());
      const out = Math.cos(a) * 3.5;
      this.bit(KIND.scrap, spot.x - spot.tz * lat, spot.y + up, spot.z + spot.tx * lat, spot.tx * on - spot.tz * out, 1.5 + 3 * Math.random(), spot.tz * on + spot.tx * out, 1.5 + Math.random(), 0.16 + 0.4 * Math.random() ** 2, coloured && k % 2 ? INKS[k % INKS.length]! : PAPER);
    }
  }

  /** Little clouds behind the wheels. */
  puff(kart: Kart, many: number, size: number): void {
    const [c, n] = [Math.cos(kart.yaw), Math.sin(kart.yaw)];
    for (let k = 0; k < many; k++) {
      const side = (k % 2 ? 1 : -1) * (0.5 + 0.3 * Math.random());
      this.bit(KIND.puff, kart.x + c * side - n * 0.7, kart.y + 0.2, kart.z - n * side - c * 0.7, c * side * 3 + n * kart.speed * 0.35, 0.8 + Math.random(), -n * side * 3 + c * kart.speed * 0.35, 0.5 + 0.25 * Math.random(), size * (0.7 + 0.6 * Math.random()), PAPER);
    }
  }

  /** Stars round a blow. */
  blow(kart: Kart, hard: number): void {
    for (let k = 0; k < 3 + Math.round(3 * hard); k++) {
      const a = Math.random() * Math.PI * 2;
      this.bit(KIND.star, kart.x + Math.cos(a) * 0.8, kart.y + 0.4 + 0.7 * Math.random(), kart.z + Math.sin(a) * 0.8, Math.cos(a) * 4 + Math.sin(kart.yaw) * kart.speed * 0.9, 1.5 * Math.random() + 1, Math.sin(a) * 4 + Math.cos(kart.yaw) * kart.speed * 0.9, 0.45, 0.4 + 0.45 * Math.random(), INKS[k % 2]!);
    }
  }

  /** A blot in a corner of the picture; over the road the view stays free. */
  stain(ink: number): void {
    const i = this.blot;
    this.blot = (i + 1) % BLOTS;
    this.blots[i]!.set((i % 2 ? 1 : -1) * (0.8 + 0.1 * Math.random()), 0.45 + 0.3 * Math.random(), 0.2 + 0.08 * Math.random(), 0);
    this.blotInk[i]!.copy(INKS[ink % INKS.length]!);
  }

  clear(): void {
    this.hit.fill(-1);
    for (const w of this.wet) {
      w.left = 0;
      w.on = false;
    }
    for (const b of this.blots) b.w = STAYS;
    for (let i = 0; i < BITS; i++) this.from.setW(i, -99);
    this.from.needsUpdate = true;
  }

  /** The marks that the rear wheels of a kart draw; they begin anew when there was nothing to draw with. */
  private draw(kart: Kart, w: (typeof this.wet)[number]): void {
    const black = kart.sliding !== 0;
    if (kart.airborne || (!black && w.left <= 0)) {
      w.on = false;
      return;
    }
    if (w.on && Math.hypot(kart.x - w.x, kart.z - w.z) < MARKS.step) return;
    const { track, spot } = this;
    track.sample(kart.place.s - MARKS.back, spot);
    const [c, n] = [Math.cos(kart.yaw), Math.sin(kart.yaw)];
    for (let k = 0; k < 4; k++) {
      const left = (k < 2 ? -1 : 1) * MARKS.left + (k % 2 ? 1 : -1) * MARKS.wide;
      const [x, z] = [kart.x + c * left - n * MARKS.back, kart.z - n * left - c * MARKS.back];
      const lat = (x - spot.x) * -spot.tz + (z - spot.z) * spot.tx;
      w.now[k * 3] = x;
      w.now[k * 3 + 1] = spot.y + spot.bank * lat + 0.028;
      w.now[k * 3 + 2] = z;
    }
    if (w.on) {
      this.tone.copy(w.left > 0 ? INKS[w.ink]! : track.within(track.pages, kart.place.s) ? PAPER : this.tone.setRGB(0.012, 0.012, 0.016));
      for (let wheel = 0; wheel < 2; wheel++) {
        const o = this.mark * 4;
        this.mark = (this.mark + 1) % MARKS.many;
        for (let k = 0; k < 4; k++) {
          const at = (wheel * 2 + (k % 2)) * 3;
          const list = k < 2 ? w.edge : w.now;
          this.markAt.setXYZ(o + k, list[at]!, list[at + 1]!, list[at + 2]!);
          this.markInk.setXYZ(o + k, this.tone.r, this.tone.g, this.tone.b);
        }
      }
      this.markAt.needsUpdate = this.markInk.needsUpdate = true;
      w.left -= Math.hypot(kart.x - w.x, kart.z - w.z);
    }
    w.edge.set(w.now);
    w.x = kart.x;
    w.z = kart.z;
    w.on = true;
  }

  /** `glass`: the picture is that of somebody who drives, and may have lines and blots on it. */
  update(dt: number, karts: readonly Kart[], field: number, glass: boolean): void {
    const { track, clock, hit, pools } = this;
    clock.value += dt;
    const me = karts[0]!;
    for (let k = 0; k < pools.length; k++) {
      const pool = pools[k]!;
      if (hit[k]! >= 0) {
        hit[k] = hit[k]! + dt;
        if (hit[k]! > POOL.lasts) hit[k] = -1;
      }
      for (let i = 0; i < field; i++) {
        const kart = karts[i]!;
        const past = track.between(pool.s, kart.place.s);
        if (past < 0 || past > 1.1 || kart.airborne || Math.abs(kart.place.lat - pool.lat) > 1.55) continue;
        const w = this.wet[i];
        if (!w || w.left > MARKS.run - 2) continue;
        w.ink = pool.ink;
        w.left = MARKS.run;
        if (hit[k]! < 0) hit[k] = 0;
        if (Math.hypot(kart.x - me.x, kart.z - me.z) > 45) continue;
        this.splash(kart, pool.ink, i === 0 ? 34 : 14);
        if (i > 0) continue;
        this.splashed = MathUtils.clamp(kart.speed / 20, 0.3, 1);
        // Not every puddle hits the glass.
        if (k % 3 === 0) this.stain(pool.ink);
      }
    }
    for (let i = 0; i < Math.min(field, FIELD); i++) if (Math.hypot(karts[i]!.x - me.x, karts[i]!.z - me.z) < 60) this.draw(karts[i]!, this.wet[i]!);
    if (me.sliding !== 0 && !me.airborne && Math.random() < dt * 22) this.puff(me, 1, 0.55);
    for (const b of this.blots) b.w = Math.min(STAYS, b.w + dt);
    this.glass.visible = glass;
    const u = this.lens.uniforms;
    u.uRush!.value += (MathUtils.smoothstep(me.speed + me.boost * 4, 8, 21) - (u.uRush!.value as number)) * (1 - Math.exp(-dt * 5));
    u.uNight!.value = track.within(track.pages, me.place.s) ? 1 : 0;
    if (!this.fresh) return;
    this.fresh = false;
    this.from.needsUpdate = this.go.needsUpdate = this.look.needsUpdate = this.sort.needsUpdate = true;
  }
}
