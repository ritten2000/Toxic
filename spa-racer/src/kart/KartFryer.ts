import {
  BoxGeometry, BufferAttribute, type BufferGeometry, CylinderGeometry, type DataTexture, DynamicDrawUsage, InstancedBufferAttribute, InstancedBufferGeometry, InstancedMesh, LatheGeometry, Matrix4, Mesh, type Object3D, PlaneGeometry, Quaternion,
  ShaderMaterial, SphereGeometry, TorusGeometry, Vector2, Vector3,
} from 'three';
import { Noise, WORLD_SEED } from '../core/Noise.ts';
import { Batter, place, type Skin, sheet, then } from './KartBatter.ts';
import { type Bulb, lampLight, lamps } from './KartBulbs.ts';
import { chunks } from './KartChunks.ts';
import { cover, coverMaterial, FoorBoards } from './KartFoorArt.ts';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { FOOR, KartTrack } from './KartTrack.ts';

const METAL: Skin = [0.28, 0.8, 0];
const PAPER: Skin = [0.85, 0, 0];
const WOOD: Skin = [0.55, 0, 0];
/** The kettle of fat beside the road: its middle, and how wide and high it is. */
const KETTLE = { x: -93, z: 2, r: 7.4, high: 4.6 } as const;
const ROLLING = 9;
const FLOATING = 11;
const PUFFS = 34;

/** What a doughnut from the kettle looks like: brown where it lay deepest, with a pale belt, raisins, blisters and icing sugar on top. */
const DOUGH_GLSL = /* glsl */ `
  vec4 dough(vec2 at, float up, float aa) {
    float big = texture2D(uGrain, at * 0.06).r;
    float mid = texture2D(uGrain, at * 0.27 + 0.4).r;
    float small = texture2D(uGrain, at * 1.1).r;
    vec3 crust = mix(vec3(0.33, 0.105, 0.022), vec3(0.58, 0.25, 0.06), smoothstep(0.32, 0.68, 0.6 * big + 0.4 * mid));
    crust *= 0.62 + 0.45 * mid + 0.35 * small;
    vec2 q = at / 0.9;
    vec2 own = floor(q);
    vec2 to = fract(q) - 0.5 - 0.28 * sin(own.yx * vec2(12.7, 9.1) + own * 3.3);
    float raisin = (1.0 - smoothstep(0.11, 0.13 + aa, length(to * vec2(1.0, 1.35)))) * step(0.35, fract(sin(dot(own, vec2(41.3, 17.9))) * 437.5));
    crust = mix(crust, vec3(0.03, 0.012, 0.012), raisin);
    float sugar = smoothstep(0.56, 0.82, 0.5 * big + 0.32 * mid + 0.28 * small + 0.3 * (up - 0.75));
    return vec4(mix(crust, vec3(0.9, 0.87, 0.8) * (0.85 + 0.2 * small), sugar * 0.92), 0.38 + 0.55 * sugar);
  }`;

/** Oliebollen as large as houses, straight out of the fat: they lie under the road, and behind them it snows sugar. */
export class KartFryer {
  readonly parts: Object3D[];
  private readonly time: { value: number };
  private readonly balls: InstancedMesh;
  private readonly noise = new Noise(WORLD_SEED + 3407);
  private dice = 0;
  private readonly m = new Matrix4();
  private readonly p = new Vector3();
  private readonly q = new Quaternion();
  private readonly v = new Vector3();
  private readonly tin: Object3D[] = [];
  /** Where somebody came down on the dough last, how deep it is there now, and when that was. */
  private readonly dent = { value: new Vector3() };
  private pressed = -9;

  constructor(track: KartTrack, grain: DataTexture, time: { value: number }) {
    this.time = time;
    const b = new Batter();
    const lights: Bulb[] = [];
    const boards = new FoorBoards();
    this.kettle(b, lights, boards);
    this.stalls(b, lights, boards);
    const spot = KartTrack.createSpot();
    // The ones one drives over are wider than the road.
    const tops = FOOR.balls.map((z) => {
      const s = track.nearest(FOOR.home, z, 1);
      return track.sample(s, spot).y;
    });
    const big = FOOR.balls.map((z, i) => ({ m: place(FOOR.home + [0.6, -0.7, 0.3, -0.4][i]!, tops[i]! - 3.02, z, i * 1.3), w: 7.9, h: 3, d: 7.4 }));
    // And the ones that lie about.
    const loose: [number, number, number][] = [[-85.5, -19, 2], [-67.5, -20.5, 1.1], [-67.2, -3, 1.3], [-85.8, 13.5, 1.7], [-66.8, 13.8, 1.5], [-86, 30, 1.9], [-67.3, 31.5, 1.2], [-84, 37, 1.2], [-89, 34, 1.4], [-68, 41, 1.6], [-99, -14, 2.2], [-103, 12, 2]];
    const row: { m: Matrix4; w: number; h: number; d: number }[] = loose.map(([x, z, r], i) => ({ m: place(x, r * 0.72, z, i * 2.1), w: r * 1.06, h: r * 0.9, d: r }));
    // Small ones along the road instead of a barrier.
    for (let s = track.balls[0] - 1; s < track.balls[1] + 1; s += 1.02) for (const side of [-1, 1]) {
      track.sample(s, spot);
      const r = 0.44 + 0.1 * this.random();
      const lat = side * (5.02 + 0.06 * this.random());
      row.push({ m: place(spot.x - spot.tz * lat, spot.y + r * 0.55, spot.z + spot.tx * lat, this.random() * 6), w: r * 1.05, h: r * 0.86, d: r });
    }
    const lie = new Matrix4();
    const shapes = [...big, ...row].map(({ m, w, h, d }, i) => KartFryer.ball(i < big.length ? 40 : i < big.length + loose.length ? 20 : 9, i).applyMatrix4(lie.copy(m).multiply(new Matrix4().makeScale(w, h, d))));
    const material = coverMaterial(grain, this.look('Dough'));
    const heap = new Mesh(mergeGeometries(shapes), material);
    heap.name = 'Dough';
    heap.receiveShadow = true;
    this.balls = new InstancedMesh(KartFryer.ball(16, 77), material, ROLLING + FLOATING);
    this.balls.name = 'Rolling';
    this.balls.frustumCulled = false;
    this.balls.instanceMatrix.setUsage(DynamicDrawUsage);
    const road = cover(track, [track.balls[0] - 2.5, track.balls[1] + 4], grain, this.look('DoughRoad'));
    const powder = cover(track, [track.balls[1] + 3.5, track.sugar + 15], grain, {
      name: 'Powder',
      look: /* glsl */ `
        float big = texture2D(uGrain, vWay.xy * 0.05).r;
        float mid = texture2D(uGrain, vWay.xy * vec2(0.5, 0.2)).r;
        float ruts = exp(-pow((abs(vWay.x + 0.5 * sin(vWay.y * 0.11)) - 0.75) / 0.24, 2.0));
        float deep = smoothstep(0.0, 9.0, vWay.y - ${(track.balls[1] + 3.5).toFixed(1)}) * smoothstep(0.0, 10.0, ${(track.sugar + 15).toFixed(1)} - vWay.y);
        float lie = smoothstep(0.55, 0.35, 1.0 - deep + 0.5 * (big - 0.5) + 0.25 * (mid - 0.5) + 0.25 * ruts * (1.0 - deep * 0.5));
        road = mix(vec3(0.075, 0.07, 0.068) * (0.6 + 0.8 * mid), vec3(0.86, 0.84, 0.8) * (0.88 + 0.2 * mid) * (1.0 - 0.25 * ruts), lie);
        glow = road * 0.1 * lie;
        dull = 0.95;
        bump = vec3(relief(uGrain, vWay.xy * 0.5).xy * 0.05 * lie, 0.0);`,
    });
    this.parts = [...b.build(grain, time).filter((o) => o.geometry.attributes.position!.count > 0).flatMap((o) => chunks(o, 40)), lamps(lights, lampLight(time)), boards.build(), heap, this.balls, road, powder, this.fat(grain), this.shaker(grain), this.cloud(track)];
    this.update();
  }

  private random(): number {
    return this.noise.hash(this.dice++);
  }

  private look(name: string): Parameters<typeof coverMaterial>[1] {
    return {
      name,
      uniforms: { uDent: this.dent },
      bends: 'uniform vec3 uDent;',
      // Where a kart comes down it gives, and swings back.
      bend: 'vec2 off_ = transformed.xz - uDent.xy;\ntransformed.y -= uDent.z * exp(-dot(off_, off_) / 9.0);',
      common: `${DOUGH_GLSL}`,
      look: /* glsl */ `
        vec4 skin = dough(vWay.xy, vWay.z, fwidth(vWay.x));
        road = skin.rgb;
        dull = skin.a;
        glow = road * vec3(1.0, 0.72, 0.42) * 0.17;
        bump = vec3(relief(uGrain, vWay.xy * 0.27).xy * 0.1 + relief(uGrain, vWay.xy * 1.1).xy * 0.02, 0.0);`,
    };
  }

  /** One doughnut, not quite round, a metre from its middle to its skin; `aWay` holds the metres over its skin and how far it looks up. */
  private static ball(fine: number, own: number): BufferGeometry {
    const g = new SphereGeometry(1, fine, Math.ceil(fine * 0.6));
    const at = g.attributes.position!;
    const way = new Float32Array(at.count * 3);
    for (let i = 0; i < at.count; i++) {
      const [x, y, z] = [at.getX(i), at.getY(i), at.getZ(i)];
      const r = 1 + 0.035 * Math.sin(x * 5 + own) + 0.03 * Math.sin(z * 6 + own * 2.1) + 0.02 * Math.sin(y * 9 + own);
      at.setXYZ(i, x * r, y * r, z * r);
      const turn = Math.atan2(z, x);
      way.set([(Math.cos(turn) * Math.acos(Math.max(-1, Math.min(1, y))) + own * 1.7) * 2.4, Math.sin(turn) * Math.acos(Math.max(-1, Math.min(1, y))) * 2.4, y], i * 3);
    }
    g.setAttribute('aWay', new BufferAttribute(way, 3));
    g.computeVertexNormals();
    return g;
  }

  /** A kettle as large as a house, with a chute down which they come rolling. */
  private kettle(b: Batter, lights: Bulb[], boards: FoorBoards): void {
    const { x, z, r, high } = KETTLE;
    const m = place(x, 0, z);
    const line = ([[r * 0.86, 0], [r * 0.97, 0.5], [r, 1.5], [r, high], [r + 0.5, high + 0.12], [r + 0.5, high + 0.35], [r - 0.15, high + 0.35], [r - 0.25, high - 0.8]] as const).map(([a, y]) => new Vector2(a, y));
    b.add(new LatheGeometry(line, 56), 0xa9afb6, METAL, m);
    for (const y of [1.5, 3]) b.add(new TorusGeometry(r + 0.03, 0.09, 6, 56).rotateX(Math.PI / 2).translate(0, y, 0), 0x7c828a, METAL, m);
    for (let k = 0; k < 40; k++) b.add(new SphereGeometry(0.1, 7, 5).translate(Math.cos((k / 40) * 6.283) * (r + 0.02), 3.4, Math.sin((k / 40) * 6.283) * (r + 0.02)), 0x8b9199, METAL, m);
    // Flames under it.
    for (let k = 0; k < 26; k++) {
      const a = (k / 26) * 6.283;
      b.add(new CylinderGeometry(0, 0.3, 0.9, 7).translate(Math.cos(a) * r * 1.02, 0.35, Math.sin(a) * r * 1.02), k % 2 ? 0xff7a1e : 0xffb040, [0.5, 0, 0.8], m);
    }
    for (const side of [-1, 1]) b.add(new TorusGeometry(1, 0.2, 9, 20, Math.PI).rotateZ(-Math.PI / 2).translate(r, high - 1, 0).rotateY(side * 1.35), 0x7c828a, METAL, m);
    // The ladle that keeps them turning.
    const ladle = then(m, place(1, high + 0.4, 2.5, 0.5), new Matrix4().makeRotationX(0.55));
    b.add(new CylinderGeometry(0.16, 0.16, 9, 10).translate(0, 4.5, 0), 0x9aa0a7, METAL, ladle);
    b.add(new SphereGeometry(1.5, 20, 9, 0, 6.283, 1.6, 1.5).scale(1, 0.6, 1), 0x9aa0a7, METAL, ladle);
    // The chute: down to the road, and along it.
    b.add(sheet(26, 8, (u, v, out) => {
      KartFryer.chute(u, out);
      const a = (v - 0.5) * 2.5;
      out.y -= 1.15 - (1 - Math.cos(a)) * 1.35;
      return out.setZ(out.z + Math.sin(a) * 1.5);
    }), 0xb5bac0, METAL);
    for (const u of [0.15, 0.4, 0.65]) {
      const p = KartFryer.chute(u, new Vector3());
      // Where it lies on the road it needs no legs.
      if (p.y > 1.4) for (const side of [-1, 1]) b.add(new CylinderGeometry(0.1, 0.1, p.y, 8).translate(p.x, p.y / 2 - 1, p.z + side * 1.2), 0x7c828a, METAL);
    }
    for (let k = 0; k < 44; k++) lights.push({ at: new Vector3(x + Math.cos((k / 44) * 6.283) * (r + 0.6), high + 0.5, z + Math.sin((k / 44) * 6.283) * (r + 0.6)), size: 0.13, colour: 0xffc46a, turn: k });
    // The name of the house, on a frame over the kettle, looking at whoever comes.
    const sign = place(x + 1, 0, z - 9.6, Math.PI - 0.5);
    for (const side of [-5.6, 5.6]) b.add(new BoxGeometry(0.4, 9.6, 0.4).translate(side, 4.8, 0), 0x8b2a12, WOOD, sign);
    b.add(new BoxGeometry(13, 3.1, 0.3).translate(0, 8.6, 0), 0x8b2a12, WOOD, sign);
    const tall = boards.add(then(sign, place(0, 8.6, 0.17)), 12.4, 'balls');
    for (let k = 0; k <= 26; k++) for (const y of [8.6 - tall / 2 - 0.15, 8.6 + tall / 2 + 0.15]) lights.push({ at: new Vector3(-6.2 + k * 0.477, y, 0.2).applyMatrix4(sign), size: 0.12, colour: 0xffc46a, turn: k });
  }

  /** From the edge of the kettle to the ground beside the road; `u` runs on along the road above 0.7. */
  private static chute(u: number, out: Vector3): Vector3 {
    const t = Math.min(1, u / 0.7);
    const drop = KETTLE.high + 0.9 - t * t * (3 - 2 * t) * 4.2;
    return out.set(KETTLE.x + KETTLE.r - 0.6 + (u < 0.7 ? t * 2 : 2), drop, KETTLE.z - 1 + (u < 0.7 ? t * 9 : 9 + (u - 0.7) * 26));
  }

  private stalls(b: Batter, lights: Bulb[], boards: FoorBoards): void {
    // Bags of paper as high as a house, filled to the brim, and a stall in stripes.
    for (const [x, z, turn, r] of [[-66.2, -11.5, -0.5, 1.15], [-86.8, 22, 0.6, 1.35], [-65.8, 22.5, -0.4, 1.1]] as const) {
      const m = place(x, 0, z, turn);
      b.add(new CylinderGeometry(1.5 * r, 0.75 * r, 3.4 * r, 7, 3, true).translate(0, 1.7 * r, 0), 0xf3ead6, PAPER, m);
      for (let k = 0; k < 7; k++) {
        const a = ((k + 0.5) / 7) * 6.283;
        b.add(new BoxGeometry(0.34 * r, 2.9 * r, 0.02).rotateX(0.215).translate(0, 1.75 * r, 1.055 * r).rotateY(a), 0xb9301a, PAPER, m);
      }
      for (let k = 0; k < 9; k++) {
        const far = k === 8 ? 0 : 0.92 * r;
        b.add(new SphereGeometry(0.56 * r, 12, 9).translate(Math.cos(k * 0.785) * far, 3.35 * r + (k === 8 ? 0.5 * r : 0), Math.sin(k * 0.785) * far), k % 3 ? 0x8f4515 : 0xa9601f, [0.5, 0, 0.05], m);
      }
      b.heap(then(m, place(0, 3.9 * r, 0)), 0.8 * r, 0.35 * r);
    }
    // The long wall of the hall wears a hoarding in stripes, with what there is to eat and to win.
    const wall = place(-62.1, 0, 2, -Math.PI / 2);
    for (let k = 0; k < 36; k++) b.add(new BoxGeometry(2.1, 6.4, 0.14).translate(-36.75 + k * 2.1, 3.2, 0), [0xa01319, 0xe6d6b0][k % 2]!, PAPER, wall);
    for (const y of [0.25, 6.5]) b.add(new BoxGeometry(75.8, 0.4, 0.3).translate(0, y, 0.05), 0xd39a34, WOOD, wall);
    for (let k = 0; k <= 84; k++) lights.push({ at: new Vector3(-37.8 + k * 0.9, 6.5, 0.3).applyMatrix4(wall), size: 0.12, colour: k % 2 ? 0xffc46a : 0xff6a3a, turn: k });
    ([[-30, 'balls'], [-12, 'sugar'], [6, 'dozen'], [24, 'balls']] as const).forEach(([at, kind]) => {
      b.add(new BoxGeometry(13, 3.6, 0.1).translate(at, 3.5, 0.1), 0x5b1608, WOOD, wall);
      boards.add(then(wall, place(at, 3.5, 0.17)), 12, kind);
    });
    const m = place(-96, 0, 30, 2.2);
    b.add(new BoxGeometry(9, 1.2, 3.6).translate(0, 0.6, 0), 0x8b2a12, WOOD, m);
    b.add(new BoxGeometry(8.6, 2.4, 0.1).translate(0, 2.4, -1.5), 0xffd79a, [0.6, 0, 0.3], m);
    for (const s of [-4.3, 4.3]) for (const d of [-1.6, 1.6]) b.add(new BoxGeometry(0.16, 2.6, 0.16).translate(s, 2.4, d), 0xf3ead6, WOOD, m);
    for (let k = 0; k < 15; k++) b.add(new BoxGeometry(0.64, 0.1, 4.8).rotateX(0.22).translate(-4.48 + k * 0.64, 4, 0.3), k % 2 ? 0xb9301a : 0xf3ead6, PAPER, m);
    for (let k = 0; k < 11; k++) b.add(new SphereGeometry(0.3, 10, 8).translate(-3.6 + k * 0.72, 1.4, 1), 0x8f4515, [0.5, 0, 0.05], m);
    for (let k = 0; k < 18; k++) lights.push({ at: new Vector3(-4.5 + k * 0.53, 3.4, 2.7).applyMatrix4(m), size: 0.09, colour: 0xffc46a, turn: -1 });
    boards.add(then(m, place(0, 5.4, 0.9)), 7.5, 'dozen');
  }

  /** Hot fat: it moves, and it throws bubbles. */
  private fat(grain: DataTexture): Mesh {
    const g = new CylinderGeometry(KETTLE.r - 0.2, KETTLE.r - 0.2, 0.02, 48).translate(KETTLE.x, KETTLE.high - 0.45, KETTLE.z);
    const at = g.attributes.position!;
    const way = new Float32Array(at.count * 3);
    for (let i = 0; i < at.count; i++) way.set([at.getX(i), at.getZ(i), 0], i * 3);
    g.setAttribute('aWay', new BufferAttribute(way, 3));
    const mesh = new Mesh(g, coverMaterial(grain, {
      name: 'Fat',
      uniforms: { uTime: this.time },
      common: 'uniform float uTime;',
      look: /* glsl */ `
        float wave = texture2D(uGrain, vWay.xy * 0.06 + uTime * vec2(0.03, 0.05)).r;
        vec2 q = vWay.xy / 0.8;
        vec2 own = floor(q);
        float age = fract(uTime * 1.3 + fract(sin(dot(own, vec2(41.3, 17.9))) * 437.5));
        float ring = 1.0 - smoothstep(0.03, 0.07, abs(length(fract(q) - 0.5) - 0.42 * age));
        road = mix(vec3(0.62, 0.3, 0.04), vec3(0.85, 0.52, 0.12), wave) + ring * (1.0 - age) * 0.35;
        glow = road * 0.5;
        dull = 0.12;
        bump = vec3(relief(uGrain, vWay.xy * 0.2 + uTime * 0.05).xy * 0.05, 0.0);`,
    }));
    mesh.name = 'Fat';
    return mesh;
  }

  /** A shaker that hangs upside down over the road, and shakes. */
  private shaker(grain: DataTexture): Object3D {
    const b = new Batter();
    const line = ([[0, 2.9], [1.55, 2.9], [1.7, 2.75], [1.7, -0.4], [1.82, -0.45], [1.82, -1.1], [1.6, -1.45], [0.9, -1.75], [0, -1.85]] as const).map(([a, y]) => new Vector2(a, y));
    b.add(new LatheGeometry(line, 40), 0xb5bac0, METAL);
    for (const y of [0.1, 2.4]) b.add(new TorusGeometry(1.72, 0.06, 6, 40).rotateX(Math.PI / 2).translate(0, y, 0), 0x8b9199, METAL);
    for (let ring = 0; ring < 3; ring++) for (let k = 0; k < (ring === 0 ? 1 : ring * 7); k++) {
      const a = (k / (ring * 7 || 1)) * 6.283;
      b.add(new CylinderGeometry(0.1, 0.1, 0.06, 8).translate(Math.cos(a) * ring * 0.5, -1.86 + ring * ring * 0.075, Math.sin(a) * ring * 0.5), 0x17181b, [0.9, 0, 0]);
    }
    b.add(new TorusGeometry(1, 0.15, 8, 20, Math.PI).rotateZ(-Math.PI / 2).translate(1.7, 1.2, 0), 0x8b9199, METAL);
    const mesh = b.build(grain, this.time)[1]!;
    mesh.name = 'SugarShaker';
    this.tin.push(mesh);
    return mesh;
  }

  /** The cloud itself: soft puffs that roll and always look at the camera. */
  private cloud(track: KartTrack): Mesh {
    const g = new InstancedBufferGeometry();
    const quad = new PlaneGeometry(1, 1);
    g.index = quad.index;
    g.setAttribute('position', quad.attributes.position!);
    const at = new Float32Array(PUFFS * 4);
    const own = new Float32Array(PUFFS * 2);
    const spot = track.sample(track.sugar, KartTrack.createSpot());
    for (let i = 0; i < PUFFS; i++) {
      const a = i * 2.4;
      const r = Math.sqrt((i + 0.5) / PUFFS) * 7.5;
      at.set([spot.x + Math.cos(a) * r, 0.8 + 4.6 * this.random() * (1 - r / 11), spot.z + Math.sin(a) * r * 0.9, 4.2 + 3 * this.random()], i * 4);
      own.set([this.random() * 6.28, this.random()], i * 2);
    }
    g.setAttribute('aAt', new InstancedBufferAttribute(at, 4));
    g.setAttribute('aOwn', new InstancedBufferAttribute(own, 2));
    g.instanceCount = PUFFS;
    const mesh = new Mesh(g, new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uTime: this.time },
      vertexShader: /* glsl */ `
        attribute vec4 aAt;
        attribute vec2 aOwn;
        uniform float uTime;
        varying vec2 vUv;
        varying float vNear, vHigh;
        void main() {
          vec3 at = aAt.xyz + vec3(sin(uTime * 0.5 + aOwn.x), 0.4 * sin(uTime * 0.7 + aOwn.x * 2.0), cos(uTime * 0.4 + aOwn.x)) * 0.8;
          vec4 eye = modelViewMatrix * vec4(at, 1.0);
          float turn = aOwn.x + uTime * (aOwn.y - 0.5) * 0.5;
          vec2 p = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * position.xy;
          eye.xy += p * aAt.w;
          vUv = position.xy * 2.0;
          // Those right before the lens give way, so that the road comes back soon.
          vNear = smoothstep(0.6, 5.0, -eye.z);
          vHigh = position.y * aAt.w + at.y;
          gl_Position = projectionMatrix * eye;
        }`,
      fragmentShader: /* glsl */ `
        varying vec2 vUv;
        varying float vNear, vHigh;
        void main() {
          float r = length(vUv);
          float soft = smoothstep(1.0, 0.1, r + 0.1 * sin(vUv.x * 7.0) * sin(vUv.y * 6.0));
          gl_FragColor = vec4(mix(vec3(0.72, 0.68, 0.66), vec3(1.0, 0.98, 0.94), clamp(0.55 + 0.45 * vUv.y, 0.0, 1.0)), soft * 0.5 * vNear);
          #include <colorspace_fragment>
        }`,
    }));
    mesh.renderOrder = 6;
    mesh.frustumCulled = false;
    mesh.name = 'SugarCloud';
    return mesh;
  }

  /** Somebody comes down on the dough at x and z. */
  press(x: number, z: number): void {
    this.dent.value.set(x, z, 0);
    this.pressed = this.time.value;
  }

  update(): void {
    const { m, p, q, v, balls } = this;
    const t = this.time.value;
    const since = t - this.pressed;
    this.dent.value.z = since > 0 && since < 1.5 ? 0.75 * Math.exp(-since * 3.6) * Math.cos(since * 15) : 0;
    for (let i = 0; i < ROLLING; i++) {
      const u = (t * 0.11 + i / ROLLING) % 1;
      KartFryer.chute(u, p);
      // It grows out of the fat and melts into the heap at the end.
      const size = 1.05 * Math.min(1, u * 14, (1 - u) * 9);
      p.y = Math.max(p.y - 0.15, size * 0.85);
      q.setFromAxisAngle(v.set(1, 0, 0.25).normalize(), u * 26);
      balls.setMatrixAt(i, m.compose(p, q, v.set(size, size * 0.9, size)));
    }
    for (let i = 0; i < FLOATING; i++) {
      const a = i * 2.4 + t * 0.07;
      const r = 1.2 + Math.sqrt(i / FLOATING) * 5;
      const turn = Math.sin(t * 0.5 + i * 2);
      p.set(KETTLE.x + Math.cos(a) * r, KETTLE.high - 0.3 + 0.1 * Math.sin(t * 2.3 + i), KETTLE.z + Math.sin(a) * r);
      q.setFromAxisAngle(v.set(Math.cos(i), 0, Math.sin(i)), turn * 1.5);
      balls.setMatrixAt(ROLLING + i, m.compose(p, q, v.setScalar(0.95)));
    }
    balls.instanceMatrix.needsUpdate = true;
    for (const tin of this.tin) {
      const shake = Math.sin(t * 9) * Math.max(0, Math.sin(t * 1.4));
      tin.matrix.makeRotationZ(0.22 + shake * 0.09).setPosition(FOOR.home + 0.4, 10.2 + Math.abs(shake) * 0.5, FOOR.sugar);
      tin.matrixWorldNeedsUpdate = true;
    }
  }
}
