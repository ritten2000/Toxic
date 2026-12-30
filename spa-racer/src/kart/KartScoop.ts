import { CylinderGeometry, Color, Matrix4, Mesh, MeshStandardMaterial, SphereGeometry, Vector3, type DataTexture, type Object3D } from 'three';
import { Batter, CRUST, place, sheet, SKIN, then, type Form } from './KartBatter.ts';
import { chunks } from './KartChunks.ts';
import { HALF_WIDTH, TOWER } from './KartTrack.ts';
import type { Roadside } from './Roadside.ts';
import { sweep } from './Sweep.ts';

/** The cone: how high its rim is and how wide, and how high the ice on it stands. */
const CONE = { high: 15.4, foot: 1.5, r: 7.4, ice: 15.5 } as const;
/** Rise of the road per metre away from the cone. */
const LEAN = 0.16;
const SPRINKLES = [0xe23b4e, 0xf6c21e, 0x3a9fd0, 0x58a848, 0xf4efe4, 0xe57fb0];

/** Soft ice in a wafer as high as a church, with the road wound round it. */
export function buildScoop(side: Roadside, grain: DataTexture, time: { value: number }): Object3D[] {
  const { track } = side;
  const b = new Batter();
  const here = place(TOWER.x, 0, TOWER.z);
  const wide = (y: number): number => CONE.foot + (CONE.r - CONE.foot) * (y / CONE.high) ** 0.8;
  const wall: Form = (u, v, depth, out) => {
    const a = -(u * Math.PI * 2 + v * 1.1);
    const q = wide(v * CONE.high) - depth;
    return out.set(Math.cos(a) * q, v * CONE.high, Math.sin(a) * q).applyMatrix4(here);
  };
  b.face(wall, { cols: 26, rows: 15, crust: CRUST.crisp, pit: 0.42, ridge: 0.12, lit: (c, r) => (c * 7 + r * 5) % 11 === 0 });
  for (const [y, r, h] of [[CONE.high, CONE.r + 0.75, 1.5], [0.35, CONE.foot + 1.5, 0.7]] as const) b.bake(new CylinderGeometry(r, r * 0.95, h, 48, 1, y > 1 ? true : false).translate(0, y, 0), 0xc58236, here);
  // The ice comes out of the machine in one thick turn after the other.
  const turns = 5;
  const top = CONE.high + 0.2;
  const body = (t: number): number => (CONE.r + 0.7) * (1 - t ** 1.35) ** 0.72 + 0.05;
  const skin = (u: number, v: number, out: Vector3, more = 0): Vector3 => {
    const a = u * Math.PI * 2;
    const p = (((v * turns - u) % 1) + 1) % 1;
    const bulge = Math.sqrt(Math.max(0, 1 - (2 * p - 1) ** 2));
    const q = body(v) * (0.78 + 0.27 * bulge) + more;
    return out.set(Math.cos(a) * q + 0.7 * v ** 4, top + v * CONE.ice, -Math.sin(a) * q);
  };
  const ice = sheet(72, 110, (u, v, out) => skin(u, v, out));
  const at = ice.attributes.position!;
  const rgb = new Float32Array(at.count * 3);
  const [vanilla, pink] = [new Color(0xf6e9c8), new Color(0xe88ea0)];
  const c = new Color();
  for (let v = 0; v < at.count; v++) {
    const [u, h] = [(v % 73) / 72, Math.floor(v / 73) / 110];
    // Two flavours that lie side by side.
    const p = (((h * turns - u) % 1) + 1) % 1;
    c.copy(vanilla).lerp(pink, Math.min(1, Math.max(0, (Math.abs(p - 0.5) - 0.24) * 14))).toArray(rgb, v * 3);
  }
  ice.applyMatrix4(here);
  b.coat(ice, rgb, SKIN.ice);
  // Chocolate sauce that runs down in tongues, and sprinkles all over.
  b.add(sheet(84, 26, (u, v, out) => {
    const a = u * Math.PI * 2;
    const reach = 0.36 + 0.2 * Math.max(0, Math.sin(a * 6 + 1)) + 0.14 * Math.sin(a * 11);
    return skin(u, 1 - v * reach, out, 0.16 * (1 - v ** 8));
  }), 0x3a1808, SKIN.chocolate, here);
  const p = new Vector3();
  const q = new Vector3();
  for (let k = 0; k < 260; k++) {
    const [u, v] = [b.random(), b.random() ** 0.8 * 0.9];
    skin(u, v, p, 0.14);
    skin(u + 0.01, v + 0.01, q, 0.14);
    const m = new Matrix4().makeRotationY(b.random() * 6).multiply(new Matrix4().makeRotationZ(1 + b.random())).setPosition(p.x, p.y, p.z);
    b.add(new CylinderGeometry(0.1, 0.1, 0.75, 6), SPRINKLES[k % SPRINKLES.length]!, SKIN.butter, then(here, m));
  }
  // A cherry, two rolled wafers and a flake.
  const crown = then(here, place(0.7, top + CONE.ice, 0));
  b.add(new SphereGeometry(1.5, 26, 18), 0xa30914, [0.06, 0, 0], then(crown, place(0, 0.9, 0)));
  b.rod(then(crown, new Matrix4().makeTranslation(0, 2.2, 0), new Matrix4().makeRotationZ(-0.35)), 0.09, 2.6, 0x4b5a1e, SKIN.leaf);
  for (const [turn, lean, long] of [[0.5, 0.42, 9], [1.0, 0.56, 8]] as const) {
    const roll = then(here, place(0, top + 5.4, 0, turn), new Matrix4().makeTranslation(3.6, 0, 0), new Matrix4().makeRotationZ(-lean));
    b.bake(new CylinderGeometry(0.72, 0.72, long, 18, 1, true).translate(0, long / 2, 0), 0xc98a3e, roll);
    b.bake(new CylinderGeometry(0.5, 0.5, long * 0.98, 14, 1, false).translate(0, long / 2, 0), 0x8a5220, roll);
    for (let k = 0; k < 6; k++) b.add(new CylinderGeometry(0.75, 0.75, 0.3, 18, 1, true).translate(0, 1 + k * (long / 6), 0), 0x4a2210, SKIN.chocolate, roll);
  }
  // Biscuit arms carry the road, dipped in chocolate where they leave the cone.
  for (let k = 0; k <= TOWER.turns * 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    // Just under the road, which leans towards the cone.
    const from = wide(Math.max(0, (k / 8) * TOWER.rise - 1.6)) - 0.5;
    const y = 0.25 + (k / 8) * TOWER.rise - LEAN * (TOWER.r - from) - 0.9;
    if (y < 0.5) continue;
    const arm = then(here, new Matrix4().makeRotationY(Math.PI / 2 - a), new Matrix4().makeTranslation(from, y, 0), new Matrix4().makeRotationZ(Math.atan(LEAN) - Math.PI / 2));
    const long = TOWER.r + HALF_WIDTH + 0.4 - from;
    b.bake(new CylinderGeometry(0.3, 0.38, long, 12).translate(0, long / 2, 0), 0xc98a3e, arm);
    b.add(new CylinderGeometry(0.42, 0.45, 2, 12).translate(0, 1, 0), 0x3a1808, SKIN.chocolate, arm);
  }
  // Lamps under the edges of the road, where otherwise it would be dark.
  const lie = new Matrix4();
  for (let s = track.tower[0] + 12; s < track.court[0]; s += 2.4) for (const hand of [-1, 1]) {
    const { elements } = track.frame(s, hand * (HALF_WIDTH + 0.36), -0.12, lie);
    b.lamp(place(elements[12], elements[13], elements[14]), 0.12);
  }
  const under = new Mesh(
    sweep(track, [[-HALF_WIDTH - 0.3, -0.42], [0, -0.55], [HALF_WIDTH + 0.3, -0.42]], Math.round((track.tower[0] + 14) / track.spacing), Math.round((track.court[0] + 10) / track.spacing)),
    new MeshStandardMaterial({ color: 0xc48640, roughness: 0.75, side: 2, emissive: 0x7a4310, emissiveIntensity: 0.4 }),
  );
  under.name = 'Wafer';
  return [...b.build(grain, time).filter((o) => o.geometry.attributes.position!.count > 0).flatMap((o) => chunks(o, 60)), under];
}
