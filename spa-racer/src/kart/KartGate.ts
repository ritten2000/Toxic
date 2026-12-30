import { BoxGeometry, ExtrudeGeometry, type Matrix4, Path, Shape, SphereGeometry, TorusGeometry } from 'three';
import { place, then, type Batter, type Skin } from './KartBatter.ts';

/** Yellow of brown sugar in its bag. */
export const YELLOW = 0xe8b923;
const PLASTER: Skin = [0.5, 0, 0];
/** Half its width, its height, how deep it is, and the opening. */
export const GATE = { half: 10.4, high: 10.6, deep: 9, r: 6.1, foot: 2.6 } as const;

/** A tunnel through a yellow monument, over a straight part of the road. `m` stands in its middle, +Z towards whoever is coming. */
export function buildGate(b: Batter, m: Matrix4): void {
  const { half, high, deep, r, foot } = GATE;
  const body = new Shape();
  body.moveTo(-half, -0.3);
  body.lineTo(half, -0.3);
  // Steps on both shoulders, as on the houses of Bruges.
  for (const [x, y] of [[half, 7.4], [half - 1.3, 7.4], [half - 1.3, 9], [half - 2.6, 9], [half - 2.6, high]] as const) body.lineTo(x, y);
  for (const [x, y] of [[half - 2.6, high], [half - 2.6, 9], [half - 1.3, 9], [half - 1.3, 7.4], [half, 7.4]] as const) body.lineTo(-x, y);
  body.closePath();
  const hole = new Path();
  hole.moveTo(-r, -0.3);
  hole.lineTo(-r, foot);
  for (let k = 1; k <= 28; k++) hole.lineTo(-r * Math.cos((k / 28) * Math.PI), foot + r * Math.sin((k / 28) * Math.PI));
  hole.lineTo(r, -0.3);
  hole.closePath();
  body.holes.push(hole);
  b.add(new ExtrudeGeometry(body, { depth: deep, bevelEnabled: true, bevelSize: 0.1, bevelThickness: 0.1, bevelSegments: 2 }).translate(0, 0, -deep / 2), YELLOW, PLASTER, m);
  for (const end of [-1, 1]) {
    const front = then(m, place(0, 0, (end * deep) / 2, end > 0 ? 0 : Math.PI));
    // Mouldings round the opening, cream and dark, with a keystone.
    b.add(new TorusGeometry(r + 0.45, 0.32, 10, 44, Math.PI).translate(0, foot, 0.1), 0xf1e6c8, PLASTER, front);
    b.add(new TorusGeometry(r + 0.95, 0.14, 8, 44, Math.PI).translate(0, foot, 0.12), 0x234e3d, PLASTER, front);
    for (const x of [-1, 1]) {
      b.add(new BoxGeometry(0.72, foot + 0.3, 0.6).translate(x * (r + 0.48), foot / 2 - 0.1, 0.05), 0xf1e6c8, PLASTER, front);
      b.add(new BoxGeometry(1.1, 0.4, 0.85).translate(x * (r + 0.5), foot - 0.05, 0.1), 0xf1e6c8, PLASTER, front);
      b.add(new BoxGeometry(1.2, 0.7, 0.9).translate(x * (r + 0.5), 0.3, 0.1), 0x8d7a5c, PLASTER, front);
      // Blocks up the corners.
      for (let k = 0; k < 8; k++) b.add(new BoxGeometry(k % 2 === 0 ? 1.5 : 1, 0.8, 0.22).translate(x * (half - (k % 2 === 0 ? 0.72 : 0.47)), 0.55 + k * 0.92, 0.1), 0xd39d16, PLASTER, front);
      for (const [px, py] of [[half - 0.65, 7.6], [half - 1.95, 9.2]] as const) b.add(new BoxGeometry(1.5, 0.26, 0.5).translate(x * px, py, 0), 0xf1e6c8, PLASTER, front);
      b.lamp(then(front, place(x * (r + 2.3), 4.6, 0.55)), 0.34);
      b.add(new SphereGeometry(0.2, 10, 8).translate(x * (r + 2.3), 5.1, 0.45), 0x16271f, PLASTER, front);
    }
    b.add(new BoxGeometry(1.3, 1.7, 0.75).translate(0, foot + r + 0.45, 0.12), 0xf1e6c8, PLASTER, front);
  }
  // Ribs and lamps inside, so that it is a room and no black hole.
  for (const z of [-2.7, 0, 2.7]) b.add(new TorusGeometry(r, 0.2, 8, 40, Math.PI).translate(0, foot, z), 0xc58f12, PLASTER, m);
  for (const z of [-3.6, -1.35, 1.35, 3.6]) for (const a of [-0.62, 0.62]) b.lamp(then(m, place(Math.sin(a) * (r - 0.12), foot + Math.cos(a) * (r - 0.12), z)), 0.2);
}
