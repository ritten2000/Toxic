import {
  AdditiveBlending, Color, DynamicDrawUsage, Group, InstancedBufferGeometry, InstancedInterleavedBuffer, InterleavedBufferAttribute,
  Float32BufferAttribute, InstancedBufferAttribute, Mesh, NormalBlending, ShaderMaterial, Vector3, type Camera, type IUniform,
} from 'three';
import { worldNoise } from '../core/Noise.ts';
import { Surface } from '../physics/TrackSurface.ts';
import { WHEELS, type VehiclePhysics } from '../physics/VehiclePhysics.ts';

const STRIDE = 16;

const COMMON = /* glsl */ `
  attribute vec4 iSpawn;    // xyz position, w birth time
  attribute vec4 iMotion;   // xyz velocity, w lifetime
  attribute vec4 iShape;    // size, growth, ground height at spawn, road slope along the motion
  attribute vec4 iLook;     // rgb colour, a opacity
  uniform float uTime;
`;

/**
 * Fixed-capacity ring buffer of GPU-simulated particles. Spawning writes one 16-float record into a
 * preallocated array; motion is evaluated analytically in the vertex shader, so nothing is
 * allocated or iterated per particle per frame.
 */
class ParticlePool {
  readonly mesh: Mesh<InstancedBufferGeometry, ShaderMaterial>;
  private readonly data: Float32Array;
  private readonly buffer: InstancedInterleavedBuffer;
  private readonly capacity: number;
  private head = 0;
  private dirtyFrom = -1;
  private dirtyCount = 0;
  private readonly rangeA = { start: 0, count: 0 };
  private readonly rangeB = { start: 0, count: 0 };

  constructor(capacity: number, material: ShaderMaterial, renderOrder: number) {
    this.capacity = capacity;
    this.data = new Float32Array(capacity * STRIDE);
    for (let i = 0; i < capacity; i++) this.data[i * STRIDE + 3] = -1e3;
    this.buffer = new InstancedInterleavedBuffer(this.data, STRIDE, 1);
    this.buffer.setUsage(DynamicDrawUsage);
    const g = new InstancedBufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3));
    g.setIndex([0, 1, 2, 1, 3, 2]);
    ['iSpawn', 'iMotion', 'iShape', 'iLook'].forEach((n, i) => g.setAttribute(n, new InterleavedBufferAttribute(this.buffer, 4, i * 4)));
    g.instanceCount = capacity;
    this.mesh = new Mesh(g, material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = renderOrder;
  }

  spawn(
    time: number, x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number,
    size: number, growth: number, ground: number, slope: number, r: number, g: number, b: number, a: number,
  ): void {
    const o = this.head * STRIDE;
    const d = this.data;
    d[o] = x; d[o + 1] = y; d[o + 2] = z; d[o + 3] = time;
    d[o + 4] = vx; d[o + 5] = vy; d[o + 6] = vz; d[o + 7] = life;
    d[o + 8] = size; d[o + 9] = growth; d[o + 10] = ground; d[o + 11] = slope;
    d[o + 12] = r; d[o + 13] = g; d[o + 14] = b; d[o + 15] = a;
    if (this.dirtyFrom < 0) this.dirtyFrom = this.head;
    this.dirtyCount = Math.min(this.capacity, this.dirtyCount + 1);
    this.head = (this.head + 1) % this.capacity;
  }

  /** Uploads only the records written since the last flush, in at most two ranges. */
  flush(): void {
    if (this.dirtyFrom < 0) return;
    const first = Math.min(this.dirtyCount, this.capacity - this.dirtyFrom);
    const ranges = this.buffer.updateRanges;
    ranges.length = 0;
    this.rangeA.start = this.dirtyFrom * STRIDE;
    this.rangeA.count = first * STRIDE;
    ranges.push(this.rangeA);
    if (this.dirtyCount > first) {
      this.rangeB.start = 0;
      this.rangeB.count = (this.dirtyCount - first) * STRIDE;
      ranges.push(this.rangeB);
    }
    this.buffer.needsUpdate = true;
    this.dirtyFrom = -1;
    this.dirtyCount = 0;
  }
}

/** Velocity-aligned streaks with gravity and up to three bounces off the sloping road. */
function sparkMaterial(time: IUniform<number>): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: { uTime: time },
    transparent: true, depthWrite: false, blending: AdditiveBlending, toneMapped: true,
    vertexShader: /* glsl */ `
      ${COMMON}
      varying vec3 vColour;
      varying vec2 vQuad;
      const float G = 9.81;
      const float RESTITUTION = 0.42;
      // Height above the road and vertical speed after t seconds, in closed form per bounce.
      vec2 fall(float h, float v, float t) {
        for (int i = 0; i < 3; i++) {
          float hit = (v + sqrt(max(v * v + 2.0 * G * h, 0.0))) / G;
          if (t < hit) return vec2(h + v * t - 0.5 * G * t * t, v - G * t);
          t -= hit;
          v = abs(v - G * hit) * RESTITUTION;
          h = 0.0;
        }
        return vec2(0.0);
      }
      void main() {
        float age = uTime - iSpawn.w;
        float k = age / iMotion.w;
        vQuad = position.xy;
        if (k < 0.0 || k >= 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vColour = vec3(0.0); return; }
        const float DRAG = 0.9;
        float travel = (1.0 - exp(-DRAG * age)) / DRAG;
        vec2 f = fall(max(iSpawn.y - iShape.z, 0.0), iMotion.y, age);
        float run = length(iMotion.xz) * travel;
        vec3 p = vec3(iSpawn.x + iMotion.x * travel, iShape.z + iShape.w * run + f.x + 0.012, iSpawn.z + iMotion.z * travel);
        vec3 vel = vec3(iMotion.x, f.y + iShape.w * length(iMotion.xz), iMotion.z) * exp(-DRAG * age);
        vec3 toCam = normalize(cameraPosition - p);
        vec3 along = normalize(vel + 1e-4);
        vec3 side = normalize(cross(along, toCam) + 1e-5);
        float dist = distance(cameraPosition, p);
        float width = max(iShape.x * (1.0 - 0.6 * k), dist * 0.0009);
        float stretch = min(0.42, 0.018 + length(vel) * 0.0052);
        p += side * position.x * width + along * position.y * stretch;
        // Titanium cools from yellow-white to deep orange.
        vColour = mix(iLook.rgb, vec3(3.2, 0.55, 0.06), smoothstep(0.1, 0.8, k)) * (1.0 - k * k) * iLook.a;
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vColour;
      varying vec2 vQuad;
      void main() {
        float f = (1.0 - abs(vQuad.x)) * smoothstep(1.0, 0.2, abs(vQuad.y));
        gl_FragColor = vec4(vColour * f, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

/** Camera-facing soft puffs for spray, dust and smoke, lit by the current sky colour. */
function puffMaterial(time: IUniform<number>, light: IUniform<Color>): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: { uTime: time, uLight: light },
    transparent: true, depthWrite: false, blending: NormalBlending,
    vertexShader: /* glsl */ `
      ${COMMON}
      uniform vec3 uLight;
      varying vec4 vColour;
      varying vec3 vQuad;
      void main() {
        float age = uTime - iSpawn.w;
        float k = age / iMotion.w;
        vQuad = vec3(position.xy, 0.0);
        if (k < 0.0 || k >= 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vColour = vec4(0.0); return; }
        const float DRAG = 1.9;
        float travel = (1.0 - exp(-DRAG * age)) / DRAG;
        vec3 p = iSpawn.xyz + iMotion.xyz * travel;
        p.y += iShape.w * length(iMotion.xz) * travel - 0.35 * age * age;
        p.y = max(p.y, iShape.z + iShape.w * length(iMotion.xz) * travel + 0.05);
        float size = iShape.x + iShape.y * sqrt(age);
        float seed = fract(iSpawn.w * 43.7 + iSpawn.x * 3.1);
        float a = seed * 6.28 + age * (seed - 0.5) * 2.0;
        vec2 q = mat2(cos(a), -sin(a), sin(a), cos(a)) * position.xy;
        vec4 view = viewMatrix * vec4(p, 1.0);
        view.xy += q * size;
        // Fade in fast, out slowly, and vanish before the camera flies through.
        float fade = smoothstep(0.0, 0.08, k) * (1.0 - k) * (1.0 - k);
        fade *= smoothstep(0.6, 2.6, -view.z);
        vColour = vec4(iLook.rgb * uLight, iLook.a * fade);
        vQuad.z = seed;
        gl_Position = projectionMatrix * view;
      }`,
    fragmentShader: /* glsl */ `
      varying vec4 vColour;
      varying vec3 vQuad;
      void main() {
        float r = length(vQuad.xy);
        float ang = atan(vQuad.y, vQuad.x);
        // Break up the disc outline so overlapping puffs do not read as circles.
        float edge = 0.86 + 0.09 * sin(ang * 3.0 + vQuad.z * 20.0) + 0.05 * sin(ang * 7.0 - vQuad.z * 31.0);
        float a = smoothstep(edge, 0.0, r);
        gl_FragColor = vec4(vColour.rgb, vColour.a * a * a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

/** Falling rain in a box that wraps around the camera, slanted by the relative wind. */
class RainField {
  readonly mesh: Mesh<InstancedBufferGeometry, ShaderMaterial>;
  private readonly wind = new Vector3();
  private readonly offset = new Vector3();
  private readonly uniforms: Record<string, IUniform>;

  constructor(max: number, light: IUniform<Color>) {
    const seeds = new Float32Array(max * 4);
    for (let i = 0; i < max; i++) {
      const o = i * 4;
      const x = (seeds[o] = Math.random());
      const y = (seeds[o + 1] = Math.random());
      const z = (seeds[o + 2] = Math.random());
      // Rank of the drop: light rain leaves the sheets of the noise field and drops the rest first.
      seeds[o + 3] = Math.min(0.999, Math.max(0, 0.6 * Math.random() + 0.4 * (0.5 - 0.6 * worldNoise.fbm3(x * 2.4, y * 1.2, z * 2.4, 2))));
    }
    const g = new InstancedBufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0], 3));
    g.setIndex([0, 1, 2, 1, 3, 2]);
    g.setAttribute('iSeed', new InstancedBufferAttribute(seeds, 4));
    this.uniforms = { uOffset: { value: this.offset }, uFall: { value: this.wind }, uRain: { value: 0 }, uLight: light };
    const material = new ShaderMaterial({
      uniforms: this.uniforms, transparent: true, depthWrite: false,
      vertexShader: /* glsl */ `
        attribute vec4 iSeed;
        uniform vec3 uOffset, uFall;
        uniform float uRain;
        varying float vFade;
        const vec3 BOX = vec3(26.0, 15.0, 26.0);
        void main() {
          vec3 local = (fract(iSeed.xyz + (uOffset - cameraPosition) / BOX) - 0.5) * BOX;
          vec3 p = cameraPosition + local;
          vec3 streak = uFall * 0.017;
          streak *= min(1.0, 1.6 / max(length(streak), 1e-3));
          vec3 side = normalize(cross(uFall, local) + 1e-5) * (0.0035 + length(local) * 0.0005);
          p += side * position.x - streak * position.y;
          vFade = smoothstep(0.5, 2.5, length(local)) * (1.0 - smoothstep(8.0, 13.0, length(local))) * step(iSeed.w, uRain);
          gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uLight;
        varying float vFade;
        void main() {
          gl_FragColor = vec4(uLight * 1.15, 0.34 * vFade);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    this.mesh = new Mesh(g, material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 60;
  }

  update(dt: number, rain: number, gust: number, vx: number, vz: number): void {
    const windX = 1.6 + 2.6 * gust;
    const windZ = 0.8 + 1.4 * gust;
    this.mesh.visible = rain > 0.01;
    this.uniforms.uRain!.value = rain;
    // World-space fall drives positions; streak direction is relative to the moving camera.
    this.offset.x = (this.offset.x + windX * dt) % 2600;
    this.offset.y = (this.offset.y - 10.5 * dt) % 1500;
    this.offset.z = (this.offset.z + windZ * dt) % 2600;
    this.wind.set(windX - vx, -10.5, windZ - vz);
  }
}

/** All pooled effects plus the rules that emit them from the car. */
export class ParticleSystem {
  readonly group = new Group();
  private readonly time: IUniform<number> = { value: 0 };
  private readonly light: IUniform<Color> = { value: new Color(0.7, 0.75, 0.8) };
  private readonly sparks: ParticlePool;
  private readonly puffs: ParticlePool;
  private readonly rain: RainField;
  private readonly carry = { spark: 0, spray: 0, dust: 0, smoke: 0, rival: 0 };
  private scale = 1;
  private seed = 12345;

  constructor() {
    this.sparks = new ParticlePool(1400, sparkMaterial(this.time), 50);
    this.puffs = new ParticlePool(1100, puffMaterial(this.time, this.light), 40);
    this.rain = new RainField(3200, this.light);
    this.group.add(this.puffs.mesh, this.sparks.mesh, this.rain.mesh);
  }

  setQuality(particleScale: number, rainDrops: number): void {
    this.scale = particleScale;
    this.rain.mesh.geometry.instanceCount = rainDrops;
  }

  private rnd(): number {
    this.seed = (this.seed * 16807) % 2147483647;
    return this.seed / 2147483647;
  }

  /** Fractional emission: returns how many whole particles to spawn this step. */
  private take(kind: keyof ParticleSystem['carry'], rate: number, dt: number): number {
    this.carry[kind] = Math.min(24, this.carry[kind] + rate * this.scale * dt);
    const n = Math.floor(this.carry[kind]);
    this.carry[kind] -= n;
    return n;
  }

  /** Runs at the physics rate, so short plank strikes are never missed between frames. */
  emit(dt: number, car: VehiclePhysics): void {
    const p = car.pose;
    const t = this.time.value;
    const sin = Math.sin(p.yaw);
    const cos = Math.cos(p.yaw);
    const vx = car.u * sin - car.w * cos;
    const vz = car.u * cos + car.w * sin;
    const speed = car.speed;
    const ground = p.y;
    const along = speed > 1 ? (p.gradX * vx + p.gradZ * vz) / speed : 0;
    const px = (x: number, y: number): number => p.x + sin * x - cos * y;
    const pz = (x: number, y: number): number => p.z + cos * x + sin * y;

    // Titanium skid blocks: plank strikes, scaled by contact force and speed.
    if (car.plankContact > 0.05 && speed > 25) {
      const n = this.take('spark', Math.min(1, car.plankContact) * speed * 6, dt);
      for (let i = 0; i < n; i++) {
        const x = this.rnd() < 0.3 ? 0.9 : -1.5 - this.rnd() * 0.3;
        const y = (this.rnd() - 0.5) * 0.3;
        const keep = 0.45 + this.rnd() * 0.4;
        const kick = (this.rnd() - 0.5) * 7;
        this.sparks.spawn(t, px(x, y), ground + 0.03, pz(x, y), vx * keep - cos * kick, 0.6 + this.rnd() * 3.4, vz * keep + sin * kick,
          0.22 + this.rnd() * 0.62, 0.008 + this.rnd() * 0.008, 0, ground, along, 11, 6.4, 2.1, 1);
      }
    }
    if (car.impact.strength > 1.5) {
      const n = Math.min(70, Math.round(car.impact.strength * 9 * this.scale));
      for (let i = 0; i < n; i++) {
        const kx = (this.rnd() - 0.5) * 12;
        const kz = (this.rnd() - 0.5) * 12;
        this.sparks.spawn(t, px(car.impact.x, car.impact.y), ground + 0.1 + this.rnd() * 0.4, pz(car.impact.x, car.impact.y),
          vx * 0.6 + kx, 1 + this.rnd() * 5, vz * 0.6 + kz, 0.3 + this.rnd() * 0.7, 0.01, 0, ground, along, 11, 6, 1.8, 1);
      }
    }

    for (let i = 0; i < WHEELS.length; i++) {
      const w = car.wheels[i]!;
      if (w.load < 50) continue;
      const wx = px(w.x - 0.25, w.y);
      const wz = pz(w.x - 0.25, w.y);
      const id = w.surface.id;
      const loose = id === Surface.Grass || id === Surface.Gravel;

      // Rooster tail: water lifted grows with speed squared and the local film depth.
      const water = Math.min(1, w.surface.wet * 0.75 + w.surface.water * 0.6);
      if (!loose && water > 0.04 && speed > 9) {
        const energy = Math.min(1, (speed * speed) / 4200);
        const n = this.take('spray', water * energy * (w.front ? 34 : 105), dt);
        for (let k = 0; k < n; k++) {
          const lift = 1.5 + this.rnd() * 3.6 * (0.4 + energy);
          const spread = (this.rnd() - 0.5) * 4;
          this.puffs.spawn(t, wx + (this.rnd() - 0.5) * 0.3, ground + 0.15, wz + (this.rnd() - 0.5) * 0.3,
            vx * 0.5 - cos * spread, lift, vz * 0.5 + sin * spread,
            0.55 + this.rnd() * 0.85, 0.22, 1.5 + energy * 1.5, ground, along, 0.95, 0.98, 1, 0.09 + 0.2 * energy * water);
        }
      }
      if (loose && speed > 5 && w.surface.wet < 0.45) {
        const gravel = id === Surface.Gravel;
        const n = this.take('dust', Math.min(1, speed / 35) * (gravel ? 70 : 26), dt);
        for (let k = 0; k < n; k++) {
          const c = gravel ? 0.72 + this.rnd() * 0.12 : 0.4;
          this.puffs.spawn(t, wx, ground + 0.12, wz, vx * 0.35 + (this.rnd() - 0.5) * 3, 0.8 + this.rnd() * 2.6, vz * 0.35 + (this.rnd() - 0.5) * 3,
            0.7 + this.rnd() * 1.1, 0.2, 1.5, ground, along, c, c * 0.88, c * 0.68, gravel ? 0.42 : 0.2);
        }
      }
      // Tyre smoke needs real sliding power on a mostly dry surface.
      const slide = Math.abs(w.slipRatio) * 0.7 + Math.max(0, Math.abs(w.slipAngle) - 0.14) * 2.2;
      if (!loose && slide > 0.1 && speed > 6 && w.surface.wet < 0.3) {
        const n = this.take('smoke', Math.min(1, slide) * 60, dt);
        for (let k = 0; k < n; k++) {
          this.puffs.spawn(t, wx, ground + 0.1, wz, vx * 0.22 + (this.rnd() - 0.5), 0.5 + this.rnd(), vz * 0.22 + (this.rnd() - 0.5),
            0.9 + this.rnd() * 1.2, 0.25, 1.7, ground, along, 0.9, 0.9, 0.92, 0.26);
        }
      }
    }
  }

  /** Rooster tail of another car, from both rear wheels at once. `film` is the water on its line, 0..1. */
  spray(dt: number, x: number, y: number, z: number, vx: number, vz: number, film: number): void {
    const speed = Math.hypot(vx, vz);
    if (film < 0.05 || speed < 12) return;
    const energy = Math.min(1, (speed * speed) / 4200);
    const n = this.take('rival', film * energy * 90, dt);
    for (let k = 0; k < n; k++) {
      const spread = (this.rnd() - 0.5) * 4.5;
      this.puffs.spawn(this.time.value, x + ((this.rnd() - 0.5) * 1.6 * vz) / speed, y + 0.2, z - ((this.rnd() - 0.5) * 1.6 * vx) / speed,
        vx * 0.45 + (spread * vz) / speed, 1.6 + this.rnd() * 3.6 * (0.4 + energy), vz * 0.45 - (spread * vx) / speed,
        0.7 + this.rnd() * 0.9, 0.3, 1.8 + energy * 1.6, y, 0, 0.95, 0.98, 1, 0.1 + 0.2 * energy * film);
    }
  }

  advance(dt: number): void {
    this.time.value += dt;
  }

  /** Per-frame upload and rain volume update. vx/vz is the camera velocity. */
  update(dt: number, rain: number, gust: number, light: Color, vx: number, vz: number): void {
    this.light.value.copy(light);
    this.sparks.flush();
    this.puffs.flush();
    this.rain.update(dt, rain, gust, vx, vz);
  }

  /** Compiles programs and uploads buffers ahead of first use. */
  prewarm(render: (camera?: Camera) => void): void {
    const visible = this.rain.mesh.visible;
    this.rain.mesh.visible = true;
    render();
    this.rain.mesh.visible = visible;
  }
}
