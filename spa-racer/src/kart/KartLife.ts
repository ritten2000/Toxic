import type { DataTexture, MeshBasicMaterial , Mesh, MeshStandardMaterial} from 'three';
import {
  BoxGeometry, BufferAttribute, BufferGeometry, Color, CylinderGeometry, DoubleSide, DynamicDrawUsage, IcosahedronGeometry, InstancedBufferAttribute, InstancedMesh, Matrix4, type Object3D,
  ShaderMaterial, SphereGeometry, TorusGeometry, Vector3,
} from 'three';
import { Noise, WORLD_SEED } from '../core/Noise.ts';
import { ANKLE, People, Stance } from '../track/People.ts';
import { gentleman } from './KartArcade.ts';
import { Batter, CRUST, place, type Skin, sheet, SKIN, then } from './KartBatter.ts';
import { bowler } from './KartFolly.ts';
import { ARCADE, FLIP, KartTrack, SPROUTS } from './KartTrack.ts';

const GILT: Skin = [0.34, 0.55, 0];
const LEAF: Skin = [0.8, 0, 0];
const [GOLD, IRON, OAK, LINEN] = [0xd9a53c, 0x1d2321, 0x6a3a18, 0xefe8da] as const;
const COATS = [0x2a2d35, 0x5b2b2a, 0x27405a, 0x6b5a3a, 0x3d4a35, 0x8a7a5e, 0x40304a, 0x9c8f7a] as const;
const FACES = [0xd9a883, 0xc58c66, 0x8a5a3c, 0xe6bd9c] as const;
const PETALS = [0xc22f3a, 0xe8b64a, 0xe9dfe6, 0xb0508c, 0xd9702f] as const;

/** Who lives in this Brussels: people that shop as if nothing turned over above their heads, gentlemen that rain, and pigeons. */
export class KartLife {
  readonly parts: Object3D[] = [];
  /** What only shows from inside the gallery, or close to its doors. */
  private readonly indoors: readonly Object3D[];
  private readonly rain: InstancedMesh;
  private readonly air: readonly { readonly at: Vector3; readonly turn: number; readonly size: number }[];
  private readonly wavers = new People('cap', 9);
  private readonly wave: readonly { readonly m: Matrix4; readonly suit: Color; readonly skin: Color; readonly beat: number }[];
  private readonly stance = new Stance();
  private readonly time: { value: number };
  private readonly m = new Matrix4();
  private readonly size = new Vector3();

  constructor(track: KartTrack, grain: DataTexture, time: { value: number }) {
    this.time = time;
    const noise = new Noise(WORLD_SEED + 2503);
    let d = 0;
    const dice = (): number => noise.hash(d++);
    const pick = (list: readonly number[]): number => list[Math.floor(dice() * list.length)]!;
    const { z, half, from, to } = ARCADE;
    const [x0, x1] = ARCADE.drum;
    const b = new Batter();
    /** A place on the pavement of the gallery; +Z looks at the road, `in_` is metres from the wall. */
    const pavement = (x: number, side: number, in_: number): Matrix4 => place(x, 0, z + side * (half - in_), side > 0 ? Math.PI : 0);
    const crowd = new People('cap', 46);
    const town = new People('cap', 60);
    const outdoors = new Batter();
    let [folk, hats] = [crowd, b];
    const waving: { m: Matrix4; suit: Color; skin: Color; beat: number }[] = [];
    crowd.begin();
    const someone = (m: Matrix4, heading: number, arms: number): void => {
      const { stance } = this;
      stance.heading = heading;
      stance.lean = 0.01;
      stance.look = (dice() - 0.5) * 0.7;
      stance.hip = 0.965;
      stance.ankles[0].set(0.12, ANKLE, 0.05 * dice());
      stance.ankles[1].set(-0.12, ANKLE, -0.05 * dice());
      stance.hands[0].set(0.27, 0.85, 0.1);
      stance.hands[1].set(-0.27, 0.85, 0.1);
      if (arms === 1) stance.hands[0].set(0.16, 1.18, 0.3);
      if (arms === 2) {
        stance.hands[0].set(0.1, 1.12, 0.26);
        stance.hands[1].set(-0.14, 1.12, 0.26);
      }
      const coat = pick(COATS);
      folk.add(m, stance, { suit: new Color(coat), sleeves: new Color(pick(PETALS)), helmet: new Color(0x131214), skin: new Color(pick(FACES)), brand: -1 });
      // A long coat over the legs for half of them.
      if (dice() < 0.55) hats.add(sheet(16, 4, (u, v, out) => {
        const a = 0.35 + u * (Math.PI * 2 - 0.35);
        const fold = 1 + 0.05 * v * Math.sin(a * 7);
        return out.set(Math.sin(a) * (0.19 + 0.09 * v) * fold, 1.04 - 0.55 * v, Math.cos(a) * (0.14 + 0.09 * v) * fold);
      }), coat, SKIN.cloth, then(m, place(0, 0, 0, heading)));
      // Half of them keep their hat on.
      if (dice() < 0.62) bowler(hats, then(m, place(0, 1.735, 0.012, heading)), 0.165);
    };
    const flowers = (m: Matrix4, wide: number, few: number): void => {
      const petal = pick(PETALS);
      for (let k = 0; k < few; k++) {
        const r = wide * Math.sqrt((k + 0.4) / few);
        b.add(new IcosahedronGeometry(0.09 + 0.05 * dice(), 0).translate(Math.cos(k * 2.4) * r, 0.1 * dice() + 0.12 * (1 - r / wide), Math.sin(k * 2.4) * r), k % 3 === 0 ? 0x4e5f2a : petal, LEAF, m);
      }
    };
    const signs: ((m: Matrix4) => void)[] = [
      (m) => bowler(b, then(m, place(0, -0.35, 0, Math.PI / 2)), 0.42),
      (m) => b.waffle(then(m, place(0, -0.2, 0, Math.PI / 2)), 0.62, 0.86, 0.13, { cols: 4, rows: 6, crust: CRUST.brussels, pit: 0.035 }),
      // This is a pipe.
      (m) => {
        const p = then(m, place(0, -0.2, 0, Math.PI / 2));
        b.add(new CylinderGeometry(0.17, 0.13, 0.4, 14).translate(-0.3, 0, 0), 0x5a2a12, [0.25, 0, 0], p);
        b.add(new CylinderGeometry(0.03, 0.055, 0.75, 8).rotateZ(-1.25).translate(0.13, 0, 0), 0x3a1a0c, [0.25, 0, 0], p);
      },
      // A key, a praline, a glove that points.
      (m) => {
        const p = then(m, place(0, -0.2, 0, Math.PI / 2));
        b.add(new TorusGeometry(0.17, 0.045, 7, 16).translate(-0.3, 0, 0), GOLD, GILT, p);
        b.add(new CylinderGeometry(0.04, 0.04, 0.62, 8).rotateZ(Math.PI / 2).translate(0.16, 0, 0), GOLD, GILT, p);
        for (const x of [0.32, 0.44]) b.add(new BoxGeometry(0.06, 0.2, 0.05).translate(x, -0.12, 0), GOLD, GILT, p);
      },
      (m) => {
        b.add(new CylinderGeometry(0.25, 0.33, 0.34, 20).translate(0, -0.26, 0), 0x3a1a0c, [0.22, 0, 0], m);
        b.add(new SphereGeometry(0.25, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.55, 1).translate(0, -0.09, 0), 0x3a1a0c, [0.22, 0, 0], m);
        b.add(new SphereGeometry(0.075, 8, 6).translate(0, 0.07, 0), 0xc9976a, SKIN.wood, m);
      },
    ];
    let n = 0;
    for (let x = from - 3.4; x > to + 3; x -= 2.15) for (const side of [-1, 1]) {
      if (x < x0 + 1.2 && x > x1 - 1.2) continue;
      const k = n++;
      const turned = (dice() - 0.5) * 0.5;
      const m = pavement(x, side, 1.25 + 0.7 * dice());
      const kind = k % 7;
      if (k % 5 === 2) {
        // A sign on an arm of curled iron.
        const arm = pavement(x, side, 0.1);
        b.add(new CylinderGeometry(0.03, 0.03, 1.15, 6).rotateX(Math.PI / 2).translate(0, 4.02, 0.55), IRON, SKIN.iron, arm);
        b.add(new TorusGeometry(0.22, 0.02, 5, 14, 4.6).rotateY(Math.PI / 2).translate(0, 3.75, 0.27), IRON, SKIN.iron, arm);
        signs[k % signs.length]!(then(arm, place(0, 3.72, 0.95)));
      }
      if (kind === 0 || kind === 4) {
        // Two that talk.
        someone(then(m, place(-0.42, 0, 0)), Math.PI / 2 + turned, 1);
        someone(then(m, place(0.42, 0, 0.1)), -Math.PI / 2 + turned, dice() < 0.5 ? 2 : 0);
      } else if (kind === 1) {
        if (waving.length < 9) {
          const suit = new Color(pick(COATS));
          const spot = then(m, place(0, 0, 0.35));
          waving.push({ m: spot, suit, skin: new Color(pick(FACES)), beat: dice() * 6 });
        }
      } else if (kind === 2) {
        // Someone who looks at what is for sale.
        someone(then(m, place(0, 0, -0.35)), Math.PI + turned, 0);
      } else if (kind === 3 || kind === 5) {
        // A laurel in a tub of oak.
        const tub = pavement(x, side, 0.95);
        b.add(new CylinderGeometry(0.4, 0.32, 0.6, 12).translate(0, 0.3, 0), OAK, SKIN.wood, tub);
        for (const y of [0.12, 0.5]) b.add(new TorusGeometry(0.345 + y * 0.09, 0.02, 4, 14).rotateX(Math.PI / 2).translate(0, y, 0), GOLD, GILT, tub);
        b.rod(tub, 0.04, 1.6, 0x4a3423, SKIN.wood);
        for (let c = 0; c < 26; c++) {
          const y = 1 - (2 * (c + 0.5)) / 26;
          const r = Math.sqrt(1 - y * y);
          b.add(new IcosahedronGeometry(0.17 + 0.07 * dice(), 0).translate(Math.cos(c * 2.4) * r * 0.42, 1.85 + y * 0.44, Math.sin(c * 2.4) * r * 0.42), [0x3c5a26, 0x4b6a2c, 0x2f4a20][c % 3]!, LEAF, tub);
        }
        flowers(then(tub, place(0, 0.58, 0)), 0.36, 14);
      } else {
        // A table of marble, two chairs, two cups, and one who waits.
        b.add(new CylinderGeometry(0.36, 0.36, 0.04, 18).translate(0, 0.74, 0), LINEN, [0.3, 0, 0], m);
        b.rod(m, 0.03, 0.72, IRON, SKIN.iron, 0.05);
        b.add(new CylinderGeometry(0.2, 0.22, 0.03, 12).translate(0, 0.02, 0), IRON, SKIN.iron, m);
        for (const way of [-1, 1]) {
          const chair = then(m, place(way * 0.72, 0, 0, -way * Math.PI / 2));
          b.add(new BoxGeometry(0.42, 0.05, 0.42).translate(0, 0.46, 0), OAK, SKIN.wood, chair);
          for (const [a, c] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]] as const) b.add(new CylinderGeometry(0.018, 0.018, 0.46, 5).translate(a, 0.23, c), IRON, SKIN.iron, chair);
          b.add(new TorusGeometry(0.2, 0.02, 5, 12, Math.PI).translate(0, 0.72, -0.2), IRON, SKIN.iron, chair);
          for (const a of [-0.2, 0.2]) b.add(new CylinderGeometry(0.018, 0.018, 0.26, 5).translate(a, 0.6, -0.2), IRON, SKIN.iron, chair);
          b.add(new CylinderGeometry(0.05, 0.035, 0.07, 10).translate(way * 0.16, 0.8, 0.05), 0xf6f2e8, SKIN.china, m);
        }
        b.add(new CylinderGeometry(0.035, 0.05, 0.16, 8).translate(0, 0.84, -0.1), 0x9fb8bd, SKIN.china, m);
        flowers(then(m, place(0, 0.93, -0.1)), 0.09, 5);
        someone(then(m, place(1.5, 0, -0.4)), turned, 2);
      }
    }
    crowd.end();
    crowd.mesh.castShadow = false;
    crowd.mesh.computeBoundingSphere();
    crowd.mesh.frustumCulled = true;
    this.wavers.mesh.castShadow = false;
    this.wave = waving;
    // Everybody on the pavement below the road that turns over looks up at it; a cart of flowers at each end.
    for (const [x, side] of [[from + 1.8, 1], [to - 2.4, -1]] as const) {
      const cart = place(x, 0, z + side * 6.6, side > 0 ? Math.PI : 0);
      b.add(new BoxGeometry(1.9, 0.5, 0.9).translate(0, 0.85, 0), 0x2f5f4a, [0.45, 0, 0], cart);
      for (const a of [-0.6, 0.6]) b.add(new TorusGeometry(0.42, 0.04, 6, 20).translate(a, 0.42, 0.5), 0x6a3a18, SKIN.wood, cart);
      for (let c = 0; c < 6; c++) flowers(then(cart, place(-0.75 + (c % 3) * 0.75, 1.15, c < 3 ? -0.2 : 0.22)), 0.27, 13);
      for (const a of [-0.85, 0.85]) b.add(new CylinderGeometry(0.025, 0.025, 1.4, 5).translate(a, 1.75, 0), OAK, SKIN.wood, cart);
      for (let c = 0; c < 6; c++) b.add(new BoxGeometry(0.36, 0.04, 1.3).rotateX(0.16).translate(-0.9 + c * 0.36, 2.45, 0), c % 2 ? LINEN : 0xa8322a, SKIN.cloth, cart);
    }
    // On the great square and on the stairs of the hill they stand in twos and threes, and watch who comes.
    [folk, hats] = [town, outdoors];
    town.begin();
    const place_ = KartTrack.createSpot();
    const groups: (readonly [number, number])[] = [];
    for (let s = track.square[0] + 6; s < track.square[1] - 6; s += 9.5) groups.push([s, (groups.length % 2 ? 1 : -1) * (6.1 + 0.5 * dice())]);
    for (let s = track.summit + 12; s < track.summit + 74; s += 9) groups.push([s, (groups.length % 2 ? 1 : -1) * 6.4]);
    for (const [s, lat] of groups) {
      const few = 2 + Math.floor(dice() * 1.7);
      for (let k = 0; k < few; k++) {
        track.sample(s + (k - 1) * 0.85, place_);
        const m = place(place_.x - place_.tz * lat, place_.y, place_.z + place_.tx * lat, Math.atan2(place_.tz * Math.sign(lat), -place_.tx * Math.sign(lat)));
        someone(m, (k - 1) * -0.5 + 0.4 * (dice() - 0.5), Math.floor(dice() * 3));
      }
    }
    town.end();
    town.mesh.castShadow = false;
    town.mesh.computeBoundingSphere();
    town.mesh.frustumCulled = true;
    const outside = outdoors.build(grain, time);
    outside.forEach((mesh, i) => (mesh.name = ['TownWaffles', 'TownCoats', 'TownGlow'][i]!));
    const things = b.build(grain, time);
    things.forEach((mesh, i) => (mesh.name = ['ArcadeWaffles', 'ArcadeThings', 'ArcadeGlow'][i]!));

    // It rains gentlemen over the hill of the arts. They take their time.
    const man = new Batter();
    gentleman(man, new Matrix4(), 0.085, false, man);
    const [, body] = man.build(grain, time) as [Mesh, Mesh<BufferGeometry, MeshStandardMaterial>, Mesh<BufferGeometry, MeshBasicMaterial>];
    const spot = KartTrack.createSpot();
    const air: { at: Vector3; turn: number; size: number }[] = [];
    for (let k = 0; k < 16; k++) {
      track.sample(track.summit + 22 + k * 5.4, spot);
      const side = k % 2 ? 1 : -1;
      const lat = side * (6.5 + 15 * dice());
      air.push({ at: new Vector3(spot.x - spot.tz * lat, spot.y + 4.6 + 8 * dice(), spot.z + spot.tx * lat), turn: Math.atan2(-spot.tx, -spot.tz) + (dice() - 0.5) * 1.3, size: 1.15 + 0.35 * dice() });
    }
    this.air = air;
    this.rain = new InstancedMesh(body.geometry, body.material, air.length);
    this.rain.instanceMatrix.setUsage(DynamicDrawUsage);
    this.rain.frustumCulled = false;
    this.rain.name = 'Gentlemen';

    this.indoors = [crowd.mesh, this.wavers.mesh, ...things];
    this.parts.push(...this.indoors, town.mesh, ...outside, this.rain, KartLife.pigeons(time, noise));
  }

  /** Pigeons: three flocks that circle, moved by the graphics chip alone. */
  private static pigeons(time: { value: number }, noise: Noise): Mesh {
    // A body like a drop, and two wings that beat round it; `aWing` is how far out a corner lies.
    const at: number[] = [];
    const wing: number[] = [];
    const tri = (...p: readonly (readonly [number, number, number])[]): void => p.forEach((q) => {
      at.push(...q);
      wing.push(Math.abs(q[0]) > 0.06 ? q[0] : 0);
    });
    for (const s of [-1, 1]) {
      tri([0, 0.05, 0.2], [s * 0.055, 0, 0], [0, -0.05, 0]);
      tri([0, 0.05, 0.2], [0, 0.07, 0], [s * 0.055, 0, 0]);
      tri([0, 0.07, 0], [0, 0.02, -0.26], [s * 0.055, 0, 0]);
      tri([s * 0.055, 0, 0], [0, 0.02, -0.26], [0, -0.05, 0]);
      tri([0, 0.02, -0.18], [s * 0.09, 0.02, -0.36], [0, 0.02, -0.34]);
      tri([s * 0.04, 0.03, 0.1], [s * 0.3, 0.03, 0.08], [s * 0.04, 0.03, -0.1]);
      tri([s * 0.3, 0.03, 0.08], [s * 0.56, 0.03, -0.14], [s * 0.04, 0.03, -0.1]);
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(at), 3));
    g.setAttribute('aWing', new BufferAttribute(new Float32Array(wing), 1));
    const flocks = [[SPROUTS.x + 32, 11, SPROUTS.z - 4, 15], [(FLIP.x + FLIP.end) / 2 + 100, 24, ARCADE.z, 22], [-268, 19, 121, 17]] as const;
    const count = 54;
    const way = new Float32Array(count * 4);
    const own = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) {
      const [x, y, z, r] = flocks[i % 3]!;
      way.set([x + 5 * (noise.hash(i) - 0.5), y + 4 * (noise.hash(i + 60) - 0.5), z + 5 * (noise.hash(i + 120) - 0.5), r * (0.8 + 0.4 * noise.hash(i + 180))], i * 4);
      own.set([(i % 3) * 2 + 0.9 * noise.hash(i + 240), 6.5 + 3 * noise.hash(i + 300), i % 2 ? 1 : 0.6 + 0.4 * noise.hash(i + 360), noise.hash(i + 420)], i * 4);
    }
    g.setAttribute('aWay', new InstancedBufferAttribute(way, 4));
    g.setAttribute('aOwn', new InstancedBufferAttribute(own, 4));
    const birds = new InstancedMesh(g, new ShaderMaterial({
      side: DoubleSide,
      uniforms: { uTime: time },
      vertexShader: /* glsl */ `
        attribute float aWing;
        attribute vec4 aWay, aOwn;
        uniform float uTime;
        varying vec3 vTone;
        void main() {
          float a = aOwn.x + uTime * 7.0 / aWay.w;
          // Now and then they hold their wings still.
          float beat = sin(uTime * aOwn.y * 2.2 + aOwn.w * 20.0) * smoothstep(-0.35, 0.1, sin(uTime * 0.7 + aOwn.w * 9.0));
          vec3 p = position * 1.5;
          p.y += abs(aWing) * beat * 0.95;
          p.x *= 1.0 - 0.18 * abs(beat);
          float bank = -0.35;
          p.xy = mat2(cos(bank), sin(bank), -sin(bank), cos(bank)) * p.xy;
          vec3 ahead = vec3(-sin(a), 0.0, cos(a));
          vec3 out_ = vec3(cos(a), 0.0, sin(a));
          vec3 at = aWay.xyz + out_ * aWay.w + vec3(0.0, 1.6 * sin(a * 2.0 + aOwn.w * 3.0), 0.0) + out_ * p.x + vec3(0.0, p.y, 0.0) + ahead * p.z;
          vTone = mix(vec3(0.2, 0.21, 0.24), vec3(0.62, 0.6, 0.58), aOwn.w) * (0.7 + 0.5 * step(0.0, p.y) + 0.25 * beat);
          gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0);
        }`,
      fragmentShader: 'varying vec3 vTone;\nvoid main() { gl_FragColor = vec4(vTone, 1.0);\n#include <colorspace_fragment>\n}',
    }), count);
    for (let i = 0; i < count; i++) birds.setMatrixAt(i, new Matrix4());
    birds.frustumCulled = false;
    birds.name = 'Pigeons';
    return birds;
  }

  update(eye: Vector3): void {
    const { m, size, stance } = this;
    const t = this.time.value;
    this.rain.visible = eye.x < -190;
    if (this.rain.visible) {
      this.air.forEach(({ at, turn, size: big }, i) => {
        m.makeRotationY(turn + 0.12 * Math.sin(t * 0.3 + i)).scale(size.setScalar(big)).setPosition(at.x, at.y + 0.5 * Math.sin(t * 0.45 + i * 1.7), at.z);
        this.rain.setMatrixAt(i, m);
      });
      this.rain.instanceMatrix.needsUpdate = true;
    }
    const near = Math.abs(eye.x - (ARCADE.from + ARCADE.to) / 2) < 100 && Math.abs(eye.z - ARCADE.z) < 24;
    for (const o of this.indoors) o.visible = near;
    if (!near) return;
    const { wavers } = this;
    wavers.begin();
    for (const { m: spot, suit, skin, beat } of this.wave) {
      const up = Math.sin(t * 5 + beat);
      stance.heading = 0.25 * Math.sin(t * 0.6 + beat);
      stance.lean = 0.04;
      stance.look = 0;
      stance.hip = 0.955 + 0.02 * Math.abs(up);
      stance.ankles[0].set(0.14, ANKLE, 0);
      stance.ankles[1].set(-0.14, ANKLE, 0.02);
      stance.hands[0].set(0.36 + 0.12 * up, 1.9, 0.12);
      stance.hands[1].set(-0.27, 0.9, 0.15);
      wavers.add(spot, stance, { suit, sleeves: TIE, helmet: HAT, skin, brand: -1 });
    }
    wavers.end();
  }
}
const HAT = new Color(0x131214);
const TIE = new Color(0xa3202c);
