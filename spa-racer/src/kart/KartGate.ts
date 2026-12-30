import { BoxGeometry, CylinderGeometry, ExtrudeGeometry, Matrix4, Mesh, MeshStandardMaterial, Path, PlaneGeometry, Shape, SphereGeometry, SRGBColorSpace, TorusGeometry, Vector3 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Picture } from '../core/Picture.ts';
import { CRUST, place, sheet, SKIN, STEEL, SUGAR, then, type Batter, type Skin } from './KartBatter.ts';

/** Yellow of brown sugar in its bag. */
const YELLOW = 0xe8b923;
const GREEN = 0x234e3d;
const STONE = 0xb7a88b;
const PLASTER: Skin = [0.55, 0, 0];
const ROUGH: Skin = [0.86, 0, 0];
const IRON: Skin = [0.4, 0.6, 0];
/** Middle of a pillar, height of the wall in the middle, how deep it is, and the opening. */
export const GATE = { half: 12.4, low: 7.1, deep: 7, r: 5.75, foot: 1 } as const;
/** From here outwards the wall stands beside the head of the boy. */
const CHEEK = 4.15;

/** The top of the wall: low in the middle, high beside his ears, and in a bow down to the pillars. */
function crest(x: number): number {
  const ax = Math.abs(x);
  if (ax < CHEEK) return GATE.low;
  const t = Math.min(1, (ax - CHEEK) / 4.2);
  return 9.7 + 1.9 * (1 - Math.sin((t * Math.PI) / 2));
}

/** What is written on it, and on the chip stand, one below the other. */
const WORDS = ['SMAKELIJK', 'WAFFLETOWN', 'Frituur'] as const;

function letters(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  [c.width, c.height] = [1024, 576];
  const g = c.getContext('2d')!;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  WORDS.forEach((word, k) => {
    const y = 96 + k * 192;
    const painted = k === 2;
    g.font = painted ? 'italic 800 168px "Barlow Condensed", "Arial Narrow", sans-serif' : '800 164px "Barlow Condensed", "Arial Narrow", sans-serif';
    g.letterSpacing = painted ? '2px' : '8px';
    // Cut out of the plaster: light on the lower edge, dark above.
    for (const [dy, style] of painted ? [[5, '#0c2018'], [0, '#f4dfa0']] as const : [[5, '#ffe58a'], [-3, '#6b4307'], [0, '#4a2a10']] as const) {
      g.fillStyle = style;
      g.fillText(word, 512, y + dy, 980);
    }
  });
  return c;
}

/** A lantern of iron and yellow glass, `h` high, hanging or standing on the origin of `m`. */
function lantern(b: Batter, m: Matrix4, h: number): void {
  b.add(new CylinderGeometry(h * 0.27, h * 0.17, h * 0.62, 6, 1, true).translate(0, h * 0.36, 0), 0x1b1d1c, IRON, then(m, new Matrix4().makeScale(1.04, 1, 1.04)));
  b.lamp(then(m, new Matrix4().makeTranslation(0, h * 0.37, 0), new Matrix4().makeScale(1, 1.25, 1)), h * 0.265);
  b.add(new CylinderGeometry(h * 0.05, h * 0.34, h * 0.24, 6).translate(0, h * 0.8, 0), 0x1b1d1c, IRON, m);
  b.add(new SphereGeometry(h * 0.06, 8, 6).translate(0, h * 0.96, 0), 0x1b1d1c, IRON, m);
  b.add(new CylinderGeometry(h * 0.2, h * 0.12, h * 0.08, 6), 0x1b1d1c, IRON, m);
}

/** The entrance of Waffletown: a yellow wall with a tunnel, on which the boy leans. `m` stands in its middle, +Z towards whoever is coming. */
export function buildGate(b: Batter, m: Matrix4, stand: Matrix4): Mesh {
  const { half, low, deep, r, foot } = GATE;
  const body = new Shape();
  body.moveTo(-half, -0.4);
  body.lineTo(half, -0.4);
  for (let k = 0; k <= 16; k++) {
    const x = half + ((CHEEK - half) * k) / 16;
    body.lineTo(x, crest(x));
  }
  body.lineTo(CHEEK - 0.02, low);
  body.lineTo(-CHEEK + 0.02, low);
  for (let k = 16; k >= 0; k--) {
    const x = half + ((CHEEK - half) * k) / 16;
    body.lineTo(-x, crest(x));
  }
  body.closePath();
  const hole = new Path();
  hole.moveTo(-r, -0.4);
  hole.lineTo(-r, foot);
  for (let k = 1; k <= 32; k++) hole.lineTo(-r * Math.cos((k / 32) * Math.PI), foot + r * Math.sin((k / 32) * Math.PI));
  hole.lineTo(r, -0.4);
  hole.closePath();
  body.holes.push(hole);
  b.add(new ExtrudeGeometry(body, { depth: deep, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 2 }).translate(0, 0, -deep / 2), YELLOW, PLASTER, m);

  // The tunnel is lined with waffle.
  const lining = r - 0.02;
  b.face((u, v, depth, out) => {
    const a = u * Math.PI;
    return out.set(-Math.cos(a) * (lining - 0.3 + depth), foot + Math.sin(a) * (lining - 0.3 + depth), (v - 0.5) * (deep + 0.3)).applyMatrix4(m);
  }, { cols: 22, rows: 8, crust: CRUST.golden, pit: 0.24, ridge: 0.12 });
  for (const x of [-1, 1]) b.add(new BoxGeometry(0.3, foot + 0.4, deep + 0.3).translate(x * (r - 0.15), foot / 2 - 0.2, 0), STONE, ROUGH, m);
  for (const z of [-2.4, 0, 2.4]) for (const a of [-0.8, 0.8]) lantern(b, then(m, place(Math.sin(a) * (r - 0.75), foot + Math.cos(a) * (r - 0.75) - 0.35, z)), 0.75);

  for (const end of [-1, 1]) {
    const front = then(m, place(0, 0, (end * deep) / 2, end > 0 ? 0 : Math.PI));
    // Round the opening an arch of cut stones, some a little further out than others.
    for (let k = 0; k < 19; k++) {
      const a = ((k + 0.5) / 19) * Math.PI;
      b.add(new BoxGeometry(0.62, 0.93, 0.42 + 0.1 * (k % 2)).translate(r + 0.28, 0, 0.1).rotateZ(a).translate(0, foot, 0), k % 3 === 0 ? 0xa8977a : STONE, ROUGH, front);
    }
    for (const x of [-1, 1]) b.add(new BoxGeometry(0.62, foot + 0.4, 0.5).translate(x * (r + 0.28), foot / 2 - 0.2, 0.1), STONE, ROUGH, front);
    // A plinth, and a moulding that follows the top.
    for (const x of [-1, 1]) {
      b.add(new BoxGeometry(half - r - 0.6, 1.1, 0.24).translate(x * ((half + r + 0.6) / 2), 0.5, 0.08), 0x9d8c6e, ROUGH, front);
      b.add(sheet(28, 8, (u, v, out) => {
        const at = CHEEK + 0.05 + u * (half - CHEEK - 0.6);
        const q = v * Math.PI * 2;
        return out.set(x * at, crest(at) - 0.18 + Math.sin(q) * 0.24, 0.08 + Math.cos(q) * 0.26);
      }), 0xf0d27a, PLASTER, front);
    }
  }
  // Icing sugar lies on every ledge.
  for (const x of [-1, 1]) b.add(sheet(26, 8, (u, v, out) => {
    const at = CHEEK + 0.1 + u * (half - CHEEK - 1.2);
    const q = v * 2 - 1;
    return out.set(x * at, crest(at) + 0.04 + 0.3 * (1 - q * q) * (0.75 + 0.25 * Math.sin(u * 17)), q * (deep / 2 + 0.12 + 0.12 * Math.sin(u * 23)));
  }), SUGAR, SKIN.sugar, m);

  // Pillars of stone with a ball on top and a lantern in front.
  for (const x of [-1, 1]) {
    const pillar = then(m, place(x * half, 0, 0.4));
    const top = then(pillar, place(0, -1, 0));
    for (let k = 0; k < 10; k++) b.add(new BoxGeometry(2.5 - 0.12 * (k % 2), 0.99, deep + 0.7 - 0.12 * (k % 2)).translate(0, k + 0.4, 0), [STONE, 0xa99a7e, 0xc0b195][(k * 2 + (x > 0 ? 1 : 0)) % 3]!, ROUGH, pillar);
    b.add(new BoxGeometry(3, 0.35, deep + 1.2).translate(0, 11.05, 0), 0xc4b698, ROUGH, top);
    b.add(new BoxGeometry(2.5, 0.3, deep + 0.7).translate(0, 11.35, 0), STONE, ROUGH, top);
    b.heap(then(top, place(0, 11.45, deep / 2 - 1)), 1.25, 0.3);
    b.add(new CylinderGeometry(0.45, 0.7, 0.5, 16).translate(0, 11.7, deep / 2 - 1), STONE, ROUGH, top);
    b.add(new SphereGeometry(0.95, 24, 18).translate(0, 12.7, deep / 2 - 1), 0xc4b698, ROUGH, top);
    b.add(new SphereGeometry(0.98, 20, 6, 0, Math.PI * 2, 0, 0.8).translate(0, 12.72, deep / 2 - 1), SUGAR, SKIN.sugar, top);
    const arm = then(pillar, place(0, 7.2, deep / 2 + 0.4));
    b.add(new TorusGeometry(0.45, 0.06, 6, 14, Math.PI / 2).rotateY(-Math.PI / 2).translate(0, 0, 0), 0x1b1d1c, IRON, arm);
    lantern(b, then(arm, place(0, -0.1, 0.5)), 1.25);
    for (const [px, pz, size] of [[-1.6, deep / 2 + 0.9, 1.5], [0.6, deep / 2 + 1.1, 1.1]] as const) b.heap(then(pillar, place(x * px, 0, pz)), size, size * 0.42);
  }

  frituur(b, stand);

  const map = new Picture(letters(), SRGBColorSpace, 8);
  const word = (k: number, w: number, at: Matrix4): PlaneGeometry => {
    const g = new PlaneGeometry(w, (w * 192) / 1024);
    const uv = g.attributes.uv!;
    for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - (k + 1 - uv.getY(i)) / 3);
    return g.applyMatrix4(at) as PlaneGeometry;
  };
  const name = new Mesh(mergeGeometries([
    word(0, 4.4, then(m, place(-8.95, 8.75, deep / 2 + 0.1))),
    word(1, 4.4, then(m, place(8.95, 8.75, deep / 2 + 0.1))),
    word(1, 6.4, then(m, place(-8, 8.4, -deep / 2 - 0.1, Math.PI))),
    word(2, 3.3, then(stand, place(0, 4.28, 1.92))),
  ]), new MeshStandardMaterial({ map, alphaTest: 0.4, roughness: 0.55 }));
  name.name = 'TownName';
  return name;
}

/** A chip stand of green wood under a roof of zinc, with a row of bulbs; +Z is where one orders. */
function frituur(b: Batter, m: Matrix4): void {
  const [w, h, d] = [5.4, 3, 3.2];
  const wood: Skin = [0.36, 0, 0];
  b.add(new BoxGeometry(w + 0.3, 0.35, d + 0.3).translate(0, 0.12, 0), 0x162f25, wood, m);
  b.add(new BoxGeometry(w, h, d).translate(0, h / 2 + 0.25, 0), GREEN, wood, m);
  // Panels with a frame, on all sides.
  for (let side = 0; side < 4; side++) {
    const [wide, out] = side % 2 === 0 ? [w, d / 2] : [d, w / 2];
    const at = then(m, place(0, 0, 0, (side * Math.PI) / 2));
    const n = Math.round(wide / 1.05);
    for (let k = 0; k <= n; k++) b.add(new BoxGeometry(0.13, h, 0.1).translate((k / n - 0.5) * (wide - 0.05), h / 2 + 0.25, out + 0.03), 0x2f6a52, wood, at);
    for (const y of [0.35, 1.25, h + 0.16]) b.add(new BoxGeometry(wide, 0.13, 0.12).translate(0, y, out + 0.03), 0x2f6a52, wood, at);
    // Bulbs under the edge of the roof.
    for (let k = 0; k < wide * 2.2; k++) b.lamp(then(at, place((k + 0.5) / 2.2 - wide / 2, h + 0.34, out + 0.33)), 0.07);
  }
  // The hatch with light behind it, somebody's pots of sauce, and a counter.
  b.shine([[-1.9, 1.35], [1.9, 1.35], [1.9, 2.85], [-1.9, 2.85]].map(([x, y]) => new Vector3(x, y, d / 2 + 0.1).applyMatrix4(m)) as [Vector3, Vector3, Vector3, Vector3]);
  for (const x of [-0.65, 0.65]) b.add(new BoxGeometry(0.08, 1.5, 0.08).translate(x, 2.1, d / 2 + 0.12), GREEN, wood, m);
  b.add(new BoxGeometry(4.1, 0.1, 0.75).translate(0, 1.32, d / 2 + 0.42), STEEL, SKIN.steel, m);
  for (const [x, colour] of [[-1.6, 0xc0271d], [-1.35, 0xf2e9cf], [-1.1, 0xe0a51e], [1.3, 0xf2e9cf], [1.55, 0xb8231f]] as const) {
    b.add(new CylinderGeometry(0.08, 0.1, 0.34, 10).translate(x, 1.54, d / 2 + 0.5), colour, [0.3, 0, 0], m);
    b.add(new CylinderGeometry(0.012, 0.05, 0.14, 8).translate(x, 1.77, d / 2 + 0.5), colour, [0.3, 0, 0], m);
  }
  // An awning in stripes with a scalloped edge.
  for (let k = 0; k < 11; k++) {
    const x = (k - 5) * 0.42;
    const colour = k % 2 === 0 ? 0x2f7a5c : 0xf0e6cc;
    b.add(new BoxGeometry(0.42, 0.04, 1.3).rotateX(0.38).translate(x, 2.92, d / 2 + 0.72), colour, SKIN.cloth, m);
    b.add(new CylinderGeometry(0.21, 0.21, 0.035, 14, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2 * 3).translate(x, 2.68, d / 2 + 1.33), colour, SKIN.cloth, m);
  }
  // The roof goes up in a bow, under a layer of sugar.
  for (const [lift, colour, skin] of [[0, 0x6f8076, [0.45, 0.5, 0]], [0.06, SUGAR, SKIN.sugar]] as const) b.add(sheet(28, 8, (u, v, out) => {
    const a = u * Math.PI * 2;
    const k = lift > 0 ? v * (0.62 + 0.2 * Math.sin(a * 3)) : v;
    const square = 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)));
    const flat = 1 + (square - 1) * k * k;
    return out.set(Math.cos(a) * flat * k * (w / 2 + 0.45), h + 0.42 + lift + 1.05 * (1 - k * k) ** 0.8, -Math.sin(a) * flat * k * (d / 2 + 0.45));
  }), colour, skin, m);
  b.add(new BoxGeometry(3.7, 0.9, 0.14).translate(0, 4.28, 1.82), 0x183c2e, wood, m);
  b.add(new BoxGeometry(3.86, 1.06, 0.08).translate(0, 4.28, 1.78), 0xd8b45a, [0.35, 0.7, 0], m);
}
