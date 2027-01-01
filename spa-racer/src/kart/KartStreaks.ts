import { DynamicDrawUsage, InstancedBufferAttribute, InstancedMesh, PlaneGeometry, ShaderMaterial, type Color, type Vector3 } from 'three';

export interface Streak {
  /** Half the width, metres. */
  size: number;
  seconds: number;
  /** Above 0 it is a puff that grows by this many metres a second, otherwise a streak. */
  grow: number;
  /** How clear it is, 0..1. */
  clear: number;
  /** m/s², down. */
  fall: number;
  /** How quickly the air stops it, 1/s. */
  drag: number;
  /** Fine bright specks in a puff, 0..1: water has them. */
  specks: number;
}

/**
 * Small things in the air: streaks as long as the way they go while the shutter is open, and ragged puffs. Every one is a
 * flat picture that lies along its own way and looks at the camera; all of them together are one draw call.
 */
export class KartStreaks {
  readonly mesh: InstancedMesh<PlaneGeometry, ShaderMaterial>;
  private readonly many: number;
  private readonly at: Float32Array;
  private readonly way: Float32Array;
  private readonly tint: Float32Array;
  /** Seconds left, seconds in all, growth, clearness, fall and drag. */
  private readonly life: Float32Array;
  private next = 0;
  private dice = 7;
  private busy = false;

  constructor(many: number, name: string) {
    this.many = many;
    this.at = new Float32Array(many * 4);
    this.way = new Float32Array(many * 4);
    this.tint = new Float32Array(many * 4);
    this.life = new Float32Array(many * 6);
    const g = new PlaneGeometry(1, 1);
    for (const [key, data] of [['aAt', this.at], ['aWay', this.way], ['aTint', this.tint]] as const) g.setAttribute(key, new InstancedBufferAttribute(data, 4).setUsage(DynamicDrawUsage));
    const material = new ShaderMaterial({
      uniforms: { uBright: { value: 1 } },
      transparent: true,
      depthWrite: false,
      // Place and size; way and how clear, below zero for a puff.
      vertexShader: /* glsl */ `
        attribute vec4 aAt, aWay, aTint;
        varying vec2 vUv;
        varying vec4 vTint;
        varying float vClear, vHaze, vSeed;
        void main() {
          vHaze = step(aWay.w, 0.0);
          vClear = abs(aWay.w);
          vTint = aTint;
          vSeed = fract(aAt.w * 91.7 + float(gl_InstanceID) * 0.618);
          vUv = uv * 2.0 - 1.0;
          vec4 middle = viewMatrix * vec4(aAt.xyz, 1.0);
          vec3 run = (viewMatrix * vec4(aWay.xyz, 0.0)).xyz;
          float fast = length(run.xy);
          vec2 along = fast > 0.01 ? run.xy / fast : vec2(0.0, 1.0);
          float length_ = mix(aAt.w + fast * 0.03, aAt.w * (1.0 + 0.05 * fast), vHaze);
          middle.xy += vec2(along.y, -along.x) * position.x * aAt.w + along * position.y * length_;
          // Right before the lens it would cover everything.
          vClear *= smoothstep(0.35, 1.3, -middle.z);
          gl_Position = projectionMatrix * middle;
        }`,
      fragmentShader: /* glsl */ `
        uniform float uBright;
        varying vec2 vUv;
        varying vec4 vTint;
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
          // A puff is ragged and full of fine specks, a streak is brightest at its head.
          float rag = 0.65 * cloud(vUv * 2.6 + vSeed * 9.0) + 0.35 * cloud(vUv * 7.0);
          float specks = vTint.a * smoothstep(0.8, 0.97, cloud(vUv * 21.0));
          float haze = soft * soft * smoothstep(0.15, 0.75, rag) * (0.62 + 1.5 * specks);
          float streak = soft * (0.45 + 0.55 * vUv.y);
          gl_FragColor = vec4(vTint.rgb * uBright, clamp(vClear * mix(streak, haze, vHaze), 0.0, 1.0));
        }`,
    });
    this.mesh = new InstancedMesh(g, material, many);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 6;
    this.mesh.name = name;
    this.mesh.visible = false;
  }

  random(): number {
    this.dice = (Math.imul(this.dice, 48271) >>> 0) % 0x7fffffff || 1;
    return this.dice / 0x7fffffff;
  }

  add(at: Vector3, vx: number, vy: number, vz: number, tint: Color, kind: Readonly<Streak>): void {
    const i = this.next;
    this.next = (i + 1) % this.many;
    this.at.set([at.x, at.y, at.z, kind.size], i * 4);
    this.way.set([vx, vy, vz, 0], i * 4);
    this.tint.set([tint.r, tint.g, tint.b, kind.specks], i * 4);
    this.life.set([kind.seconds, kind.seconds, kind.grow, kind.clear, kind.fall, kind.drag], i * 6);
    this.busy = true;
  }

  /** `bright` is how much light there is for them to catch. */
  move(dt: number, bright: number): void {
    if (!this.busy) return;
    const { at, way, life } = this;
    this.busy = false;
    for (let i = 0; i < this.many; i++) {
      const [o, l] = [i * 4, i * 6];
      if (life[l]! <= 0) {
        at[o + 3] = way[o + 3] = 0;
        continue;
      }
      this.busy = true;
      life[l] = life[l]! - dt;
      const grow = life[l + 2]!;
      const slow = Math.exp(-dt * life[l + 5]!);
      way[o] = way[o]! * slow;
      way[o + 1] = way[o + 1]! * slow - life[l + 4]! * dt;
      way[o + 2] = way[o + 2]! * slow;
      for (let k = 0; k < 3; k++) at[o + k] = at[o + k]! + way[o + k]! * dt;
      at[o + 3] = at[o + 3]! + grow * dt * 0.5;
      const t = Math.max(0, life[l]! / life[l + 1]!);
      way[o + 3] = grow > 0 ? -life[l + 3]! * t * Math.min(1, (1 - t) * 6) - 1e-4 : life[l + 3]! * Math.min(1, t * 3);
    }
    this.mesh.visible = this.busy;
    this.mesh.material.uniforms.uBright!.value = bright;
    for (const key of ['aAt', 'aWay', 'aTint']) this.mesh.geometry.attributes[key]!.needsUpdate = true;
  }

  clear(): void {
    this.life.fill(0);
  }
}
