import { Color, DynamicDrawUsage, InstancedBufferAttribute, InstancedMesh, PlaneGeometry, ShaderMaterial, type Matrix4, Vector3 } from 'three';
import type { Kart } from './Kart.ts';

const DROPS = 320;
/** Karts further away than this throw up nothing that one would see. */
const FAR = 34;

/**
 * Water behind the wheels: thin streaks that shoot out low, and a haze of the finest drops that hangs in the air a
 * moment longer. Every one is a flat picture that lies along its own way and looks at the camera.
 */
export class KartSpray {
  readonly mesh: InstancedMesh<PlaneGeometry, ShaderMaterial>;
  private readonly at = new Float32Array(DROPS * 4);
  private readonly way = new Float32Array(DROPS * 4);
  /** Seconds left, seconds in all, and how much it grows. */
  private readonly life = new Float32Array(DROPS * 3);
  private readonly debt: number[] = [];
  private readonly v = new Vector3();
  private next = 0;
  private dice = 7;
  private busy = false;

  constructor() {
    const g = new PlaneGeometry(1, 1);
    for (const [name, data] of [['aAt', this.at], ['aWay', this.way]] as const) g.setAttribute(name, new InstancedBufferAttribute(data, 4).setUsage(DynamicDrawUsage));
    const material = new ShaderMaterial({
      uniforms: { uTint: { value: new Color(0.8, 0.86, 0.9) } },
      transparent: true,
      depthWrite: false,
      // Place and size; way and how clear, below zero for haze.
      vertexShader: /* glsl */ `
        attribute vec4 aAt, aWay;
        varying vec2 vUv;
        varying float vClear, vHaze, vSeed;
        void main() {
          vHaze = step(aWay.w, 0.0);
          vClear = abs(aWay.w);
          vSeed = fract(aAt.w * 91.7 + float(gl_InstanceID) * 0.618);
          vUv = uv * 2.0 - 1.0;
          vec4 middle = viewMatrix * vec4(aAt.xyz, 1.0);
          vec3 run = (viewMatrix * vec4(aWay.xyz, 0.0)).xyz;
          float fast = length(run.xy);
          vec2 along = fast > 0.01 ? run.xy / fast : vec2(0.0, 1.0);
          // A streak is as long as the way it goes while the shutter is open.
          float length_ = mix(aAt.w + fast * 0.03, aAt.w * (1.0 + 0.05 * fast), vHaze);
          middle.xy += vec2(along.y, -along.x) * position.x * aAt.w + along * position.y * length_;
          // Right before the lens it would cover everything.
          vClear *= smoothstep(0.35, 1.3, -middle.z);
          gl_Position = projectionMatrix * middle;
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uTint;
        varying vec2 vUv;
        varying float vClear, vHaze, vSeed;
        float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7)) + vSeed * 41.0) * 43758.5453); }
        float cloud(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
        }
        void main() {
          float far = dot(vUv, vUv);
          if (far > 1.0) discard;
          float soft = 1.0 - far;
          // Haze is ragged and full of fine specks, a streak is brightest at its head.
          float rag = 0.65 * cloud(vUv * 2.6 + vSeed * 9.0) + 0.35 * cloud(vUv * 7.0);
          float specks = smoothstep(0.8, 0.97, cloud(vUv * 21.0));
          float haze = soft * soft * smoothstep(0.15, 0.75, rag) * (0.62 + 1.5 * specks);
          float streak = soft * (0.45 + 0.55 * vUv.y);
          gl_FragColor = vec4(uTint, clamp(vClear * mix(streak, haze, vHaze), 0.0, 1.0));
        }`,
    });
    this.mesh = new InstancedMesh(g, material, DROPS);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 6;
    this.mesh.name = 'Spray';
    this.mesh.visible = false;
  }

  private random(): number {
    this.dice = (Math.imul(this.dice, 48271) >>> 0) % 0x7fffffff || 1;
    return this.dice / 0x7fffffff;
  }

  /** `bright` is how much light there is for the water to catch. Returns how much of it reaches the lens, 0..1. */
  update(dt: number, karts: readonly Kart[], frames: readonly Matrix4[], count: number, bright: number): number {
    const me = karts[0]!;
    let lens = 0;
    for (let i = 0; i < count; i++) {
      const kart = karts[i]!;
      const d = Math.hypot(kart.x - me.x, kart.y - me.y, kart.z - me.z);
      if (kart.spray <= 0 || kart.airborne || d > FAR) {
        this.debt[i] = 0;
        continue;
      }
      const fast = Math.min(1, kart.speed / 17);
      // Of its own wheels a little reaches the lens; right behind somebody else it is a shower.
      const ahead = (kart.x - me.x) * Math.sin(me.course) + (kart.z - me.z) * Math.cos(me.course);
      lens = Math.max(lens, fast * (i === 0 ? 0.62 : ahead > 0 ? Math.max(0, 1 - d / 9) : 0));
      this.debt[i] = Math.min(14, (this.debt[i] ?? 0) + (i === 0 ? 260 : 120) * fast * dt);
      while (this.debt[i]! >= 1) {
        this.debt[i]!--;
        this.drop(kart, frames[i]!, fast);
      }
    }
    this.move(dt);
    const tint = this.mesh.material.uniforms.uTint!.value as Color;
    tint.setRGB(0.8, 0.88, 0.95).multiplyScalar(bright);
    return lens;
  }

  private drop(kart: Kart, frame: Matrix4, fast: number): void {
    const { v } = this;
    const i = this.next;
    this.next = (i + 1) % DROPS;
    const haze = this.random() < 0.45;
    const side = this.random() < 0.5 ? 1 : -1;
    // Most of it comes off the rear wheels, some is pushed aside by the front ones.
    const front = this.random() < 0.28;
    v.set(side * (0.56 + 0.12 * this.random()), 0.04 + (haze ? 0.1 : 0), (front ? 0.55 : -0.55) - 0.12 * this.random()).applyMatrix4(frame);
    const out = side * fast * (front ? 2.6 + 2.2 * this.random() : 0.5 + 1.7 * this.random());
    const up = fast * (haze ? 1.5 + 1.8 * this.random() : 1.5 + 3.2 * this.random() ** 1.5);
    const drag = kart.speed * (haze ? 0.5 : 0.42 + 0.3 * this.random());
    const [sin, cos] = [Math.sin(kart.course), Math.cos(kart.course)];
    const seconds = haze ? 0.6 + 0.6 * this.random() : 0.32 + 0.3 * this.random();
    this.at.set([v.x, v.y, v.z, haze ? 0.34 + 0.3 * this.random() : 0.012 + 0.016 * this.random()], i * 4);
    this.way.set([sin * drag + cos * out, up, cos * drag - sin * out, 0], i * 4);
    this.life.set([seconds, seconds, haze ? 2.6 : 0], i * 3);
    this.busy = true;
  }

  private move(dt: number): void {
    if (!this.busy) return;
    const { at, way, life } = this;
    this.busy = false;
    for (let i = 0; i < DROPS; i++) {
      const [o, l] = [i * 4, i * 3];
      if (life[l]! <= 0) {
        at[o + 3] = way[o + 3] = 0;
        continue;
      }
      this.busy = true;
      life[l] = life[l]! - dt;
      const grow = life[l + 2]!;
      const slow = Math.exp(-dt * (grow > 0 ? 3.4 : 0.7));
      way[o] = way[o]! * slow;
      way[o + 1] = way[o + 1]! * slow - (grow > 0 ? 0.7 : 8.5) * dt;
      way[o + 2] = way[o + 2]! * slow;
      for (let k = 0; k < 3; k++) at[o + k] = at[o + k]! + way[o + k]! * dt;
      at[o + 3] = at[o + 3]! + grow * dt * 0.5;
      const t = Math.max(0, life[l]! / life[l + 1]!);
      way[o + 3] = grow > 0 ? -0.8 * t * Math.min(1, (1 - t) * 6) - 1e-4 : 0.95 * Math.min(1, t * 3);
    }
    this.mesh.visible = this.busy;
    this.mesh.geometry.attributes.aAt!.needsUpdate = this.mesh.geometry.attributes.aWay!.needsUpdate = true;
  }

  clear(): void {
    this.life.fill(0);
    this.debt.length = 0;
  }
}
