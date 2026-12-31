import type { DataTexture, Object3D } from 'three';
import { BoxGeometry, Matrix4, Mesh, MeshStandardMaterial, Vector3 } from 'three';
import { Noise, WORLD_SEED } from '../core/Noise.ts';
import { SignKit } from '../track/SignKit.ts';
import type { KartShade, Point } from './KartShade.ts';
import { BELFRY, HALF_WIDTH, KartTrack } from './KartTrack.ts';
import type { Roadside } from './Roadside.ts';
import { sweep, type Section } from './Sweep.ts';

/** The halls on the way to the tower: middle, half their width and half their depth, and their size next to the drawing. They look south, as the tower does. */
export const HALLS = { x: 101, z: 158.6, wide: 9.5, deep: 7.5, size: 0.62 } as const;
const WOOD = [0x5e5040, 0x524536, 0x6a5b49, 0x4a3e31] as const;
/** The fence: how far out it stands, how far apart its posts and how high they are. */
const FENCE = { out: HALF_WIDTH + 0.17, step: 2.6, high: 1.12 } as const;
const POST = 0.34;

/** The road of beams round the belfry and down over the roofs of Bruges, with the frames that hang the lace. */
export function buildTrestle(side: Roadside, grain: DataTexture, shade: KartShade): Object3D[] {
  const { track } = side;
  const kit = new SignKit();
  const noise = new Noise(WORLD_SEED + 1201);
  let dice = 0;
  const wood = (): number => WOOD[Math.floor(noise.hash(dice++) * WOOD.length)]!;
  const spot = KartTrack.createSpot();
  const [a, b] = [new Vector3(), new Vector3()];
  const [ahead, across, up] = [new Vector3(), new Vector3(), new Vector3(0, 1, 0)];
  /** A beam from one point to another. */
  const beam = (from: Vector3, to: Vector3, thick: number, deep = thick): void => {
    const long = ahead.subVectors(to, from).length();
    if (long < 0.05) return;
    ahead.divideScalar(long);
    across.crossVectors(Math.abs(ahead.y) > 0.95 ? new Vector3(1, 0, 0) : up, ahead).normalize();
    const m = new Matrix4().makeBasis(across.clone(), new Vector3().crossVectors(ahead, across), ahead.clone()).setPosition((from.x + to.x) / 2, (from.y + to.y) / 2, (from.z + to.z) / 2);
    kit.shape(new BoxGeometry(thick, deep, long), m, wood());
  };
  /** Would a post here, up to `top`, stand on a road? */
  const blocked = (x: number, z: number, top: number): boolean => {
    const { px, py, pz, count } = track;
    const from = Math.round((track.port - 20) / track.spacing);
    const to = Math.min(count, Math.round((track.drop[1] + 90) / track.spacing));
    for (let i = from; i < to; i++) if (py[i]! < top - 1.6 && (px[i]! - x) ** 2 + (pz[i]! - z) ** 2 < (HALF_WIDTH + 0.6) ** 2) return true;
    return false;
  };
  /** A place on the road; the vector is only good until it is asked again. */
  const on = (s: number, lat: number, high: number, out: Vector3): Vector3 => {
    track.sample(s, spot);
    return out.set(spot.x - spot.tz * lat, spot.y + spot.bank * lat + high, spot.z + spot.tx * lat);
  };

  // Round the tower: posts that carry every turn of the road, with braces between them.
  const [turns, round] = [BELFRY.turns, 16];
  const height = (k: number): number => BELFRY.foot + (k / round) * BELFRY.rise;
  const ring = (k: number, r: number, y: number, out: Vector3): Vector3 => {
    const t = (k / round) * Math.PI * 2;
    return out.set(BELFRY.x - Math.sin(t) * r, y, BELFRY.z - Math.cos(t) * r);
  };
  const [inner, outer] = [BELFRY.r - HALF_WIDTH - 0.5, BELFRY.r + HALF_WIDTH + 0.55];
  /** The road leans towards the tower. */
  const lean = (r: number): number => (r - BELFRY.r) * 0.14 - 0.3;
  const last = turns * round;
  for (const r of [inner, outer]) {
    const stands: boolean[] = [];
    for (let k = 0; k < round; k++) {
      let top = k;
      while (top + round <= last) top += round;
      const high = height(top) + lean(r) + (r === outer ? FENCE.high + 0.3 : 0.25);
      ring(k, r, 0, a);
      stands[k] = high > 1 && !blocked(a.x, a.z, high);
      if (stands[k]) beam(a.setY(-0.1), ring(k, r, high, b), POST);
    }
    if (r === inner) continue;
    for (let k = 0; k <= last; k++) {
      const [i, j] = [k % round, (k + 1) % round];
      const [y, below] = [height(k) + lean(r) - 0.25, k >= round ? height(k - round) + 2.9 : 0.2];
      const next = height(Math.min(k + 1, last)) + lean(r) - 0.25;
      if (k < last) beam(ring(k, r, y, a), ring(k + 1, r, next, b), 0.2, 0.34);
      // Crosses, but never where somebody on the turn below would look out.
      if (k >= last || !stands[i] || !stands[j] || y - below < 1.2) continue;
      beam(ring(k, r + 0.12, below, a), ring(k + 1, r + 0.12, next, b), 0.16);
      beam(ring(k, r - 0.06, y, a), ring(k + 1, r - 0.06, below, b), 0.16);
    }
  }
  // The arms under the road.
  for (let k = 0; k <= last; k++) if (height(k) > 1.3) beam(ring(k, inner, height(k) + lean(inner) - 0.2, a), ring(k, outer, height(k) + lean(outer) - 0.2, b), 0.26, 0.36);

  // Down over the roofs: frames across the road.
  const [from, to] = track.drop;
  const bents: { s: number; feet: readonly [boolean, boolean]; top: number }[] = [];
  const reach = HALF_WIDTH + 0.55;
  for (let s = from + 2.5; s < to - 9; s += 4.4) {
    on(s, 0, 0, a);
    const top = a.y - 0.55;
    if (top < 0.6) continue;
    const feet = [-1, 1].map((hand) => {
      on(s, hand * reach, -0.55, a);
      if (blocked(a.x, a.z, a.y)) return false;
      beam(b.copy(a).setY(-0.6), a, POST);
      return true;
    }) as [boolean, boolean];
    beam(on(s, -reach - 0.3, -0.62, a), on(s, reach + 0.3, -0.62, b), 0.3, 0.4);
    if (feet[0] && feet[1]) for (let y = 0; y < top - 1.5; y += 4) {
      const high = Math.min(top - 0.2, y + 4);
      for (const hand of [-1, 1]) beam(on(s, -hand * reach, 0, a).setY(y), on(s, hand * reach, 0, b).setY(high), 0.16);
      if (high < top - 0.5) beam(on(s, -reach, 0, a).setY(high), on(s, reach, 0, b).setY(high), 0.2);
    }
    bents.push({ s, feet, top });
  }
  bents.forEach(({ s, feet, top }, i) => {
    const next = bents[i + 1];
    if (!next) return;
    ([-1, 1] as const).forEach((hand, k) => {
      const low = Math.max(0.3, next.top - 4.2);
      if (!feet[k] || !next.feet[k] || next.top < 1.6) return;
      beam(on(s, hand * reach, 0, a).setY(top), on(next.s, hand * reach, 0, b).setY(low), 0.15);
      beam(on(s, hand * reach, 0, a).setY(low), on(next.s, hand * reach, 0, b).setY(next.top), 0.15);
    });
  });

  // A fence on both sides: posts here, and the three rails below.
  for (let s = track.belfry[0] + 4; s < to - 3; s += FENCE.step) for (const hand of [-1, 1]) {
    beam(on(s, hand * FENCE.out, -0.35, a), on(s, hand * FENCE.out, FENCE.high, b).setY(b.y + 0.08 * noise.hash(dice++)), 0.17);
  }
  // Frames of heavy beams for the curtains.
  for (const s of track.lace) {
    for (const hand of [-1, 1]) {
      const x = hand * (HALF_WIDTH + 0.45);
      beam(on(s, x, -0.6, a), on(s, x, LACE_HIGH + 0.75, b), 0.42);
      beam(on(s, x, LACE_HIGH - 1.1, a), on(s, x - hand * 1.35, LACE_HIGH + 0.32, b), 0.24, 0.3);
    }
    beam(on(s, -HALF_WIDTH - 1.2, LACE_HIGH + 0.42, a), on(s, HALF_WIDTH + 1.2, LACE_HIGH + 0.42, b), 0.42, 0.46);
    beam(on(s, -HALF_WIDTH - 0.2, LACE_HIGH, a), on(s, HALF_WIDTH + 0.2, LACE_HIGH, b), 0.07);
  }

  const planks = new MeshStandardMaterial({ color: 0x7c6c58, roughness: 0.88, side: 2 });
  planks.onBeforeCompile = (shader) => {
    shader.uniforms.uGrain = { value: grain };
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aWay;\nvarying vec3 vWay;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWay = vec3(aWay.x, aWay.y, position.y);');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uGrain;\nvarying vec3 vWay;')
      .replace('#include <map_fragment>', 'diffuseColor.rgb *= 0.45 + 0.7 * texture2D(uGrain, vec2(vWay.y * 0.06, vWay.x * 0.9 + vWay.z * 0.02)).r + 0.35 * texture2D(uGrain, vec2(vWay.y * 0.5, vWay.x * 3.0)).r;');
  };
  planks.customProgramCacheKey = () => 'trestle';
  const [i0, i1] = [Math.round((track.belfry[0] + 4) / track.spacing), Math.round((to - 3) / track.spacing)];
  const strips: Section[] = [];
  for (const hand of [-1, 1]) {
    for (const y of [0.3, 0.66, 1.0]) {
      const [near, far] = [hand * (FENCE.out - 0.13), hand * (FENCE.out - 0.05)];
      strips.push([[near, y - 0.09], [near, y + 0.09], [far, y + 0.09], [far, y - 0.09], [near, y - 0.09]]);
    }
    // The side of the deck.
    const edge = hand * (HALF_WIDTH + 0.33);
    strips.push([[edge, 0.06], [edge, -0.42], [edge - hand * 0.3, -0.42]]);
  }
  strips.push([[-HALF_WIDTH - 0.32, -0.3], [0, -0.3], [HALF_WIDTH + 0.32, -0.3]]);
  const rails = strips.map((section) => {
    const mesh = new Mesh(sweep(track, section, i0, i1), planks);
    mesh.receiveShadow = true;
    mesh.name = 'TrestleRail';
    return mesh;
  });
  // Its shadow on the street and on the houses beside it.
  const n = 10;
  for (let k = 0; k < n; k++) {
    const [s0, s1] = [from + ((to - 14 - from) * k) / n, from + ((to - 14 - from) * (k + 1)) / n];
    const corner = (s: number, lat: number): Point => {
      on(s, lat, 0, a);
      return [a.x, a.z];
    };
    const y = on((s0 + s1) / 2, 0, 0, a).y;
    if (y > 2) shade.cast([corner(s0, -5), corner(s0, 5), corner(s1, 5), corner(s1, -5)], y - 0.8, y - 0.2);
  }
  return [side.site(kit, 'Trestle'), ...rails];
}

/** How high above the road the lace hangs. */
export const LACE_HIGH = 5.1;
