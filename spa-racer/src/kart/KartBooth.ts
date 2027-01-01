import {
  BoxGeometry, type BufferGeometry, Color, CylinderGeometry, type DataTexture, DynamicDrawUsage, ExtrudeGeometry, type Group, IcosahedronGeometry, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, type Object3D, PlaneGeometry, Quaternion, Shape, SphereGeometry,
  TorusGeometry, Vector3,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Noise, WORLD_SEED } from '../core/Noise.ts';
import { Batter, place, type Skin, sheet, then } from './KartBatter.ts';
import { type Bulb, lampLight, lamps } from './KartBulbs.ts';
import { chunks } from './KartChunks.ts';
import { fuse, lit } from './KartFair.ts';
import { cover, FoorBoards } from './KartFoorArt.ts';
import type { KartGallery} from './KartGallery.ts';
import { FLOCK, PRIZE, RACK, RIFLE } from './KartGallery.ts';
import { loadSculpture } from './KartKid.ts';
import { many, PLUSH, shelf } from './KartPlush.ts';
import { paint } from './Roadside.ts';
import { FOOR, type KartTrack } from './KartTrack.ts';

const [VELVET, GILT, OAK, RUST, WORN, STEEL, NIGHT] = [0x7c0d12, 0xd39a34, 0x5d3014, 0x6a3b22, 0xd8d0bd, 0x8d9196, 0x191216] as const;
const CLOTH: Skin = [0.9, 0, 0];
const WOOD: Skin = [0.5, 0, 0];
const IRON: Skin = [0.62, 0.35, 0];
const METAL: Skin = [0.3, 0.75, 0];
/** The stall: how long, how wide on either side, how high; where its counters begin and end beside the road. */
const STALL = { long: 132, half: 8.4, high: 9.2, near: 4.72, far: 7.2, top: 0.5 } as const;
const FURS = [0xd98f55, 0xf3ead6, 0xe87f9b, 0x7fb7e6, 0xf2c637, 0xa17ad0, 0x8b5a33, 0x7cc48a, 0xe2493c] as const;
const SHARDS = 84;
const PLATES = 9;
/** Where the plates are that somebody else shoots at. */
const SHELF = 130;
/** How much larger than life the ducks are. */
const DUCK = 1.25;

/** One thing that flies about after a hit. */
interface Shard {
  readonly at: Vector3;
  readonly way: Vector3;
  readonly spin: Vector3;
  turn: number;
  age: number;
  size: number;
}

/** The shooting gallery. The kart is the pellet: the counter is the road, and everything hangs where a thumb would aim. */
export class KartBooth {
  readonly parts: Object3D[];
  private readonly gallery: KartGallery;
  private readonly time: { value: number };
  private readonly pipes: InstancedMesh;
  private readonly shards: InstancedMesh;
  private readonly flying: readonly Shard[] = Array.from({ length: SHARDS }, () => ({ at: new Vector3(), way: new Vector3(), spin: new Vector3(), turn: 0, age: 99, size: 1 }));
  private next = 0;
  private readonly broken: boolean[];
  private readonly ducks: InstancedMesh;
  private readonly plates: InstancedMesh;
  private readonly pellets: InstancedMesh;
  private readonly aim: Mesh;
  private readonly rifles: readonly Object3D[];
  private bear: InstancedMesh | null = null;
  private readonly stall = place(FOOR.x, 0, FOOR.shoot[0], Math.PI);
  private readonly noise = new Noise(WORLD_SEED + 3301);
  private dice = 0;
  private readonly m = new Matrix4();
  private readonly n = new Matrix4();
  private readonly p = new Vector3();
  private readonly q = new Quaternion();
  private readonly v = new Vector3();

  constructor(track: KartTrack, gallery: KartGallery, grain: DataTexture, time: { value: number }) {
    this.gallery = gallery;
    this.time = time;
    const b = new Batter();
    const lights: Bulb[] = [];
    const boards = new FoorBoards();
    this.walls(b, lights, boards);
    this.counters(b);
    this.racks(b);
    // A tube of plaster on a wire, with a little nut below it.
    const tube = fuse([
      paint(new CylinderGeometry(0.135, 0.15, 0.92, 14, 1, true), 0xffffff), paint(new TorusGeometry(0.14, 0.018, 5, 14).rotateX(Math.PI / 2).translate(0, 0.46, 0), 0xffffff), paint(new TorusGeometry(0.155, 0.018, 5, 14).rotateX(Math.PI / 2).translate(0, -0.46, 0), 0xffffff),
      paint(new CylinderGeometry(0.1, 0.1, 0.02, 10).translate(0, 0.4, 0), 0x2a2522), paint(new CylinderGeometry(0.1, 0.1, 0.02, 10).translate(0, -0.42, 0), 0x2a2522),
      paint(new CylinderGeometry(0.07, 0.07, 0.07, 6).translate(0, -0.55, 0), 0x8d8a84), paint(new CylinderGeometry(0.009, 0.009, 2.55, 4).translate(0, 0.7, 0), 0x3a3634),
    ]);
    // Those within reach of a kart, and a second row above them that nobody reaches.
    const high: [number, number, number, boolean][] = [];
    for (let row = 0; row < RACK.count; row += 2) for (let k = 0; k < 9; k++) high.push([(k - 4) * 0.98, 4.72, RACK.from + row * RACK.step, (k + row) % 2 === 0]);
    this.pipes = new InstancedMesh(tube, lit(0.62, 0.42), gallery.pipes.length + high.length);
    gallery.pipes.forEach(({ fluo }, i) => this.pipes.setColorAt(i, new Color(fluo ? 0xdcff12 : 0xf7f3ea)));
    high.forEach(([x, y, z, fluo], i) => {
      this.pipes.setMatrixAt(gallery.pipes.length + i, then(this.stall, place(x, y, z)));
      this.pipes.setColorAt(gallery.pipes.length + i, new Color(fluo ? 0xdcff12 : 0xf7f3ea));
    });
    this.broken = gallery.pipes.map(() => false);
    this.pipes.name = 'Pipes';
    this.shards = new InstancedMesh(sheet(3, 2, (u, v, out) => out.set(Math.cos(u * 1.9) * 0.14, (v - 0.5) * (0.3 - 0.16 * u), Math.sin(u * 1.9) * 0.14)).deleteAttribute('uv'), lit(0.62, 0.5), SHARDS + 150);
    paint(this.shards.geometry, 0xffffff);
    const s = new Vector3();
    for (let i = 0; i < SHARDS + 150; i++) {
      // What was shot before lies under the racks, most of it where nobody drives.
      const row = Math.floor(this.random() * RACK.count);
      const x = (this.random() - 0.5) * 2;
      this.m.compose(this.p.set((Math.abs(x) < 0.4 ? x : Math.sign(x) * (3.2 + 1.4 * Math.abs(x))) * 1, 0.05, RACK.from + row * RACK.step + (this.random() - 0.3) * 5), this.q.setFromAxisAngle(this.v.set(1, this.random(), 0.3).normalize(), 1.4 + this.random()), s.setScalar(i < SHARDS ? 0 : 0.5 + 0.7 * this.random()));
      this.shards.setMatrixAt(i, this.m.premultiply(this.stall));
      this.shards.setColorAt(i, new Color(this.random() < 0.72 ? 0xdcff12 : 0xf7f3ea));
    }
    this.shards.name = 'Shards';
    this.ducks = new InstancedMesh(KartBooth.duck(), lit(0.4, 0.45), gallery.ducks.length);
    this.ducks.name = 'TinDucks';
    gallery.ducks.forEach((duck, i) => this.ducks.setColorAt(i, new Color(duck.gold ? 0xffc400 : [0xf4efe2, 0xe2402f, 0x3f9fe6][Math.floor(i / FLOCK.ducks) % 3])));
    const plate = fuse([paint(new CylinderGeometry(0.46, 0.46, 0.05, 26).rotateX(Math.PI / 2), 0x8f9092), paint(new TorusGeometry(0.44, 0.03, 5, 26), 0x5f6062), paint(new CylinderGeometry(0.2, 0.2, 0.06, 20).rotateX(Math.PI / 2), 0xb8b4aa), paint(new BoxGeometry(0.09, 0.3, 0.05).translate(0, -0.55, 0), 0x4b4038)]);
    this.plates = new InstancedMesh(plate, lit(0.3, 0.5, 0.3), PLATES * 2);
    this.plates.name = 'Plates';
    this.pellets = new InstancedMesh(new SphereGeometry(0.075, 8, 6).scale(1.6, 1.6, 8), new MeshBasicMaterial({ color: new Color(3, 2.1, 0.9) }), RIFLE.pellets);
    this.pellets.name = 'Pellets';
    // A thread of green light and a sight at the end of it show where the next one goes.
    this.aim = new Mesh(mergeGeometries([new PlaneGeometry(0.1, 20).rotateX(-Math.PI / 2).translate(0, 0, 11), new TorusGeometry(0.62, 0.045, 6, 30).translate(0, 1.25, 20), ...[0, 1, 2, 3].map((k) => new PlaneGeometry(0.06, 0.4).translate(0, 0.62, 0).rotateZ((k * Math.PI) / 2).translate(0, 1.25, 20))]), new MeshBasicMaterial({ color: new Color(0.35, 1.7, 0.3), transparent: true, opacity: 0.75, depthWrite: false, side: 2 }));
    this.aim.name = 'Aim';
    const own = new Batter();
    this.rifle(own, new Matrix4().makeScale(0.17, 0.17, 0.17).multiply(new Matrix4().makeRotationZ(0.25 - Math.PI / 2)));
    this.rifles = own.build(grain, time).filter((o) => o.geometry.attributes.position!.count > 0);
    for (const o of this.rifles) o.name = 'OwnRifle';
    for (const mesh of [this.pipes, this.shards, this.ducks, this.plates, this.pellets]) {
      mesh.instanceMatrix.setUsage(DynamicDrawUsage);
      mesh.frustumCulled = false;
    }
    const carpet = cover(track, [track.shoot[0] - 1, track.shoot[0] + STALL.long + 15], grain, {
      name: 'Carpet',
      look: /* glsl */ `
        float pile = texture2D(uGrain, vWay.xy * vec2(2.9, 2.3)).r;
        float worn = texture2D(uGrain, vWay.xy * vec2(0.05, 0.021)).r;
        float aa = fwidth(vWay.x) + 1e-4;
        float side = abs(vWay.x);
        road = mix(vec3(0.34, 0.012, 0.018), vec3(0.2, 0.01, 0.014), smoothstep(0.35, 0.65, worn)) * (0.62 + 0.75 * pile);
        road *= 1.0 - 0.3 * exp(-pow((side - 0.85) / 0.6, 2.0));
        float gold = (1.0 - smoothstep(0.07, 0.07 + aa, abs(side - 3.95))) + (1.0 - smoothstep(0.02, 0.02 + aa, abs(side - 3.72)));
        road = mix(road, vec3(0.6, 0.34, 0.06) * (0.6 + 0.7 * pile), min(1.0, gold) * smoothstep(0.25, 0.42, pile + 0.25));
        // Under every rack the floor is white with dust of the pipes.
        float rack = abs(fract((vWay.y - ${(track.shoot[0] + RACK.from + 1.6).toFixed(2)}) / ${RACK.step.toFixed(1)} + 0.5) - 0.5) * ${RACK.step.toFixed(1)};
        road = mix(road, vec3(0.55, 0.5, 0.4) * (0.5 + pile), 0.16 * exp(-rack * rack * 1.6) * smoothstep(0.45, 0.62, worn * 0.5 + pile * 0.5));
        glow = road * vec3(1.0, 0.75, 0.6) * 0.3;
        dull = 0.95;
        bump = relief(uGrain, vWay.xy * vec2(2.9, 2.3)) * 0.02;`,
    });
    this.parts = [...b.build(grain, time).filter((o) => o.geometry.attributes.position!.count > 0).flatMap((o) => chunks(o, 30)), lamps(lights, lampLight(time)), boards.build(), carpet, this.pipes, this.shards, this.ducks, this.plates, this.pellets, this.aim, ...this.rifles, ...this.animals()];
    this.update(0);
  }

  /** The bears come later, out of their file: a hundred small ones, and the one that matters. */
  async furnish(into: Group): Promise<void> {
    const [small, large] = await Promise.all([loadSculpture('beertje'), loadSculpture('beer')]);
    const add = (list: InstancedMesh[]): void => {
      for (const mesh of list) {
        mesh.matrixAutoUpdate = false;
        into.add(mesh);
      }
    };
    if (small) {
      const places = this.seats().filter((_, i) => i % 4 === 0);
      for (const side of [0, 1]) for (const half of [0, 1, 2]) add(many(small.clone(), places.filter((m, i) => (m.elements[12] > FOOR.x ? 1 : 0) === side && Math.min(2, Math.floor((FOOR.shoot[0] - m.elements[14]) / 45)) === half && i >= 0), FURS, 0.24).map((mesh) => {
        mesh.computeBoundingSphere();
        return mesh;
      }));
    }
    if (!large) return;
    this.bear = many(large, [new Matrix4()], [0xffffff], 0.3)[0] ?? null;
    if (!this.bear) return;
    this.bear.instanceMatrix.setUsage(DynamicDrawUsage);
    this.bear.frustumCulled = false;
    this.bear.castShadow = true;
    add([this.bear]);
  }

  private random(): number {
    return this.noise.hash(this.dice++);
  }

  /** A duck stamped out of tin, flat, with a target on its belly. */
  private static duck(): BufferGeometry {
    const line: readonly (readonly [number, number])[] = [[-0.62, 0.34], [-0.5, 0.06], [-0.1, -0.06], [0.3, 0], [0.48, 0.2], [0.44, 0.44], [0.62, 0.56], [0.86, 0.6], [0.66, 0.72], [0.6, 0.9], [0.38, 0.98], [0.2, 0.86], [0.18, 0.62], [0, 0.44], [-0.3, 0.4]];
    const shape = new Shape();
    line.forEach(([x, y], i) => (i === 0 ? shape.moveTo(x, y) : shape.lineTo(x, y)));
    return fuse([
      paint(new ExtrudeGeometry(shape, { depth: 0.05, bevelEnabled: false }), 0xffffff), paint(new CylinderGeometry(0.17, 0.17, 0.07, 18).rotateX(Math.PI / 2).translate(-0.02, 0.2, 0.025), 0xf4efe2), paint(new CylinderGeometry(0.085, 0.085, 0.09, 14).rotateX(Math.PI / 2).translate(-0.02, 0.2, 0.025), 0xb8161a),
      paint(new CylinderGeometry(0.035, 0.035, 0.08, 8).rotateX(Math.PI / 2).translate(0.44, 0.78, 0.025), 0x0c0b0a), paint(new BoxGeometry(0.06, 0.36, 0.04).translate(-0.05, -0.2, 0.025), 0x4b4038),
    ]);
  }

  private walls(b: Batter, lights: Bulb[], boards: FoorBoards): void {
    const { stall } = this;
    const { long, half, high } = STALL;
    const box = (w: number, h: number, d: number, x: number, y: number, z: number, colour: number, skin: Skin = WOOD): void => b.add(new BoxGeometry(w, h, d).translate(x, y, z), colour, skin, stall);
    for (const side of [-1, 1]) {
      box(0.2, high, long, side * (half + 1.5), high / 2, long / 2, 0x4a0d14, CLOTH);
      // Shelves with a gilded edge, and lamps under it.
      for (const y of [0.9, 3.35, 5.8]) {
        box(1.7, 0.14, long, side * (half + 0.6), y, long / 2, OAK);
        box(0.08, 0.3, long, side * (half - 0.26), y, long / 2, GILT, METAL);
        for (let z = 1; z < long; z += 1.5) lights.push({ at: new Vector3(side * (half - 0.36), y, z).applyMatrix4(stall), size: 0.065, colour: 0xffb45a, turn: Math.round(z / 1.5) });
      }
      for (let z = 0; z <= long; z += 12.2) box(0.3, high, 0.3, side * (half - 0.1), high / 2, z, 0xa01319);
      // Striped cloth that hangs from the eaves, in points.
      for (let k = 0; k * 1.2 < long - 0.5; k++) {
        const g = new CylinderGeometry(0.69, 0, 0.9, 3, 1, true).scale(1, 1, 0.05).rotateY(Math.PI / 2);
        b.add(g.translate(side * (half - 0.45), high - 0.75, 0.6 + k * 1.2), k % 2 ? 0xa01319 : WORN, CLOTH, stall);
      }
    }
    // A roof of striped canvas that hangs through a little between its beams.
    for (let k = 0; k < 44; k++) {
      const z0 = (k / 44) * long;
      b.add(sheet(8, 2, (u, v, out) => out.set((u - 0.5) * 2 * (half + 1.6), high + 1.5 - 1.6 * Math.abs(u - 0.5) * 2 - 0.18 * Math.sin(u * Math.PI * 4) ** 2, z0 + (v * long) / 44)), k % 2 ? 0x6e0f14 : 0x8a7c62, CLOTH, stall);
    }
    for (let z = 0; z <= long; z += 12.2) box(half * 2, 0.22, 0.26, 0, high - 0.15, z, 0x3c1410);
    // The front: two pillars, a board on top of them as wide as the stall, and the rules of the house.
    const front = -0.6;
    for (const side of [-1, 1]) {
      box(3.2, 7, 0.7, side * 7.2, 3.5, front, 0x8c1118);
      box(2.5, 5.9, 0.1, side * 7.2, 3.6, front - 0.38, 0x2f0609, CLOTH);
      for (const x of [5.75, 8.65]) for (let y = 0.5; y < 7; y += 0.55) lights.push({ at: new Vector3(side * x, y, front - 0.42).applyMatrix4(stall), size: 0.11, colour: 0xffd27a, turn: Math.round(y / 0.55) });
      for (let k = 0; k < 3; k++) {
        const ring = then(stall, place(side * 7.2, 5.6, front - 0.45));
        b.add(new CylinderGeometry(0.95 - k * 0.32, 0.95 - k * 0.32, 0.05 + k * 0.03, 30).rotateX(Math.PI / 2), k % 2 ? 0xf1e7cf : 0xb3141a, WOOD, ring);
      }
      boards.add(then(stall, place(side * 7.2, 2.6, front - 0.46, Math.PI)), 2.35, side < 0 ? 'rule' : 'choice');
    }
    box(19.4, 4, 0.8, 0, 8.9, front, 0x8c1118);
    const tall = boards.add(then(stall, place(0, 8.9, front - 0.43, Math.PI)), 18, 'shoot');
    for (let k = 0; k <= 34; k++) for (const y of [8.9 - tall / 2 - 0.16, 8.9 + tall / 2 + 0.16]) lights.push({ at: new Vector3(-9.35 + k * 0.55, y, front - 0.46).applyMatrix4(stall), size: 0.13, colour: k % 2 ? 0xffd27a : 0xff5a3a, turn: k });
    // The arch at the end, on which the great prize sits.
    const z = PRIZE.past + 1.2;
    for (const side of [-1, 1]) {
      box(1, 6, 1, side * 5.6, 3, z, 0x8c1118);
      for (let y = 0.5; y < 6; y += 0.55) lights.push({ at: new Vector3(side * 5.05, y, z - 0.55).applyMatrix4(stall), size: 0.1, colour: 0xffd27a, turn: Math.round(y / 0.55) });
    }
    box(13, 0.7, 3.6, 0, PRIZE.high - 0.38, z, 0xa01319);
    box(13.2, 0.16, 3.8, 0, PRIZE.high - 0.06, z, GILT, METAL);
    for (let k = 0; k <= 24; k++) lights.push({ at: new Vector3(-6.4 + k * 0.533, PRIZE.high - 0.38, z - 1.86).applyMatrix4(stall), size: 0.12, colour: 0xffd27a, turn: k });
    boards.add(then(stall, place(0, 7.5, long + 0.3)), 9, 'dozen');
    // The dark floor beside the counters.
    for (const side of [-1, 1]) box(3.5, 0.05, long, side * (STALL.far + 1.5), 0.02, long / 2, NIGHT);
  }

  /** The counter lies on both sides of the road, and on it what one shoots with: as long as a lorry. */
  private counters(b: Batter): void {
    const { stall } = this;
    const { long, near, far, top } = STALL;
    for (const side of [-1, 1]) {
      const wide = far - near;
      b.add(new BoxGeometry(wide, top, long).translate(side * (near + wide / 2), top / 2, long / 2), VELVET, CLOTH, stall);
      b.add(new CylinderGeometry(0.13, 0.13, long, 10).rotateX(Math.PI / 2).translate(side * near, top, long / 2), 0x8a4a1e, [0.25, 0, 0], stall);
      b.add(new BoxGeometry(0.05, 0.1, long).translate(side * (near - 0.03), 0.16, long / 2), GILT, METAL, stall);
      for (const z of [4, 27, 50, 73, 96, 117]) this.rifle(b, then(stall, place(side * 5.95, top + 0.3, z + (side > 0 ? 6 : 0), side * 0.05)));
      for (const z of [18.5, 42, 64, 87, 109]) this.tin(b, then(stall, place(side * 5.95, top, z + (side > 0 ? 5 : 0))));
    }
  }

  /** An air rifle on its side, its muzzle along +Z. */
  private rifle(b: Batter, m: Matrix4): void {
    const stock = new Shape();
    const line: readonly (readonly [number, number])[] = [[0, -0.5], [0.12, 0.42], [2.2, 0.28], [2.9, 0.36], [6.4, 0.3], [6.5, 0.08], [3.9, 0], [3.5, -0.12], [2.9, -0.12], [2.2, -0.5], [1.8, -0.42]];
    line.forEach(([x, y], i) => (i === 0 ? stock.moveTo(x, y) : stock.lineTo(x, y)));
    b.add(new ExtrudeGeometry(stock, { depth: 0.26, bevelEnabled: true, bevelSize: 0.07, bevelThickness: 0.07, bevelSegments: 2 }).translate(0, 0, -0.13).rotateY(-Math.PI / 2).rotateZ(Math.PI / 2 - 0.25), 0x7a3d16, [0.32, 0, 0], m);
    const turned = then(m, new Matrix4().makeRotationZ(Math.PI / 2 - 0.25));
    b.add(new CylinderGeometry(0.11, 0.12, 6.4, 14).rotateX(Math.PI / 2).translate(0, 0.42, 6.1), 0x23262b, METAL, turned);
    b.add(new CylinderGeometry(0.17, 0.17, 1.9, 14).rotateX(Math.PI / 2).translate(0, 0.42, 3.4), 0x2c3036, METAL, turned);
    b.add(new TorusGeometry(0.11, 0.035, 6, 16).translate(0, 0.42, 9.3), 0x9a9da2, METAL, turned);
    b.add(new BoxGeometry(0.05, 0.16, 0.1).translate(0, 0.6, 9.1), 0x23262b, METAL, turned);
    b.add(new BoxGeometry(0.08, 0.13, 0.22).translate(0, 0.64, 4), 0x23262b, METAL, turned);
    b.add(new TorusGeometry(0.24, 0.03, 6, 16, Math.PI).rotateX(Math.PI).rotateY(Math.PI / 2).translate(0, -0.1, 3.1), 0x9a9da2, METAL, turned);
  }

  /** A tin of pellets, open, with a label that we painted ourselves. */
  private tin(b: Batter, m: Matrix4): void {
    b.add(new CylinderGeometry(0.85, 0.85, 0.62, 30, 1, true).translate(0, 0.31, 0), 0xe3b51d, [0.3, 0.3, 0], m);
    b.add(new CylinderGeometry(0.857, 0.857, 0.24, 30, 1, true).translate(0, 0.31, 0), 0xa3151b, [0.35, 0.2, 0], m);
    for (const y of [0.02, 0.62]) b.add(new TorusGeometry(0.855, 0.03, 6, 30).rotateX(Math.PI / 2).translate(0, y, 0), STEEL, METAL, m);
    b.add(new CylinderGeometry(0.84, 0.84, 0.02, 24).translate(0, 0.42, 0), 0x3b3d41, METAL, m);
    for (let k = 0; k < 26; k++) {
      const r = 0.74 * Math.sqrt((k + 0.5) / 26);
      b.add(new SphereGeometry(0.11, 7, 5).scale(1, 1.25, 1).translate(Math.cos(k * 2.4) * r, 0.5 + 0.09 * this.random(), Math.sin(k * 2.4) * r), 0x9ca0a6, METAL, m);
    }
    for (let k = 0; k < 5; k++) b.add(new IcosahedronGeometry(0.1, 1).translate(1 + this.random() * 0.5, 0.1, (this.random() - 0.5) * 2.4), 0x9ca0a6, METAL, m);
  }

  /** Steel beams across the road, rusty where the paint came off; pipes below them, ducks or more pipes above. */
  private racks(b: Batter): void {
    const { stall } = this;
    const beam = (w: number, h: number, d: number, x: number, y: number, z: number, colour: number): void => b.add(new BoxGeometry(w, h, d).translate(x, y, z), colour, IRON, stall);
    for (let row = 0; row < RACK.count; row++) {
      const z = RACK.from + row * RACK.step;
      for (const side of [-1, 1]) {
        beam(0.16, 6.2, 0.16, side * 4.95, 3.1, z, RUST);
        beam(0.42, 0.06, 0.42, side * 4.95, 0.53, z, 0x3b2a22);
      }
      for (const y of row % 2 ? [RACK.high] : [RACK.high, 5.95]) {
        beam(9.9, 0.14, 0.1, 0, y, z, RUST);
        // The chipped white paint that is left on it.
        for (let k = 0; k < 13; k++) beam(0.25 + 0.55 * this.random(), 0.1 + 0.05 * this.random(), 0.115, -4.6 + k * 0.76 + 0.3 * this.random(), y + (this.random() - 0.5) * 0.03, z, k % 4 ? WORN : 0x9a8f7e);
        for (let k = 0; k < 9; k++) beam(0.09, 0.09, 0.2, (k - 4) * 1.05, y - 0.02, z, 0x77736c);
      }
    }
    // The rails of the ducks: a slot over the road, a wave of tin water behind it, and a garland overhead.
    for (let row = 0; row < FLOCK.count; row++) {
      const z = FLOCK.from + row * FLOCK.step;
      beam(9.5, 0.035, 0.5, 0, 0.03, z, 0x1f5f9c);
      beam(9.5, 0.045, 0.09, 0, 0.035, z, 0x0c0c10);
      for (let k = 0; k < 16; k++) b.add(new CylinderGeometry(0.3, 0.3, 0.05, 14, 1, false, 0, Math.PI).rotateX(-Math.PI / 2).rotateZ(Math.PI / 2).scale(1, 0.62, 1).translate(-4.5 + k * 0.6, 0.03, z + 0.2), k % 2 ? 0x2f86cf : 0x57b0ea, [0.4, 0, 0.1], stall);
      for (const side of [-1, 1]) beam(0.16, 4.6, 0.16, side * 4.95, 2.3, z, RUST);
      beam(9.9, 0.5, 0.1, 0, 4.5, z, row % 2 ? 0x17509a : 0xa01319);
      for (let k = 0; k < 14; k++) b.add(new CylinderGeometry(0.13, 0.13, 0.05, 12).rotateX(Math.PI / 2).translate(-4.55 + k * 0.7, 4.5, z - 0.08), 0xf1e7cf, [0.5, 0, 0.3], stall);
    }
    // A rail with plates to knock over, before the prize.
    beam(9.6, 0.16, 0.5, 0, 5.35, SHELF, WORN);
    for (let k = 0; k < 10; k++) beam(0.3 + 0.4 * this.random(), 0.17, 0.51, -4.4 + k, 5.35, SHELF, k % 3 ? 0x8f7f6c : RUST);
    for (const side of [-1, 1]) beam(0.16, 5.4, 0.16, side * 4.9, 2.7, SHELF, RUST);
    beam(9.8, 0.1, 0.06, 0, 5.15, SHELF - 0.26, 0xe06a86);
  }

  /** Where the animals sit, all looking at the road. */
  private seats(): Matrix4[] {
    const all: Matrix4[] = [];
    for (const side of [-1, 1]) [0.97, 3.42, 5.87].forEach((y, row) => {
      for (let k = 0; k * 1.62 < STALL.long - 1.6; k++) all.push(then(this.stall, place(side * (STALL.half + 0.62), y, 0.9 + k * 1.62 + (row % 2) * 0.5, -side * Math.PI / 2 - side * 0.35), new Matrix4().makeScale(0.92, 0.92, 0.92)));
    });
    // So that the kinds do not stand in columns.
    return all.map((m, i) => [m, (i * 7919) % 997] as const).sort((a, b) => a[1] - b[1]).map(([m]) => m);
  }

  private animals(): InstancedMesh[] {
    const seats = this.seats();
    return PLUSH.flatMap((make, kind) => [0, 1].flatMap((side) => [0, 1, 2].map((part) => {
      const at = seats.filter((m, i) => i % 4 === kind + 1 && (m.elements[12] > FOOR.x ? 1 : 0) === side && Math.min(2, Math.floor((FOOR.shoot[0] - m.elements[14]) / 45)) === part);
      return shelf(make, at, FURS.map((_, k) => FURS[(k * 2 + kind * 3) % FURS.length]!));
    })));
  }

  /** The rifle on the right-hand side of the kart, the light that it aims with, and what it fires; `at` is where the kart is. */
  hunt(at: Matrix4, show: boolean): void {
    const { gallery, aim, rifles, m, n, stall, pellets } = this;
    const on = gallery.armed && show;
    aim.visible = on;
    for (const o of rifles) {
      o.visible = on;
      if (!on) continue;
      const kick = 0.14 * Math.exp(-gallery.shot * 16);
      o.matrix.copy(at).multiply(n.makeTranslation(-0.52, 0.42, -0.15 - kick));
      o.matrixWorldNeedsUpdate = true;
    }
    if (on) {
      aim.matrix.copy(at).multiply(n.makeTranslation(0, 0.07, 1.3));
      aim.matrixWorldNeedsUpdate = true;
    }
    gallery.pellets.forEach((pellet, i) => pellets.setMatrixAt(i, pellet.live ? m.copy(stall).multiply(n.makeTranslation(-pellet.lat, 0.5, pellet.past)) : m.makeScale(0, 0, 0)));
    pellets.instanceMatrix.needsUpdate = true;
  }

  /** `dt` is 0 when nothing has to fly. */
  update(dt: number): void {
    const { gallery, pipes, m, n, p, q, v, stall } = this;
    const t = this.time.value;
    gallery.pipes.forEach((pipe, i) => {
      const gone = pipe.since >= 0;
      if (gone && !this.broken[i]) this.burst(i);
      this.broken[i] = gone;
      // What is left of it is a wire that swings.
      const swing = gone ? Math.exp(-pipe.since * 1.3) * Math.sin(pipe.since * 9) * 0.7 : 0.035 * Math.sin(t * 1.7 + i * 1.9);
      const top = RACK.high - 0.05;
      m.makeTranslation(pipe.x, top, pipe.z).multiply(n.makeRotationX(swing)).multiply(n.makeTranslation(0, gone ? -0.55 : 0.92 - top, 0));
      if (gone) m.multiply(n.makeScale(0.1, 0.45, 0.1));
      pipes.setMatrixAt(i, m);
    });
    pipes.instanceMatrix.needsUpdate = true;
    gallery.ducks.forEach((duck, i) => {
      // They slide over the road, nose first; hit, they go over backwards and ring like a bell.
      const down = duck.since < 0 ? 0 : Math.min(1.5, duck.since * 11) - 0.3 * Math.exp(-duck.since * 6) * Math.abs(Math.sin(duck.since * 20));
      const size = DUCK * (duck.gold ? 1.15 : 1);
      m.copy(stall).multiply(n.makeTranslation(-duck.lat, 0.06, duck.past)).multiply(n.makeRotationX(down)).multiply(n.makeTranslation(0, 0.1 + 0.05 * Math.abs(Math.sin(t * 6 + i)), 0)).multiply(n.makeScale(-duck.way * size, size, size));
      this.ducks.setMatrixAt(i, m);
    });
    this.ducks.instanceMatrix.needsUpdate = true;
    for (let k = 0; k < PLATES * 2; k++) {
      const row = k < PLATES ? 0 : 1;
      // Somebody is always shooting: now and then one goes over, and is pulled up again.
      const turn = (t * 0.23 + ((k * 0.618) % 1)) % 1;
      const over = turn < 0.05 ? turn / 0.05 : turn < 0.35 ? 1 : turn < 0.45 ? (0.45 - turn) / 0.1 : 0;
      m.copy(stall).multiply(n.makeTranslation(((k % PLATES) - 4) * 1.05 + row * 0.5, 5.44, SHELF + row * 0.18)).multiply(n.makeRotationX(over * 1.5)).multiply(n.makeTranslation(0, 0.68, 0));
      this.plates.setMatrixAt(k, m);
    }
    this.plates.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < SHARDS; i++) {
      const shard = this.flying[i]!;
      if (shard.age > 1.6) continue;
      shard.age += dt;
      shard.way.y -= 11 * dt;
      shard.at.addScaledVector(shard.way, dt);
      if (shard.at.y < 0.05 && shard.way.y < 0) {
        shard.at.y = 0.05;
        shard.way.multiplyScalar(0.5).setY(Math.abs(shard.way.y) * 0.6);
      }
      shard.turn += dt * 13 * Math.max(0, 1 - shard.age * 0.6);
      m.compose(shard.at, q.setFromAxisAngle(shard.spin, shard.turn), v.setScalar(shard.size * Math.min(1, (1.65 - shard.age) * 5)));
      this.shards.setMatrixAt(i, m);
    }
    if (dt > 0) this.shards.instanceMatrix.needsUpdate = true;
    if (!this.bear) return;
    // The prize breathes a little up there, lands like a cushion, and lets itself be run over.
    const { fallen, high, squeezed } = gallery;
    const landed = fallen >= 0 && high <= 0;
    const soft = fallen < 0 ? 0.015 * Math.sin(t * 2) : landed ? 0.4 * Math.exp(-(fallen - 0.7) * 3) * Math.cos((fallen - 0.7) * 14) : -0.08;
    const flat = squeezed < 3 ? Math.min(1, squeezed * 14) * (squeezed < 0.4 ? 0.9 : 0.9 * Math.exp(-(squeezed - 0.4) * 5) * Math.cos((squeezed - 0.4) * 9)) : 0;
    const tall = Math.max(0.07, 1 - soft - flat);
    p.set(0, high, PRIZE.past + (fallen < 0 ? 1.6 : 1.6 * (high / PRIZE.high)));
    m.copy(stall).multiply(n.makeTranslation(p.x, p.y, p.z)).multiply(n.makeRotationY(Math.PI)).multiply(n.makeScale(2 / Math.sqrt(tall), 2 * tall, 2 / Math.sqrt(tall)));
    this.bear.setMatrixAt(0, m);
    this.bear.instanceMatrix.needsUpdate = true;
  }

  private burst(i: number): void {
    const pipe = this.gallery.pipes[i]!;
    // Nothing flies for what broke while nobody looked.
    if (pipe.since > 0.3) return;
    for (let k = 0; k < 7; k++) {
      const shard = this.flying[this.next]!;
      shard.at.set(pipe.x + (this.random() - 0.5) * 0.2, 0.6 + 0.8 * (k / 6), pipe.z);
      // Along with the kart, which drives towards -Z here.
      shard.way.set((this.random() < 0.5 ? -1 : 1) * (0.8 + this.random() * 3.4), 1.5 + this.random() * 4.5, -pipe.speed * (0.35 + 0.75 * this.random()));
      shard.spin.set(this.random() - 0.5, this.random() - 0.5, this.random() - 0.5).normalize();
      shard.turn = this.random() * 6;
      shard.size = 0.5 + this.random() * 0.6;
      shard.age = 0;
      this.shards.setColorAt(this.next, KartBooth.tint.setHex(pipe.fluo ? 0xdcff12 : 0xf7f3ea));
      this.next = (this.next + 1) % SHARDS;
    }
    this.shards.instanceColor!.needsUpdate = true;
  }

  private static readonly tint = new Color();
}
