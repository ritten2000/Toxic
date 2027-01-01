import { Color, CylinderGeometry, DynamicDrawUsage, InstancedBufferAttribute, InstancedMesh, Matrix4, MeshStandardMaterial, TorusGeometry } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { LAUNCH, type Kart } from './Kart.ts';
import { KartTrack } from './KartTrack.ts';

/** Coins that earn a push, and coins for a landed backflip. */
export const COINS = { push: 10, seconds: 0.8, flip: 10 } as const;
const REACH = 1.25;
/** Metres behind and ahead of the player where coins are drawn. */
const VIEW = [-14, 150] as const;

export interface Coin {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly s: number;
  readonly lat: number;
  /** In the looping, where above and below mean nothing. */
  readonly ring?: boolean;
}

/** Rows of coins: way along the track of the first one, how many, where the first and the last lie beside the middle. */
function rows(track: KartTrack): [number, number, number, number][] {
  const { shaft, climb, air, door, disco } = track;
  const [d, u] = [disco[1] - disco[0], climb[0] - shaft[1]];
  return [
    [58, 5, -2, 2], [118, 6, 2.4, 2.4], [176, 6, -2, 1], [214, 5, 2.5, 0],
    [disco[0] + d * 0.12, 6, -2.4, 2.4], [disco[0] + d * 0.52, 6, 2.4, -2.4], [shaft[0] + 12, 8, 0, 0],
    [shaft[1] + u * 0.06, 6, 2, -2], [shaft[1] + u * 0.17, 6, -2.4, -2.4], [shaft[1] + u * 0.3, 6, 0, 2.4], [shaft[1] + u * 0.43, 6, -2, 2], [shaft[1] + u * 0.57, 6, 2.4, 2.4], [shaft[1] + u * 0.7, 6, 0, -2.4], [shaft[1] + u * 0.86, 6, 2.2, -1],
    [air[1] + 14, 6, -2, 2], [air[1] + 52, 8, -2.6, -2.6], [door - 34, 6, 2, -2], [door + 34, 5, 0, 0], [track.tunnel[0] + 4, 6, -2, 2],
  ];
}

/** Every place where a coin lies; the last ones hang in the big jump. */
export function lay(track: KartTrack): Coin[] {
  const spot = KartTrack.createSpot();
  const list: Coin[] = [];
  const add = (s: number, lat: number, up: number): void => {
    track.sample(s, spot);
    list.push({ x: spot.x - spot.tz * lat, y: spot.y + spot.bank * lat + up, z: spot.z + spot.tx * lat, s: track.wrap(s), lat });
  };
  for (const [s, n, a, b] of rows(track)) for (let k = 0; k < n; k++) add(s + k * 2.6, a + ((b - a) * k) / Math.max(1, n - 1), 0.62);
  // All the way round outside a row now and then, from side to side.
  const [from, to] = [track.yard[0] + 20, track.loop[0] - 60];
  const n = Math.round((to - from) / 62);
  for (let k = 0; k < n; k++) {
    const a = [-2.2, 2.4, 0, -2.4, 1.6][k % 5]!;
    // In the roll the road does not lie where a row expects it.
    if ([0, 13].some((far) => track.round(from + (k / n) * (to - from) + far, -4, 4))) continue;
    for (let c = 0; c < 6; c++) add(from + (k / n) * (to - from) + c * 2.6, a * (1 - (k % 2) * 0.4 * c), 0.62);
  }
  // In the looping and the roll they stand on the road, also upside down.
  const lie = new Matrix4();
  for (const [enter, leave] of [track.loop, track.roll, track.flip]) for (let s = enter + 6; s < leave - 4; s += 5) {
    const { elements } = track.frame(s, 0, 0.62, lie);
    list.push({ x: elements[12], y: elements[13], z: elements[14], s, lat: 0, ring: true });
  }
  // Along the way of a kart that hit two plates.
  const lip = track.sample(track.air[0], KartTrack.createSpot());
  for (let t = 0.3; t < 1.75; t += 0.2) {
    const ahead = 22.5 * t;
    track.sample(track.air[0] + ahead, spot);
    list.push({ x: spot.x, y: lip.y + 0.5 + lip.slope * ahead - 4.9 * t * t, z: spot.z, s: track.wrap(track.air[0] + ahead), lat: 0 });
  }
  const ramp = track.sample(track.hoop - 3, KartTrack.createSpot());
  for (let t = 0.3; t < 1.5; t += 0.2) {
    const ahead = 20 * t;
    track.sample(track.hoop - 3 + ahead, spot);
    list.push({ x: spot.x, y: ramp.y + 0.6 + ramp.slope * ahead + LAUNCH.spring * t - 4.9 * t * t, z: spot.z, s: track.wrap(track.hoop - 3 + ahead), lat: 0 });
  }
  return list;
}

/** Turning gold coins, back again every lap. */
export class KartCoins {
  readonly mesh: InstancedMesh;
  /** Collected in this race. */
  count = 0;
  onCoin: (count: number) => void = () => undefined;
  private readonly coins: readonly Coin[];
  private readonly there: InstancedBufferAttribute;
  private readonly track: KartTrack;
  /** 1 while it lies there, for every coin; the mesh holds only the ones near by, and these are they. */
  private readonly left: Float32Array;
  private shown: number[] = [];
  private from = Infinity;
  private readonly m = new Matrix4();

  constructor(track: KartTrack, time: { value: number }) {
    this.track = track;
    this.coins = lay(track);
    this.left = new Float32Array(this.coins.length).fill(1);
    const shape = mergeGeometries([new CylinderGeometry(0.3, 0.3, 0.05, 24).toNonIndexed(), new CylinderGeometry(0.17, 0.17, 0.085, 5).toNonIndexed(), new TorusGeometry(0.31, 0.035, 6, 24).rotateX(Math.PI / 2).toNonIndexed()]).rotateX(Math.PI / 2);
    // Up to 1 while it lies there; it shrinks and jumps up when it is taken.
    this.there = new InstancedBufferAttribute(new Float32Array(this.coins.length).fill(1), 1).setUsage(DynamicDrawUsage);
    shape.setAttribute('aThere', this.there);
    const material = new MeshStandardMaterial({ color: 0xffc13a, metalness: 0.9, roughness: 0.24, emissive: new Color(0xb06a08), emissiveIntensity: 0.55 });
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = time;
      const spin = (v: string): string => `${v}.xz = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * ${v}.xz;`;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uTime;\nattribute float aThere;')
        .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\nfloat turn = uTime * 3.0 + instanceMatrix[3].x * 0.35 + (1.0 - aThere) * 9.0;\n${spin('objectNormal')}`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>\n${spin('transformed')}\ntransformed *= 0.86 * smoothstep(0.0, 0.5, aThere) * smoothstep(1.4, 3.4, distance(instanceMatrix[3].xyz, cameraPosition));\ntransformed.y += (1.0 - aThere) * 0.9 + 0.06 * sin(uTime * 2.6 + instanceMatrix[3].z);`);
    };
    this.mesh = new InstancedMesh(shape, material, this.coins.length);
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.name = 'Coins';
  }

  reset(): void {
    this.count = 0;
    this.restock();
  }

  restock(): void {
    this.left.fill(1);
    this.from = Infinity;
  }

  /** Takes what the kart drives through. */
  collect(kart: Kart): void {
    const { left } = this;
    for (let i = 0; i < this.coins.length; i++) {
      if (left[i]! < 1) continue;
      const c = this.coins[i]!;
      if (Math.abs(this.track.between(c.s, kart.place.s)) > REACH || Math.abs(c.lat - kart.place.lat) > REACH || (!c.ring && Math.abs(c.y - 0.5 - kart.y) > (kart.airborne ? 2.4 : 1))) continue;
      left[i] = 0.99;
      this.count++;
      this.onCoin(this.count);
    }
  }

  update(dt: number, s: number): void {
    const { left, shown, coins, track, mesh } = this;
    if (Math.abs(track.between(this.from, s)) > 8 || this.from === Infinity) {
      this.from = s;
      shown.length = 0;
      coins.forEach((c, i) => {
        const ahead = track.between(s, c.s);
        if (ahead > VIEW[0] && ahead < VIEW[1]) shown.push(i);
      });
      shown.forEach((i, k) => mesh.setMatrixAt(k, this.m.makeTranslation(coins[i]!.x, coins[i]!.y, coins[i]!.z)));
      mesh.count = shown.length;
      mesh.instanceMatrix.needsUpdate = true;
    }
    shown.forEach((i, k) => {
      if (left[i]! < 1) left[i] = Math.max(0, left[i]! - dt * 3.4);
      this.there.array[k] = left[i]!;
    });
    this.there.needsUpdate = true;
  }
}
