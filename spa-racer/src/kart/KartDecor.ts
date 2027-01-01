import { Color, Group, InstancedMesh, Matrix4, Mesh, Vector3, type BufferGeometry, type DataTexture, type Object3D } from 'three';
import { Noise, WORLD_SEED } from '../core/Noise.ts';
import { decorMaterial, groundShade, ROOM, shape, type Kind, RAIL_LONG } from './KartDecorKit.ts';
import { HALF_WIDTH, HALL, KartTrack } from './KartTrack.ts';
import { leafShadow } from './KartLeaves.ts';
import { KartShade, type Point } from './KartShade.ts';
import { POND } from './KartZones.ts';

type Stretch = readonly [from: number, to: number];

/**
 * The rules. Everything along the road is made of three layers: in front, on the barrier, something slim every 6 to 10
 * metres that makes speed felt; behind it trees, animals and carts in groups; and far away a shape against the sky. In
 * every bend stands one large thing that is recognised from afar. Nothing is left to chance: a noise with a fixed seed
 * says where a group is dense or open, and how large, how turned and which colour every piece is.
 */
interface Theme {
  readonly name: string;
  readonly at: Stretch;
  /** In front: which, how many metres apart, and metres from the middle. `every` puts the second kind in place of each n-th. */
  readonly front?: { readonly kind: Kind; readonly step: number; readonly lat?: number; readonly other?: Kind; readonly every?: number; readonly tints: readonly number[]; readonly apart?: boolean };
  /** Behind: kinds that go together, and how far from the middle of the road they begin and end. */
  readonly middle?: { readonly kinds: readonly Kind[]; readonly from: number; readonly to: number; readonly step: number; readonly tints: readonly number[] };
  readonly back?: { readonly kinds: readonly Kind[]; readonly from: number; readonly to: number; readonly step: number };
  readonly marks?: readonly Kind[];
}

const LAMPS = [0xffffff, 0xfff0da, 0xf1f4ff];
const GREENS = [0xffffff, 0xe6f0c8, 0xffe6b4, 0xd6e0b8, 0xf6d49a];
const PAINT = [0xffffff, 0xf3e2c8, 0xe4ecea];

/** What makes a piece findable in the plan. */
export interface Piece {
  readonly kind: Kind;
  readonly layer: 'front' | 'middle' | 'back' | 'mark';
  readonly theme: string;
  readonly s: number;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly turn: number;
  readonly size: number;
  readonly tint: number;
  /** On the barrier it follows the lean of the road. */
  readonly lat: number;
}

/** Squares of two metres in which something stands already. */
export class Taken {
  private readonly cells = new Set<number>();
  /** Where it is so high that one cannot look over it. */
  private readonly walls = new Set<number>();

  private static key(x: number, z: number): number {
    return (Math.floor(x / 2) + 2048) * 4096 + Math.floor(z / 2) + 2048;
  }

  add(x: number, z: number, wall = false): void {
    this.cells.add(Taken.key(x, z));
    if (wall) this.walls.add(Taken.key(x, z));
  }

  /** Can one look from one place to the other? `r` is how far before it the look may end. */
  clear(x: number, z: number, toX: number, toZ: number, r: number): boolean {
    const long = Math.hypot(toX - x, toZ - z);
    let shut = 0;
    // What stands right beside the road is slim or low.
    for (let d = HALF_WIDTH + 2; d < long - r - 1.5; d += 1.4) if (this.walls.has(Taken.key(x + ((toX - x) * d) / long, z + ((toZ - z) * d) / long))) shut++;
    return shut < 2;
  }

  /** Everything higher than a kerb that is in `things`, wherever a corner of it is. */
  scan(things: readonly Object3D[], skip: RegExp): this {
    const [v, m] = [new Vector3(), new Matrix4()];
    for (const thing of things) {
      thing.updateMatrixWorld(true);
      thing.traverse((o) => {
        if (!(o instanceof Mesh) || skip.test(o.name)) return;
        const at = (o.geometry as BufferGeometry).attributes.position;
        if (!at) return;
        // One sees past trees, posts and bulbs.
        const airy = /Pines|Trees|Bulbs|Bunting|Trestle|Rays|Lanterns|Gulls|Steam|Lace/.test(o.name);
        const many = o instanceof InstancedMesh ? o.count : 1;
        const step = o instanceof InstancedMesh ? Math.max(1, Math.floor(at.count / 24)) : 5;
        for (let i = 0; i < many; i++) {
          if (o instanceof InstancedMesh) {
            o.getMatrixAt(i, m);
            m.premultiply(o.matrixWorld);
          } else m.copy(o.matrixWorld);
          for (let k = 0; k < at.count; k += step) {
            v.fromBufferAttribute(at, k).applyMatrix4(m);
            if (v.y > 0.35 && v.y < 30) this.add(v.x, v.z, !airy && v.y > 1.8 && v.y < 9);
          }
        }
      });
    }
    return this;
  }

  free(x: number, z: number, r: number): boolean {
    for (let a = x - r; a <= x + r + 0.01; a += Math.min(2, Math.max(r, 0.5))) {
      for (let b = z - r; b <= z + r + 0.01; b += Math.min(2, Math.max(r, 0.5))) if (this.cells.has(Taken.key(a, b))) return false;
    }
    return true;
  }
}

/** Where the road goes, in squares of four metres with its height, so that nothing is put on it or right beside it. */
class Roads {
  private readonly cells = new Map<number, number[]>();
  private readonly track: KartTrack;

  constructor(track: KartTrack) {
    this.track = track;
    for (let i = 0; i < track.count; i += 3) {
      const key = Roads.key(track.px[i]!, track.pz[i]!);
      const cell = this.cells.get(key);
      if (cell) cell.push(i);
      else this.cells.set(key, [i]);
    }
  }

  private static key(x: number, z: number): number {
    return (Math.floor(x / 8) + 512) * 1024 + Math.floor(z / 8) + 512;
  }

  /** Metres to the nearest road that something `high` would reach. */
  near(x: number, z: number, reach: number, high: number): boolean {
    const { px, py, pz } = this.track;
    const n = Math.ceil(reach / 8);
    for (let a = -n; a <= n; a++) {
      for (let b = -n; b <= n; b++) {
        for (const i of this.cells.get(Roads.key(x + a * 8, z + b * 8)) ?? []) if (py[i]! > -1.5 && py[i]! < high + 1 && (px[i]! - x) ** 2 + (pz[i]! - z) ** 2 < reach * reach) return true;
      }
    }
    return false;
  }
}

/** The themes along the road, in its order. */
function themes(track: KartTrack): Theme[] {
  const { disco, shaft, climb, air, yard, crane, gate, arch, port, belfry, square, arcade, mount, fair, court, tower, clay, comic, lake, pis, portal, door } = track;
  const willows = { kinds: ['willow', 'willow', 'poplar', 'willow'], from: 9, to: 34, step: 5, tints: GREENS } as const;
  const posts = (from: number, to: number): Theme => ({ name: 'port', at: [from, to], front: { kind: 'quayPost', step: 8, tints: PAINT }, middle: { kinds: ['crates', 'floodlight', 'crates'], from: 8.5, to: 24, step: 13, tints: [0xffffff, 0xd9c7ae, 0xbfcdd0] }, marks: ['lighthouse', 'mussels'] });
  return [
    { name: 'hall', at: [22, disco[0] - 4], front: { kind: 'beacon', step: 8, tints: LAMPS } },
    { name: 'mine', at: [shaft[1] + 10, climb[0] - 6], front: { kind: 'stake', step: 8, tints: LAMPS, apart: true } },
    posts(air[1] + 6, gate - 12),
    posts(gate + 12, crane - 14),
    posts(crane + 14, arch - 10),
    { ...posts(arch + 12, yard[1] + 42), name: 'quay' },
    { name: 'wood', at: [lake[1] + 14, clay[0] - 4], front: { kind: 'birch', step: 9, lat: 5.3, tints: GREENS, apart: true }, middle: { kinds: ['round', 'bush', 'round', 'birch'], from: 9, to: 26, step: 7, tints: GREENS } },
    { name: 'clay', at: [clay[0] + 6, comic[0] - 12], front: { kind: 'pole', step: 8, tints: [0xffe08a, 0xffb0a0, 0xffffff, 0xa8c8ff] }, middle: { kinds: ['bush', 'round', 'cart', 'bush'], from: 15, to: 30, step: 13, tints: GREENS }, back: { kinds: ['row', 'village'], from: 48, to: 85, step: 34 } },
    { name: 'polder', at: [comic[1] + 10, port - 16], front: { kind: 'rail', step: 6, tints: [0xffffff, 0xe9d8c0] }, middle: willows, back: { kinds: ['village', 'row'], from: 36, to: 95, step: 30 }, marks: ['windmill'] },
    { name: 'bruges', at: [port + 16, belfry[0] - 6], front: { kind: 'bollard', step: 7, other: 'lantern', every: 5, tints: LAMPS }, middle: { kinds: ['cart', 'bush', 'cart'], from: 8.5, to: 14, step: 16, tints: PAINT } },
    { name: 'below', at: [belfry[1] + 2, track.drop[1]], middle: { kinds: ['poplar', 'round', 'poplar', 'cypress'], from: 11, to: 30, step: 9, tints: GREENS }, back: { kinds: ['village', 'row'], from: 50, to: 85, step: 50 }, marks: ['umbrella'] },
    { name: 'street', at: [track.drop[1] + 6, square[0]], front: { kind: 'bollard', step: 7, other: 'lantern', every: 4, tints: LAMPS } },
    { name: 'square', at: [square[0], pis - 42], front: { kind: 'bollard', step: 7, tints: LAMPS } },
    { name: 'avenue', at: [pis + 18, arcade[0] - 8], front: { kind: 'bollard', step: 7, other: 'lantern', every: 2, tints: LAMPS }, middle: { kinds: ['cypress', 'cart', 'cypress'], from: 8, to: 16, step: 12, tints: GREENS } },
    { name: 'hill', at: [mount[0] + 4, portal - 14], front: { kind: 'globe', step: 8, tints: LAMPS }, middle: { kinds: ['cypress', 'cypress', 'round', 'bush'], from: 8.5, to: 24, step: 7, tints: GREENS }, back: { kinds: ['village', 'row'], from: 45, to: 80, step: 48 }, marks: ['umbrella', 'tuba'] },
    { name: 'fair', at: [fair[1] - 36, fair[1]], front: { kind: 'pole', step: 8, tints: [0xffffff, 0xffe2c4, 0xd9e8ff, 0xffd3de] } },
    { name: 'tower', at: [tower[0] + 6, court[0] - 6], marks: ['praline'] },
    { name: 'home', at: [door + 12, track.length - 8], front: { kind: 'beacon', step: 8, tints: LAMPS } },
  ];
}

/** Bends that turn at least this far, radians, get a mark. */
const TURN = 0.6;

/** Follows the rules, and returns where everything goes. Pure arithmetic: the same road always gives the same plan. */
export function plan(track: KartTrack, taken: Taken): Piece[] {
  const noise = new Noise(WORLD_SEED + 211);
  const roads = new Roads(track);
  const out: Piece[] = [];
  const spot = KartTrack.createSpot();
  const before = KartTrack.createSpot();
  let n = 0;
  const pick = <T>(list: readonly T[], k: number): T => list[Math.min(list.length - 1, Math.floor(k * list.length))]!;
  /** Above the water, in the hall or in something else there is no ground to stand on. */
  const ground = (x: number, z: number, r: number): boolean => {
    const pond = ((x - POND.x) / (POND.a + r + 2)) ** 2 + ((z - POND.z) / (POND.b + r + 2)) ** 2;
    return pond > 1 && (x > HALL.x + 3 + r || z < HALL.z - 3 - r || z > -HALL.z + 3 + r);
  };
  const put = (theme: Theme, kind: Kind, layer: Piece['layer'], s: number, lat: number, size: number, turn: number, tint: number, clear: number): boolean => {
    const [r, high] = ROOM[kind];
    const x = spot.x - spot.tz * lat;
    const z = spot.z + spot.tx * lat;
    // Nothing grows through the walls of the comic book.
    for (let i = Math.round((track.comic[0] - 2) / track.spacing); i * track.spacing < track.comic[1]; i += 4) if (Math.hypot(track.px[i]! - x, track.pz[i]! - z) < 11 + r * size) return false;
    // Trees may stand round a village, as long as its middle is free.
    if (!ground(x, z, r * size) || !taken.free(x, z, layer === 'back' ? 4 : r * size) || roads.near(x, z, HALF_WIDTH + 0.9 + r * size, high * size) || roads.near(x, z, layer === 'back' ? 26 : clear + r * size, 0)) return false;
    // It has to be seen on the way there, from at least two places.
    // From a road high up one looks over everything.
    if (layer !== 'back' && spot.y < 3 && [36, 26, 17, 9].filter((d) => taken.clear(track.sample(s - d, before).x, before.z, x, z, r * size)).length < 2) return false;
    out.push({ kind, layer, theme: theme.name, s, x, y: 0, z, size, tint, lat, turn: Math.atan2(spot.tz * Math.sign(lat), -spot.tx * Math.sign(lat)) + turn });
    // Room for itself, so that the next one keeps its distance.
    for (let a = -r * size; a <= r * size; a += 1.5) for (let b = -r * size; b <= r * size; b += 1.5) taken.add(x + a, z + b, layer === 'mark');
    return true;
  };
  for (const theme of themes(track)) {
    const [from, to] = theme.at;
    // The marks go first, they need most room.
    if (theme.marks) {
      let [began, turned] = [-1, 0];
      for (let s = from; s <= to; s++) {
        track.sample(s, spot);
        if (Math.abs(spot.bend) > 0.022 && s < to) {
          if (began < 0) [began, turned] = [s, 0];
          turned += spot.bend;
        } else if (began >= 0) {
          if (Math.abs(turned) > TURN) {
            const kind = theme.marks[n++ % theme.marks.length]!;
            const [r] = ROOM[kind];
            // On the outside, where one looks when the bend begins; if that is taken, a little further round or out.
            let done = false;
            for (let out_ = HALF_WIDTH + 4 + r; out_ < 34 && !done; out_ += 3) {
              for (let on = 0.25; on < 1 && !done; on += 0.15) {
                const at = began + (s - began) * on;
                track.sample(at, spot);
                const size = Math.max(1, Math.min(1.5, (spot.y + 9) / ROOM[kind][1]));
                done = put(theme, kind, 'mark', at, -Math.sign(turned) * out_, size, 0, 0xffffff, 0);
              }
            }
            track.sample(s, spot);
          }
          began = -1;
        }
      }
    }
    const { front, middle, back } = theme;
    if (front) {
      let k = 0;
      for (let s = from; s < to; s += front.step, k++) {
        for (const side of [1, -1]) {
          // Lamps stand on one side, then on the other.
          const tall = front.other && k % front.every! === 0 && (Math.floor(k / front.every!) % 2 ? 1 : -1) === side;
          const kind = tall ? front.other! : front.kind;
          const at = s + (front.apart && side < 0 ? front.step / 2 : 0);
          if (at > to) continue;
          const lat = side * (front.lat ?? HALF_WIDTH + 0.17);
          track.sample(at, spot);
          const own = noise.hash(out.length * 7 + 3);
          const x = spot.x - spot.tz * lat;
          const z = spot.z + spot.tx * lat;
          // Another road may run right over it or beside it.
          if (front.lat && roads.near(x, z, HALF_WIDTH + 0.45, 2.5)) continue;
          out.push({ kind, layer: 'front', theme: theme.name, s: at, x, y: spot.y, z, turn: 0, size: front.lat ? 0.85 + 0.5 * own : 0.94 + 0.12 * own, tint: pick(front.tints, noise.hash(out.length * 13 + 5)), lat });
        }
      }
    }
    if (middle) {
      for (const side of [1, -1]) {
        let bare = 0;
        for (let s = from + 3; s < to; s += middle.step) {
          track.sample(s, spot);
          // Dense where the noise is high, open where it is low, but never open for long.
          const thick = noise.value2(s * 0.021 + side * 40, 3);
          if (thick < 0.36 && bare < 3) {
            bare++;
            continue;
          }
          const many = 1 + Math.round(2.4 * thick);
          // One kind leads a group, so that it reads as a row of willows or a herd and not as a mixture.
          const lead = pick(middle.kinds, noise.value2(s * 0.013 + 90, side * 7));
          let some = false;
          for (let i = 0; i < many; i++) {
            const h = (k: number): number => noise.hash(Math.round(s) * 31 + i * 101 + (side + 2) * 977 + k * 7919);
            const kind = i === 0 || h(1) < 0.6 ? lead : pick(middle.kinds, h(2));
            const [r, high] = ROOM[kind];
            // It has to come up above the road, also where that is high.
            const size = Math.min(2.1, Math.max(0.82 + 0.4 * h(3), high > 2.5 ? (spot.y + 3.5) / high : 0));
            // What does not show from the road is left out.
            if (high * size < spot.y + 0.8) continue;
            for (let tries = 0; tries < 6; tries++) {
              const lat = side * (middle.from + r * size + (middle.to - middle.from) * (h(4 + tries) * 0.6 + 0.4 * (i / many)));
              track.sample(s + (h(20 + tries) - 0.5) * middle.step, spot);
              if (put(theme, kind, 'middle', s, lat, size, (h(14) - 0.5) * (kind === 'cart' ? 0.5 : 5), pick(middle.tints, 0.5 * h(15) + 0.5 * noise.value2(s * 0.05, 60)), middle.from)) {
                some = true;
                break;
              }
            }
            track.sample(s, spot);
          }
          bare = some ? 0 : bare + 1;
        }
      }
    }
    if (back) {
      for (const side of [1, -1]) {
        for (let s = from + 8; s < to; s += back.step) {
          const h = (k: number): number => noise.hash(Math.round(s) * 53 + (side + 2) * 1009 + k * 7919);
          const kind = pick(back.kinds, h(1));
          track.sample(s, spot);
          for (let tries = 0; tries < 12; tries++) if (put(theme, kind, 'back', s, side * (back.from + (back.to - back.from) * h(30 + tries)), 0.9 + 0.4 * h(8), (h(9) - 0.5) * 0.5, 0xffffff, 30)) break;
        }
      }
    }
  }
  return out;
}

/** Places that models or passers-by need later on are not free, although nothing stands there yet. */
function reserved(track: KartTrack, taken: Taken): Taken {
  const spot = KartTrack.createSpot();
  for (const at of [track.gate, track.crane, track.arch, track.port, track.pis, track.frites]) {
    for (let s = at - 12; s <= at + 12; s += 1.5) {
      track.sample(s, spot);
      for (let lat = -18; lat <= 18; lat += 1.5) taken.add(spot.x - spot.tz * lat, spot.z + spot.tx * lat);
    }
  }
  return taken;
}

export class KartDecor {
  readonly group = new Group();
  readonly pieces: readonly Piece[];
  private readonly track: KartTrack;
  private readonly parts: { readonly at: Stretch; readonly group: Group }[] = [];

  /** `things` is everything that stands along the road already. */
  constructor(track: KartTrack, grain: DataTexture, shade: KartShade, things: readonly Object3D[]) {
    this.track = track;
    this.group.name = 'Decor';
    this.pieces = plan(track, reserved(track, new Taken().scan(things, /^(Road|Rails|Sky|Grass|KartRoad|Rays|.*Glass)$/)));
    // In the towns long shadows are worked out once, with an edge that is soft; elsewhere the sun draws them.
    for (const { kind, layer, x, z, size } of this.pieces) {
      if ((layer !== 'middle' && layer !== 'mark') || !KartShade.covers(x, z)) continue;
      const [r, high] = ROOM[kind];
      const ring = (k: number): Point[] => Array.from({ length: 8 }, (_, i) => [x + Math.cos((i / 4) * Math.PI) * r * size * k, z + Math.sin((i / 4) * Math.PI) * r * size * k]);
      const crown = kind === 'round' || kind === 'willow' || kind === 'poplar';
      if (crown) shade.cast(ring(0.14), 0, high * size * 0.4);
      shade.cast(ring(crown ? 0.75 : 0.62), crown ? high * size * 0.42 : 0, high * size * 0.9);
    }
    const material = decorMaterial(grain);
    const shadow = leafShadow();
    const dark = groundShade();
    const shapes = new Map<Kind, BufferGeometry>();
    const byTheme = new Map<string, Map<Kind, Piece[]>>();
    const range = new Map<string, [number, number]>();
    for (const piece of this.pieces) {
      let kinds = byTheme.get(piece.theme);
      if (!kinds) byTheme.set(piece.theme, (kinds = new Map()));
      const list = kinds.get(piece.kind);
      if (list) list.push(piece);
      else kinds.set(piece.kind, [piece]);
      const r = range.get(piece.theme);
      if (r) [r[0], r[1]] = [Math.min(r[0], piece.s), Math.max(r[1], piece.s)];
      else range.set(piece.theme, [piece.s, piece.s]);
    }
    const [m, turn, tint] = [new Matrix4(), new Matrix4(), new Color()];
    const size = new Vector3();
    for (const [name, kinds] of byTheme) {
      const group = new Group();
      for (const [kind, list] of kinds) {
        let g = shapes.get(kind);
        if (!g) shapes.set(kind, (g = shape(kind)));
        const mesh = new InstancedMesh(g, material, list.length);
        list.forEach((p, i) => {
          if (p.layer === 'front') {
            // On the barrier, and leaning with the road; X is turned to the road.
            track.frame(p.s, p.lat, Math.abs(p.lat) > HALF_WIDTH + 0.5 ? 0 : this.rim(p.s), m);
            m.multiply(turn.makeScale(p.size * Math.sign(p.lat), p.size, p.size));
            if (kind === 'rail') {
              // The boards run to the post before it, wherever the road bends or drops in between; the first post has none to go to.
              const last = list.slice(0, i).findLast((q) => q.lat === p.lat && p.s - q.s < 9);
              if (!last) m.makeScale(0, 0, 0);
              else {
                track.frame(last.s, last.lat, this.rim(last.s), turn);
                const [to, from] = [turn.elements, m.elements];
                for (let k = 0; k < 3; k++) {
                  from[4 + k]! *= 0.72 / p.size;
                  from[8 + k] = (from[12 + k]! - to[12 + k]!) / RAIL_LONG;
                }
              }
            }
          } else m.makeRotationY(p.turn).scale(size.setScalar(p.size)).setPosition(p.x, p.y, p.z);
          mesh.setMatrixAt(i, m);
          mesh.setColorAt(i, tint.setHex(p.tint));
        });
        mesh.name = `Decor_${kind}`;
        mesh.receiveShadow = true;
        // Only what stands close enough to the road for its shadow to fall on it, or beside it in view.
        mesh.castShadow = list[0]!.layer === 'front' || (list[0]!.layer !== 'back' && !list.some((p) => KartShade.covers(p.x, p.z)));
        mesh.customDepthMaterial = shadow;
        mesh.computeBoundingSphere();
        group.add(mesh);
      }
      const standing = [...kinds.values()].flat().filter((p) => p.layer === 'middle' || p.layer === 'mark');
      if (standing.length > 0) {
        const shade = new InstancedMesh(dark.geometry, dark.material, standing.length);
        standing.forEach((p, i) => shade.setMatrixAt(i, m.makeScale(ROOM[p.kind][0] * p.size * 1.5, 1, ROOM[p.kind][0] * p.size * 1.5).setPosition(p.x, 0.03, p.z)));
        shade.name = 'DecorShade';
        shade.computeBoundingSphere();
        group.add(shade);
      }
      group.visible = false;
      this.parts.push({ at: range.get(name)!, group });
      this.group.add(group);
    }
  }

  /** How high the barrier is. */
  private rim(s: number): number {
    return this.track.within([this.track.court[0], this.track.waffles[1]], s) ? 0.08 : 0.5;
  }

  /** Shows what belongs to the place; `back` also shows what lies behind. Nothing of it is in the other world. */
  update(s: number, hidden: boolean, zone: string, back = false): void {
    const inside = zone === 'hall' || zone === 'disco' || zone === 'mine' || zone === 'comic' || zone === 'ink' || zone === 'arcade';
    for (const { at, group } of this.parts) group.visible = !hidden && this.track.within([at[0] - (inside ? 45 : 140), at[1] + (back ? 140 : 30)], s);
  }

  /** Something goes by right now, 0..1: for the wind in the ears. */
  passing(s: number): number {
    for (const { at, group } of this.parts) if (group.visible && this.track.within(at, s)) return Math.max(0, 1 - ((s - at[0]) % 8) / 2.5);
    return 0;
  }
}
