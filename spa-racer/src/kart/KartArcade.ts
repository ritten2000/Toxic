import type { DataTexture , MeshBasicMaterial} from 'three';
import {
  BoxGeometry, type BufferGeometry, CylinderGeometry, ExtrudeGeometry, Group, InstancedBufferAttribute, InstancedMesh, LatheGeometry, Matrix4, Mesh, MeshStandardMaterial, type Object3D, Path, PlaneGeometry,
  Shape, SphereGeometry, SRGBColorSpace, TorusGeometry, Vector2, Vector3,
} from 'three';
import { Picture } from '../core/Picture.ts';
import { Batter, place, sheet, type Skin, SKIN, then } from './KartBatter.ts';
import { type KartBrussels, Mason } from './KartBrussels.ts';
import { bowler } from './KartFolly.ts';
import type { KartShade } from './KartShade.ts';
import { ARCADE, FLIP, type KartTrack } from './KartTrack.ts';

const MARBLE: Skin = [0.36, 0, 0];
const STONE: Skin = [0.86, 0, 0];
const GILT: Skin = [0.34, 0.55, 0];
const WOOD: Skin = [0.42, 0, 0];
const [GOLD, PALE, ROSE, WINE, PLINTH, OAK, DARK] = [0xd9a53c, 0xe6d8c2, 0xcfb2a4, 0x86584f, 0x45302e, 0x6a3a18, 0x23262a] as const;
/** One bay of the gallery along the road, and how high each of its two storeys is. */
const [BAY, HIGH] = [4.3, 5.6] as const;
const BAYS = Math.round((ARCADE.from - ARCADE.to) / BAY);
/** How far the walls of the part that turns are from its axis. */
const APOTHEM = 7.65;

/** A round window or door in a wall that is one bay wide; `half` and `spring` measure the opening. */
function pierced(k: Mason, low: number, high: number, half: number, foot: number, spring: number, deep: number, colour: number, skin: Skin): void {
  const wall = new Shape([new Vector2(-BAY / 2, low), new Vector2(BAY / 2, low), new Vector2(BAY / 2, high), new Vector2(-BAY / 2, high)]);
  const hole = new Path();
  hole.moveTo(-half, foot);
  hole.lineTo(-half, spring);
  hole.absarc(0, spring, half, Math.PI, 0, true);
  hole.lineTo(half, foot);
  hole.closePath();
  wall.holes.push(hole);
  k.b.add(new ExtrudeGeometry(wall, { depth: deep, bevelEnabled: false, curveSegments: 10 }).translate(0, 0, -deep), colour, skin);
  // A frame of pale stone round the arch, with a keystone.
  k.b.add(new TorusGeometry(half + 0.08, 0.1, 5, 16, Math.PI).translate(0, spring, 0.03), PALE, MARBLE);
  for (const x of [-half - 0.08, half + 0.08]) k.box(0.17, spring - foot, 0.13, x, (spring + foot) / 2, 0.03, PALE, MARBLE);
  k.box(0.26, 0.42, 0.24, 0, spring + half + 0.16, 0.07, GOLD, GILT);
}

/** A flat column on the seam between two bays, with leaves of gold on top. */
function pilaster(k: Mason, y: number, tall: number, colour: number): void {
  const x = -BAY / 2;
  k.box(0.6, tall, 0.2, x, y + tall / 2, 0.08, colour, MARBLE);
  for (const [low, w, h, c] of [[0, 0.78, 0.42, PLINTH], [0.42, 0.74, 0.14, PALE], [0.56, 0.68, 0.08, PALE]] as const) k.box(w, h, 0.3, x, y + low + h / 2, 0.1, c, MARBLE);
  k.box(0.7, 0.42, 0.28, x, y + tall - 0.3, 0.12, GOLD, GILT);
  for (const at of [-0.27, 0.27]) k.b.add(new TorusGeometry(0.09, 0.045, 5, 9).translate(x + at, y + tall - 0.18, 0.27), GOLD, GILT);
  k.box(0.82, 0.1, 0.36, x, y + tall - 0.05, 0.13, PALE, MARBLE);
}

function cornice(k: Mason, y: number): void {
  k.box(BAY, 0.4, 0.14, 0, y - 0.4, 0.05, 0xd8c6b0, MARBLE);
  k.box(BAY, 0.12, 0.3, 0, y - 0.15, 0.13, PALE, MARBLE);
  k.box(BAY, 0.05, 0.36, 0, y - 0.065, 0.15, GOLD, GILT);
  k.box(BAY, 0.05, 0.42, 0, y - 0.02, 0.17, PALE, MARBLE);
  for (let c = 0; c < 8; c++) k.box(0.16, 0.1, 0.2, ((c + 0.5) / 8 - 0.5) * BAY, y - 0.25, 0.14, PALE, MARBLE);
}

/** A shop behind an arch, or a narrow door under a medallion. */
function shop(door: boolean): Mason {
  const k = new Mason();
  if (door) {
    k.box(BAY, 5.2, 0.35, 0, 2.6, -0.175, ROSE, MARBLE);
    k.box(1.75, 3.2, 0.2, 0, 1.6, 0.04, OAK, WOOD);
    k.box(2.1, 0.2, 0.34, 0, 3.3, 0.1, PALE, MARBLE);
    k.glass.pane(1.1, 1.9, 0, 0.95, 0.15);
    for (const y of [0.45, 1.85]) k.box(1.2, 0.07, 0.06, 0, y, 0.17, OAK, WOOD);
    k.b.add(new TorusGeometry(0.52, 0.08, 6, 20).translate(0, 4.25, 0.04), PALE, MARBLE);
    k.b.add(new SphereGeometry(0.42, 14, 10).scale(1, 1, 0.3).translate(0, 4.25, 0.02), 0xbfae98, MARBLE);
    bowler(k.b, new Matrix4().makeScale(1, 1, 0.5).setPosition(0, 4.36, 0.16), 0.26);
  } else {
    pierced(k, 0, 5.2, 1.3, 0.01, 2.95, 0.35, ROSE, MARBLE);
    k.box(2.6, 0.72, 0.16, 0, 0.36, -0.2, OAK, WOOD);
    for (const x of [-0.65, 0.65]) k.box(1.02, 0.42, 0.05, x, 0.37, -0.1, 0x4a260e, WOOD);
    k.glass.pane(2.6, 3.55, 0, 0.7, -0.26);
    k.box(2.6, 0.16, 0.16, 0, 2.95, -0.2, OAK, WOOD);
    for (const x of [-1.24, -0.42, 0.42, 1.24]) k.box(0.09, 2.3, 0.14, x, 1.85, -0.2, OAK, WOOD);
    // The fan over the shop.
    for (let c = 1; c < 6; c++) k.box(0.06, 1.25, 0.1, 0, 0.66, 0, OAK, WOOD, new Matrix4().makeRotationZ(((c - 3) * Math.PI) / 6).setPosition(0, 2.98, -0.2));
    k.b.add(new TorusGeometry(0.45, 0.05, 4, 12, Math.PI).translate(0, 2.98, -0.18), OAK, WOOD);
  }
  pilaster(k, 0, 5.05, WINE);
  cornice(k, HIGH);
  return k;
}

/** The storey over a shop: a window with a sky, or someone of marble in a niche. */
function floor(statue: boolean): Mason {
  const k = new Mason();
  const half = statue ? 0.75 : 0.98;
  pierced(k, 0, 5.2, half, 0.95, 3.15, 0.35, 0xddcbb8, MARBLE);
  k.box(half * 2 + 0.6, 0.14, 0.34, 0, 0.9, 0.1, PALE, MARBLE);
  if (statue) {
    k.b.add(new CylinderGeometry(half, half, 2.3, 14, 1, true, Math.PI / 2, Math.PI).scale(1, 1, 0.7).translate(0, 2.05, -0.3), 0xa8937f, MARBLE);
    k.b.add(new SphereGeometry(half, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1, 0.7).translate(0, 3.15, -0.3), 0xb7a28d, MARBLE);
    k.box(0.8, 0.28, 0.6, 0, 1.08, -0.2, PALE, MARBLE);
    k.saint(0, 1.2, -0.12, 1.95, 0xeae2d4);
    for (const x of [-1, 1]) k.b.add(new CylinderGeometry(0.05, 0.07, 0.85, 7).rotateZ(x * 0.35).translate(x * 0.32, 2.25, 0), 0xeae2d4, MARBLE);
  } else {
    k.glass.pane(half * 2, 3.2, 0, 0.95, -0.26);
    for (const x of [-0.33, 0.33]) k.box(0.05, 3, 0.07, x, 2.45, -0.21, DARK, SKIN.iron);
    for (const y of [1.7, 2.45, 3.15]) k.box(half * 2, 0.05, 0.07, 0, y, -0.21, DARK, SKIN.iron);
  }
  pilaster(k, 0, 5.05, 0xdccab6);
  cornice(k, HIGH);
  return k;
}

/** The outside of one bay, that is only seen from afar. */
function backside(): Mason {
  const k = new Mason();
  const high = ARCADE.wall + 0.7;
  k.box(BAY, high, 0.4, 0, high / 2, -0.2, 0xc9b79f);
  for (const y of [HIGH, high - 0.1]) k.box(BAY, 0.3, 0.34, 0, y, 0.1, PALE);
  k.box(0.55, high, 0.22, -BAY / 2, high / 2, 0.08, 0xd8c8b2);
  for (const y of [1.1, 6.6]) {
    k.glass.pane(1.9, 3.1, 0, y, 0.02);
    k.box(2.3, 0.22, 0.24, 0, y + 3.2, 0.08, PALE);
    k.box(0.07, 3.1, 0.08, 0, y + 1.55, 0.05, DARK, SKIN.iron);
    k.box(1.9, 0.07, 0.08, 0, y + 2, 0.05, DARK, SKIN.iron);
  }
  return k;
}

function limb(b: Batter, p: readonly [number, number, number], q: readonly [number, number, number], r0: number, r1: number, colour: number, skin: Skin, m: Matrix4): void {
  const [from, to] = [new Vector3(...p), new Vector3(...q)];
  const long = from.distanceTo(to);
  const lie = new Matrix4().lookAt(to, from, new Vector3(0, 0, 1)).setPosition(from);
  b.add(new CylinderGeometry(r1, r0, long, 18).rotateX(Math.PI / 2).translate(0, 0, long / 2), colour, skin, then(m, lie));
  b.add(new SphereGeometry(r1, 14, 10).translate(q[0], q[1], q[2]), colour, skin, m);
}

/** A gentleman of 1.8 metres in a coat, looking along +Z. There is nobody between his collar and his hat. `stride` is how far each foot is from the middle; his hat goes into `crown`. */
export function gentleman(b: Batter, m: Matrix4, stride: number, umbrella: boolean, crown: Batter): void {
  const cloth: Skin = [0.72, 0, 0];
  const [coat, trouser] = [0x2a2d35, 0x33353c];
  for (const side of [-1, 1]) {
    b.add(new SphereGeometry(1, 18, 12).scale(0.062, 0.05, 0.155).translate(side * stride, 0.035, 0.045), 0x0c0c0e, [0.18, 0, 0], m);
    limb(b, [side * stride, 0.05, 0], [side * 0.095, 0.9, 0], 0.075, 0.115, trouser, cloth, m);
    // Lapels, and the pockets.
    b.add(new BoxGeometry(0.055, 0.3, 0.012).rotateZ(side * 0.33).translate(side * 0.075, 1.35, 0.178), 0x3a3e48, cloth, m);
    b.add(new BoxGeometry(0.11, 0.035, 0.015).translate(side * 0.14, 0.95, 0.156), 0x3a3e48, cloth, m);
  }
  const line = ([[0.31, 0.6], [0.312, 0.62], [0.262, 0.9], [0.236, 1.1], [0.25, 1.3], [0.262, 1.4], [0.235, 1.47], [0.15, 1.53], [0.075, 1.555]] as const).map(([r, y]) => new Vector2(r, y));
  b.add(new LatheGeometry(line, 34).scale(1, 1, 0.68), coat, cloth, m);
  b.add(new CylinderGeometry(0.005, 0.005, 0.72, 5).rotateX(0.05).translate(0, 0.86, 0.19), 0x0c0d10, cloth, m);
  for (let k = 0; k < 3; k++) b.add(new SphereGeometry(0.014, 8, 6).scale(1, 1, 0.5).translate(0.03, 0.86 + k * 0.12, 0.178 - k * 0.004), 0x0c0d10, [0.2, 0, 0], m);
  const shirt = new Shape([new Vector2(-0.085, 1.54), new Vector2(0.085, 1.54), new Vector2(0, 1.2)]);
  b.add(new ExtrudeGeometry(shirt, { depth: 0.012, bevelEnabled: false }).translate(0, 0, 0.165), 0xf0ede4, cloth, m);
  b.add(new CylinderGeometry(0.03, 0.012, 0.27, 4).scale(1, 1, 0.4).translate(0, 1.37, 0.184), 0xa8161a, [0.5, 0, 0], m);
  b.add(new CylinderGeometry(0.028, 0.02, 0.05, 6).scale(1, 1, 0.6).translate(0, 1.525, 0.182), 0xa8161a, [0.5, 0, 0], m);
  b.add(new CylinderGeometry(0.088, 0.082, 0.085, 20, 1, true).translate(0, 1.58, 0), 0xf4f1e8, cloth, m);
  b.add(new CylinderGeometry(0.08, 0.08, 0.01, 20).translate(0, 1.56, 0), 0x08080a, cloth, m);
  const skin = 0xc99f80;
  limb(b, [0.235, 1.4, 0], [0.315, 1.13, 0.01], 0.085, 0.068, coat, cloth, m);
  limb(b, [0.315, 1.13, 0.01], [0.32, 0.87, 0.06], 0.068, 0.055, coat, cloth, m);
  b.add(new SphereGeometry(1, 14, 10).scale(0.034, 0.075, 0.045).translate(0.32, 0.79, 0.07), skin, [0.6, 0, 0], m);
  if (umbrella) {
    limb(b, [-0.235, 1.4, 0], [-0.4, 1.2, 0.08], 0.085, 0.068, coat, cloth, m);
    limb(b, [-0.4, 1.2, 0.08], [-0.33, 1.47, 0.16], 0.068, 0.055, coat, cloth, m);
    b.add(new SphereGeometry(1, 14, 10).scale(0.045, 0.05, 0.05).translate(-0.325, 1.53, 0.17), skin, [0.6, 0, 0], m);
    const grip = then(m, new Matrix4().makeTranslation(-0.325, 1.4, 0.17), new Matrix4().makeRotationZ(-0.16));
    b.rod(grip, 0.012, 1.15, 0x3a2414, SKIN.wood);
    b.add(new TorusGeometry(0.045, 0.012, 6, 12, Math.PI).rotateX(Math.PI).translate(0.045, 0, 0), 0x3a2414, SKIN.wood, grip);
    b.add(sheet(48, 8, (u, v, out) => {
      const a = u * Math.PI * 2;
      const rib = Math.abs(Math.sin(a * 4));
      const t = v * 1.2;
      const r = 0.68 * Math.sin(t) * (1 - 0.06 * rib * v);
      return out.set(Math.cos(a) * r, 0.68 + Math.cos(t) * 0.45 + 0.04 * rib * v * v, -Math.sin(a) * r);
    }), 0x17181c, [0.42, 0, 0], grip);
  } else {
    limb(b, [-0.235, 1.4, 0], [-0.315, 1.13, 0.01], 0.085, 0.068, coat, cloth, m);
    limb(b, [-0.315, 1.13, 0.01], [-0.32, 0.87, 0.06], 0.068, 0.055, coat, cloth, m);
    b.add(new SphereGeometry(1, 14, 10).scale(0.034, 0.075, 0.045).translate(-0.32, 0.79, 0.07), skin, [0.6, 0, 0], m);
  }
  bowler(crown, then(m, place(0, 1.83, 0)), 0.175);
}

/** The gallery of Brussels: shops under a roof of glass that turn round the road half way, a road that turns over, and a gentleman before the door. */
export class KartArcade {
  readonly parts: Object3D[] = [];
  private readonly drum = new Group();
  private readonly hat: Mesh;
  private readonly time: { value: number };

  constructor(track: KartTrack, { stone, panes }: KartBrussels, grain: DataTexture, time: { value: number }, shade: KartShade) {
    this.time = time;
    const { from, to, z, half, wall, vault, axis } = ARCADE;
    const [x0, x1] = ARCADE.drum;
    const cast = (b: Batter): Mesh<BufferGeometry, MeshStandardMaterial> => {
      const mesh = b.build(grain, time)[1] as Mesh<BufferGeometry, MeshStandardMaterial>;
      mesh.material = stone;
      return mesh;
    };
    const models = new Map<Mason, readonly [BufferGeometry, BufferGeometry]>();
    /** `glow`: 0 a lamp here and there, 1 the sky, 2 a shop full of things. */
    const raise = (k: Mason, name: string, at: readonly Matrix4[], glow: number, into: (o: Object3D) => void): void => {
      if (at.length === 0) return;
      let made = models.get(k);
      if (!made) models.set(k, (made = [cast(k.b).geometry, k.glass.build()]));
      const walls = made[0].clone().setAttribute('aDim', new InstancedBufferAttribute(new Float32Array(at.length), 1));
      const glass = made[1].clone().setAttribute('aSky', new InstancedBufferAttribute(new Float32Array(at.length).fill(glow), 1));
      for (const [part, mesh] of [['', new InstancedMesh(walls, stone, at.length)], ['Glass', new InstancedMesh(glass, panes, at.length)]] as const) {
        if (mesh.geometry.attributes.position!.count === 0) continue;
        at.forEach((m, i) => mesh.setMatrixAt(i, m));
        mesh.name = name + part;
        into(mesh);
      }
    };
    const still = (o: Object3D): void => void this.parts.push(o);
    const shops = [shop(false), shop(true)] as const;
    const floors = [floor(false), floor(true)] as const;
    const middle = (k: number): number => from - (k + 0.5) * BAY;
    const low: [Matrix4[], Matrix4[]] = [[], []];
    const high: [Matrix4[], Matrix4[]] = [[], []];
    const outer: Matrix4[] = [];
    const turning: number[] = [];
    for (let k = 0; k < BAYS; k++) {
      const x = middle(k);
      const special = k % 4 === 2 ? 1 : 0;
      for (const side of [-1, 1]) outer.push(place(x, 0, z + side * (half + 0.95), side > 0 ? 0 : Math.PI));
      if (x < x0 && x > x1) {
        turning.push(x);
        continue;
      }
      for (const side of [-1, 1]) {
        const m = place(x, 0, z + side * half, side > 0 ? Math.PI : 0);
        low[special].push(m);
        high[special].push(then(m, place(0, HIGH, 0)));
      }
    }
    // Before and behind it: a niche and a door on either side of the arch, looking out.
    for (const [x, turn] of [[from + 0.6, Math.PI / 2], [to - 0.6, -Math.PI / 2]] as const) for (const side of [-1, 1]) {
      const m = place(x, 0, z + side * (half + BAY / 2 + 0.75), turn);
      low[1].push(m);
      high[1].push(then(m, place(0, HIGH, 0)));
    }
    low.forEach((at, i) => raise(shops[i]!, `Shop${i}`, at, 2, still));
    high.forEach((at, i) => raise(floors[i]!, `ShopFloor${i}`, at, 1, still));
    raise(backside(), 'ArcadeBack', outer, 0, still);

    // The part that turns: eight walls in a ring, shops and windows by turns.
    const faces: [Matrix4[], Matrix4[], Matrix4[], Matrix4[]] = [[], [], [], []];
    for (const [i, x] of turning.entries()) for (let f = 0; f < 8; f++) faces[(f % 2) * 2 + ((i + f) % 3 === 1 ? 1 : 0)]!.push(then(new Matrix4().makeRotationX((f / 8) * Math.PI * 2), place(x, -HIGH / 2, -APOTHEM)));
    const spin = (o: Object3D): void => void this.drum.add(o);
    faces.forEach((at, i) => raise([...shops, ...floors][i]!, `Drum${i}`, at, i < 2 ? 2 : 1, spin));
    const ribs = new Batter();
    const corner = APOTHEM / Math.cos(Math.PI / 8) - 0.12;
    for (let f = 0; f < 8; f++) {
      const m = then(new Matrix4().makeRotationX(((f + 0.5) / 8) * Math.PI * 2), place((x0 + x1) / 2, 0, -corner));
      ribs.add(new BoxGeometry(x0 - x1, 1, 0.3), 0xd8c6b0, MARBLE, m);
      ribs.add(new CylinderGeometry(0.13, 0.13, x0 - x1, 8).rotateZ(Math.PI / 2).translate(0, 0, 0.17), GOLD, GILT, m);
      for (let c = 0; c < 9; c++) ribs.lamp(then(m, place((c - 4) * 2.8, 0, 0.36)), 0.12);
    }
    const [, frame, bulbs] = ribs.build(grain, time) as [Mesh, Mesh<BufferGeometry, MeshStandardMaterial>, Mesh];
    frame.material = stone;
    this.drum.add(frame, bulbs);
    this.drum.position.set(0, axis, z);
    this.drum.name = 'Drum';
    this.parts.push(this.drum);

    // What stands still: rings of gold at both ends of it, the arches at both ends of the gallery, lanterns.
    const b = new Batter();
    const still_ = new Mason();
    const hole = 7.4;
    const foot = Math.sqrt(hole * hole - axis * axis);
    for (const [x, way] of [[x0 + 0.25, 1], [x1 - 0.25, -1]] as const) {
      const disc = new Shape();
      disc.moveTo(foot, 0);
      disc.lineTo(half + 0.6, 0);
      disc.lineTo(half + 0.6, wall);
      for (let k = 0; k <= 20; k++) disc.lineTo(Math.cos((k / 20) * Math.PI) * (half + 0.1), wall + Math.sin((k / 20) * Math.PI) * (vault - 0.1));
      disc.lineTo(-half - 0.6, wall);
      disc.lineTo(-half - 0.6, 0);
      disc.lineTo(-foot, 0);
      const start = Math.asin(axis / hole);
      disc.absarc(0, axis, hole, Math.PI + start, -start, true);
      const m = then(place(x, 0, z, Math.PI / 2), place(0, 0, way > 0 ? 0 : -0.4));
      b.add(new ExtrudeGeometry(disc, { depth: 0.4, bevelEnabled: false, curveSegments: 40 }), 0xd9c6b2, MARBLE, m);
      const near = then(place(x, axis, z, Math.PI / 2), place(0, 0, way * 0.45));
      for (const [r, thick] of [[hole + 0.05, 0.2], [hole + 0.95, 0.09]] as const) b.add(new TorusGeometry(r, thick, 8, 72), GOLD, GILT, near);
      for (let k = 0; k < 36; k++) {
        const a = (k / 36) * Math.PI * 2;
        if (Math.sin(a) * hole + axis > 0.3) b.lamp(then(near, place(Math.cos(a) * (hole + 0.5), Math.sin(a) * (hole + 0.5), way * 0.02)), 0.17);
      }
    }
    for (const [x, turn] of [[from + 0.2, Math.PI / 2], [to - 0.2, -Math.PI / 2]] as const) {
      const m = place(x, 0, z, turn);
      const wide = half + 0.75;
      const front = new Shape();
      front.moveTo(-wide, 0);
      front.lineTo(-wide, wall + 0.6);
      front.lineTo(-wide - BAY, wall + 0.6);
      front.lineTo(-wide - BAY, wall + 1.9);
      front.lineTo(-wide, wall + 1.9);
      for (let k = 0; k <= 24; k++) front.lineTo(-Math.cos((k / 24) * Math.PI) * wide, wall + 1.9 + Math.sin((k / 24) * Math.PI) * (vault - 0.4));
      front.lineTo(wide + BAY, wall + 1.9);
      front.lineTo(wide + BAY, wall + 0.6);
      front.lineTo(wide, wall + 0.6);
      front.lineTo(wide, 0);
      const [w, spring, rise] = [half - 0.35, 9.4, 4.4];
      front.lineTo(w, 0);
      for (let k = 0; k <= 30; k++) front.lineTo(Math.cos((k / 30) * Math.PI) * w, spring + Math.sin((k / 30) * Math.PI) * rise);
      front.lineTo(-w, 0);
      b.add(new ExtrudeGeometry(front, { depth: 0.9, bevelEnabled: false }).translate(0, 0, -0.4), 0xdccab4, STONE, m);
      // Wedge stones round the arch, and a line of gold.
      for (let k = 0; k <= 24; k++) {
        const a = (k / 24) * Math.PI;
        const turned = Math.atan2(Math.cos(a) / w, Math.sin(a) / rise);
        b.add(new BoxGeometry(0.86, k % 2 ? 0.8 : 1.05, 1.1).translate(0, 0.42, 0.06).rotateZ(-turned).translate(Math.cos(a) * w, spring + Math.sin(a) * rise, 0), k === 12 ? GOLD : k % 2 ? 0xcdb7a2 : PALE, k === 12 ? GILT : STONE, m);
      }
      for (const y of [wall + 0.7, wall + 1.8]) for (const side of [-1, 1]) {
        b.add(new BoxGeometry(BAY + 0.5, 0.26, 1.3).translate(side * (wide + BAY / 2), y, 0.05), PALE, STONE, m);
        b.add(new BoxGeometry(BAY + 0.5, 0.08, 1.4).translate(side * (wide + BAY / 2), y + 0.17, 0.05), GOLD, GILT, m);
      }
      for (const side of [-1, 1]) for (const out of [0.4, BAY - 0.4]) {
        still_.urn(side * (wide + out), wall + 2, 0, 1.7, GOLD, GILT, m);
      }
      // A clock that has a hat on, over the arch.
      b.add(new CylinderGeometry(1.15, 1.15, 0.4, 32).rotateX(Math.PI / 2).translate(0, wall + 4.3, 0.55), GOLD, GILT, m);
      b.add(new CylinderGeometry(0.98, 0.98, 0.44, 32).rotateX(Math.PI / 2).translate(0, wall + 4.3, 0.56), 0xf6f1e2, MARBLE, m);
      for (let k = 0; k < 12; k++) b.add(new BoxGeometry(0.06, 0.2, 0.03).translate(0, 0.8, 0).rotateZ((k / 12) * Math.PI * 2).translate(0, wall + 4.3, 0.79), 0x16181b, SKIN.iron, m);
      for (const [long, turned] of [[0.7, 0.9], [0.5, -1.1]] as const) b.add(new BoxGeometry(0.08, long, 0.03).translate(0, long / 2, 0).rotateZ(turned).translate(0, wall + 4.3, 0.81), 0x16181b, SKIN.iron, m);
      bowler(b, then(m, place(0, wall + 5.75, 0.3)), 1.5);
      // The outer corners of the two wings.
      for (const side of [-1, 1]) for (const [y, c] of [[0, WINE], [HIGH, 0xdccab6]] as const) b.add(new BoxGeometry(0.62, HIGH - 0.4, 0.62).translate(side * (wide + BAY), y + HIGH / 2, 0.3), c, MARBLE, m);
      for (const side of [-1, 1]) b.add(new BoxGeometry(0.5, wall + 1, 1.1).translate(side * (wide + BAY - 0.1), wall / 2, -0.5), 0xcdbba4, STONE, m);
    }
    const crafted = b.build(grain, time) as [Mesh, Mesh<BufferGeometry, MeshStandardMaterial>, Mesh];
    crafted[1].material = stone;
    crafted[1].name = 'ArcadeStone';
    crafted[2].name = 'ArcadeLamps';
    this.parts.push(crafted[1], crafted[2]);
    const urns = cast(still_.b);
    urns.name = 'ArcadeUrns';
    this.parts.push(urns);

    // The roof: ribs of iron with purlins between them, and glass that is only seen where the sun is in it.
    const iron = new Batter();
    const arc = (t: number, out: number): [number, number] => [Math.cos(t * Math.PI) * (half + 0.35 + out), wall + Math.sin(t * Math.PI) * (vault + out)];
    const strip = 26;
    for (let k = 0; k < strip; k++) {
      const [[az, ay], [bz, by]] = [arc(k / strip, 0), arc((k + 1) / strip, 0)];
      const long = Math.hypot(bz - az, by - ay);
      const lie = new Matrix4().makeRotationX(-Math.atan2(by - ay, bz - az)).setPosition(0, (ay + by) / 2, (az + bz) / 2);
      iron.add(new BoxGeometry(0.16, 0.24, long + 0.05).translate(-BAY / 2, 0, 0), DARK, SKIN.iron, lie);
      iron.add(new BoxGeometry(0.07, 0.1, long + 0.03), DARK, SKIN.iron, lie);
      if (k % 2 === 0) iron.add(new BoxGeometry(BAY, 0.09, 0.07), DARK, SKIN.iron, new Matrix4().makeTranslation(0, ay, az));
    }
    const bone = iron.build(grain, time)[1] as Mesh<BufferGeometry, MeshStandardMaterial>;
    const roof = new InstancedMesh(bone.geometry, bone.material, BAYS);
    for (let k = 0; k < BAYS; k++) roof.setMatrixAt(k, place(middle(k), 0, z));
    roof.name = 'GlassRoof';
    this.parts.push(roof);
    const glass = new Mesh(sheet(1, 30, (u, v, out) => {
      const [side, y] = arc(v, 0.06);
      return out.set(from + (to - from) * u, y, z + side);
    }), new MeshStandardMaterial({ color: 0xdcebf2, roughness: 0.12, metalness: 0, transparent: true, opacity: 0.16, side: 2, depthWrite: false, envMapIntensity: 1.6 }));
    glass.renderOrder = 4;
    glass.name = 'GlassPanes';
    this.parts.push(glass);

    // Lanterns hang from the roof; where the road goes round they hang from nothing, on the axis.
    const lamp = new Batter();
    lamp.add(new CylinderGeometry(0.34, 0.24, 1.15, 6, 1, true).translate(0, 0, 0), 0x3b2f1c, SKIN.iron);
    lamp.add(new CylinderGeometry(0.1, 0.46, 0.45, 6).translate(0, 0.8, 0), 0x4a3a20, [0.35, 0.6, 0]);
    lamp.add(new CylinderGeometry(0.26, 0.1, 0.24, 6).translate(0, -0.7, 0), 0x4a3a20, [0.35, 0.6, 0]);
    lamp.add(new SphereGeometry(0.09, 8, 6).translate(0, 1.1, 0), GOLD, GILT);
    for (let k = 0; k < 6; k++) {
      const a = ((k + 0.5) / 6) * Math.PI * 2;
      lamp.add(new BoxGeometry(0.05, 1.2, 0.05).translate(Math.cos(a) * 0.32, 0, Math.sin(a) * 0.32), 0x4a3a20, [0.35, 0.6, 0]);
    }
    lamp.glass(new CylinderGeometry(0.31, 0.23, 1.06, 6));
    const [, metal, shine] = lamp.build(grain, time) as [Mesh, Mesh<BufferGeometry, MeshStandardMaterial>, Mesh<BufferGeometry, MeshBasicMaterial>];
    const hung: [number, number][] = [];
    for (let k = 1; k < BAYS; k += 2) {
      const x = from - k * BAY;
      if (x < x0 + 2 && x > x1 - 2) continue;
      const over = x < FLIP.x + 3 && x > FLIP.end - 3;
      hung.push([x, over ? FLIP.up + FLIP.r : 11.2]);
    }
    for (const [name, part] of [['Lanterns', metal], ['LanternLight', shine]] as const) {
      const mesh = new InstancedMesh(part.geometry, part.material, hung.length);
      hung.forEach(([x, y], i) => mesh.setMatrixAt(i, new Matrix4().makeScale(1.35, 1.35, 1.35).setPosition(x, y, z)));
      mesh.name = name;
      this.parts.push(mesh);
    }
    const chain = new Batter();
    for (const [x, y] of hung) if (y > 10) chain.rod(place(x, y + 1.4, z), 0.03, wall + vault - y - 1.4, DARK, SKIN.iron);

    // The gentleman who waits before it, one foot on each side of the road, and the gallery's name.
    const crown = new Batter();
    const giant = place(from + 9, 0, z, Math.PI / 2);
    gentleman(chain, then(giant, new Matrix4().makeScale(14.5, 14.5, 14.5)), 0.5, true, crown);
    const man = chain.build(grain, time)[1]!;
    man.name = 'Gentleman';
    // His hat rides on the wind.
    this.hat = crown.build(grain, time)[1]!;
    this.hat.name = 'GentlemansHat';
    this.parts.push(man, this.hat, KartArcade.name_(from + 0.95, wall + 1.25, z));
    shade.cast([[from + 5, z - 5], [from + 13, z - 5], [from + 13, z + 5], [from + 5, z + 5]], 13, 22);
    for (const side of [-1, 1]) shade.cast([[from + 7.6, z + side * 7.2 - 1.2], [from + 10.4, z + side * 7.2 - 1.2], [from + 10.4, z + side * 7.2 + 1.2], [from + 7.6, z + side * 7.2 + 1.2]], 0, 13);
    const wide = half + 1;
    shade.cast([[from, z - wide - BAY], [from + 1, z - wide - BAY], [from + 1, z + wide + BAY], [from, z + wide + BAY]], 0, 13);
    shade.cast([[to, z - wide], [from, z - wide], [from, z - wide + 1], [to, z - wide + 1]], 0, 11);
    this.turn();
    void track;
  }

  private static name_(x: number, y: number, z: number): Mesh {
    const c = document.createElement('canvas');
    [c.width, c.height] = [1024, 112];
    const g = c.getContext('2d')!;
    g.fillStyle = '#1c2a26';
    g.fillRect(0, 0, 1024, 112);
    g.strokeStyle = '#d9a53c';
    g.lineWidth = 6;
    g.strokeRect(8, 8, 1008, 96);
    g.fillStyle = '#e8bf5e';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = '600 68px Georgia, "Times New Roman", serif';
    g.fillText('GALERIJ  ZONDER  ZWAARTEKRACHT', 512, 60, 960);
    const board = new Mesh(new PlaneGeometry(13.2, 1.44).rotateY(Math.PI / 2).translate(x, y + 0.75, z), new MeshStandardMaterial({ map: new Picture(c, SRGBColorSpace, 8), roughness: 0.45 }));
    board.name = 'ArcadeName';
    return board;
  }

  private turn(): void {
    this.drum.rotation.x = this.time.value * 0.55;
    this.drum.updateMatrix();
    const t = this.time.value;
    this.hat.position.y = 0.7 + 0.75 * Math.sin(t * 0.8);
    this.hat.updateMatrix();
  }

  update(): void {
    this.turn();
  }
}
