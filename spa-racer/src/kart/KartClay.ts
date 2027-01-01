import { BoxGeometry, BufferGeometry, Color, ConeGeometry, CylinderGeometry, type DataTexture, MathUtils, Matrix4, Mesh, type Object3D, Quaternion, SphereGeometry, TorusGeometry, Vector3 } from 'three';
import { Noise, WORLD_SEED } from '../core/Noise.ts';
import { ANKLE, People, Stance } from '../track/People.ts';
import { Batter, place, sheet, type Skin, SKIN, then } from './KartBatter.ts';
import { HALF_WIDTH, HOOP, KartTrack } from './KartTrack.ts';

const CLAY: Skin = [0.95, 0, 0];
const RUBBER: Skin = [0.78, 0, 0];
const LACQUER: Skin = [0.2, 0.1, 0];
const [EARTH, LOAM, STRAW, FRAME, TYRE, WALL, CHROME, BRASS] = [0x8a5632, 0x6d4226, 0xd9b155, 0x1f5fa8, 0x1a1a1c, 0xc79a62, 0xd5d9dd, 0xd9a53c] as const;
const COATS = [0xb3241c, 0xf0c02f, 0x1f5fa8, 0xe9e2d2, 0x2f6f4a, 0xd9792b, 0x7a3a8a, 0x24272b] as const;
const TROUSERS = [0x26303f, 0x3a322a, 0x1e1f22, 0x4a4438] as const;
const FACES = [0xd9a883, 0xc58c66, 0xe6bd9c, 0x8a5a3c] as const;
/** The giant bicycle: where its front wheel stands, how large the wheels are, and how far apart. */
export const BIKE = { x: HOOP.x - 9, z: HOOP.z, up: 6.2, r: 9, tyre: 0.62, apart: 27 } as const;

/** The clay: a track of humps and leaning bends of earth between the wood and the ice, and a bicycle with a wheel to fly through. */
export class KartClay {
  readonly parts: Object3D[] = [];

  constructor(track: KartTrack, grain: DataTexture, time: { value: number }) {
    const b = new Batter();
    KartClay.banks(b, track);
    KartClay.bales(b, track);
    for (const o of b.build(grain, time)) {
      o.name = 'Clay';
      o.receiveShadow = true;
      this.parts.push(o);
    }
    const steel = new Batter();
    KartClay.bicycle(steel);
    for (const o of steel.build(grain, time)) {
      o.name = 'Bicycle';
      o.castShadow = o.receiveShadow = true;
      this.parts.push(o);
    }
    this.parts.push(...KartClay.crowd(track, grain, time, [[46, -1, 10.5, 16], [143, 1, 9.5, 12], [track.hoop - track.clay[0] + 27, 1, 11, 18], [track.hoop - track.clay[0] - 14, -1, 10.5, 14]]));
  }

  /** Earth under the road, out to the ground on both sides. */
  private static banks(b: Batter, track: KartTrack): void {
    const noise = new Noise(WORLD_SEED + 977);
    const spot = KartTrack.createSpot();
    const [from, to] = track.clay;
    const long = track.between(from, to);
    const n = Math.round(long / 46);
    const tint = [new Color(EARTH), new Color(LOAM), new Color(0x5f6b2b)] as const;
    const c = new Color();
    for (let k = 0; k < n; k++) for (const side of [-1, 1]) {
      const g = sheet(34, 4, (u, v, out) => {
        const s = from + (long * (k + u)) / n;
        track.sample(s, spot);
        const top = spot.y + spot.bank * side * (HALF_WIDTH + 0.34);
        const high = Math.max(0, top);
        const rough = v * (1 - v) * 1.4 * noise.simplex2(s * 0.21, v * 1.7 + side * 9);
        // On the inside of a tight bend there is less room for the foot of it.
        const room = HALF_WIDTH + 0.34 + v * (0.35 + high * (Math.sign(spot.bend) === side && Math.abs(spot.bend) > 0.03 ? 0.55 : 1.15)) + rough * 0.5;
        const y = top - 0.03 - (high + 0.16) * MathUtils.smoothstep(v, 0, 1) + rough * 0.3 * Math.min(1, high);
        return out.set(spot.x - spot.tz * side * room, y, spot.z + spot.tx * side * room);
      });
      const at = g.attributes.position!;
      const rgb = new Float32Array(at.count * 3);
      for (let i = 0; i < at.count; i++) {
        const w = noise.simplex2(at.getX(i) * 0.16, at.getZ(i) * 0.16);
        c.copy(tint[0]).lerp(tint[1], 0.5 + 0.5 * w);
        // Grass takes hold at the foot.
        if (at.getY(i) < 0.5) c.lerp(tint[2], MathUtils.clamp(0.35 + 0.5 * w, 0, 0.7) * (1 - at.getY(i) * 2 * 0.9));
        c.toArray(rgb, i * 3);
      }
      b.coat(g, rgb, CLAY);
    }
  }

  /** Straw on the outside of every leaning bend, in two layers. */
  private static bales(b: Batter, track: KartTrack): void {
    const spot = KartTrack.createSpot();
    const [from, to] = track.clay;
    for (let s = from + 20, k = 0; track.between(s, to) > 20; s += 1.75, k++) {
      track.sample(s, spot);
      if (Math.abs(spot.bank) < 0.34 || Math.abs(spot.bend) < 0.03) continue;
      const side = Math.sign(spot.bank);
      const lat = side * (HALF_WIDTH + 1.15);
      const turn = Math.atan2(spot.tx, spot.tz);
      const y = spot.y + spot.bank * side * (HALF_WIDTH + 0.34);
      for (const layer of k % 2 ? [0] : [0, 1]) {
        const m = place(spot.x - spot.tz * lat, y + 0.3 + layer * 0.66, spot.z + spot.tx * lat, turn + 0.09 * Math.sin(k * 7.1 + layer));
        b.add(new BoxGeometry(0.85, 0.68, 1.68), STRAW, CLAY, m);
        for (const z of [-0.45, 0.45]) b.add(new BoxGeometry(0.87, 0.7, 0.05), 0xb3241c, SKIN.cloth, then(m, place(0, 0, z)));
      }
    }
  }

  private static bicycle(b: Batter): void {
    const { x, z, up, r, tyre, apart } = BIKE;
    const back = z + apart;
    /** A tube from one point to another, each (x beside the frame, height, z). */
    const tube = (from: readonly [number, number, number], to: readonly [number, number, number], thick: number, colour: number, skin: Skin, end = thick): void => {
      const [p, q] = [new Vector3(x + from[0], from[1], from[2]), new Vector3(x + to[0], to[1], to[2])];
      const way = q.clone().sub(p);
      const m = new Matrix4().compose(p.clone().add(q).multiplyScalar(0.5), new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), way.clone().normalize()), new Vector3(1, 1, 1));
      b.add(new CylinderGeometry(end, thick, way.length(), 16), colour, skin, m);
    };
    const joint = (at: readonly [number, number, number], size: number, colour: number, skin: Skin): void => b.add(new SphereGeometry(size, 16, 12), colour, skin, place(x + at[0], at[1], at[2]));
    const wheel = (at: number, spokes: boolean): void => {
      const m = place(x, up, at, Math.PI / 2);
      b.add(new TorusGeometry(r, tyre, 14, 96), TYRE, RUBBER, m);
      for (const s of [-1, 1]) b.add(new TorusGeometry(r - 0.16, 0.12, 8, 96).translate(0, 0, s * 0.53), WALL, RUBBER, m);
      b.add(new TorusGeometry(r - tyre, 0.34, 10, 96), CHROME, SKIN.steel, m);
      // Studs all round: it was made for the mud.
      for (let k = 0; k < 72; k++) {
        const a = (k / 72) * Math.PI * 2;
        if (Math.sin(a) * r + up < 0.3) continue;
        b.add(new BoxGeometry(0.3, 0.42, k % 2 ? 0.95 : 0.55), 0x242427, RUBBER, then(m, new Matrix4().makeRotationZ(a), place(r + tyre - 0.02, 0, 0)));
      }
      if (!spokes) return;
      for (let k = 0; k < 28; k++) {
        const a = (k / 28) * Math.PI * 2;
        const side = k % 2 ? 0.55 : -0.55;
        tube([side, up + Math.sin(a + 0.5) * 0.7, at + Math.cos(a + 0.5) * 0.7], [0, up + Math.sin(a) * (r - tyre), at + Math.cos(a) * (r - tyre)], 0.05, CHROME, SKIN.steel);
      }
      b.add(new CylinderGeometry(0.75, 0.75, 1.5, 20).rotateZ(Math.PI / 2), CHROME, SKIN.steel, place(x, up, at));
    };
    // The front wheel has lost its hub, and that is the way through.
    wheel(z, false);
    wheel(back, true);
    const rim = (deg: number, far: number): [number, number] => [up + Math.sin(MathUtils.degToRad(deg)) * far, z + Math.cos(MathUtils.degToRad(deg)) * far];
    const head: [number, number, number] = [0, up + 15.2, z + 7.2];
    const low: [number, number, number] = [0, up + 13, z + 7.9];
    const crank: [number, number, number] = [0, up - 1.2, z + 16.6];
    const seat: [number, number, number] = [0, up + 13, z + 20.6];
    for (const s of [-1, 1]) {
      const [y0, z0] = rim(42, r + 0.1);
      tube([s * 1.05, y0, z0], [s * 0.85, low[1] - 1.4, low[2] - 0.2], 0.3, FRAME, LACQUER, 0.42);
      tube([s * 0.85, low[1] - 1.4, low[2] - 0.2], [0, low[1] - 0.3, low[2]], 0.42, FRAME, LACQUER);
      joint([s * 0.85, low[1] - 1.4, low[2] - 0.2], 0.44, FRAME, LACQUER);
      joint([s * 1.05, y0, z0], 0.5, CHROME, SKIN.steel);
      tube([s * 0.55, crank[1], crank[2]], [s * 1.05, up, back], 0.3, FRAME, LACQUER);
      tube([s * 0.35, seat[1] - 0.6, seat[2] - 0.1], [s * 1.05, up, back], 0.26, FRAME, LACQUER);
      joint([s * 1.1, up, back], 0.45, CHROME, SKIN.steel);
      // Bars that curl down, with tape on them.
      tube([0, head[1] + 1.5, head[2] - 2], [s * 2.9, head[1] + 1.5, head[2] - 2], 0.24, CHROME, SKIN.steel);
      b.add(new TorusGeometry(1.35, 0.3, 10, 24, Math.PI).rotateZ(-Math.PI / 2).rotateY(Math.PI / 2), 0xb3241c, SKIN.cloth, place(x + s * 2.9, head[1] + 0.15, head[2] - 2));
      // Pedals.
      tube([s * 0.7, crank[1], crank[2]], [s * 1.1, crank[1] - s * 2.6, crank[2] + s * 1.2], 0.2, CHROME, SKIN.steel);
      b.add(new BoxGeometry(1.4, 0.3, 1.2), TYRE, RUBBER, place(x + s * 1.9, crank[1] - s * 2.6, crank[2] + s * 1.2));
    }
    tube(low, head, 0.58, FRAME, LACQUER);
    tube(head, [0, head[1] + 1.5, head[2] - 2], 0.34, CHROME, SKIN.steel);
    for (const at of [low, head]) b.add(new CylinderGeometry(0.72, 0.72, 0.4, 18), CHROME, SKIN.steel, place(x, at[1], at[2]));
    tube([0, head[1] - 0.5, head[2] + 0.2], seat, 0.46, FRAME, LACQUER);
    tube([0, low[1] + 0.3, low[2]], crank, 0.56, FRAME, LACQUER);
    tube(crank, [0, seat[1] + 0.9, seat[2] + 0.28], 0.46, FRAME, LACQUER);
    // Bands of cream round the tubes.
    tube([0, 0.62 * low[1] + 0.38 * crank[1], 0.62 * low[2] + 0.38 * crank[2]], [0, 0.42 * low[1] + 0.58 * crank[1], 0.42 * low[2] + 0.58 * crank[2]], 0.6, 0xf3ead8, LACQUER);
    joint(crank, 0.8, FRAME, LACQUER);
    joint(seat, 0.52, FRAME, LACQUER);
    tube([0, seat[1] + 0.9, seat[2] + 0.28], [0, seat[1] + 2.6, seat[2] + 0.8], 0.3, CHROME, SKIN.steel);
    // A leather saddle with brass rivets.
    b.add(new SphereGeometry(1, 20, 12).scale(1.25, 0.42, 1.5), 0x7a4420, [0.45, 0, 0], place(x, seat[1] + 2.9, seat[2] + 1.5));
    b.add(new ConeGeometry(0.62, 3, 16).rotateX(-Math.PI / 2).scale(1, 0.62, 1), 0x7a4420, [0.45, 0, 0], place(x, seat[1] + 2.95, seat[2] - 0.6));
    // The chain over its rings.
    const ring = place(x + 0.95, crank[1], crank[2], Math.PI / 2);
    b.add(new TorusGeometry(1.75, 0.14, 8, 40), CHROME, SKIN.steel, ring);
    for (let k = 0; k < 5; k++) b.add(new BoxGeometry(0.3, 1.7, 0.16).translate(0, 0.85, 0), CHROME, SKIN.steel, then(ring, new Matrix4().makeRotationZ((k / 5) * Math.PI * 2)));
    for (const s of [-1, 1]) tube([0.95, crank[1] + s * 1.75, crank[2]], [0.95, up + s * 0.8, back], 0.11, 0x3a3a3e, SKIN.iron);
    // Its bell, and a bottle for the road.
    b.add(new SphereGeometry(0.85, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), BRASS, SKIN.brass, place(x + 1.3, head[1] + 1.8, head[2] - 2));
    const flask = new Matrix4().compose(new Vector3(x, 0.52 * crank[1] + 0.48 * seat[1], 0.52 * crank[2] + 0.48 * seat[2] - 1.15), new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), new Vector3(0, seat[1] - crank[1], seat[2] - crank[2]).normalize()), new Vector3(1, 1, 1));
    b.add(new CylinderGeometry(0.66, 0.66, 3, 18), 0xf0c02f, [0.4, 0, 0], flask);
    b.add(new CylinderGeometry(0.3, 0.6, 0.6, 18).translate(0, 1.8, 0), 0x24272b, [0.4, 0, 0], flask);
    // It has sunk into the clay.
    for (const at of [z + 7.4, z - 7.4, back]) b.add(new SphereGeometry(1, 20, 10).scale(2.2, 0.9, at === back ? 7.6 : 2.4), EARTH, CLAY, place(x, 0, at));
  }

  /** Everybody has come to look, with flags and bells. */
  static crowd(track: KartTrack, grain: DataTexture, time: { value: number }, places: readonly (readonly [number, number, number, number])[]): Object3D[] {
    const noise = new Noise(WORLD_SEED + 1213);
    let d = 0;
    const dice = (): number => noise.hash(d++);
    const pick = (list: readonly number[]): number => list[Math.floor(dice() * list.length)]!;
    const spot = KartTrack.createSpot();
    const b = new Batter();
    const parts: Object3D[] = [];
    const stance = new Stance();
    // Way along the track from the beginning of the clay, side, metres from the middle, and how many.
    for (const [far, side, lat, many] of places) {
      const folk = new People('cap', many);
      folk.begin();
      for (let k = 0; k < many; k++) {
        track.sample(track.clay[0] + far + (k - many / 2) * 1.15 + dice() * 0.5, spot);
        const out = side * (lat + (k % 2) * 1.3 + dice() * 0.4);
        const m = place(spot.x - spot.tz * out, -0.06, spot.z + spot.tx * out, Math.atan2(spot.tz * side, -spot.tx * side) + (dice() - 0.5) * 0.5);
        const cheer = dice();
        stance.hip = 0.965;
        stance.look = (dice() - 0.5) * 0.9;
        stance.ankles[0].set(0.13, ANKLE, 0.03);
        stance.ankles[1].set(-0.13, ANKLE, -0.03);
        stance.hands[0].set(cheer < 0.6 ? 0.34 : 0.14, cheer < 0.6 ? 1.95 : 1.15, cheer < 0.6 ? 0.16 : 0.3);
        stance.hands[1].set(cheer < 0.3 ? -0.34 : -0.16, cheer < 0.3 ? 1.9 : 1.12, cheer < 0.3 ? 0.16 : 0.28);
        // A coat down to the knees, and a scarf in another colour.
        const coat = new Color(pick(COATS));
        b.add(sheet(14, 5, (u, v, out) => {
          const a = u * Math.PI * 2;
          const fold = 1 + 0.06 * v * Math.sin(a * 6 + k);
          return out.set(Math.sin(a) * (0.215 - 0.05 * Math.sin(v * 2.6) + 0.13 * v * v) * fold, 1.44 - 0.86 * v, Math.cos(a) * (0.15 - 0.02 * Math.sin(v * 2.6) + 0.14 * v * v) * fold);
        }), coat.getHex(), SKIN.cloth, m);
        b.add(new TorusGeometry(0.105, 0.045, 6, 14).rotateX(Math.PI / 2), pick(COATS), SKIN.cloth, then(m, place(0, 1.5, 0.01)));
        folk.add(m, stance, { suit: new Color(pick(TROUSERS)), sleeves: coat, helmet: new Color(pick(COATS)), skin: new Color(pick(FACES)), brand: -1 });
        if (cheer >= 0.3 && cheer < 0.6) {
          // Black, yellow and red on a stick.
          const hand = then(m, place(0.34, 1.95, 0.18));
          b.rod(then(hand, place(0, -0.25, 0)), 0.014, 1.15, 0x6b4a2a, SKIN.wood);
          for (const [i, colour] of [0x17171a, 0xf0c02f, 0xb3241c].entries()) b.add(new BoxGeometry(0.24, 0.5, 0.012), colour, SKIN.cloth, then(hand, place(0.14 + i * 0.24, 0.62 + 0.03 * i, 0.02 * i)));
        }
      }
      folk.end();
      folk.mesh.name = 'ClayCrowd';
      folk.mesh.castShadow = false;
      folk.mesh.computeBoundingSphere();
      folk.mesh.frustumCulled = true;
      parts.push(folk.mesh);
    }
    for (const o of b.build(grain, time)) {
      o.name = 'ClayFlags';
      if (o instanceof Mesh && o.geometry instanceof BufferGeometry && (o.geometry.attributes.position?.count ?? 0) > 0) parts.push(o);
    }
    return parts;
  }
}
