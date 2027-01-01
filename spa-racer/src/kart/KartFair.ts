import {
  BoxGeometry, CatmullRomCurve3, CircleGeometry, Color, ConeGeometry, CylinderGeometry, Group, InstancedBufferAttribute, InstancedBufferGeometry, InstancedMesh, LatheGeometry, MathUtils, Matrix4, Mesh, MeshStandardMaterial, OctahedronGeometry, Quaternion, ShaderMaterial, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3,
  type BufferGeometry, type DataTexture, type Object3D,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Batter, CREAM, place, sheet, SKIN, then, type Skin } from './KartBatter.ts';
import { chunks } from './KartChunks.ts';
import { KartClay } from './KartClay.ts';
import { HALF_WIDTH, KartTrack } from './KartTrack.ts';
import { createWater, paint, type Roadside } from './Roadside.ts';
import { sweep } from './Sweep.ts';

/** Nothing grows here: x from and to, z from and to. */
export const FAIR = { left: -196, right: -62, near: 36, far: 138 } as const;
/** The basin with ducks lies in the bend below the dive; the swing ride, the claw over the road, and the horses. */
const DUCKS = { x: -119, z: 59, r: 7.7 } as const;
const SWING = { x: -82, z: 70, high: 9.6, seats: 16 } as const;
const CLAW = { x: -88, z: 103 } as const;
const MERRY = { r: 13.3, rim: 8.7, top: 13.2, rings: [[8.4, 8], [11.4, 12]], clear: 5.9 } as const;
/** Metres between two rows of lamps over the road; the pools of light on the boards keep the same step. */
const ROW = 9;
/** Who stands and looks: where, on which side, metres from the middle, and how many. */
const FOLK: readonly (readonly [(track: KartTrack) => number, number, number, number])[] = [[(track) => track.fair[0] + 7, -1, 9.5, 12], [(track) => track.merry + 21, -1, 9, 12], [(track) => track.fair[1] - 42, 1, 9, 14]];
const PLASTIC: Skin = [0.2, 0, 0];
const TIMBER: Skin = [0.7, 0, 0];

/** A bath duck, looking along +Z, one metre from the water to its crown. */
function duck(): BufferGeometry {
  const body = new SphereGeometry(0.42, 26, 18).scale(1, 0.74, 1.22);
  const at = body.attributes.position!;
  for (let v = 0; v < at.count; v++) {
    const [y, z] = [at.getY(v), at.getZ(v)];
    // The tail turns up, the breast is full.
    if (z < -0.2) at.setY(v, y + (z + 0.2) ** 2 * 2.4);
    at.setX(v, at.getX(v) * (1 - 0.35 * Math.max(0, -z)));
  }
  const parts = [
    paint(body.translate(0, 0.2, 0), 0xf2b80c),
    paint(new SphereGeometry(0.27, 22, 16).translate(0, 0.68, 0.24), 0xf6be10),
    paint(new SphereGeometry(0.13, 14, 9).scale(1.05, 0.34, 1.15).translate(0, 0.64, 0.53), 0xe2560b),
    paint(new SphereGeometry(0.1, 12, 8).scale(0.95, 0.3, 0.95).translate(0, 0.585, 0.51), 0xb93f06),
    ...[-1, 1].flatMap((side) => [
      paint(new SphereGeometry(0.25, 16, 10).scale(0.32, 0.62, 1.05).rotateX(-0.25).translate(side * 0.36, 0.3, -0.1), 0xe9aa06),
      paint(new SphereGeometry(0.052, 10, 8).translate(side * 0.135, 0.755, 0.455), 0xf4f0e6),
      paint(new SphereGeometry(0.034, 10, 8).translate(side * 0.143, 0.758, 0.488), 0x0c0b0a),
    ]),
  ];
  const g = mergeGeometries(parts);
  g.computeVertexNormals();
  return g;
}

/** One shape out of many, whatever they were made of. */
const fuse = (parts: readonly BufferGeometry[]): BufferGeometry => mergeGeometries(parts.map((part) => {
  const g = part.index ? part.toNonIndexed() : part;
  return g.deleteAttribute('uv');
}));

/** A body along points y, z with half its width and half its height there. */
function loft(line: readonly (readonly [number, number, number, number])[], round = 10, along = 10): BufferGeometry {
  const way = new CatmullRomCurve3(line.map(([y, z]) => new Vector3(0, y, z)));
  const fat = new CatmullRomCurve3(line.map(([, , w, h], i) => new Vector3(w, h, i)));
  const [p, q, t] = [new Vector3(), new Vector3(), new Vector3()];
  return sheet(along, round, (u, v, out) => {
    way.getPoint(u, p);
    way.getTangent(u, t);
    fat.getPoint(u, q);
    const a = v * Math.PI * 2;
    return out.set(Math.cos(a) * Math.max(0, q.x), p.y + Math.sin(a) * Math.max(0, q.y) * t.z, p.z - Math.sin(a) * Math.max(0, q.y) * t.y);
  });
}

/** A carved horse in full gallop, looking along +Z; its coat is white, so that it can be painted. */
function horse(): BufferGeometry {
  const [WHITE, GOLD, RED, BLUE, HAIR] = [0xffffff, 0xd9a02c, 0xb3160f, 0x1d4f86, 0xe2b765];
  const parts = [
    paint(loft([[1.34, -0.8, 0.03, 0.03], [1.36, -0.62, 0.27, 0.31], [1.28, -0.3, 0.3, 0.34], [1.25, 0.05, 0.29, 0.33], [1.3, 0.42, 0.28, 0.37], [1.38, 0.66, 0.19, 0.27], [1.4, 0.8, 0.02, 0.03]], 12, 14), WHITE),
    paint(loft([[1.36, 0.42, 0.2, 0.34], [1.68, 0.66, 0.15, 0.25], [1.98, 0.82, 0.11, 0.18], [2.16, 0.95, 0.1, 0.14]]), WHITE),
    paint(loft([[2.28, 0.84, 0.03, 0.04], [2.2, 0.95, 0.12, 0.16], [2.04, 1.14, 0.105, 0.13], [1.87, 1.33, 0.075, 0.09], [1.78, 1.42, 0.07, 0.075], [1.74, 1.46, 0.01, 0.01]]), WHITE),
    paint(loft([[1.46, -0.72, 0.05, 0.05], [1.62, -0.96, 0.1, 0.13], [1.4, -1.28, 0.12, 0.16], [0.95, -1.4, 0.08, 0.1], [0.66, -1.52, 0.01, 0.01]]), HAIR),
    // A saddle on a cloth, and gold on the harness.
    paint(new SphereGeometry(0.35, 16, 8, 0, Math.PI * 2, 0, 1.75).scale(0.94, 1.06, 1.05).translate(0, 1.27, -0.06), BLUE),
    paint(new SphereGeometry(0.34, 16, 7, 0, Math.PI * 2, 0, 1).scale(0.86, 1.2, 0.95).translate(0, 1.27, -0.08), RED),
    paint(new TorusGeometry(0.15, 0.05, 6, 14, Math.PI).scale(1.3, 1, 1).translate(0, 1.58, -0.32), GOLD),
    paint(new TorusGeometry(0.3, 0.025, 6, 20).scale(1, 1.2, 1).rotateX(-0.25).translate(0, 1.33, 0.44), GOLD),
    paint(new TorusGeometry(0.1, 0.018, 5, 14).rotateX(-0.85).translate(0, 1.93, 1.25), GOLD),
    paint(new TorusGeometry(0.155, 0.018, 5, 14).rotateX(-0.85).translate(0, 2.13, 1.02), RED),
  ];
  for (let k = 0; k < 8; k++) {
    const t = k / 7;
    parts.push(paint(new SphereGeometry(0.15, 8, 6).scale(0.42, 1, 0.8).rotateX(-0.9 - 0.5 * t).translate((k % 2 ? 1 : -1) * 0.035, 1.72 + 0.56 * t, 0.36 + 0.42 * t), HAIR));
  }
  for (const x of [-1, 1]) {
    parts.push(
      paint(new ConeGeometry(0.045, 0.17, 7).rotateX(-0.3).translate(x * 0.07, 2.39, 0.87), WHITE), paint(new SphereGeometry(0.03, 8, 6).translate(x * 0.105, 2.15, 1.07), 0x0b0a0a),
      // The forelegs tucked up, one higher than the other, and the hind legs stretched out.
      paint(loft([[1.3, 0.5, 0.13, 0.19], [1.02, 0.78, 0.09, 0.13], [0.86 + x * 0.05, 1.03, 0.062, 0.07], [0.62 + x * 0.05, 0.92, 0.045, 0.05], [0.47 + x * 0.05, 0.76, 0.05, 0.05]], 8, 9).translate(x * 0.17, 0, 0), WHITE),
      paint(loft([[1.28, -0.5, 0.15, 0.25], [0.98, -0.68, 0.11, 0.17], [0.74, -0.94 - x * 0.05, 0.06, 0.075], [0.5, -1.02 - x * 0.05, 0.05, 0.055], [0.33, -1.24 - x * 0.05, 0.05, 0.05]], 8, 9).translate(x * 0.17, 0, 0), WHITE),
      paint(new CylinderGeometry(0.055, 0.08, 0.12, 9).rotateX(0.75).translate(x * 0.17, 0.42 + x * 0.05, 0.71), GOLD), paint(new CylinderGeometry(0.055, 0.08, 0.12, 9).rotateX(0.95).translate(x * 0.17, 0.28, -1.3 - x * 0.05), GOLD),
    );
  }
  return fuse(parts);
}

/** Painted things under a thousand lamps: they give back a share of their own colour, wherever the light comes from. */
function lit(share: number, rough: number, metal = 0): MeshStandardMaterial {
  const m = new MeshStandardMaterial({ vertexColors: true, roughness: rough, metalness: metal, side: 2 });
  m.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.84, 0.62) * ${share.toFixed(2)};`);
  };
  m.customProgramCacheKey = () => `fair-${share}`;
  return m;
}

/** One lamp: where, how large, its colour, and when its turn comes; below 0 it burns all the time. */
interface Bulb {
  readonly at: Vector3;
  readonly size: number;
  readonly colour: number;
  readonly turn: number;
}
const [WARM, RUBY, AMBER] = [0xffb45a, 0xff3b22, 0xff8a1f];

/** The fair in the evening. The road is its roller coaster; it goes round a pond of ducks as large as a lorry and through a roundabout of which the horses jump over whoever comes. */
export class KartFair {
  readonly parts: Object3D[];
  private readonly time: { value: number };
  private readonly horses: InstancedMesh;
  private readonly merry = new Group();
  private readonly middle: { readonly x: number; readonly z: number };
  private readonly lamps: ShaderMaterial;
  /** Of every horse its distance from the middle and its place in the ring. */
  private readonly riders: [number, number][] = [];
  private readonly ducks: InstancedMesh;
  private readonly turning = new Group();
  private readonly claw = new Group();
  private readonly spots: readonly (readonly [number, number, number, number])[];
  private readonly m = new Matrix4();
  private readonly at = new Vector3();
  private readonly to = new Vector3();
  private readonly turn = new Quaternion();
  private readonly y = new Vector3(0, 1, 0);
  private readonly clawAt = new Matrix4();

  constructor(side: Roadside, grain: DataTexture, time: { value: number }) {
    this.time = time;
    const b = new Batter();
    const { track } = side;
    const spot = track.sample(track.merry, KartTrack.createSpot());
    this.middle = { x: spot.x, z: spot.z };
    this.lamps = new ShaderMaterial({
      uniforms: { uTime: time },
      vertexShader: /* glsl */ `
        attribute vec4 aAt, aHue;
        uniform float uTime;
        varying vec3 vHue;
        void main() {
          vec4 eye = modelViewMatrix * vec4(aAt.xyz, 1.0);
          // Three lamps take turns, and far away none gets too small to see.
          float on = aHue.w < 0.0 ? 1.0 : 0.22 + 0.78 * step(fract(aHue.w / 4.0 - uTime * 1.6), 0.5);
          eye.xyz += normalMatrix * position * max(aAt.w, -eye.z * 0.0013);
          vHue = aHue.rgb * on * 2.5;
          gl_Position = projectionMatrix * eye;
        }`,
      fragmentShader: 'varying vec3 vHue;\nvoid main() {\n  gl_FragColor = vec4(vHue, 1.0);\n  #include <tonemapping_fragment>\n  #include <colorspace_fragment>\n}',
    });
    const lights: Bulb[] = [];
    const deck = this.timber(b, side, lights);
    this.rows(b, side, lights);
    this.horses = this.roundabout(b, lights);
    this.swing(b);
    const water = this.basin(b, grain);
    const claw = this.crane(b, track);
    // The things that move.
    this.ducks = new InstancedMesh(duck(), lit(0.5, 0.2), 9);
    this.ducks.name = 'Ducks';
    this.ducks.frustumCulled = false;
    this.spots = [[0.4, -0.6, 8.2, 2.6], [-5.2, 2.6, 2.6, 1.2], [-4.4, -4.2, 2.2, 3.4], [4.9, 3.4, 2.4, 5.1], [5.4, -2.9, 2, 0.2], [0.8, 6, 1.8, 2.2], [-6.2, -0.8, 1.5, 4.2], [-2.2, 5.3, 1.4, 5.6], [2.2, -6.2, 1.7, 2.9]];
    this.update();
    this.parts = [...b.build(grain, time).filter((o) => o.geometry.attributes.position!.count > 0).flatMap((o) => chunks(o, 60)), deck, this.bulbs(lights), this.horses, this.merry, this.ducks, water, this.turning, claw, ...KartClay.crowd(track, grain, time, FOLK.map(([from, side_, lat, many]) => [track.between(track.clay[0], from(track)), side_, lat, many]))];
  }

  private bulbs(list: readonly Bulb[]): Mesh {
    const g = new InstancedBufferGeometry();
    const ball = new OctahedronGeometry(1, 1);
    g.setAttribute('position', ball.attributes.position!);
    const [at, hue, c] = [new Float32Array(list.length * 4), new Float32Array(list.length * 4), new Color()];
    list.forEach((lamp, i) => {
      at.set([lamp.at.x, lamp.at.y, lamp.at.z, lamp.size], i * 4);
      hue.set([...c.set(lamp.colour).toArray(), lamp.turn], i * 4);
    });
    g.setAttribute('aAt', new InstancedBufferAttribute(at, 4));
    g.setAttribute('aHue', new InstancedBufferAttribute(hue, 4));
    g.instanceCount = list.length;
    const mesh = new Mesh(g, this.lamps);
    mesh.frustumCulled = false;
    mesh.name = 'FairLamps';
    return mesh;
  }

  /** White timber under the road that goes up, over and down, and lamps that run along its edges. */
  private timber(b: Batter, side: Roadside, lights: Bulb[]): Mesh {
    const { track } = side;
    const spot = KartTrack.createSpot();
    const [p, q, ahead, across, up, middle] = Array.from({ length: 6 }, () => new Vector3()) as [Vector3, Vector3, Vector3, Vector3, Vector3, Vector3];
    const beam = (from: Vector3, to: Vector3, thick: number): void => {
      const long = ahead.subVectors(to, from).length();
      if (long < 0.1) return;
      ahead.divideScalar(long);
      across.set(Math.abs(ahead.y) > 0.95 ? 1 : 0, Math.abs(ahead.y) > 0.95 ? 0 : 1, 0).cross(ahead).normalize();
      up.crossVectors(ahead, across);
      b.add(new BoxGeometry(thick, thick, long), CREAM, TIMBER, new Matrix4().makeBasis(across, up, ahead).setPosition(middle.addVectors(from, to).multiplyScalar(0.5)));
    };
    /** Above the ground beside the road at `s`; wider towards the foot. */
    const on = (s: number, hand: number, y: number, out: Vector3): Vector3 => {
      track.sample(s, spot);
      const lat = hand * (HALF_WIDTH + 0.5 + 0.1 * Math.max(0, spot.y - y));
      return out.set(spot.x - spot.tz * lat, y, spot.z + spot.tx * lat);
    };
    const [from, to] = [track.lift[0] - 8, track.swing[1] + 2];
    const STOREY = 3.3;
    let before: { s: number; y: number; feet: readonly [boolean, boolean] } | null = null;
    for (let s = from; s < to; s += 4.4) {
      track.sample(s, spot);
      const lean = spot.bank;
      const y = spot.y - 0.5 - Math.abs(lean) * (HALF_WIDTH + 0.5);
      if (spot.y < 1.2) {
        before = null;
        continue;
      }
      const feet = [-1, 1].map((hand) => {
        on(s, hand, 0, p);
        return !side.road(p.x, p.z, HALF_WIDTH + 1.1, spot.y - 4.4);
      }) as unknown as readonly [boolean, boolean];
      const tops = [-1, 1].map((hand) => spot.y - 0.5 + lean * hand * (HALF_WIDTH + 0.5)) as [number, number];
      [-1, 1].forEach((hand, k) => {
        if (feet[k]) beam(on(s, hand, -0.1, p), on(s, hand, tops[k]!, q), 0.3);
      });
      beam(on(s, -1, tops[0], p), on(s, 1, tops[1], q), 0.34);
      for (let low = 0.3; low < y - 1.4; low += STOREY) {
        const high = Math.min(y, low + STOREY);
        if (feet[0] && feet[1]) {
          beam(on(s, -1, high, p), on(s, 1, high, q), 0.18);
          beam(on(s, -1, low, p), on(s, 1, high, q), 0.13);
          beam(on(s, 1, low, p), on(s, -1, high, q), 0.13);
        }
        if (before) for (const k of [0, 1] as const) if (feet[k] && before.feet[k] && low < before.y - 1) {
          const hand = k * 2 - 1;
          beam(on(before.s, hand, low, p), on(s, hand, high, q), 0.13);
          beam(on(before.s, hand, Math.min(before.y, high), p), on(s, hand, low, q), 0.13);
          beam(on(before.s, hand, Math.min(before.y, high), p), on(s, hand, high, q), 0.16);
        }
      }
      before = { s, y, feet };
    }
    let n = 0;
    for (let s = track.lift[0]; s < track.swing[1]; s += 1.3, n++) {
      track.sample(s, spot);
      for (const hand of [-1, 1]) {
        const lat = hand * (HALF_WIDTH + 0.42);
        lights.push({ at: new Vector3(spot.x - spot.tz * lat, spot.y + spot.bank * lat + 0.08, spot.z + spot.tx * lat), size: 0.075, colour: track.within(track.dive, s) ? RUBY : WARM, turn: n % 4 });
      }
    }
    const w = HALF_WIDTH + 0.34;
    const under = new Mesh(sweep(track, [[-w, -0.02], [-w, -0.42], [w, -0.42], [w, -0.02]], Math.floor(from / track.spacing), Math.ceil(to / track.spacing)), new MeshStandardMaterial({ color: 0x8f2018, roughness: 0.6, side: 2 }));
    under.name = 'FairDeck';
    return under;
  }

  /** Hoops of lamps over the climb, and strings of them over the way out. */
  private rows(b: Batter, side: Roadside, lights: Bulb[]): void {
    const { track } = side;
    const spot = KartTrack.createSpot();
    for (let s = track.fair[0] + ROW / 2; s < track.fair[1] - 4; s += ROW) {
      const climb = s < track.lift[1] - 6;
      const out = s > track.merry + 17 && !track.within([track.nearest(CLAW.x, CLAW.z) - 6, track.nearest(CLAW.x, CLAW.z) + 6], s);
      if (!climb && !out) continue;
      track.sample(s, spot);
      const m = place(spot.x, spot.y, spot.z, Math.atan2(spot.tx, spot.tz));
      if (climb) {
        const [wide, high] = [HALF_WIDTH + 0.9, 6.3];
        const hoop = new CatmullRomCurve3(Array.from({ length: 21 }, (_, k) => {
          const a = (k / 20) * (Math.PI + 0.5) - 0.25;
          return new Vector3(Math.cos(a) * wide, Math.sin(a) * high + 0.4, 0);
        }));
        b.add(new TubeGeometry(hoop, 36, 0.13, 7), 0xb3160f, [0.3, 0.2, 0], m);
        const row = Math.round(s / ROW);
        for (let k = 0; k <= 30; k++) for (const z of [-0.18, 0.18]) lights.push({ at: hoop.getPoint(k / 30).add(new Vector3(0, 0, z)).applyMatrix4(m), size: 0.11, colour: k % 2 ? WARM : row % 2 ? RUBY : AMBER, turn: Math.abs(k - 15) % 4 });
        continue;
      }
      for (const hand of [-1, 1]) {
        b.rod(then(m, place(hand * (HALF_WIDTH + 0.9), 0, 0)), 0.09, 6.6, CREAM, TIMBER);
        b.ball(then(m, place(hand * (HALF_WIDTH + 0.9), 6.7, 0)), 0.18, 0xd9a02c, SKIN.brass);
      }
      for (let k = 0; k <= 18; k++) {
        const t = (k / 18) * 2 - 1;
        lights.push({ at: new Vector3(t * (HALF_WIDTH + 0.9), 5.3 + 1.2 * t * t, 0).applyMatrix4(m), size: 0.11, colour: [WARM, RUBY, WARM, 0x3f9dff][k % 4]!, turn: -1 });
      }
    }
  }

  /** The roundabout: the road goes right through it, under a roof that turns, and the horses leap over. */
  private roundabout(b: Batter, lights: Bulb[]): InstancedMesh {
    const { x, z } = this.middle;
    const { r, rim, top, rings, clear } = MERRY;
    const here = place(x, 0, z);
    // A floor of painted rings on both sides of the road, with a step to it.
    const rgb = [0x7a1712, 0xc9952e, 0x17406e, 0xd8cba8].map((c) => new Color(c));
    for (const hand of [-1, 1]) {
      const inner = HALF_WIDTH + 0.36;
      const g = sheet(20, 44, (u, v, out) => {
        const lat = MathUtils.lerp(inner, r, u);
        const reach = Math.sqrt(Math.max(0, r * r - lat * lat));
        return out.set(hand * lat, 0.16, (v * 2 - 1) * reach * hand);
      }).applyMatrix4(here);
      const at = g.attributes.position!;
      const coat = new Float32Array(at.count * 3);
      for (let i = 0; i < at.count; i++) rgb[Math.floor(Math.hypot(at.getX(i) - x, at.getZ(i) - z) / 1.35) % 4]!.toArray(coat, i * 3);
      b.coat(g, coat, TIMBER);
    }
    const arc = Math.acos((HALF_WIDTH + 0.5) / r);
    for (const turn of [0, Math.PI]) b.add(new CylinderGeometry(r + 0.05, r + 0.05, 0.3, 30, 1, true, Math.PI / 2 - arc + turn, arc * 2).translate(0, 0.05, 0), 0xc9952e, TIMBER, here);
    // Twisted posts all round, but none where one drives.
    for (let k = 0; k < 14; k++) {
      const a = ((k + 0.5) / 14) * Math.PI * 2;
      const [px, pz] = [Math.sin(a) * (r - 0.15), Math.cos(a) * (r - 0.15)];
      if (Math.abs(px) < clear + 0.3) continue;
      const post = then(here, place(px, 0.1, pz));
      b.rod(post, 0.17, rim - 0.1, 0xd8cba8, TIMBER);
      b.add(new TubeGeometry(new CatmullRomCurve3(Array.from({ length: 41 }, (_, i) => new Vector3(Math.cos(i * 0.9) * 0.18, (i / 40) * (rim - 0.2), Math.sin(i * 0.9) * 0.18))), 90, 0.05, 5), 0xc9952e, SKIN.brass, post);
      for (let y = 0.8; y < rim; y += 0.55) lights.push({ at: new Vector3(x + Math.sin(a) * (r + 0.1), y, z + Math.cos(a) * (r + 0.1)), size: 0.07, colour: WARM, turn: Math.round(y / 0.55) % 4 });
    }
    b.add(new TorusGeometry(r, 0.16, 8, 72).rotateX(Math.PI / 2).translate(0, rim - 0.05, 0), 0xc9952e, SKIN.brass, here);

    // What turns: the roof with its skirt, the drum with mirrors, and the poles.
    const roof: BufferGeometry[] = [];
    const n = 28;
    for (let k = 0; k < n; k++) {
      const [from, wide] = [(k / n) * Math.PI * 2, (Math.PI * 2) / n];
      const colour = k % 2 === 0 ? 0xb3160f : 0xf0e6cc;
      roof.push(paint(new CylinderGeometry(1.2, r + 0.7, top - rim - 0.9, 2, 3, true, from, wide).translate(0, (top + rim + 0.9) / 2, 0), colour));
      roof.push(paint(new CylinderGeometry(r + 0.7, r + 0.72, 1, 2, 1, true, from, wide).translate(0, rim + 0.42, 0), k % 2 === 0 ? 0xf0e6cc : 0x17406e));
      roof.push(paint(new CircleGeometry(0.72, 12, Math.PI, Math.PI).translate(0, rim - 0.05, r + 0.71).rotateY(from + wide / 2), 0xd9a02c));
    }
    for (let k = 0; k < 16; k++) roof.push(paint(new CylinderGeometry(2.3, 1.7, 2, 1, 1, true, (k / 16) * Math.PI * 2, Math.PI / 8).translate(0, rim - 0.7, 0), k % 2 ? 0x17406e : 0xb3160f), paint(new BoxGeometry(0.1, 0.14, r - 2).translate(0, rim + 0.25, (r + 2) / 2).rotateY((k / 16) * Math.PI * 2), 0xd9a02c));
    roof.push(paint(new SphereGeometry(1.72, 20, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(1, 0.4, 1).translate(0, rim - 1.7, 0), 0xd9a02c), paint(new LatheGeometry(([[1.25, 0], [1.3, 0.8], [0.7, 1.2], [0.3, 1.9], [0.45, 2.2], [0.02, 2.9]] as const).map(([w, h]) => new Vector2(w, h)), 20).translate(0, top - 0.1, 0), 0xd9a02c));
    const spots: [number, number][] = [];
    for (const [ring, many] of rings) for (let k = 0; k < many; k++) spots.push([ring, ((k + (ring > 10 ? 0.5 : 0)) / many) * Math.PI * 2]);
    for (const [ring, a] of spots) roof.push(paint(new CylinderGeometry(0.045, 0.045, 2.6, 7).translate(ring, rim - 1.1, 0).rotateY(a), 0xd9a02c));
    const mesh = new Mesh(fuse(roof), lit(0.42, 0.5));
    mesh.geometry.computeVertexNormals();
    mesh.name = 'Roundabout';
    const shine: Bulb[] = [];
    for (let k = 0; k < 112; k++) shine.push({ at: new Vector3(Math.sin(k * 0.0561) * (r + 0.78), rim + 0.9, Math.cos(k * 0.0561) * (r + 0.78)), size: 0.1, colour: k % 2 ? WARM : RUBY, turn: k % 4 });
    for (let k = 0; k < 16; k++) for (let i = 0; i < 9; i++) shine.push({ at: new Vector3(Math.sin(k * 0.3927) * (3 + i * 1.2), rim + 0.14, Math.cos(k * 0.3927) * (3 + i * 1.2)), size: 0.075, colour: WARM, turn: (9 - i) % 4 });
    for (let k = 0; k < 14; k++) for (let i = 1; i < 8; i++) {
      const t = i / 8;
      const far = MathUtils.lerp(r + 0.75, 1.3, t);
      shine.push({ at: new Vector3(Math.sin(k * 0.4488) * far, MathUtils.lerp(rim + 0.95, top, t) + 0.06, Math.cos(k * 0.4488) * far), size: 0.09, colour: AMBER, turn: i % 4 });
    }
    this.merry.add(mesh, this.bulbs(shine));
    this.merry.position.set(x, 0, z);
    this.merry.name = 'Merry';
    const horses = new InstancedMesh(horse(), lit(0.34, 0.25), spots.length);
    spots.forEach(([ring, a], i) => {
      this.riders.push([ring, a]);
      horses.setColorAt(i, new Color([0xf6efe0, 0xd9b489, 0xb9c6d8, 0xf0d2c6, 0x8d5f3d][i % 5]!));
    });
    horses.name = 'Horses';
    horses.frustumCulled = false;
    return horses;
  }

  private swing(b: Batter): void {
    const foot = place(SWING.x, 0, SWING.z);
    b.add(new CylinderGeometry(4.4, 4.8, 0.5, 28).translate(0, 0.25, 0), 0x7c5a36, TIMBER, foot);
    b.add(new LatheGeometry(([[1.5, 0.4], [1.2, 1.6], [0.8, 2], [0.7, 7.4], [1.1, 8], [1.7, SWING.high]] as const).map(([r, y]) => new Vector2(r, y)), 24), 0xc7a04a, [0.3, 0.6, 0], foot);
    for (let k = 0; k < 10; k++) b.lamp(then(foot, place(Math.cos(k * 0.628) * 0.86, 2.4 + (k % 5), Math.sin(k * 0.628) * 0.86)), 0.13);
    // The roof turns, and the chairs fly out.
    const roof: BufferGeometry[] = [];
    for (let k = 0; k < 24; k++) {
      const colour = k % 2 === 0 ? 0xb3241c : 0xf0e8d4;
      const piece = (top: number, low: number, h: number): BufferGeometry => new CylinderGeometry(top, low, h, 1, 1, true, (k / 24) * Math.PI * 2, Math.PI / 12);
      roof.push(paint(piece(0.3, 4.7, 1.9).translate(0, SWING.high + 1.5, 0), colour), paint(piece(4.7, 4.5, 0.75).translate(0, SWING.high + 0.2, 0), k % 2 === 0 ? 0xf0e8d4 : 0x1d3f66));
    }
    roof.push(paint(new SphereGeometry(0.42, 14, 10).translate(0, SWING.high + 2.7, 0), 0xd9a83a), paint(new CylinderGeometry(4.5, 4.5, 0.1, 24).translate(0, SWING.high - 0.1, 0), 0x9a7442));
    for (let k = 0; k < SWING.seats; k++) {
      const a = (k / SWING.seats) * Math.PI * 2;
      const [lean, long] = [0.72, 4.6];
      const hang = (g: BufferGeometry, colour: number): BufferGeometry => paint(g.rotateZ(lean).translate(4.2, SWING.high - 0.1, 0).rotateY(a), colour);
      const cloth = [0x2f6a9f, 0xc9372c, 0xd9a83a, 0x3f7a4a][k % 4]!;
      for (const z of [-0.28, 0.28]) roof.push(hang(new CylinderGeometry(0.022, 0.022, long, 4).translate(0, -long / 2, z), 0x9aa0a6));
      roof.push(
        hang(new BoxGeometry(0.6, 0.09, 0.62).translate(0, -long, 0), 0x7c2418), hang(new BoxGeometry(0.08, 0.6, 0.62).translate(-0.28, -long + 0.3, 0), 0x7c2418),
        hang(new CylinderGeometry(0.17, 0.21, 0.6, 8).translate(-0.04, -long + 0.36, 0), cloth), hang(new SphereGeometry(0.17, 10, 8).translate(-0.02, -long + 0.84, 0), 0xd49a74), hang(new SphereGeometry(0.18, 10, 6).scale(1, 0.75, 1).translate(-0.06, -long + 0.91, 0), [0x2a1a10, 0xb5823a, 0x5a3218][k % 3]!),
        hang(new BoxGeometry(0.62, 0.14, 0.32).translate(0.4, -long + 0.12, 0), 0x2b3548),
      );
    }
    const mesh = new Mesh(fuse(roof), lit(0.42, 0.55));
    mesh.geometry.computeVertexNormals();
    mesh.name = 'SwingRide';
    const shine: Bulb[] = [];
    for (let k = 0; k < 48; k++) for (const [far, y] of [[4.75, 0.58], [4.58, -0.18]] as const) shine.push({ at: new Vector3(Math.sin(k * 0.1309) * far, SWING.high + y, Math.cos(k * 0.1309) * far), size: 0.085, colour: k % 2 ? WARM : 0x3f9dff, turn: k % 4 });
    for (let k = 0; k < 12; k++) for (let i = 1; i < 6; i++) shine.push({ at: new Vector3(Math.sin(k * 0.5236) * (4.7 - i * 0.74), SWING.high + 0.62 + i * 0.32, Math.cos(k * 0.5236) * (4.7 - i * 0.74)), size: 0.08, colour: AMBER, turn: i % 4 });
    this.turning.add(mesh, this.bulbs(shine));
    this.turning.position.set(SWING.x, 0, SWING.z);
    this.turning.name = 'Swing';
  }

  private basin(b: Batter, grain: DataTexture): Mesh {
    const { x, z, r } = DUCKS;
    const here = place(x, 0, z);
    for (let k = 0; k < 40; k++) b.add(new CylinderGeometry(r + 0.4, r + 0.4, 0.9, 2, 1, true, (k / 40) * Math.PI * 2, Math.PI / 20).translate(0, 0.45, 0), k % 2 === 0 ? 0x1f7fa8 : 0xf0ead9, PLASTIC, here);
    b.add(new TorusGeometry(r + 0.3, 0.22, 8, 60).rotateX(Math.PI / 2).translate(0, 0.92, 0), 0xf0ead9, PLASTIC, here);
    const water = new Mesh(new CircleGeometry(1, 48).rotateX(-Math.PI / 2).scale(r + 0.1, 1, r + 0.1).translate(x, 0.72, z), createWater(grain, this.time, 'canal'));
    water.name = 'DuckPond';
    return water;
  }

  /** A gantry over the road; what hangs from it swings and goes to and fro. */
  private crane(b: Batter, track: KartTrack): Group {
    const spot = KartTrack.createSpot();
    track.sample(track.nearest(CLAW.x, CLAW.z), spot);
    const m = place(spot.x, spot.y, spot.z, Math.atan2(spot.tx, spot.tz));
    for (const x of [-1, 1]) {
      for (const z of [-0.8, 0.8]) b.add(new BoxGeometry(0.4, 11.4, 0.4).translate(x * (HALF_WIDTH + 1.3), 5.7, z), 0x7a2f8c, PLASTIC, m);
      for (let y = 1.5; y < 11; y += 1.9) b.add(new BoxGeometry(0.16, 0.16, 1.9).rotateX(y % 3.8 < 1.9 ? 0.8 : -0.8).translate(x * (HALF_WIDTH + 1.3), y, 0), 0xf2c21c, PLASTIC, m);
    }
    for (const z of [-0.8, 0.8]) b.add(new BoxGeometry(HALF_WIDTH * 2 + 3.4, 0.5, 0.36).translate(0, 11.4, z), 0x7a2f8c, PLASTIC, m);
    b.add(new BoxGeometry(HALF_WIDTH * 2 + 3.6, 1.7, 0.2).translate(0, 12.5, 0.8), 0xf2c21c, PLASTIC, m);
    for (const z of [0.95, -1.1]) for (let k = 0; k < 14; k++) for (const y of [11.8, 13.2]) b.lamp(then(m, place(-5.8 + k * 0.89, y, z)), 0.13);
    // The claw holds the smallest of the ducks, high enough for everybody.
    const steel: BufferGeometry[] = [paint(new CylinderGeometry(0.05, 0.05, 4.2, 6).translate(0, 8.9, 0), 0x3a3e44), paint(new BoxGeometry(1.1, 0.5, 1.9).translate(0, 11, 0), 0x3a3e44), paint(new CylinderGeometry(0.5, 0.7, 0.7, 18).translate(0, 6.9, 0), 0xc9ced4), paint(new SphereGeometry(0.5, 16, 10).translate(0, 7.25, 0), 0xc9372c)];
    for (let k = 0; k < 4; k++) {
      const arm = new CatmullRomCurve3([[0.4, 6.8], [1.35, 6.2], [1.5, 5.2], [0.75, 4.35]].map(([x, y]) => new Vector3(x!, y!, 0)));
      steel.push(paint(new TubeGeometry(arm, 14, 0.12, 7).rotateY((k / 4) * Math.PI * 2 + 0.4), 0xc9ced4), paint(new ConeGeometry(0.15, 0.45, 8).rotateZ(2.4).translate(0.62, 4.24, 0).rotateY((k / 4) * Math.PI * 2 + 0.4), 0x8f959c));
    }
    steel.push(duck().scale(2, 2, 2).rotateY(Math.PI).translate(0, 4.55, 0));
    const mesh = new Mesh(fuse(steel), lit(0.4, 0.25, 0.1));
    mesh.name = 'Claw';
    this.claw.add(mesh);
    this.claw.name = 'ClawRide';
    this.clawAt.copy(m);
    return this.claw;
  }

  update(): void {
    const t = this.time.value;
    const { m, at, to, y, turn } = this;
    // Round and round; where a horse comes over the road it leaps, high enough for a kart with its driver.
    const { x, z } = this.middle;
    const angle = t * 0.42;
    this.merry.rotation.y = angle;
    this.merry.updateMatrix();
    this.riders.forEach(([ring, a], i) => {
      const now = angle + a;
      const [dx, dz] = [Math.cos(now) * ring, -Math.sin(now) * ring];
      const leap = 1 - MathUtils.smoothstep(Math.abs(dx), MERRY.clear, 8);
      at.set(x + dx, 0.15 + 0.35 * (1 + Math.sin(t * 2.1 + i * 2.4)) * (1 - leap) + 3.75 * leap, z + dz);
      turn.setFromAxisAngle(y, now + Math.PI);
      this.horses.setMatrixAt(i, m.compose(at, turn, to.setScalar(1.3)));
    });
    this.horses.instanceMatrix.needsUpdate = true;
    this.spots.forEach(([x, z, size, start], i) => {
      m.makeRotationY(start + 0.35 * Math.sin(t * 0.23 + i * 2) + (i > 0 ? t * 0.06 : 0));
      at.set(DUCKS.x + x, 0.72 + size * (0.015 * Math.sin(t * 1.3 + i * 1.7) - 0.02), DUCKS.z + z);
      turn.setFromRotationMatrix(m);
      this.ducks.setMatrixAt(i, m.compose(at, turn, to.setScalar(size)));
    });
    this.ducks.instanceMatrix.needsUpdate = true;
    this.turning.rotation.y = t * 0.75;
    this.turning.updateMatrix();
    this.claw.matrixAutoUpdate = false;
    this.claw.matrix.copy(this.clawAt);
    // Round the point where the cable begins.
    const lean = 0.07 * Math.sin(t * 1.5);
    this.claw.matrix.multiply(m.makeRotationZ(lean).setPosition(2.4 * Math.sin(t * 0.4) + 11 * Math.sin(lean), 11 - 11 * Math.cos(lean), 0));
    this.claw.matrixWorldNeedsUpdate = true;
  }
}
