import {
  AdditiveBlending, Color, DynamicDrawUsage, Group, InstancedBufferGeometry, InstancedInterleavedBuffer, InterleavedBufferAttribute,
  Float32BufferAttribute, InstancedBufferAttribute, Mesh, NormalBlending, ShaderMaterial, Vector3, type Camera, type DirectionalLight, type IUniform,
} from 'three';
import { worldNoise } from '../core/Noise.ts';
import { Surface } from '../physics/TrackSurface.ts';
import { WHEELS, type VehiclePhysics } from '../physics/VehiclePhysics.ts';
import { volumeSmokeMaterial, type SmokeUniforms } from './VolumeSmoke.ts';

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

/**
 * Glowing titanium grit. Each particle is drawn from where it was to where it is during one camera exposure, seen from the
 * moving camera, so slow embers are dots and only fast ones stretch. It cools, flickers, bounces and sometimes bursts.
 * The growth field holds the kind: 0 grit, 1 a flash of light at the point of contact.
 */
function sparkMaterial(time: IUniform<number>, eye: IUniform<Vector3>): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: { uTime: time, uEye: eye },
    transparent: true, depthWrite: false, blending: AdditiveBlending, toneMapped: true,
    vertexShader: /* glsl */ `
      ${COMMON}
      uniform vec3 uEye;
      varying vec3 vCore, vGlow;
      varying vec3 vQuad;
      const float G = 9.81;
      const float EXPOSURE = 0.011;
      float rand(float n) { return fract(sin(n * 91.345) * 47453.55); }
      // Height above the road after t seconds, in closed form per bounce.
      float fall(float h, float v, float t, float bounce) {
        for (int i = 0; i < 4; i++) {
          float hit = (v + sqrt(max(v * v + 2.0 * G * h, 0.0))) / G;
          if (t < hit) return h + v * t - 0.5 * G * t * t;
          t -= hit;
          v = abs(v - G * hit) * bounce;
          h = 0.0;
        }
        return 0.0;
      }
      vec3 place(float age, float seed) {
        float drag = 0.7 + 1.8 * seed;
        float travel = (1.0 - exp(-drag * age)) / drag;
        float run = length(iMotion.xz) * travel;
        float h = fall(max(iSpawn.y - iShape.z, 0.0), iMotion.y, age, 0.28 + 0.3 * rand(seed + 2.0));
        // Hot grit wanders a little: it is light, and the air behind the car is not still.
        float wander = age * age * (seed - 0.5) * 3.0;
        vec2 dir = normalize(iMotion.xz + 1e-4);
        return vec3(iSpawn.x + iMotion.x * travel - dir.y * wander, iShape.z + iShape.w * run + h + 0.01, iSpawn.z + iMotion.z * travel + dir.x * wander);
      }
      void main() {
        float age = uTime - iSpawn.w;
        float k = age / iMotion.w;
        vQuad = vec3(position.xy, 0.0);
        vCore = vGlow = vec3(0.0);
        if (k < 0.0 || k >= 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
        float seed = rand(iMotion.w * 13.1 + iMotion.x + iSpawn.x * 7.0);
        if (iShape.y > 0.5) {
          vec4 at = viewMatrix * vec4(iSpawn.xyz + iMotion.xyz * age, 1.0);
          at.xy += position.xy * iShape.x * (1.0 + k);
          vQuad.z = 1.0;
          vGlow = iLook.rgb * iLook.a * (1.0 - k) * (1.0 - k);
          gl_Position = projectionMatrix * at;
          return;
        }
        vec3 head = place(age, seed);
        vec3 tail = place(max(0.0, age - EXPOSURE), seed) + uEye * min(age, EXPOSURE);
        vec3 toCam = cameraPosition - head;
        float dist = length(toCam);
        toCam /= dist;
        vec3 path = head - tail;
        float reach = length(path);
        path = reach > 1e-4 ? path / reach : vec3(0.0, 1.0, 0.0);
        vec3 side = cross(path, toCam);
        float across = length(side);
        side = across > 1e-3 ? side / across : vec3(1.0, 0.0, 0.0);
        // A grain bursts now and then, just before it burns out.
        float burst = seed > 0.8 ? smoothstep(0.72, 0.76, k) * (1.0 - smoothstep(0.76, 0.98, k)) : 0.0;
        float grain = iShape.x * (1.0 - 0.45 * k) * (1.0 + 1.6 * burst);
        float width = max(grain, dist * 0.0014);
        // Thinner than a pixel: dimmer, not wider.
        float cover = grain / width;
        float halo = width * 3.2;
        float along = 0.5 + 0.5 * position.y;
        vec3 p = mix(tail - path * halo, head + path * halo, along) + normalize(side) * position.x * halo;
        vQuad.z = -reach / (reach + 2.0 * halo);

        // Black-body cooling: white-yellow, orange, dull red. Small grains cool first.
        float heat = exp(-k * (1.7 + 1.6 * rand(seed + 5.0))) + 0.5 * burst;
        vec3 colour = vec3(1.0, smoothstep(0.02, 1.0, heat) * 0.78, smoothstep(0.35, 1.25, heat) * 0.5);
        float flicker = 0.62 + 0.38 * sin(age * (90.0 + 160.0 * seed) + seed * 40.0);
        float power = iLook.a * heat * mix(1.0, flicker, smoothstep(0.08, 0.35, k)) * (1.0 - smoothstep(0.85, 1.0, k));
        // The same light over a longer trail is a fainter trail.
        float spread = 1.0 / (1.0 + 0.07 * reach / halo);
        vCore = colour * iLook.r * power * cover * spread;
        vGlow = vec3(1.0, 0.36 * heat + 0.06, 0.03) * 1.5 * power * cover * spread;
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vCore, vGlow;
      varying vec3 vQuad;
      void main() {
        vec3 c;
        if (vQuad.z > 0.5) {
          float r = length(vQuad.xy);
          c = vGlow * exp(-r * r * 5.0) * (1.0 - smoothstep(0.7, 1.0, r));
        } else {
          // Rounded trail: the head is hottest, the light fades towards the tail.
          float straight = -vQuad.z;
          float past = max(0.0, abs(vQuad.y) - straight) / max(1.0 - straight, 1e-3);
          float r2 = vQuad.x * vQuad.x + past * past;
          float lead = mix(1.0, smoothstep(-1.0, 0.9, vQuad.y), smoothstep(0.15, 0.6, straight));
          float edge = 1.0 - smoothstep(0.6, 1.0, r2);
          c = (vCore * exp(-r2 * 16.0) + vGlow * exp(-r2 * 4.0)) * lead * edge;
        }
        gl_FragColor = vec4(c, 1.0);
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

/**
 * Stones, clods and torn grass: solid bits that fly in an arc, bounce once or twice and stay lying until they fade.
 * The growth field holds the shape: 0 a round stone, 1 a blade of grass.
 */
function debrisMaterial(time: IUniform<number>, light: IUniform<Color>): ShaderMaterial {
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
        vQuad = vec3(position.xy, iShape.y);
        vColour = vec4(0.0);
        if (k < 0.0 || k >= 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
        float drag = 0.5 + 1.6 * iShape.y;
        float travel = (1.0 - exp(-drag * age)) / drag;
        const float G = 9.81;
        float h = max(iSpawn.y - iShape.z, 0.0);
        float v = iMotion.y;
        float t = age;
        float height = 0.0;
        for (int i = 0; i < 3; i++) {
          float hit = (v + sqrt(v * v + 2.0 * G * h)) / G;
          if (t < hit) { height = h + v * t - 0.5 * G * t * t; break; }
          t -= hit;
          v = abs(v - G * hit) * 0.3 * (1.0 - 0.7 * iShape.y);
          h = 0.0;
        }
        vec3 p = vec3(iSpawn.x + iMotion.x * travel, iShape.z + iShape.w * length(iMotion.xz) * travel + height + 0.015, iSpawn.z + iMotion.z * travel);
        float seed = fract(iSpawn.w * 43.7 + iMotion.x * 3.1);
        float a = seed * 6.28 + min(age, 1.2) * (seed - 0.5) * 30.0;
        vec2 q = position.xy * vec2(mix(0.85, 0.22, iShape.y), 1.0);
        q = mat2(cos(a), -sin(a), sin(a), cos(a)) * q;
        vec4 view = viewMatrix * vec4(p, 1.0);
        // Never thinner than a pixel; the rest of the size is made up for in opacity.
        float size = max(iShape.x, -view.z * 0.0011);
        view.xy += q * size;
        float shade = 0.75 + 0.5 * fract(seed * 17.0);
        vColour = vec4(iLook.rgb * uLight * shade, iLook.a * (1.0 - smoothstep(0.75, 1.0, k)) * min(1.0, iShape.x / size) * smoothstep(0.4, 1.2, -view.z));
        gl_Position = projectionMatrix * view;
      }`,
    fragmentShader: /* glsl */ `
      varying vec4 vColour;
      varying vec3 vQuad;
      void main() {
        float r = length(vQuad.xy);
        float a = mix(1.0 - smoothstep(0.75, 1.0, r), 1.0 - smoothstep(0.5, 1.0, abs(vQuad.x) + vQuad.y * vQuad.y * 0.5), step(0.5, vQuad.z));
        if (a < 0.02) discard;
        // Lit from above.
        gl_FragColor = vec4(vColour.rgb * (0.85 + 0.35 * vQuad.y), vColour.a * a);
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
  /** Camera velocity, m/s. */
  private readonly eye: IUniform<Vector3> = { value: new Vector3() };
  private readonly sparks: ParticlePool;
  private readonly puffs: ParticlePool;
  /** Raymarched smoke and gravel dust. */
  private readonly smoke: ParticlePool;
  /** Stones, clods and grass. */
  private readonly debris: ParticlePool;
  private readonly smokeUniforms: SmokeUniforms = {
    uTime: this.time, uLight: { value: new Color() }, uSun: { value: new Color() }, uSunward: { value: new Vector3(0, 1, 0) }, uSteps: { value: 6 },
  };
  private readonly rain: RainField;
  private readonly carry = { spark: 0, spray: 0, sheet: 0, drops: 0, dust: 0, debris: 0, smoke: 0, rival: 0, launch: 0 };
  private scale = 1;
  private seed = 12345;

  constructor() {
    this.sparks = new ParticlePool(1800, sparkMaterial(this.time, this.eye), 50);
    this.puffs = new ParticlePool(1100, puffMaterial(this.time, this.light), 40);
    this.smoke = new ParticlePool(260, volumeSmokeMaterial(this.smokeUniforms, COMMON), 41);
    this.debris = new ParticlePool(900, debrisMaterial(this.time, this.light), 39);
    this.rain = new RainField(3200, this.light);
    this.group.add(this.debris.mesh, this.puffs.mesh, this.smoke.mesh, this.sparks.mesh, this.rain.mesh);
  }

  setQuality(particleScale: number, rainDrops: number, smokeSteps: number): void {
    this.smokeUniforms.uSteps.value = smokeSteps;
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

  /** One glowing grain that keeps `keep` of the car's speed. Most are fine and short-lived, a few are big and roll on. */
  private grit(
    t: number, x: number, y: number, z: number, vx: number, vz: number, sin: number, cos: number,
    keep: number, fan: number, lift: number, ground: number, along: number,
  ): void {
    const big = this.rnd() ** 5;
    // Sum of two draws: dense in the middle of the fan, sparse at its edges.
    const kick = (this.rnd() + this.rnd() - 1) * fan;
    this.sparks.spawn(t, x, y, z, vx * keep - cos * kick, lift, vz * keep + sin * kick,
      0.14 + 0.5 * this.rnd() ** 1.6 + 0.7 * big, 0.0028 + 0.0045 * this.rnd() + 0.009 * big, 0, ground, along, 16, 0, 0, 0.45 + 0.4 * this.rnd() + 0.5 * big);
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
      const force = Math.min(1, car.plankContact);
      const n = this.take('spark', force * speed * 8, dt);
      for (let i = 0; i < n; i++) {
        const x = this.rnd() < 0.25 ? 0.9 : -1.5 - this.rnd() * 0.3;
        const y = (this.rnd() - 0.5) * 0.34;
        this.grit(t, px(x, y), ground + 0.02, pz(x, y), vx, vz, sin, cos, 0.35 + this.rnd() * 0.5, 5, 0.3 + 3.2 * this.rnd() ** 2 * (0.5 + force), ground, along);
      }
      // The contact itself lights up the road and the underside of the car.
      if (n > 0 && this.rnd() < 0.3) {
        const y = (this.rnd() - 0.5) * 0.3;
        this.sparks.spawn(t, px(-1.7, y), ground + 0.05, pz(-1.7, y), vx, 0, vz, 0.05 + this.rnd() * 0.05, 0.22 + this.rnd() * 0.3, 1, ground, along, 1.5, 0.62, 0.16, 0.5 + 0.5 * force);
      }
    }
    if (car.impact.strength > 1.5) {
      const x = car.impact.x;
      const y = car.impact.y;
      const n = Math.min(90, Math.round(car.impact.strength * 11 * this.scale));
      for (let i = 0; i < n; i++) {
        this.grit(t, px(x, y), ground + 0.08 + this.rnd() * 0.4, pz(x, y), vx, vz, sin, cos, 0.3 + this.rnd() * 0.5, 13, 0.6 + this.rnd() * 5, ground, along);
      }
      this.sparks.spawn(t, px(x, y), ground + 0.25, pz(x, y), vx * 0.7, 0, vz * 0.7, 0.12, 0.9, 1, ground, along, 2.4, 1, 0.28, 1);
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
      if (!loose && water > 0.04 && speed > 3) this.splash(dt, i, wx, wz, vx, vz, sin, cos, speed, water, ground, along);
      if (loose) this.dig(dt, car, i, wx, wz, vx, vz, sin, cos, ground, along);
      if (loose && speed > 5 && w.surface.wet < 0.45) {
        const gravel = id === Surface.Gravel;
        const n = this.take('dust', Math.min(1, speed / 35) * (gravel ? 48 : 34), dt);
        for (let k = 0; k < n; k++) {
          if (gravel) {
            // Every third puff will do: these have volume.
            if (this.rnd() < 0.3) {
              this.smoke.spawn(t, wx, ground + 0.2, wz, vx * 0.35 + (this.rnd() - 0.5) * 3, 0.8 + this.rnd() * 1.8, vz * 0.35 + (this.rnd() - 0.5) * 3,
                1.1 + this.rnd() * 1.1, 0.35, 0.75, ground, along, 0.74, 0.62, 0.45, 0.38);
            }
            continue;
          }
          this.puffs.spawn(t, wx, ground + 0.12, wz, vx * 0.35 + (this.rnd() - 0.5) * 3, 0.8 + this.rnd() * 2.6, vz * 0.35 + (this.rnd() - 0.5) * 3,
            0.7 + this.rnd() * 1.1, 0.2, 1.5, ground, along, 0.4, 0.35, 0.27, 0.2);
        }
      }
      // Rubber burns when a tyre slides, when the driven wheels fight for grip off the line and in the hardest braking.
      if (loose || speed < 1.5 || w.surface.wet > 0.3) continue;
      const slide = Math.max(0, Math.abs(w.slipRatio) - 0.02) * 2 + Math.max(0, Math.abs(w.slipAngle) - 0.115) * 5;
      const launch = !w.front && car.throttle > 0.7 ? 0.4 * (1 - Math.min(1, speed / 18)) : 0;
      const lock = w.front && car.brake > 0.9 && speed > 45 ? 0.1 : 0;
      const burn = Math.min(1, (speed > 6 ? slide : 0) + launch + lock);
      if (burn < 0.06) continue;
      const n = this.take('smoke', (burn * 75) / this.scale, dt);
      for (let k = 0; k < n; k++) this.rubber(t, wx, wz, vx, vz, ground, along, burn);
    }
  }

  /** Water right at a tyre: a low sheet pushed out to both sides, and drops flung off the tread behind it. */
  private splash(dt: number, i: number, x: number, z: number, vx: number, vz: number, sin: number, cos: number, speed: number, water: number, ground: number, along: number): void {
    const t = this.time.value;
    const front = i < 2;
    const pace = Math.min(1, speed / 45);
    const sheet = this.take('sheet', water * (0.25 + pace) * (front ? 70 : 100), dt);
    for (let k = 0; k < sheet; k++) {
      const side = this.rnd() < 0.5 ? -1 : 1;
      const out = side * (1.2 + (2 + 3.4 * pace) * this.rnd());
      const at = side * (front ? 0.13 : 0.17);
      this.puffs.spawn(t, x - cos * at, ground + 0.05, z + sin * at, vx * 0.86 - cos * out, 0.6 + (0.8 + 1.8 * pace) * this.rnd(), vz * 0.86 + sin * out,
        0.22 + 0.18 * this.rnd(), 0.15, 1.7 + pace, ground, along, 1.32, 1.36, 1.4, 0.42 * (0.5 + 0.5 * water));
    }
    const drops = this.take('drops', water * (0.2 + pace) * (front ? 70 : 130), dt);
    for (let k = 0; k < drops; k++) {
      const spread = (this.rnd() + this.rnd() - 1) * (1.6 + 2.6 * pace);
      const keep = 0.42 + 0.42 * this.rnd();
      this.debris.spawn(t, x + (this.rnd() - 0.5) * 0.24, ground + 0.08 + 0.3 * this.rnd(), z + (this.rnd() - 0.5) * 0.24,
        vx * keep - cos * spread, (1 + 3.8 * this.rnd()) * (0.35 + 0.75 * pace), vz * keep + sin * spread,
        0.45 + 0.4 * this.rnd(), 0.007 + 0.012 * this.rnd(), 0, ground, along, 0.72, 0.78, 0.84, 1);
    }
  }

  /** What one wheel on loose ground throws up: backwards when it digs for grip, along with the car when it slides. */
  private dig(dt: number, car: VehiclePhysics, i: number, x: number, z: number, vx: number, vz: number, sin: number, cos: number, ground: number, along: number): void {
    const w = car.wheels[i]!;
    const gravel = w.surface.id === Surface.Gravel;
    const speed = car.speed;
    const spin = w.front ? 0 : car.throttle * (1 - Math.min(1, speed / 30));
    const effort = Math.min(1.4, Math.min(1, speed / 28) + spin + Math.min(0.6, Math.abs(w.slipAngle)));
    if (effort < 0.05) return;
    const n = this.take('debris', effort * (gravel ? 120 : 130), dt);
    const wet = w.surface.wet;
    for (let k = 0; k < n; k++) {
      const thrown = -spin * (4 + 9 * this.rnd());
      const spread = (this.rnd() + this.rnd() - 1) * (2 + 3 * effort);
      const keep = 0.25 + 0.45 * this.rnd();
      const blade = !gravel && this.rnd() < 0.62 ? 1 : 0;
      const lift = (1.2 + 4.6 * this.rnd() ** 1.5) * (0.55 + 0.6 * effort);
      const big = this.rnd() ** 4;
      const dark = 1 - 0.45 * wet;
      const [r, g, b] = gravel ? [0.42, 0.34, 0.23] as const : blade ? [0.16, 0.27, 0.05] as const : [0.2, 0.13, 0.07] as const;
      this.debris.spawn(this.time.value, x + (this.rnd() - 0.5) * 0.3, ground + 0.06, z + (this.rnd() - 0.5) * 0.3,
        vx * keep + sin * thrown - cos * spread, lift, vz * keep + cos * thrown + sin * spread,
        0.9 + 0.9 * this.rnd(), blade ? 0.035 + 0.04 * this.rnd() : 0.012 + 0.016 * this.rnd() + 0.02 * big, blade, ground, along, r * dark, g * dark, b * dark, 1);
    }
  }

  private rubber(t: number, x: number, z: number, vx: number, vz: number, ground: number, along: number, burn: number): void {
    const shade = 0.86 + 0.1 * this.rnd();
    this.smoke.spawn(t, x, ground + 0.18, z, vx * 0.3 + (this.rnd() - 0.5) * 1.6, 0.35 + this.rnd() * 0.8, vz * 0.3 + (this.rnd() - 0.5) * 1.6,
      0.8 + this.rnd() * 0.7 + 0.5 * burn, 0.24, 0.42 + 0.22 * burn, ground, along, shade, shade, shade * 1.02, 0.025 + 0.06 * burn);
  }

  /** Wheelspin of another car leaving the grid. */
  launch(dt: number, x: number, y: number, z: number, vx: number, vz: number, wet: number): void {
    const speed = Math.hypot(vx, vz);
    const burn = (1 - Math.min(1, speed / 24)) * (1 - Math.min(1, wet * 3));
    if (speed < 1 || burn < 0.1) return;
    const n = this.take('launch', (burn * 18) / this.scale, dt);
    for (let k = 0; k < n; k++) {
      const side = this.rnd() < 0.5 ? -0.78 : 0.78;
      this.rubber(this.time.value, x + (side * vz) / speed, z - (side * vx) / speed, vx, vz, y, 0, burn);
    }
  }

  /** Coloured smoke that fans let off beside the track. */
  flare(dt: number, x: number, y: number, z: number, r: number, g: number, b: number): void {
    if (this.rnd() > 4 * this.scale * dt) return;
    this.smoke.spawn(this.time.value, x + (this.rnd() - 0.5) * 0.4, y, z + (this.rnd() - 0.5) * 0.4, 0.4 + (this.rnd() - 0.4) * 2, 3.2 + this.rnd() * 2, (this.rnd() - 0.4) * 1.8,
      4 + this.rnd() * 2, 0.35, 0.65, y - 0.5, 0, r, g, b, 0.42);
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
  update(dt: number, rain: number, gust: number, light: Color, sun: DirectionalLight, vx: number, vz: number): void {
    const u = this.smokeUniforms;
    u.uLight.value.copy(light).multiplyScalar(0.62);
    u.uSun.value.copy(sun.color).multiplyScalar(sun.intensity * 0.2);
    u.uSunward.value.subVectors(sun.position, sun.target.position).normalize();
    this.light.value.copy(light);
    this.eye.value.set(vx, 0, vz);
    this.sparks.flush();
    this.puffs.flush();
    this.smoke.flush();
    this.debris.flush();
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
