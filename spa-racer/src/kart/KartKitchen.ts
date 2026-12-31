import type { DataTexture } from 'three';
import {
  BoxGeometry, BufferAttribute, BufferGeometry, CapsuleGeometry, CircleGeometry, Color, CustomBlending, CylinderGeometry, ExtrudeGeometry, Group, LatheGeometry, Matrix4, TorusGeometry, SphereGeometry, Vector2, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, MeshStandardMaterial,
  OneFactor, OneMinusSrcAlphaFactor, PlaneGeometry, Points, ShaderMaterial, Shape, Vector3, type IUniform,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Noise, WORLD_SEED } from '../core/Noise.ts';
import { Batter, SKIN, STEEL, type Skin } from './KartBatter.ts';
import { BOWL, POUR, type Hearth } from './KartIron.ts';
import { BUMP_GLSL } from './Sweep.ts';

type Clock = { value: number };

/** The batter: it runs out of the ladle, and bubbles in the bowl. */
export function createBatter(grain: DataTexture, time: Clock): Mesh {
  const [up, low] = [POUR.y, BOWL.level];
  const pool = new CircleGeometry(BOWL.r * 0.93, 40).rotateX(-Math.PI / 2).translate(BOWL.x, low, BOWL.z);
  const stream = new CylinderGeometry(0.34, 0.2, up - low + 0.1, 14, 14, true).translate(POUR.x, (up + low) / 2, POUR.z);
  const foot = new CylinderGeometry(0.2, 1.1, 0.4, 20, 4, true).translate(POUR.x, low + 0.19, POUR.z);
  const shape = mergeGeometries([pool, stream, foot].map((g, k) => g.setAttribute('aRun', new BufferAttribute(new Float32Array(g.attributes.position!.count).fill(Math.min(1, k)), 1))));
  const material = new MeshStandardMaterial({ color: 0xe9bd62, roughness: 0.2, side: 2 });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uGrain: { value: grain }, uTime: time });
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute float aRun;\nuniform float uTime;\nvarying vec3 vDough;\nvarying float vRun;').replace('#include <begin_vertex>', /* glsl */ `#include <begin_vertex>
      vDough = position;
      vRun = aRun;
      // Thick stuff falls in slow folds.
      transformed.x += aRun * 0.07 * sin(position.y * 2.3 + uTime * 3.1);
      transformed.z += aRun * 0.07 * sin(position.y * 1.7 + uTime * 2.3 + 1.0);`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform sampler2D uGrain;\nuniform float uTime;\nvarying vec3 vDough;\nvarying float vRun;\nvec2 dice(vec2 p) { return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }\n${BUMP_GLSL}`)
      .replace('#include <map_fragment>', /* glsl */ `
        float swell = 0.0;
        // Bubbles rise in a jittered grid, each on its own clock, and burst.
        vec2 cell = floor(vDough.xz / 0.9);
        for (int k = 0; k < 9; k++) {
          vec2 at = cell + vec2(mod(float(k), 3.0), floor(float(k) / 3.0)) - 1.0;
          vec2 h = dice(at);
          float t = fract(uTime * (0.22 + 0.25 * h.y) + h.x);
          float size = 0.09 + 0.27 * t * h.y + 0.06 * t;
          float d = length(vDough.xz - (at + 0.25 + 0.5 * h) * 0.9) / size;
          swell = max(swell, size * sqrt(max(0.0, 1.0 - d * d)) * step(t, 0.93));
        }
        float reach = length(vDough.xz - vec2(${POUR.x.toFixed(2)}, ${POUR.z.toFixed(2)}));
        float wave = 0.05 * sin(reach * 5.0 - uTime * 4.0) * exp(-reach * 0.7);
        float folds = texture2D(uGrain, vec2(atan(vDough.x - ${POUR.x.toFixed(2)}, vDough.z - ${POUR.z.toFixed(2)}) * 0.32, vDough.y * 0.06 + uTime * 0.11)).r;
        float high = mix(swell + wave, 0.25 * folds, vRun);
        diffuseColor.rgb *= 0.9 + 0.5 * swell + 0.1 * folds;`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = embossed(-vViewPosition, normal, vec2(dFdx(high), dFdy(high)) * 0.7);');
  };
  const mesh = new Mesh(shape, material);
  mesh.receiveShadow = true;
  mesh.name = 'BatterPool';
  return mesh;
}

/** Steam that leaves the iron and drifts off, and the glow of the fire: soft discs, moved by the graphics chip alone. */
export function createSteam(hearth: Hearth, grain: DataTexture, time: Clock, press: Clock): Mesh {
  const noise = new Noise(WORLD_SEED + 991);
  const PUFFS = 4;
  const steam = hearth.steam.flatMap((p) => Array.from({ length: PUFFS }, () => p));
  const bowl = Array.from({ length: 8 }, (_, k) => new Vector3(BOWL.x + 2 * Math.cos(k * 0.785), BOWL.level, BOWL.z + 2 * Math.sin(k * 0.785)));
  const all = [...hearth.fire.map((p) => [p, 2] as const), ...steam.map((p) => [p, 0] as const), ...bowl.map((p) => [p, 1] as const), ...hearth.burst.flatMap((p) => [[p, 3] as const, [p, 3] as const])];
  const middle = hearth.burst.reduce((sum, p) => sum.add(p), new Vector3()).divideScalar(hearth.burst.length);
  const g = new InstancedBufferGeometry();
  const quad = new PlaneGeometry(2, 2);
  g.index = quad.index;
  g.setAttribute('position', quad.attributes.position!);
  const from = new Float32Array(all.length * 3);
  const kind = new Float32Array(all.length * 3);
  all.forEach(([p, k], i) => {
    p.toArray(from, i * 3);
    kind.set([noise.hash(i * 2), noise.hash(i * 2 + 1), k], i * 3);
  });
  g.setAttribute('aFrom', new InstancedBufferAttribute(from, 3));
  g.setAttribute('aKind', new InstancedBufferAttribute(kind, 3));
  g.instanceCount = all.length;
  const mesh = new Mesh(g, new ShaderMaterial({
    // Steam covers what is behind it, fire only adds its light.
    transparent: true, depthWrite: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor,
    uniforms: { uTime: time, uGrain: { value: grain }, uPress: press, uMiddle: { value: middle } },
    vertexShader: /* glsl */ `
      attribute vec3 aFrom, aKind;
      uniform float uTime, uPress;
      uniform vec3 uMiddle;
      varying vec2 vAt;
      varying vec3 vLook;
      varying float vFire;
      void main() {
        float age = fract(uTime * (0.075 + 0.05 * aKind.y) + aKind.x);
        float small = step(0.5, aKind.z);
        vFire = step(1.5, aKind.z) * step(aKind.z, 2.5);
        vec3 p = aFrom;
        float size;
        float thick;
        if (vFire > 0.5) {
          size = 5.5 + 0.5 * sin(uTime * 1.3 + aKind.x * 6.3);
          thick = 0.34;
          age = 0.0;
        } else if (aKind.z > 2.5) {
          // Pressed out flat when the lid falls, then it hangs and rises.
          age = clamp((uTime - uPress - 0.35 * aKind.x) / (2.0 + 1.4 * aKind.y), 0.0, 1.0);
          vec2 away = normalize(p.xz - uMiddle.xz);
          p.xz += away * (4.0 + 5.0 * aKind.y) * (1.0 - exp(-4.5 * age));
          p.y += 0.6 * aKind.x + 5.0 * age * age;
          size = 0.7 + 3.2 * sqrt(age);
          thick = smoothstep(0.0, 0.05, age) * pow(1.0 - age, 1.5) * 0.75;
        } else {
          float rise = mix(12.0, 5.0, small);
          p.y += rise * (age + 0.35 * age * age);
          // Off to the side, further the higher it gets, in slow turns.
          p.x += (3.4 * age * age + 0.8 * sin(age * 5.0 + aKind.x * 6.3)) * mix(1.0, 0.5, small);
          p.z += (2.2 * age * age + 0.8 * sin(age * 4.1 + aKind.y * 6.3)) * mix(1.0, 0.5, small);
          size = mix(0.9 + 3.6 * sqrt(age), 0.5 + 1.5 * age, small);
          thick = smoothstep(0.0, 0.12, age) * pow(1.0 - age, 1.3) * 0.8;
        }
        vec4 view = viewMatrix * vec4(p, 1.0);
        float near_ = -view.z;
        // Never a wall of white before the camera.
        thick *= smoothstep(2.0, 9.0, near_);
        float turn = aKind.x * 6.3 + age * (aKind.y - 0.5) * 2.0;
        view.xy += mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * position.xy * size;
        vAt = position.xy;
        vLook = vec3(aKind.xy * 7.0, thick);
        gl_Position = projectionMatrix * view;
        if (thick < 0.004) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D uGrain;
      varying vec2 vAt;
      varying vec3 vLook;
      varying float vFire;
      void main() {
        float r = length(vAt);
        if (r > 1.0) discard;
        float body = (1.0 - r) * (1.0 - r) * (1.0 + 2.0 * r);
        if (vFire > 0.5) {
          gl_FragColor = vec4(1.0, 0.38, 0.07, body * vLook.z);
        } else {
          float wisps = texture2D(uGrain, vAt * 0.055 + vLook.xy).r;
          float alpha = body * smoothstep(0.2, 0.7, wisps + 0.32 * (1.0 - r)) * vLook.z;
          gl_FragColor = vec4(mix(vec3(0.86, 0.74, 0.62), vec3(1.0, 0.95, 0.88), wisps * 0.7 + 0.3 * vAt.y), alpha);
        }
        #include <colorspace_fragment>
        gl_FragColor.rgb *= gl_FragColor.a;
        gl_FragColor.a *= 1.0 - vFire;
      }`,
  }));
  mesh.frustumCulled = false;
  mesh.renderOrder = 7;
  mesh.name = 'Steam';
  return mesh;
}

/** Fine wisps of steam between the large puffs: a system of points that never stops, moved by the graphics chip alone. */
export function createWisps(hearth: Hearth, time: Clock): Points {
  const noise = new Noise(WORLD_SEED + 997);
  const EACH = 26;
  const from = new Float32Array(hearth.steam.length * EACH * 3);
  const seed = new Float32Array(from.length);
  for (let i = 0; i < from.length / 3; i++) {
    hearth.steam[i % hearth.steam.length]!.toArray(from, i * 3);
    for (let k = 0; k < 3; k++) seed[i * 3 + k] = noise.hash(i * 3 + k);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(from, 3));
  g.setAttribute('aSeed', new BufferAttribute(seed, 3));
  const points = new Points(g, new ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uTime: time },
    vertexShader: /* glsl */ `
      attribute vec3 aSeed;
      uniform float uTime;
      varying float vClear;
      void main() {
        float age = fract(aSeed.x + uTime * (0.11 + 0.07 * aSeed.y));
        float turn = aSeed.z * 6.2832 + age * 4.0;
        vec3 p = position;
        p.y += 9.0 * age + 3.0 * age * age;
        p.xz += vec2(3.2, 2.0) * age * age + (0.5 + 1.3 * age) * vec2(cos(turn), sin(turn));
        vec4 view = modelViewMatrix * vec4(p, 1.0);
        float far = -view.z;
        vClear = 0.26 * smoothstep(0.0, 0.1, age) * (1.0 - age) * smoothstep(1.5, 5.0, far);
        gl_Position = projectionMatrix * view;
        gl_PointSize = clamp((110.0 + 420.0 * age) * (0.5 + aSeed.y) / far, 1.0, 48.0);
      }`,
    fragmentShader: /* glsl */ `
      varying float vClear;
      void main() {
        float r = length(gl_PointCoord - 0.5) * 2.0;
        float soft = max(0.0, 1.0 - r);
        gl_FragColor = vec4(1.0, 0.93, 0.83, vClear * soft * soft * (1.0 + 2.0 * r));
        #include <colorspace_fragment>
      }`,
  }));
  points.frustumCulled = false;
  points.renderOrder = 7;
  points.name = 'Wisps';
  return points;
}

/** Icing sugar that keeps snowing round the camera. */
export class SugarSnow {
  readonly points: Points<BufferGeometry, ShaderMaterial>;
  private readonly eye: IUniform<Vector3> = { value: new Vector3() };

  constructor(time: Clock, middle: readonly [x: number, z: number, a: number, b: number]) {
    const noise = new Noise(WORLD_SEED + 443);
    const FLAKES = 1700;
    const seeds = Float32Array.from({ length: FLAKES * 3 }, (_, i) => noise.hash(i));
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(seeds, 3));
    this.points = new Points(g, new ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { uTime: time, uEye: this.eye },
      vertexShader: /* glsl */ `
        uniform float uTime;
        uniform vec3 uEye;
        varying float vClear;
        void main() {
          vec3 box = vec3(38.0, 17.0, 38.0);
          vec3 drift = position * box + vec3(0.55, -0.95 - 0.5 * position.x, 0.35) * uTime;
          drift.xz += 0.5 * vec2(sin(uTime * 0.8 + position.y * 40.0), cos(uTime * 0.7 + position.x * 40.0));
          // The same flakes come back on the other side of a box that goes along with the eye.
          vec3 p = mod(drift - uEye, box) - box * 0.5 + uEye;
          vec4 view = viewMatrix * vec4(p, 1.0);
          float far = -view.z;
          float home = length((p.xz - vec2(${middle[0].toFixed(1)}, ${middle[1].toFixed(1)})) / vec2(${middle[2].toFixed(1)}, ${middle[3].toFixed(1)}));
          vClear = 0.75 * smoothstep(0.6, 2.0, far) * (1.0 - smoothstep(13.0, 19.0, far)) * (1.0 - smoothstep(0.75, 1.05, home)) * step(0.0, p.y);
          gl_Position = projectionMatrix * view;
          gl_PointSize = clamp((9.0 + 12.0 * position.z) / far, 1.2, 9.0) * step(0.01, vClear);
        }`,
      fragmentShader: /* glsl */ `
        varying float vClear;
        void main() {
          float r = length(gl_PointCoord - 0.5) * 2.0;
          gl_FragColor = vec4(1.0, 0.97, 0.92, vClear * (1.0 - smoothstep(0.35, 1.0, r)));
          #include <colorspace_fragment>
        }`,
    }));
    this.points.frustumCulled = false;
    this.points.renderOrder = 8;
    this.points.name = 'SugarSnow';
  }

  update(eye: Vector3): void {
    this.eye.value.copy(eye);
  }
}

/** A shaker of icing sugar as large as a house, upside down over the town. It never stops, so here it always snows. */
export class SugarCaster {
  readonly group = new Group();
  private readonly can = new Group();
  private readonly time: Clock;

  constructor(x: number, y: number, z: number, grain: DataTexture, time: Clock) {
    this.time = time;
    const b = new Batter();
    const r = 4.6;
    const upright = new Matrix4();
    const turned = (line: readonly (readonly [number, number])[], colour: number, skin: Skin): void => {
      b.add(new LatheGeometry(line.map(([a, h]) => new Vector2(a * r, h * r)), 48), colour, skin, upright);
    };
    // Upside down: the lid with its holes is at the bottom, the open air above the bottom of the can.
    turned([[0, -0.42], [0.35, -0.39], [0.68, -0.28], [0.9, -0.1], [1, 0.08], [1.05, 0.1], [1.05, 0.34], [1, 0.38]], STEEL, SKIN.steel);
    turned([[0.97, 0.38], [0.9, 0.75], [0.84, 1.5], [0.88, 2.2], [0.95, 2.45], [0.9, 2.55], [0, 2.55]], STEEL, SKIN.steel);
    for (const [h, q] of [[0.36, 1.05], [0.92, 0.89], [1.98, 0.87]] as const) b.add(new TorusGeometry(r * q, 0.14, 8, 48).rotateX(Math.PI / 2).translate(0, h * r, 0), 0xe8b923, SKIN.brass, upright);
    // A band of enamel in brown-sugar yellow round its waist.
    turned([[0.872, 0.94], [0.855, 1.2], [0.85, 1.5], [0.86, 1.8], [0.875, 1.96]], 0xe8b923, SKIN.china);
    for (let k = 0; k < 28; k++) b.add(new CapsuleGeometry(0.1, r * 0.2, 3, 6).translate(Math.cos(k * 0.2244) * r * 1.05, r * 0.22, Math.sin(k * 0.2244) * r * 1.05), 0xaeb3b8, SKIN.steel, upright);
    // Holes, in rings.
    for (const [ring, n] of [[0, 1], [0.2, 6], [0.4, 12], [0.6, 18]] as const) for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2;
      const low = -0.42 + 0.31 * ring * ring;
      b.add(new SphereGeometry(0.24, 10, 6).scale(1, 0.35, 1).translate(Math.cos(a) * ring * r, low * r - 0.03, Math.sin(a) * ring * r), 0x2a2420, SKIN.cloth, upright);
    }
    // Two ropes go up into the clouds.
    for (const side of [-1, 1]) b.add(new CylinderGeometry(0.12, 0.12, 60, 6).translate(side * r * 0.7, r * 2.5 + 30, 0), 0x7a5a34, SKIN.cloth, upright);
    for (const mesh of b.build(grain, time)) if (mesh.geometry.attributes.position!.count > 0) this.can.add(mesh);
    const noise = new Noise(WORLD_SEED + 447);
    const GRAINS = 2600;
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(Float32Array.from({ length: GRAINS * 3 }, (_, i) => noise.hash(i)), 3));
    const stream = new Points(g, new ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { uTime: time },
      vertexShader: /* glsl */ `
        uniform float uTime;
        varying float vClear;
        void main() {
          // Out of the holes in a cone that opens on the way down; every shake sends a thicker cloud.
          float age = fract(position.x + uTime * (0.1 + 0.05 * position.z));
          float a = position.y * 6.2832 * 7.0;
          float q = sqrt(position.z);
          float wide = q * (2.7 + 15.0 * pow(age, 1.3));
          vec3 p = vec3(cos(a) * wide + 3.0 * age * age, -2.0 - ${(y - 2).toFixed(1)} * age, sin(a) * wide);
          p.xz += 0.6 * age * vec2(sin(uTime + a), cos(uTime * 0.8 + a));
          vec4 view = modelViewMatrix * vec4(p, 1.0);
          float pulse = 0.6 + 0.4 * sin((uTime - age * 8.0) * 3.0);
          vClear = (0.35 + 0.6 * (1.0 - age)) * pulse * smoothstep(0.0, 0.03, age) * smoothstep(1.0, 0.9, age) * smoothstep(1.0, 4.0, -view.z);
          gl_Position = projectionMatrix * view;
          gl_PointSize = clamp(mix(170.0, 60.0, age) * (0.25 + position.y) / -view.z, 1.2, 11.0);
        }`,
      fragmentShader: /* glsl */ `
        varying float vClear;
        void main() {
          float r = length(gl_PointCoord - 0.5) * 2.0;
          gl_FragColor = vec4(1.0, 0.95, 0.86, vClear * (1.0 - smoothstep(0.0, 1.0, r)));
          #include <colorspace_fragment>
        }`,
    }));
    stream.frustumCulled = false;
    stream.renderOrder = 6;
    stream.name = 'SugarStream';
    this.group.add(this.can, stream);
    this.group.position.set(x, y, z);
    this.group.name = 'SugarCaster';
  }

  /** Three quick shakes, then a rest. */
  update(): void {
    const t = this.time.value;
    const beat = Math.max(0, Math.sin(t * 1.1)) ** 2;
    this.can.position.y = 0.5 * beat * Math.sin(t * 15);
    this.can.rotation.set(0.1 * Math.sin(t * 0.5), 0, 0.2 + 0.05 * beat * Math.sin(t * 15 + 1));
    this.can.updateMatrix();
  }

  *materials(): Generator<MeshStandardMaterial> {
    for (const o of this.can.children) if (o instanceof Mesh && o.material instanceof MeshStandardMaterial) yield o.material;
  }
}

/** A fork and a knife as high as a church: every now and then somebody up there takes a bite. */
export class Cutlery {
  readonly group = new Group();
  private readonly time: Clock;

  constructor(places: readonly (readonly [x: number, z: number])[], time: Clock) {
    this.time = time;
    const steel = new MeshStandardMaterial({ color: 0xcfd3d6, roughness: 0.16, metalness: 1 });
    const fork = mergeGeometries([
      ...[-1.05, -0.35, 0.35, 1.05].map((x) => new CapsuleGeometry(0.15, 3.6, 3, 8).scale(1, 1, 0.7).translate(x, 1.9, 0)),
      new BoxGeometry(2.4, 0.9, 0.24).translate(0, 4.1, 0), new CapsuleGeometry(0.42, 2, 4, 12).scale(1.6, 1, 0.45).translate(0, 5.4, 0), new CapsuleGeometry(0.3, 13, 4, 12).scale(1.25, 1, 0.6).translate(0, 13.6, 0),
    ].map((g) => g.toNonIndexed()));
    const blade = new Shape();
    blade.moveTo(-0.7, 0.6);
    blade.quadraticCurveTo(-0.55, 0, 0.1, 0);
    blade.quadraticCurveTo(0.8, 0.8, 0.8, 3);
    blade.lineTo(0.72, 8.4);
    blade.lineTo(-0.5, 8.8);
    blade.closePath();
    const knife = mergeGeometries([
      new ExtrudeGeometry(blade, { depth: 0.07, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.07, bevelSegments: 2 }).translate(0, 0, -0.035), new CapsuleGeometry(0.42, 10.5, 4, 12).scale(1.15, 1, 0.6).translate(0.05, 14, 0),
    ].map((g) => (g.index ? g.toNonIndexed() : g)));
    places.forEach(([x, z], k) => {
      const mesh = new Mesh(k === 0 ? fork : knife, steel);
      mesh.position.set(x, 60, z);
      mesh.rotation.set(0.05, 0.7 - k * 1.1, k === 0 ? -0.07 : 0.09);
      mesh.castShadow = true;
      mesh.name = k === 0 ? 'Fork' : 'Knife';
      this.group.add(mesh);
    });
    this.group.name = 'Cutlery';
  }

  /** Down like a stone, a moment of thought, and slowly back up. */
  update(): void {
    this.group.children.forEach((o, k) => {
      const t = (this.time.value + k * 5.5) % 11;
      const down = Math.min(1, t / 0.55) ** 3;
      const up = Math.min(1, Math.max(0, t - 3.6) / 3.4);
      o.position.y = 46 * (1 - down) + 46 * up * up * (3 - 2 * up) - 0.7 + 0.12 * Math.sin(t * 40) * Math.exp(-6 * Math.max(0, t - 0.55)) * (t > 0.55 ? 1 : 0);
      o.visible = o.position.y < 44;
      o.updateMatrix();
    });
  }
}

/** Little flags in the colours of the country on a line over the road; `lines` stand across it. */
export function createBunting(lines: readonly { readonly m: Matrix4; readonly reach: number; readonly high: number }[], time: Clock): Mesh {
  const [at, rgb, hang]: [number[], number[], number[]] = [[], [], []];
  const flags = [0x14130f, 0xe8b515, 0xc01f2a].map((c) => new Color(c));
  const cord = new Color(0xd9cfbd);
  const v = new Vector3();
  const put = (m: Matrix4, x: number, y: number, z: number, c: Color, loose: number): void => {
    at.push(...v.set(x, y, z).applyMatrix4(m).toArray());
    rgb.push(c.r, c.g, c.b);
    hang.push(loose);
  };
  for (const { m, reach, high } of lines) {
    const n = Math.round((reach * 2) / 0.72);
    const sag = (t: number): number => high + 1.2 * (t * 2 - 1) ** 2;
    for (let k = 0; k < n; k++) {
      const [a, b] = [k / n, (k + 1) / n];
      const [xa, xb, ya, yb] = [(a * 2 - 1) * reach, (b * 2 - 1) * reach, sag(a), sag(b)];
      for (const [x, y] of [[xa, ya], [xb, yb], [xb, yb + 0.035], [xa, ya], [xb, yb + 0.035], [xa, ya + 0.035]] as const) put(m, x, y, 0, cord, 0);
      const colour = flags[k % 3]!;
      const [l, r] = [xa + 0.05, xb - 0.05];
      // Two pieces under each other, so that it can wave.
      const mid = (x: number): number => x + ((l + r) / 2 - x) * 0.5;
      const [y0, y1, y2] = [(ya + yb) / 2, (ya + yb) / 2 - 0.4, (ya + yb) / 2 - 0.8];
      for (const [x, y, loose] of [[l, y0, 0], [mid(l), y1, 0.45], [r, y0, 0], [r, y0, 0], [mid(l), y1, 0.45], [mid(r), y1, 0.45], [mid(l), y1, 0.45], [(l + r) / 2, y2, 1], [mid(r), y1, 0.45]] as const) put(m, x, y, 0, colour, loose);
    }
  }
  const g = new BufferGeometry();
  for (const [name, list, size] of [['position', at, 3], ['color', rgb, 3], ['aHang', hang, 1]] as const) g.setAttribute(name, new BufferAttribute(new Float32Array(list), size));
  g.computeVertexNormals();
  const material = new MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: 2 });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = time;
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute float aHang;\nuniform float uTime;').replace('#include <begin_vertex>', /* glsl */ `#include <begin_vertex>
      float gust = 0.6 + 0.4 * sin(uTime * 0.7 + position.x * 0.1);
      float flap = sin(uTime * 5.2 + position.x * 2.1 + position.z * 1.7 - aHang * 1.6);
      transformed.xz += aHang * gust * (vec2(0.22, 0.14) + 0.13 * flap);
      transformed.y += aHang * gust * 0.07 * (1.0 + flap);`);
  };
  const mesh = new Mesh(g, material);
  mesh.frustumCulled = false;
  mesh.name = 'Bunting';
  return mesh;
}

/** Light of a low sun over Waffletown, for whatever shines there: chocolate, copper and syrup. */
export const GOLDEN_GLSL = /* glsl */ `
  vec3 colour = mix(vec3(1.15, 0.78, 0.46), vec3(0.24, 0.36, 0.58), smoothstep(0.0, 0.75, d.y));
  float to = max(dot(d, normalize(vec3(0.5, 0.42, -0.73))), 0.0);
  colour += vec3(1.0, 0.6, 0.28) * (0.8 * pow(to, 5.0) + 5.0 * pow(to, 60.0));
  // Roofs all round, and sugar below.
  colour = mix(colour, vec3(0.3, 0.16, 0.07), (1.0 - smoothstep(0.1, 0.22, d.y)) * smoothstep(-0.12, 0.0, d.y));
  colour = mix(colour, vec3(0.46, 0.36, 0.26), 1.0 - smoothstep(-0.14, -0.04, d.y));`;
