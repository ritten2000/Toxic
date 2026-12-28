import type { BufferGeometry, Color} from 'three';
import { ExtrudeGeometry, Matrix4, PlaneGeometry, Shape, Vector3 } from 'three';
import { SignKit } from './SignKit.ts';

import { SpaSpline } from './SpaSpline.ts';
import { BRAND, POSTER } from './SponsorBoards.ts';

const LENGTH = 124;
const ROWS = 16;
const ROW_DEPTH = 0.92;
const ROW_RISE = 0.54;
/** Front edge and height of the first row. */
const FIRST = 0.9;
const FLOOR = 7.4;
const BLOCKS = 7;
const AISLE = 1.3;
const DEPTH = 17;
/** Lap position beside the middle of the building. */
const MIDDLE = 1118;
/** The building climbs with the hill, though less steeply. */
const CLIMB = 0.07;
const FOUNDATION = 14;
const SEATS = [0x17191c, 0xe0ab1e, 0xb3202a] as const;

/**
 * The long grandstand above Raidillon: glazed hospitality below, one steep tier under a dark cantilevered roof.
 * Local axes: x away from the track, y up, z along the direction of travel.
 */
export class RaidillonStand {
  readonly matrix = new Matrix4();
  private readonly inverse = new Matrix4();

  constructor(spline: SpaSpline) {
    const f = spline.sample(MIDDLE, SpaSpline.createFrame());
    const out = new Vector3(f.tz, 0, -f.tx);
    const along = new Vector3(f.tx, 0, f.tz);
    const origin = new Vector3(f.x, 0, f.z).addScaledVector(out, f.extentL + 3.2);
    // The barrier bends away from the straight front; the ground at the upper end sets the height.
    const top = spline.project(origin.x + along.x * LENGTH * 0.5, origin.z + along.z * LENGTH * 0.5, -1, { s: 0, lat: 0, index: 0 });
    origin.y = spline.sample(top.s, f).y - CLIMB * LENGTH * 0.5 - 0.6;
    this.matrix.makeBasis(out, new Vector3(0, 1, 0), along).setPosition(origin);
    this.inverse.copy(this.matrix).invert();
  }

  /** True where nothing else may stand. */
  covers(x: number, z: number, margin: number): boolean {
    const p = new Vector3(x, 0, z).applyMatrix4(this.inverse);
    return p.x > -4 - margin && p.x < DEPTH + 2 + margin && Math.abs(p.z) < LENGTH / 2 + margin;
  }

  geometry(): BufferGeometry {
    const kit = new SignKit();
    const I = new Matrix4();
    const [concrete, pale, steel, dark] = [0x8b8a86, 0xb4b3ae, 0x4a5157, 0x1b1e21];
    /** Turns +Z of a board to the track. */
    const front = (x: number, y: number, z: number): Matrix4 => new Matrix4().makeRotationY(-Math.PI / 2).setPosition(x, y, z);

    // Base, two glazed floors between slabs, and the parapet with its boards.
    kit.box(I, [DEPTH, FOUNDATION + 1, LENGTH], [DEPTH / 2, (1 - FOUNDATION) / 2, 0], concrete);
    kit.box(I, [DEPTH - 1, 4.8, LENGTH - 0.6], [DEPTH / 2 + 0.6, 3.4, 0], dark);
    for (const y of [1, 3.3, 5.6]) kit.box(I, [1.6, 0.28, LENGTH], [0.5, y, 0], pale);
    for (const y of [2.15, 4.45]) kit.glass(front(0.42, y, 0), LENGTH - 0.8, 2.02, 2.05);
    kit.box(I, [0.2, 1.75, LENGTH], [-0.25, 6.6, 0], dark);
    const strip = [
      BRAND.hendrix, BRAND.stance, BRAND.kimchi, BRAND.stanceRacing, BRAND.daddy, BRAND.flavieWorks, BRAND.millbrooks, BRAND.flavie, BRAND.stanceSpec, BRAND.seoul,
      BRAND.flavieRacing, BRAND.carter, BRAND.stanceWorks, BRAND.popcorn, BRAND.stance08, BRAND.hendrix, BRAND.flavieSpec, BRAND.daddy, BRAND.stance, BRAND.kimchi,
    ] as const;
    const width = LENGTH / 20;
    for (let i = 0; i < 20; i++) kit.board(front(-0.36, 6.6, (i - 9.5) * width), width - 0.08, width / 4, strip[i % strip.length]!);
    // Large posters on the lower floors, spaced along the front.
    [POSTER.stanceRacing, POSTER.daddy, POSTER.flavieRacing, POSTER.kimchi].forEach((cell, i) => {
      kit.board(front(-0.4, 3.35, -52 + i * 12), 8, 4.5, cell);
      kit.box(I, [0.1, 4.6, 8.1], [-0.33, 3.35, -52 + i * 12], dark);
    });

    // Terraces with a block of seats per section; the colours repeat the paint on the run-off.
    const section = LENGTH / BLOCKS;
    for (let r = 0; r < ROWS; r++) {
      const x = FIRST + r * ROW_DEPTH;
      const y = FLOOR + r * ROW_RISE;
      kit.box(I, [ROW_DEPTH + 0.02, ROW_RISE + 0.3, LENGTH], [x, y - ROW_RISE / 2 - 0.15, 0], concrete);
      for (let b = 0; b < BLOCKS; b++) {
        const z = (b - (BLOCKS - 1) / 2) * section;
        const tint = SEATS[(b + (r > 9 ? 1 : 0)) % SEATS.length]!;
        kit.shape(new PlaneGeometry(0.42, section - AISLE).rotateX(-Math.PI / 2).translate(x + 0.08, y + 0.43, z), I, tint);
        kit.shape(new PlaneGeometry(section - AISLE, 0.42).rotateY(-Math.PI / 2).rotateZ(-0.16).translate(x + 0.33, y + 0.64, z), I, tint);
      }
    }
    // Flank walls follow the profile of the tier.
    const flank = new Shape();
    flank.moveTo(0, 1);
    flank.lineTo(0, FLOOR + 0.2);
    flank.lineTo(DEPTH - 1.2, FLOOR + ROWS * ROW_RISE + 0.6);
    flank.lineTo(DEPTH, FLOOR + ROWS * ROW_RISE + 0.6);
    flank.lineTo(DEPTH, 1);
    for (const end of [-1, 1]) {
      kit.shape(new ExtrudeGeometry(flank, { depth: 0.35, bevelEnabled: false }).translate(0, 0, end * (LENGTH / 2) - (end > 0 ? 0 : 0.35)), I, pale);
    }
    kit.board(new Matrix4().makeRotationY(Math.PI).setPosition(8.6, 5.6, -LENGTH / 2 - 0.42), 12.4, 7, POSTER.hendrix);
    kit.board(new Matrix4().makeTranslation(8.6, 5.6, LENGTH / 2 + 0.42), 12.4, 7, POSTER.flavie);

    // Back wall, columns with raking struts, and the wing of a roof that reaches out over the front rows.
    const crown = FLOOR + ROWS * ROW_RISE;
    kit.box(I, [0.3, crown + 1.5, LENGTH], [DEPTH - 0.2, (crown + 1.5) / 2, 0], steel);
    const rise = Math.atan2(2.6, DEPTH + 4);
    const bays = 9;
    for (let i = 0; i < bays; i++) {
      const z = (i / (bays - 1) - 0.5) * (LENGTH - 1.2);
      kit.box(I, [0.5, crown + 6, 0.4], [DEPTH - 0.4, (crown + 6) / 2, z], steel);
      kit.box(I, [13.4, 0.3, 0.26], [DEPTH - 7, crown + 3.1, z], steel, -0.42);
      kit.box(I, [DEPTH + 3.6, 0.5, 0.24], [DEPTH / 2 - 2, crown + 5.55, z], steel, -rise);
    }
    const roof = new Shape();
    roof.moveTo(-5, crown + 7.35);
    roof.lineTo(DEPTH + 1, crown + 4.7);
    roof.lineTo(DEPTH + 1, crown + 5.9);
    roof.lineTo(-5, crown + 7.7);
    roof.closePath();
    kit.shape(new ExtrudeGeometry(roof, { depth: LENGTH + 3, bevelEnabled: false }).translate(0, 0, -(LENGTH + 3) / 2), I, dark);

    const g = kit.build();
    const position = g.attributes.position!;
    for (let i = 0; i < position.count; i++) position.setY(i, position.getY(i) + CLIMB * position.getZ(i));
    return g.applyMatrix4(this.matrix);
  }

  /** World matrices of the spectators, with the colour of each shirt. */
  crowd(random: () => number, shirt: () => Color): { matrix: Matrix4; colour: Color }[] {
    const out: { matrix: Matrix4; colour: Color }[] = [];
    const section = LENGTH / BLOCKS;
    for (let r = 0; r < ROWS; r++) {
      for (let z = -LENGTH / 2 + 1; z < LENGTH / 2 - 1; z += 0.68) {
        const place = (((z + LENGTH / 2) % section) + section) % section;
        // Fuller in the middle rows; nobody sits on the stairs.
        if (place < AISLE / 2 + 0.3 || place > section - AISLE / 2 - 0.3 || random() > 0.66 - 0.018 * Math.abs(r - 7)) continue;
        const at = z + (random() - 0.5) * 0.1;
        const m = new Matrix4().makeScale(1, 0.86 + random() * 0.26, 1);
        m.setPosition(FIRST + r * ROW_DEPTH + 0.1, FLOOR + 0.44 + r * ROW_RISE + CLIMB * at, at);
        out.push({ matrix: m.premultiply(this.matrix), colour: shirt() });
      }
    }
    return out;
  }

  /** Where the pairs of flags stand on the front edge of the roof. `foot` is the foot of the poles in their own geometry. */
  flags(foot: Vector3): Matrix4[] {
    const scale = 1.7;
    return [-48, -24, 0, 24, 48].map((z) =>
      new Matrix4().makeScale(scale, scale, scale)
        .setPosition(-4 - foot.x * scale, FLOOR + ROWS * ROW_RISE + 7.45 + CLIMB * z - foot.y * scale, z)
        .premultiply(this.matrix));
  }
}
