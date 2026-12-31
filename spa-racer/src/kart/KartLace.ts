import type { Vector4 } from 'three';
import {
  BufferAttribute, BufferGeometry, Color, DoubleSide, DynamicDrawUsage, Group, InstancedMesh, LinearSRGBColorSpace, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry,
  Quaternion, Vector3, Vector4 as V4,
} from 'three';
import { Noise, WORLD_SEED } from '../core/Noise.ts';
import { Picture } from '../core/Picture.ts';
import type { Kart } from './Kart.ts';
import { LACE_HIGH } from './KartBelfry.ts';
import { HALF_WIDTH, KartTrack } from './KartTrack.ts';

/** Squares in one panel, across and down. */
const [WIDE, HIGH] = [24, 32];
/** The two panels of a curtain overlap a little in the middle, metres. */
const OVERLAP = 0.35;
/** Karts that one curtain remembers, and how long a blow lasts, seconds. */
const HITS = 3;
const LASTS = 2.6;
const SCRAPS = 70;

/** Bruges lace, drawn: round rosettes on a fine net, and a border of fans along the bottom and the edge in the middle. Only how closed it is matters. */
function lace(): Picture {
  const size = 1024;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  g.strokeStyle = g.fillStyle = '#fff';
  g.lineCap = 'round';
  const ring = (x: number, y: number, r: number, wide: number): void => {
    g.lineWidth = wide;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.stroke();
  };
  const petals = (x: number, y: number, n: number, at: number, long: number, wide: number, fill: boolean, turn = 0): void => {
    for (let k = 0; k < n; k++) {
      g.save();
      g.translate(x, y);
      g.rotate((k / n) * Math.PI * 2 + turn);
      g.beginPath();
      g.ellipse(at, 0, long, wide, 0, 0, Math.PI * 2);
      if (fill) g.fill();
      else g.stroke();
      g.restore();
    }
  };
  // The net.
  g.lineWidth = 1.7;
  g.globalAlpha = 0.42;
  for (let k = -size; k < size * 2; k += 13) for (const way of [1, -1]) {
    g.beginPath();
    g.moveTo(k, 0);
    g.lineTo(k + way * size * 0.6, size);
    g.stroke();
  }
  for (let y = 0; y < size; y += 11) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(size, y);
    g.stroke();
  }
  g.globalAlpha = 1;
  const clear = (x: number, y: number, r: number): void => {
    g.globalCompositeOperation = 'destination-out';
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
    g.globalCompositeOperation = 'source-over';
  };
  /** The round doily: a flower, a web round it, petals, and a rim of loops. */
  const doily = (x: number, y: number, r: number): void => {
    clear(x, y, r);
    const u = r / 100;
    petals(x, y, 8, 15 * u, 11 * u, 5 * u, true);
    ring(x, y, 5 * u, 3 * u);
    ring(x, y, 31 * u, 4.5 * u);
    g.lineWidth = 1.7;
    for (let k = 0; k < 32; k++) {
      const a = (k / 32) * Math.PI * 2;
      g.beginPath();
      g.moveTo(x + Math.cos(a) * 31 * u, y + Math.sin(a) * 31 * u);
      g.lineTo(x + Math.cos(a) * 48 * u, y + Math.sin(a) * 48 * u);
      g.stroke();
    }
    ring(x, y, 48 * u, 3.5 * u);
    petals(x, y, 12, 64 * u, 13.5 * u, 7.4 * u, true);
    g.lineWidth = 2;
    petals(x, y, 12, 66 * u, 14 * u, 5 * u, false, Math.PI / 12);
    ring(x, y, 82 * u, 4 * u);
    g.lineWidth = 2.6 * u;
    petals(x, y, 24, 90 * u, 7.5 * u, 9.5 * u, false);
    for (let k = 0; k < 24; k++) {
      const a = ((k + 0.5) / 24) * Math.PI * 2;
      g.beginPath();
      g.arc(x + Math.cos(a) * 95 * u, y + Math.sin(a) * 95 * u, 3 * u, 0, Math.PI * 2);
      g.fill();
    }
  };
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
    const [x, y] = [100 + i * 246 + (j % 2) * 40 - 20, 120 + j * 236];
    doily(x, y, 104);
    if (i < 3) doily(x + 123, y + 118, 44);
  }
  // Fans along the bottom (the lower side of the canvas) and along the edge in the middle (its right side).
  const fan = (x: number, y: number, turn: number): void => {
    g.save();
    g.translate(x, y);
    g.rotate(turn);
    g.globalCompositeOperation = 'destination-out';
    g.fillRect(-33, -14, 66, 60);
    g.globalCompositeOperation = 'source-over';
    for (const [r, wide] of [[41, 5.5], [31, 2.4], [20, 4]] as const) {
      g.lineWidth = wide;
      g.beginPath();
      g.arc(0, 0, r, 0, Math.PI);
      g.stroke();
    }
    g.lineWidth = 2;
    for (let k = 1; k < 9; k++) {
      const a = (k / 9) * Math.PI;
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(Math.cos(a) * 40, Math.sin(a) * 40);
      g.stroke();
    }
    g.lineWidth = 7;
    g.beginPath();
    g.moveTo(-33, -8);
    g.lineTo(33, -8);
    g.stroke();
    g.restore();
  };
  for (let k = 0; k < 16; k++) {
    fan(32 + k * 64, size - 46, 0);
    if (k < 15) fan(size - 46, 32 + k * 64, -Math.PI / 2);
  }
  // The hem that it hangs from.
  g.fillRect(0, 0, size, 26);
  return new Picture(c, LinearSRGBColorSpace, 4);
}

/** Curtains of lace over the wooden road: the wind plays with them, and karts go straight through. */
export class KartLace {
  readonly group = new Group();
  /** Speed of the player at the curtain it has just gone through, m/s; whoever has used it sets it back to 0. */
  torn = 0;
  private readonly track: KartTrack;
  private readonly time: { value: number };
  /** Metres right of the middle, age in seconds, and strength of every blow. */
  private readonly hits: Vector4[];
  private readonly next: number[];
  private readonly before: Float32Array;
  private readonly scraps: InstancedMesh;
  private readonly at = new Float32Array(SCRAPS * 3);
  private readonly speed = new Float32Array(SCRAPS * 3);
  private readonly life = new Float32Array(SCRAPS);
  private readonly spot = KartTrack.createSpot();
  private readonly noise = new Noise(WORLD_SEED + 1303);
  private dice = 0;
  private scrap = 0;
  private busy = false;
  private readonly m = new Matrix4();
  private readonly q = new Quaternion();
  private readonly axis = new Vector3();
  private readonly p = new Vector3();
  private readonly size = new Vector3();

  constructor(track: KartTrack, time: { value: number }) {
    this.track = track;
    this.time = time;
    this.hits = Array.from({ length: track.curtains.length * HITS }, () => new V4(0, 99, 0, 0));
    this.next = track.curtains.map(() => 0);
    this.before = new Float32Array(16).fill(NaN);
    this.group.name = 'Lace';
    this.group.add(this.curtains());
    const tint = [new Color(0xf6efe0), new Color(0xfffaf0), new Color(0xffd58a).multiplyScalar(1.9)] as const;
    this.scraps = new InstancedMesh(new PlaneGeometry(1, 0.55), new MeshBasicMaterial({ side: DoubleSide, transparent: true, opacity: 0.9 }), SCRAPS);
    this.scraps.instanceMatrix.setUsage(DynamicDrawUsage);
    for (let i = 0; i < SCRAPS; i++) {
      this.scraps.setMatrixAt(i, this.m.makeScale(0, 0, 0));
      this.scraps.setColorAt(i, tint[i % 5 === 0 ? 2 : i % 2]!);
    }
    this.scraps.frustumCulled = false;
    this.scraps.visible = false;
    this.scraps.name = 'LaceScraps';
    this.group.add(this.scraps);
  }

  private curtains(): Mesh {
    const { track, spot } = this;
    const panel = (WIDE + 1) * (HIGH + 1);
    const count = panel * 2 * track.curtains.length;
    const at = new Float32Array(count * 3);
    const across = new Float32Array(count * 3);
    const hang = new Float32Array(count * 4);
    const uv = new Float32Array(count * 2);
    const index: number[] = [];
    const edge = HALF_WIDTH + 0.2;
    let v = 0;
    track.curtains.forEach((s, id) => {
      track.sample(s, spot);
      for (const hand of [-1, 1]) {
        const first = v;
        for (let j = 0; j <= HIGH; j++) for (let i = 0; i <= WIDE; i++, v++) {
          const [u, down] = [i / WIDE, j / HIGH];
          const lat = hand * (edge - u * (edge + OVERLAP));
          at.set([spot.x - spot.tz * lat, spot.y + LACE_HIGH - down * (LACE_HIGH - 0.03), spot.z + spot.tx * lat], v * 3);
          across.set([-spot.tz, 0, spot.tx], v * 3);
          hang.set([lat, down, id, hand], v * 4);
          uv.set([u, 1 - down], v * 2);
          if (i < WIDE && j < HIGH) index.push(first + j * (WIDE + 1) + i, first + (j + 1) * (WIDE + 1) + i, first + j * (WIDE + 1) + i + 1, first + j * (WIDE + 1) + i + 1, first + (j + 1) * (WIDE + 1) + i, first + (j + 1) * (WIDE + 1) + i + 1);
        }
      }
    });
    const shape = new BufferGeometry();
    shape.setAttribute('position', new BufferAttribute(at, 3));
    shape.setAttribute('normal', new BufferAttribute(new Float32Array(count * 3).fill(0.577), 3));
    shape.setAttribute('aAcross', new BufferAttribute(across, 3));
    shape.setAttribute('aHang', new BufferAttribute(hang, 4));
    shape.setAttribute('uv', new BufferAttribute(uv, 2));
    shape.setIndex(index);
    const material = new MeshStandardMaterial({ map: lace(), color: 0xb8ab93, roughness: 0.95, side: DoubleSide, transparent: true, alphaTest: 0.15 });
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, { uTime: this.time, uHits: { value: this.hits } });
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', /* glsl */ `#include <common>
          attribute vec3 aAcross;
          attribute vec4 aHang;
          uniform float uTime;
          uniform vec4 uHits[${this.hits.length}];
          varying float vFold;
          varying vec2 vPlace;
          /** Where the cloth is at metres \`lat\` beside the middle and the share \`down\` of its height: aside, up, ahead. */
          vec3 cloth(float lat, float down, float id, float hand) {
            float loose = down * down * (1.6 - 0.6 * down);
            float t = uTime + id * 3.1 + hand;
            // Folds that hang from the rail, deeper towards the hem, and the wind that runs through them.
            float ahead = (0.09 + 0.1 * down) * sin(lat * 5.2 + id + 0.5 * sin(t * 0.8) * down) + 0.05 * sin(lat * 11.0 + 2.0);
            float gust = 0.6 + 0.4 * sin(t * 0.47) * sin(t * 0.31 + 1.0);
            ahead += loose * gust * (0.62 * sin(t * 1.55 + lat * 0.7 - down * 1.4) + 0.3 * sin(t * 2.7 - lat * 1.7 + down * 2.2) + 0.13 * sin(t * 5.3 + lat * 3.1 - down * 4.0));
            float aside = hand * loose * gust * (0.22 + 0.2 * sin(t * 1.1 + 0.6));
            float up = 0.0;
            for (int k = 0; k < ${HITS}; k++) {
              vec4 hit = uHits[int(id + 0.5) * ${HITS} + k];
              if (hit.y > ${LASTS.toFixed(1)}) continue;
              float off = lat - hit.x;
              float close_ = exp(-off * off / 1.9);
              float rise = smoothstep(0.0, 0.09, hit.y);
              float fade = 1.0 - smoothstep(${(LASTS - 0.8).toFixed(1)}, ${LASTS.toFixed(1)}, hit.y);
              // Thrown forward and over the kart, then it swings back and forth until it hangs still.
              float swing = exp(-1.7 * hit.y) * cos(5.2 * max(0.0, hit.y - 0.22)) * rise * fade * hit.z;
              float whip = exp(-2.4 * hit.y) * sin(17.0 * hit.y - down * 7.0) * rise * fade * hit.z;
              ahead += (0.35 + 0.65 * close_) * loose * 2.5 * swing + loose * 0.24 * whip;
              // Out of the way to both sides, and lifted where it lies on the kart.
              float open = exp(-2.1 * hit.y) * rise * fade * hit.z;
              aside += (off < 0.0 ? -1.0 : 1.0) * 1.5 * loose * open * exp(-off * off / 3.4) * smoothstep(0.0, 0.35, abs(off));
              up += loose * close_ * open * 1.7;
            }
            return vec3(aside, up + 0.16 * abs(ahead) * down, ahead);
          }`)
        .replace('#include <beginnormal_vertex>', /* glsl */ `
          vec3 forward_ = vec3(aAcross.z, 0.0, -aAcross.x);
          vec3 here_ = cloth(aHang.x, aHang.y, aHang.z, aHang.w);
          vec3 right_ = cloth(aHang.x + 0.12, aHang.y, aHang.z, aHang.w) - here_ + vec3(0.12, 0.0, 0.0);
          vec3 lower_ = cloth(aHang.x, aHang.y + 0.025, aHang.z, aHang.w) - here_ - vec3(0.0, ${(0.025 * LACE_HIGH).toFixed(4)}, 0.0);
          vec3 face_ = normalize(cross(lower_, right_));
          vec3 objectNormal = aAcross * face_.x + vec3(0.0, face_.y, 0.0) + forward_ * face_.z;`)
        .replace('#include <begin_vertex>', /* glsl */ `
          vec3 transformed = position + aAcross * here_.x + vec3(0.0, here_.y, 0.0) + forward_ * here_.z;
          vFold = here_.z;
          vPlace = aHang.xy;`);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vFold;\nvarying vec2 vPlace;')
        .replace('#include <map_fragment>', /* glsl */ `
          diffuseColor.a = texture2D(map, vMapUv).a;
          // Right before the eye it gets out of the way.
          diffuseColor.a *= smoothstep(0.7, 2.6, length(vViewPosition));`)
        // The low sun shines through it: threads are brighter where the cloth is single.
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(0.13, 0.108, 0.075) * (0.72 + 0.28 * sin(vPlace.x * 5.2 + vFold * 2.0));');
    };
    const mesh = new Mesh(shape, material);
    mesh.frustumCulled = false;
    mesh.renderOrder = 4;
    mesh.name = 'LaceCurtains';
    return mesh;
  }

  private random(): number {
    return this.noise.hash(this.dice++);
  }

  /** Call once per frame. `show` is false where nobody can see them. */
  update(dt: number, karts: readonly Kart[], count: number, show: boolean): void {
    this.group.visible = show;
    if (!show) {
      this.before.fill(NaN);
      return;
    }
    const { track, hits, before } = this;
    for (const hit of hits) hit.y = Math.min(99, hit.y + dt);
    for (let i = 0; i < count; i++) {
      const kart = karts[i]!;
      // The bumper is there before the driver is.
      const s = kart.place.s + 0.95;
      const was = before[i]!;
      before[i] = s;
      if (!(s > was && s - was < 8)) continue;
      for (let c = 0; c < track.curtains.length; c++) {
        const at = track.curtains[c]!;
        if (was >= at || s < at) continue;
        const k = this.next[c]!;
        this.next[c] = (k + 1) % HITS;
        hits[c * HITS + k]!.set(kart.place.lat, 0, Math.min(1.15, 0.35 + kart.speed / 22), 0);
        if (i === 0) this.torn = Math.max(1, kart.speed);
        this.burst(at, kart);
      }
    }
    if (this.busy) this.fly(dt);
  }

  /** Threads, dust and a glint of the sun fly up where a kart goes through. */
  private burst(s: number, kart: Kart): void {
    this.track.sample(s, this.spot);
    const { x, y, z, tx, tz } = this.spot;
    for (let k = 0; k < 14; k++) {
      const i = this.scrap;
      this.scrap = (i + 1) % SCRAPS;
      const lat = kart.place.lat + (this.random() - 0.5) * 2;
      this.at.set([x - tz * lat, y + 0.3 + 1.7 * this.random(), z + tx * lat], i * 3);
      const [ahead, out] = [kart.speed * (0.25 + 0.5 * this.random()), (this.random() - 0.5) * 5];
      this.speed.set([tx * ahead - tz * out, 0.8 + 2.4 * this.random(), tz * ahead + tx * out], i * 3);
      this.life[i] = 1.2 + 1.3 * this.random();
    }
    this.busy = true;
  }

  private fly(dt: number): void {
    const { at, speed, life, scraps, m, q, axis, p, size } = this;
    const slow = Math.exp(-dt * 1.9);
    this.busy = false;
    for (let i = 0; i < SCRAPS; i++) {
      const o = i * 3;
      life[i] = Math.max(0, life[i]! - dt);
      const left = life[i]!;
      if (left > 0) this.busy = true;
      speed[o] = speed[o]! * slow;
      speed[o + 1] = speed[o + 1]! * slow - 1.5 * dt;
      speed[o + 2] = speed[o + 2]! * slow;
      for (let k = 0; k < 3; k++) at[o + k] = at[o + k]! + speed[o + k]! * dt;
      // Every fifth is a spark of light instead of a thread.
      const big = (i % 5 === 0 ? 0.035 : 0.07 + 0.09 * ((i * 7) % 10) / 10) * Math.min(1, left * 2.5);
      q.setFromAxisAngle(axis.set(Math.sin(i), Math.cos(i * 2.3), Math.sin(i * 5.1)).normalize(), left * (4 + (i % 7)) + i);
      scraps.setMatrixAt(i, m.compose(p.fromArray(at, o), q, size.setScalar(big)));
    }
    scraps.instanceMatrix.needsUpdate = true;
    scraps.visible = this.busy;
  }

  /** For a new race. */
  clear(): void {
    for (const hit of this.hits) hit.y = 99;
    this.before.fill(NaN);
    this.life.fill(0);
    this.scraps.visible = this.busy = false;
    this.torn = 0;
  }
}
