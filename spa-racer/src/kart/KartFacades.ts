import { BoxGeometry, CatmullRomCurve3, ConeGeometry, CylinderGeometry, ExtrudeGeometry, LatheGeometry, Mesh, MeshStandardMaterial, Path, PlaneGeometry, Shape, SphereGeometry, SRGBColorSpace, TorusGeometry, TubeGeometry, Vector2, Vector3 } from 'three';
import { Picture } from '../core/Picture.ts';
import { place, type Skin, SKIN, then } from './KartBatter.ts';
import { Mason } from './KartBrussels.ts';
import { bowler } from './KartFolly.ts';

const STONE: Skin = [0.86, 0, 0];
const ROUGH: Skin = [0.95, 0, 0];
const PAINT: Skin = [0.4, 0, 0];
const GILT: Skin = [0.34, 0.55, 0];
const GOLD = 0xd9a53c;
/** The sand-coloured stone of the drawings, its lighter mouldings, and the blue stone at the foot. */
const SAND = 0xd9c49a;
const PALE = 0xe9dab8;
const BLUE = 0x7d8288;
const BRICK = 0x94705c;
const SLATE = 0x3b4048;
const IRON = 0x1b1d20;
const WOOD = 0x8a4e24;
const PINE = 0xb98a50;

const [WIDE, DEEP] = [6.1, 6.5];
/** Where the wall of a front stands. */
const Z = DEEP / 2 - 0.4;

/** A window under a low arch, back in the wall, with a moulding round it and a stone in the middle. */
function arched(k: Mason, x: number, y: number, w: number, h: number, z: number, rise: number, rich = false): void {
  const [half, out] = [w / 2, 0.15];
  const ring = new Shape();
  ring.moveTo(x - half - out, y - 0.05);
  ring.lineTo(x - half - out, y + h - rise);
  ring.absellipse(x, y + h - rise, half + out, rise + out, Math.PI, 0, true);
  ring.lineTo(x + half + out, y - 0.05);
  const hole = new Path();
  hole.moveTo(x - half, y);
  hole.lineTo(x - half, y + h - rise);
  hole.absellipse(x, y + h - rise, half, rise, Math.PI, 0, true);
  hole.lineTo(x + half, y);
  ring.holes.push(hole);
  k.b.add(new ExtrudeGeometry(ring, { depth: 0.2, bevelEnabled: false, curveSegments: 8 }).translate(0, 0, z), PALE, STONE);
  k.glass.pane(w + 0.06, h + 0.04, x, y, z + 0.03);
  const panes = w > 1.4 ? 3 : 2;
  for (let c = 1; c < panes; c++) k.box(0.05, h, 0.05, x + (c / panes - 0.5) * w, y + h / 2, z + 0.06, WOOD, PAINT);
  k.box(w, 0.06, 0.06, x, y + h - rise - 0.22, z + 0.06, WOOD, PAINT);
  k.box(w + 0.44, 0.1, 0.34, x, y - 0.08, z + 0.14, PALE);
  k.b.add(new BoxGeometry(0.2, 0.34, 0.3).translate(x, y + h + 0.1, z + 0.16), PALE, STONE);
  if (rich) for (const side of [-1, 1]) k.b.add(new TorusGeometry(0.13, 0.045, 5, 9, 4.8).rotateZ(side > 0 ? 2.6 : 2.1).translate(x + side * (half + 0.1), y + h + 0.06, z + 0.22), PALE, STONE);
}

/** A railing of iron that bulges a little, with a curl between every two bars. */
function railing(k: Mason, x: number, y: number, w: number, h: number, z: number, deep = 0): void {
  const { b } = k;
  for (const up of [0.04, h]) {
    k.box(w, 0.045, 0.045, x, y + up, z + deep, IRON, SKIN.iron);
    if (deep > 0.2) for (const side of [-1, 1]) k.box(0.045, 0.045, deep, x + (side * w) / 2, y + up, z + deep / 2, IRON, SKIN.iron);
  }
  const n = Math.max(3, Math.round(w / 0.27));
  for (let c = 0; c <= n; c++) {
    const at = x + (c / n - 0.5) * w;
    k.box(0.025, h, 0.025, at, y + h / 2, z + deep, IRON, SKIN.iron);
    if (c < n && w > 1) b.add(new TorusGeometry(0.085, 0.013, 4, 8).translate(at + w / n / 2, y + h * 0.62, z + deep), IRON, SKIN.iron);
  }
}

/** The house from the drawing: sand stone in front and brick behind, a bay that hangs out of the wall, and a sky in every window. */
export function cloudHouse(): Mason {
  const k = new Mason();
  const { b, glass } = k;
  const top = 10.6;
  k.box(WIDE - 0.02, top, DEEP - 0.72, 0, top / 2, -0.34, BRICK, ROUGH);
  k.box(WIDE - 0.02, top, 0.34, 0, top / 2, Z - 0.17, SAND);
  for (const side of [-1, 1]) for (let y = 1.5; y < top - 0.4; y += 0.72) k.box(0.1, 0.34, 0.62, side * (WIDE / 2 - 0.02), y, Z - 0.5, PALE);
  // Blue stone at the foot, with two windows of the cellar.
  k.box(WIDE + 0.04, 1.25, 0.24, 0, 0.625, Z + 0.06, BLUE);
  k.box(WIDE + 0.08, 0.12, 0.34, 0, 1.28, Z + 0.07, BLUE);
  for (const x of [-1.95, -0.65]) {
    k.box(0.78, 0.62, 0.04, x, 0.62, Z + 0.18, 0x16181b, PAINT);
    for (let c = 0; c < 6; c++) k.box(0.025, 0.62, 0.04, x - 0.32 + c * 0.128, 0.62, Z + 0.22, IRON, SKIN.iron);
  }
  for (const y of [1.95, 2.55, 3.15, 3.7]) k.box(WIDE, 0.03, 0.05, 0, y, Z + 0.01, 0xb9a47c);

  for (const x of [-1.95, -0.65]) {
    arched(k, x, 1.55, 0.86, 2, Z, 0.16);
    railing(k, x, 1.58, 0.86, 0.72, Z + 0.24);
  }
  // The door of oak under a fan of glass, and a hood of stone over it.
  const door = 1.72;
  const hood = new Shape();
  hood.absarc(door, 2.6, 1.02, 0, Math.PI, false);
  hood.lineTo(door - 1.02, 0.3);
  hood.lineTo(door + 1.02, 0.3);
  const gap = new Path();
  gap.moveTo(door - 0.74, 0.3);
  gap.lineTo(door - 0.74, 2.6);
  gap.absarc(door, 2.6, 0.74, Math.PI, 0, true);
  gap.lineTo(door + 0.74, 0.3);
  hood.holes.push(gap);
  b.add(new ExtrudeGeometry(hood, { depth: 0.34, bevelEnabled: false, curveSegments: 12 }).translate(0, 0, Z), PALE, STONE);
  k.box(1.5, 2.3, 0.1, door, 1.45, Z + 0.1, WOOD, PAINT);
  for (const side of [-1, 1]) for (const [y, h] of [[0.72, 0.66], [1.72, 1.1]] as const) {
    k.box(0.52, h, 0.06, door + side * 0.36, y, Z + 0.17, 0x6b3a19, PAINT);
    k.box(0.36, h - 0.18, 0.05, door + side * 0.36, y, Z + 0.2, 0x9a5a2c, PAINT);
  }
  b.add(new SphereGeometry(0.045, 8, 6).translate(door + 0.08, 1.35, Z + 0.24), GOLD, GILT);
  glass.pane(1.48, 0.74, door, 2.6, Z + 0.12);
  for (let c = 1; c < 6; c++) b.add(new BoxGeometry(0.035, 0.72, 0.04).translate(0, 0.36, 0).rotateZ((c / 6 - 0.5) * Math.PI).translate(door, 2.62, Z + 0.17), WOOD, PAINT);
  b.add(new TorusGeometry(1.08, 0.08, 5, 18, Math.PI).translate(door, 2.62, Z + 0.34), PALE, STONE);
  b.add(new BoxGeometry(0.28, 0.5, 0.4).translate(door, 3.72, Z + 0.24), PALE, STONE);
  for (let c = 0; c < 2; c++) k.box(1.9 - c * 0.3, 0.16, 0.7 - c * 0.3, door, 0.08 + c * 0.16, Z + 0.4, BLUE);
  k.box(WIDE + 0.1, 0.18, 0.4, 0, 4, Z + 0.1, PALE);

  // The bay on its consoles, with three windows in it.
  const [bay, out] = [-1.3, 0.62];
  for (const side of [-1, 1]) for (const [w, h, d, y] of [[0.26, 0.3, 0.66, 4.06], [0.24, 0.3, 0.46, 3.78], [0.2, 0.26, 0.28, 3.52]] as const) k.box(w, h, d, bay + side * 1.1, y, Z + d / 2, PALE);
  k.box(3.1, 0.22, out + 0.14, bay, 4.3, Z + out / 2, PALE);
  k.box(2.96, 0.72, out, bay, 4.76, Z + out / 2, SAND);
  for (const x of [-0.86, 0, 0.86]) {
    k.box(0.5, 0.34, 0.05, bay + x, 4.76, Z + out + 0.02, PALE);
    b.add(new TorusGeometry(0.1, 0.03, 4, 9).translate(bay + x, 4.76, Z + out + 0.06), PALE, STONE);
  }
  k.box(2.96, 0.34, out, bay, 7.06, Z + out / 2, SAND);
  for (const [x, w] of [[-1.38, 0.2], [-0.68, 0.16], [0.68, 0.16], [1.38, 0.2]] as const) k.box(w, 1.84, out, bay + x, 6, Z + out / 2, SAND);
  arched(k, bay, 5.2, 1.16, 1.8, Z + out - 0.16, 0.42, true);
  for (const side of [-1, 1]) {
    arched(k, bay + side * 1.03, 5.2, 0.48, 1.7, Z + out - 0.16, 0.18);
    glass.pane(0.42, 1.6, 0, 5.25, 0.02, place(bay + side * 1.48, 0, Z + out / 2, (side * Math.PI) / 2));
  }
  railing(k, bay, 5.2, 2.5, 0.34, Z + out + 0.12);
  k.box(3.2, 0.16, out + 0.3, bay, 7.3, Z + out / 2 + 0.05, PALE);
  railing(k, bay, 7.38, 3.06, 0.82, Z, out + 0.14);
  arched(k, door, 4.7, 0.96, 1.9, Z, 0.16, true);
  railing(k, door, 4.72, 1.02, 0.46, Z + 0.26);

  // Above it a wide window under a round head, and a garland in the stone.
  k.box(WIDE + 0.02, 0.1, 0.16, 0, 7.5, Z + 0.03, PALE);
  arched(k, bay, 7.42, 2, 2.35, Z, 0.8, true);
  b.add(new TorusGeometry(1.22, 0.07, 5, 18, Math.PI).scale(1, 0.84, 1).translate(bay, 9.02, Z + 0.2), PALE, STONE);
  arched(k, door, 7.75, 0.96, 1.85, Z, 0.16, true);
  railing(k, door, 7.77, 1.02, 0.46, Z + 0.26);
  for (const [x, y] of [[door, 7.18], [door, 4.3], [bay, 10.15]] as const) b.add(new TorusGeometry(0.34, 0.05, 5, 10, Math.PI).rotateZ(Math.PI).translate(x, y + 0.12, Z + 0.06), PALE, STONE);
  // The cornice on its blocks.
  k.box(WIDE + 0.08, 0.2, 0.34, 0, 10.24, Z + 0.1, PALE);
  for (let c = 0; c < 13; c++) k.box(0.16, 0.2, 0.34, c * 0.47 - 2.82, 10.42, Z + 0.26, PALE);
  k.box(WIDE + 0.14, 0.18, 0.72, 0, 10.6, Z + 0.22, PALE);

  // A steep roof of slates that is flat on top, a fence of iron lace, and chimneys of brick at both ends.
  const line = [[-DEEP / 2 + 0.05, 10.6], [Z + 0.16, 10.6], [Z - 0.62, 13], [Z - 0.9, 13.12], [-DEEP / 2 + 0.9, 13.12], [-DEEP / 2 + 0.6, 13]] as const;
  b.add(new ExtrudeGeometry(new Shape(line.map(([z, y]) => new Vector2(-z, y))), { depth: WIDE - 0.5, bevelEnabled: false }).rotateY(Math.PI / 2).translate(-(WIDE - 0.5) / 2, 0, 0), SLATE, [0.6, 0, 0]);
  k.box(WIDE - 0.5, 0.14, 0.14, 0, 13.06, Z - 0.66, 0x767b80, SKIN.steel);
  for (const y of [13.24, 13.62]) k.box(WIDE - 0.9, 0.03, 0.03, 0, y, Z - 0.7, IRON, SKIN.iron);
  for (let c = 0; c < 15; c++) {
    const x = (c - 7) * 0.36;
    b.add(new ConeGeometry(0.03, 0.3, 4).translate(x, 13.78, Z - 0.7), IRON, SKIN.iron);
    if (c < 14) b.add(new TorusGeometry(0.14, 0.015, 4, 9).translate(x + 0.18, 13.43, Z - 0.7), IRON, SKIN.iron);
  }
  for (const side of [-1, 1]) for (const [z, h] of [[0.9, 14.4], [-1.5, 14.9]] as const) {
    k.box(0.5, h - 10.4, 0.95, side * (WIDE / 2 - 0.26), (h + 10.4) / 2, z, BRICK, ROUGH);
    k.box(0.6, 0.14, 1.06, side * (WIDE / 2 - 0.28), h - 0.1, z, PALE);
    for (const d of [-0.28, 0, 0.28]) b.add(new CylinderGeometry(0.1, 0.12, 0.42, 8).translate(side * (WIDE / 2 - 0.26), h + 0.18, z + d), 0xb9562f, ROUGH);
  }
  // A dormer between two scrolls, and next to it a small one.
  const big = new Shape();
  big.moveTo(-1.15, 0);
  big.bezierCurveTo(-1.15, 0.5, -0.72, 0.6, -0.76, 1.1);
  big.lineTo(-0.76, 1.75);
  big.bezierCurveTo(-0.76, 2.5, 0.76, 2.5, 0.76, 1.75);
  big.lineTo(0.76, 1.1);
  big.bezierCurveTo(0.72, 0.6, 1.15, 0.5, 1.15, 0);
  b.add(new ExtrudeGeometry(big, { depth: 1, bevelEnabled: false, curveSegments: 8 }).translate(bay, 10.68, Z - 0.84), SAND, STONE);
  arched(k, bay, 10.95, 0.82, 1.6, Z + 0.16, 0.4, true);
  railing(k, bay, 10.98, 0.9, 0.42, Z + 0.4);
  k.urn(bay, 12.9, Z - 0.2, 0.62, PALE, STONE);
  k.box(1.02, 1.5, 0.9, door, 11.4, Z - 0.4, SAND);
  arched(k, door, 10.95, 0.5, 1.02, Z + 0.05, 0.25, true);
  b.add(new CylinderGeometry(0.62, 0.62, 1, 12, 1, false, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2).scale(1, 0.55, 1).translate(door, 12.15, Z - 0.42), 0x767b80, SKIN.steel);
  // Behind: plain windows in the brick.
  const turned = place(0, 0, 0, Math.PI);
  for (const [x, y] of [[-1.5, 1.4], [1.3, 1.4], [-1.5, 4.6], [1.3, 4.6], [-1.5, 7.6], [1.3, 7.6]] as const) {
    glass.pane(1, 1.8, x, y, DEEP / 2 + 0.05, turned.clone());
    k.box(1.3, 0.16, 0.12, x, y + 1.88, DEEP / 2 + 0.04, PALE, STONE, turned);
    k.box(1.3, 0.1, 0.16, x, y - 0.05, DEEP / 2 + 0.04, BLUE, STONE, turned);
  }
  return k;
}

/** The palace of justice, that has been standing in its scaffolding for longer than anybody can remember: columns two deep, and the sky behind them. */
export function colonnade(): Mason {
  const k = new Mason();
  const { b, glass } = k;
  const stone = 0xcfc3a8;
  const wall = -0.6;
  k.box(WIDE, 1.5, DEEP - 0.5, 0, 0.75, -0.1, BLUE);
  k.box(WIDE, 0.18, DEEP - 0.3, 0, 1.55, -0.1, PALE);
  k.box(WIDE, 9.6, 2.5, 0, 6.3, wall - 1.3, 0xb7a98c);
  // Windows as high as three men, far behind the columns.
  for (const x of [-WIDE / 4, WIDE / 4]) {
    glass.pane(1.7, 5.6, x, 2.2, wall + 0.02);
    b.add(new CylinderGeometry(0.98, 0.98, 0.16, 16, 1, false, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2).translate(x, 7.8, wall + 0.06), PALE, STONE);
    for (const side of [-1, 1]) k.box(0.16, 5.6, 0.22, x + side * 0.92, 5, wall + 0.08, PALE);
    for (const y of [3.9, 5.8]) k.box(1.7, 0.07, 0.07, x, y, wall + 0.06, IRON, SKIN.iron);
    k.box(0.07, 5.6, 0.07, x, 5, wall + 0.06, IRON, SKIN.iron);
  }
  // Fluted columns with leaves on top; the outer ones are shared with the next house.
  const flutes = (r0: number, r1: number, h: number): CylinderGeometry => {
    const g = new CylinderGeometry(r1, r0, h, 28, 1);
    const p = g.attributes.position!;
    for (let i = 0; i < p.count; i++) {
      const a = Math.atan2(p.getZ(i), p.getX(i));
      const r = 1 - 0.055 * (Math.round((a / (Math.PI * 2)) * 28) & 1);
      p.setX(i, p.getX(i) * r);
      p.setZ(i, p.getZ(i) * r);
    }
    g.computeVertexNormals();
    return g;
  };
  for (const [z, xs] of [[2.1, [-WIDE / 2, 0, WIDE / 2]], [0.75, [-WIDE / 2, 0, WIDE / 2]]] as const) for (const x of xs) {
    k.box(1.15, 0.3, 1.15, x, 1.78, z, PALE);
    b.add(new TorusGeometry(0.46, 0.1, 6, 18).rotateX(Math.PI / 2).translate(x, 2.02, z), PALE, STONE);
    b.add(flutes(0.45, 0.38, 6.9).translate(x, 5.5, z), stone, STONE);
    b.add(new LatheGeometry([[0.38, 0], [0.44, 0.1], [0.4, 0.3], [0.56, 0.62], [0.66, 0.78]].map(([r, y]) => new Vector2(r, y)), 14).translate(x, 8.9, z), PALE, STONE);
    for (let c = 0; c < 8; c++) b.add(new TorusGeometry(0.1, 0.04, 4, 7, 4).translate(0, 9.45, 0.56).rotateY(((c + 0.5) / 8) * Math.PI * 2).translate(x, 0, z), PALE, STONE);
    k.box(1.2, 0.16, 1.2, x, 9.74, z, PALE);
  }
  // What they carry: a beam, blocks, a cornice and a row of vases, and a pediment that is not finished.
  k.box(WIDE, 0.9, 3.5, 0, 10.26, 0.85, stone);
  k.box(WIDE, 0.16, 3.7, 0, 10.74, 0.88, PALE);
  for (let c = 0; c < 9; c++) k.box(0.3, 0.26, 0.3, (c - 4) * 0.68, 10.92, 2.72, PALE);
  k.box(WIDE, 0.24, 4.1, 0, 11.16, 0.95, PALE);
  k.box(WIDE, 0.24, 0.6, 0, 11.4, 2.3, stone);
  for (let c = 0; c < 13; c++) b.add(new LatheGeometry([[0.06, 0], [0.13, 0.16], [0.07, 0.42], [0.1, 0.6]].map(([r, y]) => new Vector2(r, y)), 8).translate((c - 6) * 0.46, 11.5, 2.3), PALE, STONE);
  k.box(WIDE, 0.18, 0.5, 0, 12.2, 2.3, PALE);

  // The scaffolding: poles that are not quite upright, planks on three floors, and crosses.
  const front = 3.3;
  const pole = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, r = 0.065): void => {
    b.add(new TubeGeometry(new CatmullRomCurve3([new Vector3(x0, y0, z0), new Vector3(x1, y1, z1)]), 1, r, 6), PINE, SKIN.wood);
  };
  const posts = [-2.5, -0.85, 0.85, 2.5];
  posts.forEach((x, i) => {
    pole(x, 0, front, x + 0.07 * (i % 2 === 0 ? 1 : -1), 12.9 - (i % 3) * 0.7, front);
    pole(x, 0, front - 0.85, x, 11, front - 0.85, 0.055);
  });
  for (const [floor, y] of [3.3, 6.1, 8.9, 11.6].entries()) {
    pole(-3, y, front + 0.08, 3, y + 0.05, front + 0.08, 0.05);
    pole(-3, y + 1, front + 0.08, 3, y + 0.96, front + 0.08, 0.035);
    for (const x of posts) pole(x, y + 0.02, front + 0.14, x, y + 0.02, front - 0.98, 0.04);
    if (floor < 3) for (let c = 0; c < 3; c++) b.add(new BoxGeometry(5.9 - 0.5 * ((c + floor) % 3), 0.05, 0.27).translate(0.2 * (((c + floor) % 3) - 1), y + 0.08, front - 0.14 - c * 0.3), c === 1 ? 0x9a7140 : PINE, SKIN.wood);
  }
  for (const [x0, y0, x1, y1] of [[-2.5, 0.2, -0.85, 3.3], [0.85, 3.3, 2.5, 6.1], [-0.85, 6.1, -2.5, 8.9], [2.5, 0.2, 0.85, 3.3], [0.85, 8.9, 2.5, 11.6]] as const) pole(x0, y0, front + 0.12, x1, y1, front + 0.12, 0.045);
  // A ladder, and a piece of cloth that somebody forgot.
  for (const side of [-0.2, 0.2]) pole(0.2 + side, 3.3, front + 0.02, -0.6 + side, 7.1, front + 0.1, 0.03);
  for (let c = 1; c < 11; c++) pole(0.02 - c * 0.073, 3.3 + c * 0.345, front + 0.06, 0.42 - c * 0.073, 3.3 + c * 0.345, front + 0.06, 0.02);
  const cloth = new PlaneGeometry(1.6, 2.5, 8, 5);
  const p = cloth.attributes.position!;
  for (let i = 0; i < p.count; i++) p.setZ(i, 0.08 * Math.sin(p.getX(i) * 6.3 + p.getY(i)) * (1.4 - p.getY(i) * 0.5));
  cloth.computeVertexNormals();
  b.add(cloth.translate(1.68, 7.55, front + 0.2), 0x8fa39a, [0.7, 0, 0]);
  for (const [x, y] of [[-2.43, 12.9], [0.92, 12.9]] as const) bowler(b, place(x, y, front), 0.5);
  return k;
}

/** The size of the gate: half the opening, where its arch begins, how far that rises, and its two faces. */
export const GATE = { half: 5.5, spring: 3.4, rise: 3.5, front: -0.42, back: -3.7, out: 9.6 } as const;

/** The gate of stone that carries the gilded frame. +Z looks at whoever is coming, and the frame hangs at z 0. */
export function endGate(): Mason {
  const k = new Mason();
  const { b } = k;
  const { half, spring, rise, front, back, out } = GATE;
  const [stone, pale] = [0xbdb3a0, 0xd3cab8];
  const top = 9.1;
  const [mid, deep] = [(front + back) / 2, front - back];
  const body = new Shape([new Vector2(out - 0.7, 0), new Vector2(out - 0.7, top), new Vector2(-out + 0.7, top), new Vector2(-out + 0.7, 0), new Vector2(-half, 0), new Vector2(-half, spring)]);
  body.absellipse(0, spring, half, rise, Math.PI, 0, true);
  body.lineTo(half, 0);
  b.add(new ExtrudeGeometry(body, { depth: deep, bevelEnabled: false, curveSegments: 24 }).translate(0, 0, back), stone, STONE);
  for (const [face, way] of [[front, 1], [back, -1]] as const) {
    // A band round the arch, a stone in the middle of it, and a figure in each corner above.
    const band = new Shape();
    band.absellipse(0, spring, half + 0.5, rise + 0.5, 0, Math.PI, false);
    band.lineTo(-half, spring);
    band.absellipse(0, spring, half, rise, Math.PI, 0, true);
    b.add(new ExtrudeGeometry(band, { depth: 0.16, bevelEnabled: false, curveSegments: 24 }).translate(0, 0, way > 0 ? face : face - 0.16), pale, STONE);
    k.box(0.7, 0.9, 0.36, 0, spring + rise + 0.3, face + way * 0.14, pale);
    for (const side of [-1, 1]) {
      k.box(0.5, 0.3, 0.3, side * (half + 0.25), spring, face + way * 0.12, pale);
      const wing = then(place(side * 4.1, 7.35, face + way * 0.1, way > 0 ? 0 : Math.PI), place(0, 0, 0));
      b.add(new SphereGeometry(0.2, 9, 7).translate(side * way * 0.55, 0.5, 0.08), pale, STONE, wing);
      b.add(new SphereGeometry(0.34, 9, 7).scale(1.7, 0.75, 0.55).rotateZ(side * way * 0.55), pale, STONE, wing);
      for (let c = 0; c < 4; c++) b.add(new SphereGeometry(0.2, 7, 5).scale(2.3, 0.5, 0.35).rotateZ(-side * way * (0.1 + c * 0.24)).translate(-side * way * 0.45, 0.28 + c * 0.13, 0.02), pale, STONE, wing);
      // Two columns on a foot, with a shield between them.
      k.box(3.2, 1.9, 0.95, side * 7.95, 0.95, face + way * 0.4, stone);
      k.box(3.4, 0.2, 1.15, side * 7.95, 1.98, face + way * 0.4, pale);
      k.box(3.4, 0.3, 1.1, side * 7.95, 0.15, face + way * 0.4, 0x8d8a83);
      for (const x of [6.95, 8.95]) {
        b.add(new TorusGeometry(0.4, 0.09, 6, 16).rotateX(Math.PI / 2).translate(side * x, 2.2, face + way * 0.44), pale, STONE);
        b.add(new CylinderGeometry(0.31, 0.38, 5.2, 18).translate(side * x, 4.8, face + way * 0.44), stone, STONE);
        b.add(new LatheGeometry([[0.31, 0], [0.38, 0.08], [0.34, 0.24], [0.5, 0.56], [0.56, 0.7]].map(([r, y]) => new Vector2(r, y)), 12).translate(side * x, 7.4, face + way * 0.44), pale, STONE);
        for (let c = 0; c < 8; c++) b.add(new TorusGeometry(0.085, 0.035, 4, 7, 4).translate(0, 7.9, 0.48).rotateY(((c + 0.5) / 8) * Math.PI * 2).translate(side * x, 0, face + way * 0.44), pale, STONE);
        k.box(1.05, 0.16, 1.05, side * x, 8.17, face + way * 0.44, pale);
      }
      b.add(new CylinderGeometry(0.42, 0.42, 0.14, 20).rotateX(Math.PI / 2).scale(0.85, 1.25, 1).translate(side * 7.95, 5.9, face + way * 0.06), pale, STONE);
      b.add(new TorusGeometry(0.5, 0.06, 5, 20).scale(0.85, 1.25, 1).translate(side * 7.95, 5.9, face + way * 0.1), pale, STONE);
      k.box(1.1, 0.14, 0.24, side * 7.95, 4.2, face + way * 0.08, pale);
      // Garlands on the beam.
      for (const x of [7.3, 8.6]) b.add(new TorusGeometry(0.36, 0.06, 5, 10, Math.PI).rotateZ(Math.PI).translate(side * x, 8.9, face + way * 0.92), pale, STONE);
    }
    k.box(out * 2 - 1, 0.8, 0.5, 0, 8.68, face + way * 0.1, stone);
    for (const side of [-1, 1]) k.box(3.5, 0.8, 1, side * 7.95, 8.68, face + way * 0.42, stone);
  }
  // The cornice, and on it a fence of stone with a bowler hat on every corner.
  k.box(out * 2 - 0.3, 0.2, deep + 2.1, 0, 9.18, mid, pale);
  for (let x = -9; x <= 9; x += 0.6) for (const [face, way] of [[front, 1], [back, -1]] as const) k.box(0.26, 0.2, 0.3, x, 9.38, face + way * 0.95, pale);
  k.box(out * 2 + 0.1, 0.26, deep + 2.6, 0, 9.6, mid, pale);
  k.box(11, 1.9, deep + 0.7, 0, 10.65, mid, stone);
  k.box(11.3, 0.22, deep + 1, 0, 11.7, mid, pale);
  for (const [face] of [[front + 0.35], [back - 0.35]] as const) for (const side of [-1, 1]) {
    k.box(3.8, 0.3, 0.5, side * 7.4, 9.88, face, stone);
    k.box(3.8, 0.24, 0.56, side * 7.4, 11.34, face, pale);
    for (let c = 0; c < 6; c++) b.add(new LatheGeometry([[0.08, 0], [0.18, 0.3], [0.08, 0.75], [0.14, 1.2]].map(([r, y]) => new Vector2(r, y)), 9).translate(side * (5.85 + c * 0.46), 10.03, face), pale, STONE);
    k.box(0.95, 1.7, 0.95, side * 9, 10.5, face, stone);
    k.box(1.15, 0.2, 1.15, side * 9, 11.44, face, pale);
    bowler(b, place(side * 9, 11.55, face), 1.25);
  }
  // The ends of the gate: two bands of stone.
  for (const side of [-1, 1]) for (const [y, h] of [[0.15, 0.3], [1.98, 0.2], [5.1, 0.24]] as const) k.box(0.3, h, deep + 0.3, side * (out - 0.66), y, mid, pale);
  return k;
}

/** The brass plate on the gate. */
export function plate(): Mesh {
  const c = document.createElement('canvas');
  [c.width, c.height] = [1024, 160];
  const g = c.getContext('2d')!;
  const brass = g.createLinearGradient(0, 0, 1024, 160);
  for (const [at, colour] of [[0, '#8d6a26'], [0.3, '#c79d48'], [0.55, '#a87f33'], [0.8, '#d4ad5a'], [1, '#8a6624']] as const) brass.addColorStop(at, colour);
  g.fillStyle = brass;
  g.fillRect(0, 0, 1024, 160);
  g.strokeStyle = '#4c3610';
  g.lineWidth = 5;
  g.strokeRect(13, 13, 998, 134);
  g.fillStyle = '#2d1f08';
  g.font = '600 80px Georgia, "Times New Roman", serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('CECI N’EST PAS LA FIN', 512, 84, 880);
  for (const x of [42, 982]) {
    g.beginPath();
    g.arc(x, 80, 10, 0, Math.PI * 2);
    g.fill();
  }
  const mesh = new Mesh(new PlaneGeometry(8.6, 1.34).translate(0, 10.68, GATE.front + 0.37), new MeshStandardMaterial({ map: new Picture(c, SRGBColorSpace, 4), roughness: 0.45, metalness: 0.25 }));
  mesh.name = 'Plate';
  return mesh;
}
