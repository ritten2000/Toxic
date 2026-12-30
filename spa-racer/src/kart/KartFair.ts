import {
  BoxGeometry, BufferAttribute, CatmullRomCurve3, CircleGeometry, Color, ConeGeometry, CylinderGeometry, Group, InstancedMesh, LatheGeometry, Matrix4, Mesh, MeshStandardMaterial, Quaternion, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3,
  type BufferGeometry, type DataTexture, type Object3D,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Batter, CREAM, place, sheet, SKIN, then, type Skin } from './KartBatter.ts';
import { chunks } from './KartChunks.ts';
import { HALF_WIDTH, KartTrack } from './KartTrack.ts';
import { createWater, paint, type Roadside } from './Roadside.ts';

/** The roller coaster in driving order: x, z, height. Twice it goes over the road, and once round the outside of it. */
export const COASTER: readonly (readonly [number, number, number])[] = [
  [-87, 107, 2.6], [-95, 119, 4.2], [-102, 131, 10.5], [-111, 145, 15.5], [-125, 154, 14.5], [-142, 154, 5.4], [-158, 147, 10.6], [-170, 133, 13], [-175, 117, 5], [-171, 101, 9.4], [-173, 86, 5], [-176, 70, 11.6],
  [-170, 54, 6.4], [-156, 41, 10.4], [-140, 38, 5.2], [-125, 43, 10.8], [-114, 56, 12.6], [-112, 69, 10.4], [-107, 82, 4.6], [-96, 92, 5.4], [-87, 97, 2.8],
];
/** The basin with ducks, the swing ride, and the claw over the road. */
export const DUCKS = { x: -143, z: 115, r: 8.6 } as const;
const SWING = { x: -103, z: 105, high: 9.6, seats: 16 } as const;
const CLAW = { x: -150, z: 53 } as const;
const CARS = 7;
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

/** Dough balls under icing sugar in a paper cone, as high as a house. */
function doughnuts(b: Batter, m: Matrix4, h: number): void {
  const r = h * 0.3;
  const cone = new CylinderGeometry(r, h * 0.05, h * 0.72, 28, 1, true).toNonIndexed().translate(0, h * 0.36, 0);
  cone.computeVertexNormals();
  for (const [from, colour] of [[0, 0xf0ead9], [1, 0xb3241c]] as const) {
    const stripe = cone.clone();
    const { position, normal } = cone.attributes;
    const keep: number[] = [];
    for (let v = 0; v < position!.count; v += 6) if ((v / 6) % 2 === from) for (let k = 0; k < 6; k++) keep.push(v + k);
    for (const [name, a] of [['position', position!], ['normal', normal!]] as const) stripe.setAttribute(name, new BufferAttribute(new Float32Array(keep.flatMap((v) => [a.getX(v), a.getY(v), a.getZ(v)])), 3));
    stripe.deleteAttribute('uv');
    b.add(stripe, colour, SKIN.cloth, m);
  }
  let k = 0;
  for (const [ring, count, up] of [[0.74, 8, 0.72], [0.4, 5, 0.84], [0.72, 7, 0.86], [0.3, 3, 0.99], [0, 1, 1.1]] as const) for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + up * 9;
    const size = r * (0.34 + 0.05 * b.random());
    const ball = new SphereGeometry(size, 14, 10);
    const at = ball.attributes.position!;
    for (let v = 0; v < at.count; v++) {
      const q = 1 + 0.09 * b.noise.simplex2(at.getX(v) * 2.6 / size + k * 3, at.getY(v) * 2.6 / size + at.getZ(v));
      at.setXYZ(v, at.getX(v) * q, at.getY(v) * q, at.getZ(v) * q);
    }
    ball.computeVertexNormals();
    b.bake(ball.translate(Math.cos(a) * ring * r, up * h, Math.sin(a) * ring * r), [0xb06a24, 0x9a5518, 0xc07a30][k++ % 3]!, m);
  }
}

/** An apple in red sugar on a stick, or a lollipop with a spiral. */
function sweet(b: Batter, m: Matrix4, h: number, kind: number): void {
  b.rod(m, 0.11, h * 0.8, 0xe9ddc2, SKIN.wood);
  const r = h * 0.27;
  const top = then(m, place(0, h * 0.8, 0));
  if (kind === 0) {
    b.add(new SphereGeometry(r, 26, 18).scale(1, 0.9, 1), 0xb00f14, [0.06, 0, 0], top);
    b.add(new CylinderGeometry(r * 0.62, r * 0.7, 0.09, 20).translate(0, -r * 0.88, 0), 0x8d0c10, [0.06, 0, 0], top);
    return;
  }
  const [one, two] = ([[0xd8232f, 0xf4eee2], [0x1f9ec4, 0xf6d23a], [0xe35d9a, 0xf8efe6]] as const)[kind % 3]!.map((c) => new Color(c)) as [Color, Color];
  for (const face of [1, -1]) {
    const g = sheet(48, 9, (u, v, out) => {
      const a = (face > 0 ? u : -u) * Math.PI * 2;
      const q = v * r;
      return out.set(Math.cos(a) * q, Math.sin(a) * q, face * r * 0.16 * Math.sqrt(Math.max(0, 1 - v ** 6)));
    });
    const at = g.attributes.position!;
    const rgb = new Float32Array(at.count * 3);
    for (let v = 0; v < at.count; v++) {
      const a = Math.atan2(at.getY(v), at.getX(v)) / (Math.PI * 2);
      (((((a + Math.hypot(at.getX(v), at.getY(v)) / r * 0.7) * 6) % 1) + 1) % 1 < 0.5 ? one : two).toArray(rgb, v * 3);
    }
    g.applyMatrix4(top);
    b.coat(g, rgb, [0.08, 0, 0]);
  }
}

/** The fair: a roller coaster over the road, chairs that swing, ducks as large as a lorry, a claw, and something sweet to eat. */
export class KartFair {
  readonly parts: Object3D[];
  private readonly time: { value: number };
  private readonly cars: InstancedMesh;
  private readonly ducks: InstancedMesh;
  private readonly turning = new Group();
  private readonly claw = new Group();
  /** Equal steps along the rails: x, y, z and the way ahead. */
  private readonly rail: Float32Array;
  private readonly long: number;
  private readonly spots: readonly (readonly [number, number, number, number])[];
  /** Metres that the train has come, and when that was. */
  private way = 0;
  private then_ = 0;
  private readonly m = new Matrix4();
  private readonly at = new Vector3();
  private readonly to = new Vector3();
  private readonly up = new Vector3(0, 1, 0);
  private readonly turn = new Quaternion();
  private readonly one = new Vector3(1, 1, 1);
  private readonly clawAt = new Matrix4();

  constructor(side: Roadside, grain: DataTexture, time: { value: number }) {
    this.time = time;
    const b = new Batter();
    const { track } = side;
    const curve = new CatmullRomCurve3(COASTER.map(([x, z, y]) => new Vector3(x, y, z)), true, 'centripetal');
    this.long = curve.getLength();
    const steps = Math.round(this.long);
    curve.arcLengthDivisions = steps * 4;
    curve.updateArcLengths();
    this.rail = new Float32Array(steps * 6);
    for (let i = 0; i < steps; i++) {
      curve.getPointAt(i / steps, this.at).toArray(this.rail, i * 6);
      curve.getTangentAt(i / steps, this.to).toArray(this.rail, i * 6 + 3);
    }
    this.coaster(b, side, steps);
    this.swing(b);
    const water = this.basin(b, grain);
    const claw = this.crane(b, track);
    // Something to eat beside the road.
    const spot = KartTrack.createSpot();
    const along = (s: number, lat: number): Matrix4 => {
      track.sample(s, spot);
      return place(spot.x - spot.tz * lat, 0, spot.z + spot.tx * lat, Math.atan2(spot.tz * Math.sign(lat), -spot.tx * Math.sign(lat)));
    };
    let n = 0;
    for (const { m, x, z } of side.beside([track.fair[0] + 6, track.fair[1] - 4], 8.5, HALF_WIDTH + 2.1)) {
      if (!side.road(x, z, HALF_WIDTH + 1.6)) sweet(b, m, 3 + 0.7 * (n % 3), n % 4);
      n++;
    }
    for (const [s, lat, h] of [[track.fair[0] + 52, 12.5, 9], [track.fair[0] + 150, -11.5, 8], [track.fair[0] + 226, 12, 9]] as const) {
      const m = along(s, lat);
      if (!side.road(m.elements[12], m.elements[14], HALF_WIDTH + 3)) doughnuts(b, m, h);
    }

    // The things that move.
    const car = mergeGeometries([
      paint(new BoxGeometry(1.5, 0.5, 2).translate(0, 0.45, 0), 0xb3160f), paint(new CylinderGeometry(0.42, 0.75, 0.5, 4, 1).rotateY(Math.PI / 4).rotateX(Math.PI / 2).translate(0, 0.45, 1.15), 0xe0a21c), paint(new BoxGeometry(1.5, 0.75, 0.14).translate(0, 0.95, -0.93), 0xe0a21c), paint(new BoxGeometry(1.2, 0.2, 1.7).translate(0, 0.13, 0), 0x23262b),
      // Two people with their arms in the air.
      ...[-0.36, 0.36].flatMap((x, i) => [
        paint(new CylinderGeometry(0.17, 0.2, 0.55, 8).translate(x, 0.95, -0.4), [0x2f5f8f, 0xd8a12a][i]!), paint(new SphereGeometry(0.17, 10, 8).translate(x, 1.42, -0.4), 0xd49a74), paint(new SphereGeometry(0.18, 10, 6, 0, Math.PI * 2, 0, 1.7).rotateX(-0.4).translate(x, 1.45, -0.42), [0x3a2414, 0xa8722c][i]!),
        ...[-1, 1].map((hand) => paint(new CylinderGeometry(0.045, 0.055, 0.7, 6).translate(0, 0.35, 0).rotateZ(hand * -0.28).translate(x + hand * 0.17, 1.14, -0.4), 0xd49a74)),
      ]),
    ].map((g) => (g.index ? g.toNonIndexed() : g)));
    this.cars = new InstancedMesh(car, new MeshStandardMaterial({ vertexColors: true, roughness: 0.35 }), CARS);
    this.cars.name = 'Coaster';
    this.cars.frustumCulled = false;
    this.ducks = new InstancedMesh(duck(), new MeshStandardMaterial({ vertexColors: true, roughness: 0.2 }), 9);
    this.ducks.name = 'Ducks';
    this.ducks.frustumCulled = false;
    this.spots = [[0.5, -1, 8.2, 0.4], [-5, 2.6, 3.1, 1.2], [-3.6, -4.6, 2.6, 3.4], [5.4, 3.7, 2.8, 5.1], [5.9, -3.2, 2.2, 0.2], [1.2, 6.4, 2, 2.2], [-6.6, -1, 1.7, 4.2], [-1.4, 5, 1.5, 5.6], [2.4, -6.7, 1.9, 2.9]];
    this.update();
    this.parts = [...b.build(grain, time).filter((o) => o.geometry.attributes.position!.count > 0).flatMap((o) => chunks(o, 60)), this.cars, this.ducks, water, this.turning, claw];
  }

  /** White timber under red rails. */
  private coaster(b: Batter, side: Roadside, steps: number): void {
    const { rail } = this;
    const p = new Vector3();
    const ahead = new Vector3();
    const across = new Vector3();
    const lines: [Vector3[], Vector3[]] = [[], []];
    for (let i = 0; i < steps; i++) {
      p.fromArray(rail, i * 6);
      ahead.fromArray(rail, i * 6 + 3);
      across.set(-ahead.z, 0, ahead.x).normalize();
      if (i % 2 === 0) [-0.62, 0.62].forEach((k, n) => lines[n]!.push(p.clone().addScaledVector(across, k)));
      const m = place(p.x, p.y, p.z, Math.atan2(ahead.x, ahead.z));
      b.add(new BoxGeometry(1.9, 0.12, 0.2).translate(0, -0.12, 0), 0x8a5c34, TIMBER, m);
      if (i % 4 !== 0) continue;
      // A frame of posts, wide at its foot, with braces; over the road there is none.
      const wide = 0.95 + p.y * 0.1;
      if ([-wide, 0, wide].some((k) => side.road(p.x + across.x * k, p.z + across.z * k, HALF_WIDTH + 0.9))) continue;
      const high = p.y - 0.2;
      for (const k of [-1, 1]) b.add(new BoxGeometry(0.2, high, 0.2).translate(0, high / 2, 0).applyMatrix4(new Matrix4().makeShear(0, 0, -k * (wide - 0.8) / high, 0, 0, 0)).translate(k * wide, 0, 0), CREAM, TIMBER, place(p.x, 0, p.z, Math.atan2(ahead.x, ahead.z)));
      for (let y = 2.4; y < high - 0.6; y += 2.6) {
        const w = wide - ((wide - 0.8) * y) / high;
        b.add(new BoxGeometry(w * 2, 0.13, 0.13).translate(0, y, 0), CREAM, TIMBER, place(p.x, 0, p.z, Math.atan2(ahead.x, ahead.z)));
        const long = Math.hypot(w * 2, 2.6);
        b.add(new BoxGeometry(long, 0.1, 0.08).rotateZ(Math.atan2(2.6, w * 2) * (Math.round(y) % 2 === 0 ? 1 : -1)).translate(0, y - 1.3, 0.1), CREAM, TIMBER, place(p.x, 0, p.z, Math.atan2(ahead.x, ahead.z)));
      }
    }
    for (const line of lines) b.add(new TubeGeometry(new CatmullRomCurve3(line, true), steps, 0.09, 6, true), 0xb3160f, [0.35, 0.2, 0]);
    // Lamps along the edge.
    for (let i = 0; i < steps; i += 3) b.lamp(place(rail[i * 6]!, rail[i * 6 + 1]! - 0.34, rail[i * 6 + 2]!), 0.11);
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
    const mesh = new Mesh(mergeGeometries(roof.map((g) => (g.index ? g.toNonIndexed() : g))), new MeshStandardMaterial({ vertexColors: true, roughness: 0.55, side: 2 }));
    mesh.geometry.computeVertexNormals();
    mesh.name = 'SwingRide';
    this.turning.add(mesh);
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
    const mesh = new Mesh(mergeGeometries(steel.map((g) => (g.index ? g.toNonIndexed() : g))), new MeshStandardMaterial({ vertexColors: true, roughness: 0.25, metalness: 0.15 }));
    mesh.name = 'Claw';
    this.claw.add(mesh);
    this.claw.name = 'ClawRide';
    this.clawAt.copy(m);
    return this.claw;
  }

  update(): void {
    const t = this.time.value;
    const { rail, m, at, to, up, turn, one } = this;
    const steps = rail.length / 6;
    const dt = Math.min(0.1, Math.max(0, t - this.then_));
    this.then_ = t;
    // Slow over the tops, fast in the valleys.
    const high = rail[(Math.floor((this.way / this.long) * steps) % steps) * 6 + 1]!;
    this.way = (this.way + Math.sqrt(16 + 15 * Math.max(0, 15.6 - high)) * dt) % this.long;
    for (let k = 0; k < CARS; k++) {
      const f = ((((this.way - k * 2.75) / this.long + 1) % 1) * steps);
      const i = Math.floor(f) % steps;
      const j = (i + 1) % steps;
      const s = f - Math.floor(f);
      const mix = (n: number): number => rail[i * 6 + n]! + (rail[j * 6 + n]! - rail[i * 6 + n]!) * s;
      at.set(mix(0), mix(1), mix(2));
      to.set(at.x - mix(3), at.y - mix(4), at.z - mix(5));
      m.lookAt(at, to, up);
      turn.setFromRotationMatrix(m);
      this.cars.setMatrixAt(k, m.compose(at, turn, one));
    }
    this.cars.instanceMatrix.needsUpdate = true;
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
