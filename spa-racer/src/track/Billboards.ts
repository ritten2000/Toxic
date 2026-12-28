import { Group, Matrix4, Mesh, Vector3, type Material } from 'three';
import { SignKit } from './SignKit.ts';
import { SpaSpline } from './SpaSpline.ts';
import { BRAND, POSTER } from './SponsorBoards.ts';

/** A poster is 16:9. */
const WIDTH = 9;
const HEIGHT = (WIDTH * 9) / 16;
/** Metres from one poster to the next, along the barrier. */
const PITCH = 10.4;
/** Behind the barrier, and lower edge above the ground there. */
const SETBACK = 4.6;
const CLEARANCE = 4;

/**
 * Rows of large posters on the outside of the slow corners, where there is time to look: lap position of the first one,
 * how many, and the side of the track (1 is right).
 */
const ROWS = [
  { from: 212, count: 11, side: -1 }, // La Source
  { from: 2376, count: 7, side: -1 }, // Les Combes
  { from: 2486, count: 6, side: 1 },
  { from: 2612, count: 7, side: -1 }, // Malmedy
  { from: 2890, count: 14, side: -1 }, // Bruxelles
  { from: 3222, count: 8, side: 1 }, // No Name
  { from: 4300, count: 7, side: -1 }, // Campus
  { from: 4496, count: 4, side: 1 },
  { from: 4730, count: 8, side: -1 }, // Stavelot
  { from: 6776, count: 7, side: -1 }, // Bus Stop
] as const;

/** Bridges across the road on the way into a slow corner: lap position and the three boards on the beam. */
const BRIDGES = [
  { s: 2846, boards: [BRAND.stanceSpec, BRAND.millbrooks, BRAND.flavieSpec] },
  { s: 4672, boards: [BRAND.stanceRacing, BRAND.daddy, BRAND.flavieRacing] },
] as const;

const POSTERS = [POSTER.daddy, POSTER.stanceRacing, POSTER.kimchi, POSTER.hendrix, POSTER.flavieRacing, POSTER.stance, POSTER.millbrooks, POSTER.stanceWorks, POSTER.flavie] as const;
const UP = new Vector3(0, 1, 0);

/** Lap distance to the nearest row of posters is small: the rails there carry boards without gaps. */
export function besidePosters(spline: SpaSpline, s: number, side: number, margin: number): boolean {
  return ROWS.some((row) => {
    const d = spline.delta(row.from, s);
    return row.side === side && d > -margin && d < row.count * PITCH + margin;
  });
}

/** Posters on steel posts and the two bridges: one mesh per site, so each is culled on its own. */
export function buildBillboards(spline: SpaSpline, material: Material): { group: Group; count: number } {
  const group = new Group();
  group.name = 'Billboards';
  const f = SpaSpline.createFrame();
  const ahead = SpaSpline.createFrame();
  let count = 0;
  const finish = (kit: SignKit): void => {
    const mesh = new Mesh(kit.build(), material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    group.add(mesh);
  };
  const at = (s: number, side: number): Vector3 => {
    spline.sample(s, f);
    const lat = side * ((side > 0 ? f.extentR : f.extentL) + SETBACK);
    return new Vector3(f.x - f.tz * lat, spline.heightAt(f, lat), f.z + f.tx * lat);
  };

  ROWS.forEach(({ from, count: posters, side }, r) => {
    const kit = new SignKit();
    let s = from;
    let last: Vector3 | null = null;
    for (let i = 0; i < posters; i++) {
      let place = at(s, side);
      // Equal steps along the barrier, which is much longer than the road on the outside of a hairpin.
      while (last && place.distanceTo(last) < PITCH) {
        s += 0.25;
        place = at(s, side);
      }
      last = place;
      // Turned halfway from the road beside it to the cars that are still coming.
      const inward = new Vector3(f.tz * side, 0, -f.tx * side);
      spline.sample(s - 60, ahead);
      const coming = new Vector3(ahead.x - place.x, 0, ahead.z - place.z).normalize();
      const face = inward.multiplyScalar(1.1).add(coming).normalize();
      const m = new Matrix4().makeBasis(new Vector3().crossVectors(UP, face), UP, face).setPosition(place);
      const middle = CLEARANCE + HEIGHT / 2;
      kit.board(m.clone().multiply(new Matrix4().makeTranslation(0, middle, 0.09)), WIDTH, HEIGHT, POSTERS[(i + r * 2) % POSTERS.length]!);
      kit.box(m, [WIDTH + 0.24, HEIGHT + 0.24, 0.14], [0, middle, 0], 0x6f767b);
      for (const x of [-3.3, 0, 3.3]) {
        kit.box(m, [0.2, CLEARANCE + HEIGHT + 3, 0.2], [x, (CLEARANCE + HEIGHT - 3) / 2, -0.2], 0x4b5257);
      }
      // Catwalk for whoever pastes the next campaign.
      kit.box(m, [WIDTH, 0.06, 0.6], [0, CLEARANCE - 0.3, 0.3], 0x4b5257);
      count++;
    }
    finish(kit);
  });

  for (const { s, boards } of BRIDGES) {
    const kit = new SignKit();
    spline.sample(s, f);
    // x to the right of the drivers, z back towards them.
    const m = new Matrix4().makeBasis(new Vector3(-f.tz, 0, f.tx), UP, new Vector3(-f.tx, 0, -f.tz)).setPosition(f.x, f.y, f.z);
    boards.forEach((cell, i) => kit.board(m.clone().multiply(new Matrix4().makeTranslation((i - 1) * 6.5, 7.05, 0.72)), 6.4, 1.6, cell));
    kit.box(m, [19.8, 1.85, 1.4], [0, 7.05, 0], 0x23282d);
    for (const x of [-9.7, 9.7]) for (const z of [-0.5, 0.5]) kit.box(m, [0.3, 9, 0.3], [x, 3.4, z], 0x4b5257);
    for (const y of [8.35, 8.75]) for (const z of [-0.66, 0.66]) kit.box(m, [19.8, 0.05, 0.05], [0, y, z], 0x9aa1a6);
    finish(kit);
  }
  return { group, count };
}
