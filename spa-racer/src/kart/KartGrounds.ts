import { BoxGeometry, ConeGeometry, CylinderGeometry, type DataTexture, type Matrix4, type Object3D, SphereGeometry, TorusGeometry, Vector3 } from 'three';
import { Batter, place, type Skin, sheet, then } from './KartBatter.ts';
import { type Bulb, lampLight, lamps } from './KartBulbs.ts';
import { chunks } from './KartChunks.ts';

const CLOTH: Skin = [0.9, 0, 0.05];
const PAINT: Skin = [0.35, 0, 0];
const METAL: Skin = [0.3, 0.75, 0];
const [RED, CREAM, GOLD, NAVY] = [0xa01319, 0xece0c4, 0xd39a34, 0x17305e] as const;

/** What stands between the large things of the fair: a tent in stripes, somewhere to show how strong one is, and the caravans of those who live here. */
export function buildGrounds(grain: DataTexture, time: { value: number }): Object3D[] {
  const b = new Batter();
  const lights: Bulb[] = [];
  const light = (m: Matrix4, x: number, y: number, z: number, size: number, colour: number, turn: number): void => {
    lights.push({ at: new Vector3(x, y, z).applyMatrix4(m), size, colour, turn });
  };

  /** A round tent with a crown, its cloth hanging from the top. */
  const tent = (m: Matrix4, r: number, wall: number, high: number, parts: number, other: number): void => {
    for (let k = 0; k < parts; k++) {
      const [a0, a1] = [(k / parts) * Math.PI * 2, ((k + 1) / parts) * Math.PI * 2];
      const colour = k % 2 ? CREAM : other;
      b.add(sheet(4, 9, (u, v, out) => {
        const a = a0 + (a1 - a0) * u;
        const far = r * (1 - v) + 0.25 * v;
        // It hangs through, and bulges a little between two seams.
        return out.set(Math.cos(a) * far, wall + (high - wall) * v ** 1.45 + 0.2 * Math.sin(u * Math.PI) * (1 - v), Math.sin(a) * far);
      }), colour, CLOTH, m);
      b.add(sheet(4, 2, (u, v, out) => {
        const a = a0 + (a1 - a0) * u;
        const far = r * (1 - 0.03 * v);
        return out.set(Math.cos(a) * far, wall * (1 - v), Math.sin(a) * far);
      }), k % 2 ? 0xd8cba9 : 0x7c0d12, CLOTH, m);
      b.add(sheet(6, 2, (u, v, out) => {
        const a = a0 + (a1 - a0) * u;
        return out.set(Math.cos(a) * (r + 0.1), wall + 0.1 - v * (0.35 + 0.55 * Math.sin(u * Math.PI)), Math.sin(a) * (r + 0.1));
      }), k % 2 ? other : GOLD, CLOTH, m);
      for (let i = 1; i <= 9; i++) {
        const v = i / 10;
        const far = r * (1 - v) + 0.25 * v + 0.1;
        light(m, Math.cos(a0) * far, wall + (high - wall) * v ** 1.45 + 0.12, Math.sin(a0) * far, 0.12, k % 2 ? 0xffc46a : 0xff7a3a, i + k);
      }
      light(m, Math.cos(a0) * (r + 0.2), wall + 0.1, Math.sin(a0) * (r + 0.2), 0.15, 0xffe0a0, -1);
    }
    b.add(new CylinderGeometry(0.09, 0.09, 3, 8).translate(0, high + 1.2, 0), GOLD, METAL, m);
    b.add(new SphereGeometry(0.35, 14, 10).translate(0, high + 2.8, 0), GOLD, METAL, m);
    b.add(new ConeGeometry(0.5, 2, 3).scale(1, 1, 0.08).rotateZ(-Math.PI / 2).translate(1, high + 2, 0), other, CLOTH, m);
  };
  tent(place(-152, 0, 2), 12, 4.2, 15, 20, RED);
  tent(place(-178, 0, 34), 6.5, 3.2, 9, 14, NAVY);
  tent(place(-132, 0, 30), 5.5, 3, 8, 12, 0x1d6b58);

  // Who strikes hard enough makes the light run up to the bell.
  const strength = place(-181, 0, -27, 2.5);
  b.add(new BoxGeometry(1.5, 15, 0.5).translate(0, 7.5, 0), RED, PAINT, strength);
  b.add(new BoxGeometry(0.95, 14, 0.1).translate(0, 7.3, 0.28), CREAM, PAINT, strength);
  for (let k = 0; k < 11; k++) b.add(new BoxGeometry(k % 5 ? 0.35 : 0.7, 0.09, 0.05).translate(0, 1.6 + k * 1.15, 0.35), k > 8 ? RED : 0x1c1c20, PAINT, strength);
  for (let k = 0; k < 26; k++) for (const x of [-0.68, 0.68]) light(strength, x, 0.9 + k * 0.53, 0.32, 0.11, k > 20 ? 0xff3b22 : 0xffd27a, k);
  b.add(new SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 15.1, 0), GOLD, METAL, strength);
  b.add(new CylinderGeometry(0.9, 1.1, 0.7, 20).translate(0, 0.35, 2.3), 0x3a2416, PAINT, strength);
  const hammer = then(strength, place(1.9, 0, 2.3), place(0, 0, 0));
  b.add(new CylinderGeometry(0.07, 0.07, 2.4, 8).translate(0, 1.2, 0), 0x8a5a2c, PAINT, hammer);
  b.add(new CylinderGeometry(0.34, 0.34, 0.9, 16).rotateZ(Math.PI / 2).translate(0, 2.4, 0), 0x3a2416, PAINT, hammer);

  // Caravans with lit windows, and a line of lamps from one to the next.
  const vans = [[-183, 8, 1.5, 0xd9c9a0], [-174, 14, 0.9, 0x7fa9b8], [-126, 8, -0.4, 0xd99a86], [-118, 22, -1.1, 0xe0d4b4], [-160, 32, 0.2, 0x9db38a], [-142, -24, 2.9, 0xd9c9a0]] as const;
  for (const [x, z, turn, colour] of vans) {
    const m = place(x, 0, z, turn);
    b.add(new BoxGeometry(6, 2.3, 2.5).translate(0, 1.85, 0), colour, PAINT, m);
    b.add(new CylinderGeometry(1.27, 1.27, 6, 18, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).scale(1, 0.45, 1).translate(0, 3, 0), CREAM, PAINT, m);
    b.add(new BoxGeometry(6.04, 0.34, 2.54).translate(0, 1.25, 0), 0x8b2a12, PAINT, m);
    for (const side of [-1, 1]) {
      for (const at of [-1.9, 1.7]) b.add(new BoxGeometry(1.2, 0.8, 0.05).translate(at, 2.3, side * 1.27), 0xffc772, [0.4, 0, 0.55], m);
      b.add(new BoxGeometry(0.8, 1.8, 0.05).translate(-0.1, 1.75, side * 1.27), 0x5b3a22, PAINT, m);
      for (const at of [-0.9, 0.9]) b.add(new TorusGeometry(0.32, 0.13, 7, 16).translate(at, 0.42, side * 1.1), 0x141416, PAINT, m);
      for (let k = 0; k <= 10; k++) light(m, -3 + k * 0.6, 3.05, side * 1.34, 0.08, k % 2 ? 0xffc46a : 0xff6a4a, k);
    }
  }
  return [...b.build(grain, time).filter((o) => o.geometry.attributes.position!.count > 0).flatMap((o) => chunks(o, 60)), lamps(lights, lampLight(time))];
}
