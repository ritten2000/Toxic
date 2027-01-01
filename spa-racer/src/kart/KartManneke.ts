import {
  BoxGeometry, BufferAttribute, BufferGeometry, CylinderGeometry, type DataTexture, ExtrudeGeometry, Group, InstancedBufferAttribute, InstancedBufferGeometry,
  Matrix4, Mesh, MeshStandardMaterial, RingGeometry, ShaderMaterial, Shape, SphereGeometry, type Texture, Vector3,
} from 'three';
import type { Noise } from '../core/Noise.ts';
import { type Batter, place, type Skin, SKIN, then } from './KartBatter.ts';
import { loadPicture, loadSculpture } from './KartKid.ts';
import { FOUNTAIN, type KartPranks } from './KartPranks.ts';
import { KartTrack } from './KartTrack.ts';

const STONE: Skin = [0.85, 0, 0];
const LIMESTONE = 0xb9ad97;
const DARK = 0x8f8571;
const DROPS = 460;
const SPRAY = 150;

/** The city gate over the road that he stands on: two towers and an arch, with room for a jumping kart. */
export function cityGate(b: Batter, m: Matrix4): void {
  const { floor } = FOUNTAIN;
  const [inner, outer, spring] = [5.35, 7.1, 2.4];
  const arch = new Shape();
  arch.moveTo(-outer, 0);
  arch.lineTo(-outer, floor - 0.5);
  arch.lineTo(outer, floor - 0.5);
  arch.lineTo(outer, 0);
  arch.lineTo(inner, 0);
  arch.lineTo(inner, spring);
  arch.absellipse(0, spring, inner, floor - 1.15 - spring, 0, Math.PI, false, 0);
  arch.lineTo(-inner, 0);
  const wall = new ExtrudeGeometry(arch, { depth: 2.6, bevelEnabled: false, curveSegments: 22 }).translate(0, 0, -1.3);
  b.add(wall, LIMESTONE, STONE, m);
  // Wedge stones round the arch, every other one longer.
  const n = 17;
  for (let k = 0; k <= n; k++) {
    const a = (k / n) * Math.PI;
    const [ry, long] = [floor - 1.15 - spring, k % 2 === 0 ? 0.62 : 0.46];
    const turn = Math.atan2(Math.cos(a) / inner, Math.sin(a) / ry);
    b.add(new BoxGeometry(0.66, long, 2.82).translate(0, long / 2 - 0.04, 0).rotateZ(-turn).translate(Math.cos(a) * inner, spring + Math.sin(a) * ry, 0), k % 2 === 0 ? 0xcbc0aa : LIMESTONE, STONE, m);
  }
  // Joints between the blocks, on the side that everybody sees.
  for (let row = 0; row < 7; row++) {
    const y = 0.55 * (row + 1);
    if (y > floor - 0.6) break;
    const half = y > spring ? inner * Math.sqrt(Math.max(0, 1 - ((y - spring) / (floor - 1.15 - spring)) ** 2)) + 0.35 : inner;
    for (const x of [-1, 1]) {
      const long = outer - half;
      if (long < 0.2) continue;
      b.add(new BoxGeometry(long, 0.03, 0.03).translate(x * (half + long / 2), y, 1.302), 0x6f6655, STONE, m);
      for (let at = half + 0.35 + (row % 2) * 0.45; at < outer - 0.1; at += 0.9) b.add(new BoxGeometry(0.03, 0.55, 0.03).translate(x * at, y - 0.275, 1.302), 0x6f6655, STONE, m);
    }
  }
  b.add(new BoxGeometry(outer * 2 + 0.5, 0.22, 3.1).translate(0, floor - 0.42, 0), DARK, STONE, m);
  b.add(new BoxGeometry(outer * 2 + 0.2, 0.32, 2.8).translate(0, floor - 0.16, 0), LIMESTONE, STONE, m);
  for (const x of [-1, 1]) {
    // A corner tower with a pointed hat, a slit and a lantern.
    const tower = then(m, place(x * (outer + 0.25), 0, 0));
    b.add(new CylinderGeometry(1.12, 1.24, floor + 1.1, 8).translate(0, (floor + 1.1) / 2, 0), LIMESTONE, STONE, tower);
    b.add(new CylinderGeometry(1.38, 1.14, 0.42, 8).translate(0, floor + 1.2, 0), DARK, STONE, tower);
    b.add(new CylinderGeometry(0.03, 1.42, 2.6, 8).translate(0, floor + 2.7, 0), 0x3c4650, SKIN.iron, tower);
    b.ball(then(tower, place(0, floor + 4.05, 0)), 0.11, 0xc99a45, SKIN.brass);
    for (const y of [1.9, 3.9]) b.add(new BoxGeometry(0.24, 0.9, 0.1).translate(0, y, 1.12), 0x1d1a17, SKIN.iron, tower);
    // Merlons between the tower and the statue.
    for (const at of [2.7, 3.95, 5.2]) b.add(new BoxGeometry(0.72, 0.62, 0.42).translate(x * at, floor + 0.31, 1.12), LIMESTONE, STONE, m);
  }
  b.add(new CylinderGeometry(1.75, 1.95, 0.3, 18).translate(0, floor + 0.12, 0), 0xcbc0aa, STONE, m);
}

/** The bronze boy in his racing overall, and the shower that everybody has to go through. */
export class KartManneke {
  readonly group = new Group();
  private readonly to = { value: new Vector3() };

  constructor(track: KartTrack, m: Matrix4, pranks: KartPranks, grain: DataTexture, time: { value: number }, noise: Noise) {
    this.group.name = 'Manneke';
    void this.stand(then(m, place(0, FOUNTAIN.floor + 0.25, 0), new Matrix4().makeScale(FOUNTAIN.tall, FOUNTAIN.tall, FOUNTAIN.tall)));

    const spot = track.sample(track.pis, KartTrack.createSpot());
    const uniforms = {
      uTime: time, uGrain: { value: grain }, uTo: this.to,
      uFrom: { value: new Vector3(0, FOUNTAIN.floor + 0.25 + FOUNTAIN.tall * 0.42, FOUNTAIN.tall * 0.14).applyMatrix4(m) },
      uMid: { value: new Vector3(spot.x, spot.y, spot.z) }, uSide: { value: new Vector3(-spot.tz, 0, spot.tx) }, uAlong: { value: new Vector3(spot.tx, 0, spot.tz) },
    };
    const water = (name: string, shape: BufferGeometry, vertex: string): Mesh => {
      const mesh = new Mesh(shape, new ShaderMaterial({
        transparent: true, depthWrite: false, uniforms,
        vertexShader: `uniform float uTime;\nuniform vec3 uFrom, uTo, uMid, uSide, uAlong;\nvarying vec3 vN;\nvarying vec3 vLook;\nvec3 fall(vec3 to, float t) { return mix(uFrom, to, t) + vec3(0.0, 4.0 * 0.85 * t * (1.0 - t) - 1.1 * t * (t - 1.0) * (t - 0.2), 0.0); }\n${vertex}`,
        fragmentShader: /* glsl */ `
          uniform sampler2D uGrain;
          uniform float uTime;
          varying vec3 vN;
          varying vec3 vLook;
          void main() {
            float rim = pow(1.0 - abs(normalize(vN).z), 1.6);
            float run = texture2D(uGrain, vec2(vLook.x * 0.3, vLook.y * 0.5 - uTime * 0.9)).r;
            vec3 c = mix(vec3(0.5, 0.66, 0.78), vec3(1.0), clamp(rim + smoothstep(0.55, 0.75, run), 0.0, 1.0));
            gl_FragColor = vec4(c, clamp(0.38 + 0.5 * rim + 0.5 * smoothstep(0.5, 0.75, run), 0.0, 0.92) * vLook.z);
            #include <colorspace_fragment>
          }`,
      }));
      mesh.name = name;
      mesh.frustumCulled = false;
      mesh.renderOrder = 5;
      return mesh;
    };
    const beam = water('Jet', new CylinderGeometry(1, 1, 1, 10, 26, true).translate(0, 0.5, 0), /* glsl */ `
      void main() {
        float t = position.y;
        vec3 p = fall(uTo, t);
        vec3 ahead = normalize(fall(uTo, t + 0.01) - p);
        vec3 side = normalize(cross(ahead, vec3(0.0, 1.0, 0.0)));
        vec3 n = side * position.x + cross(side, ahead) * position.z;
        float r = 0.1 + 0.24 * t * t + 0.03 * sin(t * 40.0 - uTime * 30.0);
        vN = mat3(viewMatrix) * n;
        vLook = vec3(atan(position.x, position.z), t * 5.0, 1.0 - 0.45 * t);
        gl_Position = projectionMatrix * viewMatrix * vec4(p + n * r, 1.0);
      }`);
    const many = (count: number, salt: number): InstancedBufferGeometry => {
      const ball = new SphereGeometry(1, 6, 4);
      const g = new InstancedBufferGeometry();
      g.index = ball.index;
      g.setAttribute('position', ball.attributes.position!);
      g.setAttribute('aSeed', new InstancedBufferAttribute(Float32Array.from({ length: count * 4 }, (_, i) => noise.hash(i + salt)), 4));
      g.instanceCount = count;
      return g;
    };
    // The rose of a shower: drops that fan out over the whole width of the road.
    const veil = water('Shower', many(DROPS, 700), /* glsl */ `
      attribute vec4 aSeed;
      void main() {
        float t = fract(uTime * (0.8 + 0.14 * aSeed.w) + aSeed.x);
        vec3 to = uMid + uSide * (aSeed.y - 0.5) * 8.6 + uAlong * (aSeed.z - 0.5) * 3.4;
        vec3 p = fall(to, t);
        vec3 ahead = normalize(fall(to, t + 0.01) - p);
        vec3 side = normalize(cross(ahead, vec3(0.0, 1.0, 0.0)));
        vec3 q = side * position.x + cross(side, ahead) * position.z;
        vN = mat3(viewMatrix) * (q + ahead * position.y);
        vLook = vec3(aSeed.xy * 9.0, smoothstep(0.0, 0.12, t) * 0.85);
        float r = 0.012 + 0.018 * aSeed.w + 0.01 * t;
        gl_Position = projectionMatrix * viewMatrix * vec4(p + q * r + ahead * position.y * (0.08 + 0.22 * t), 1.0);
      }`);
    const splash = water('JetSpray', many(SPRAY, 3100), /* glsl */ `
      attribute vec4 aSeed;
      void main() {
        float t = fract(uTime * (1.5 + aSeed.z) + aSeed.x);
        float a = aSeed.y * 6.283;
        float drop = floor(uTime * (1.5 + aSeed.z) + aSeed.x);
        // Two in five round the jet, the others wherever the shower comes down.
        vec2 at = fract(vec2(aSeed.w, aSeed.x) + drop * vec2(0.618, 0.414)) - 0.5;
        vec3 foot = aSeed.w < 0.4 ? uTo : uMid + uSide * at.x * 8.6 + uAlong * at.y * 3.6;
        vec3 p = foot + vec3(cos(a) * (0.3 + 1.1 * aSeed.z) * t, (1.2 + 2.2 * aSeed.x) * t - 3.6 * t * t + 0.03, sin(a) * (0.3 + 1.1 * aSeed.z) * t);
        vN = mat3(viewMatrix) * position;
        vLook = vec3(aSeed.xy * 9.0, 1.0 - t * t);
        gl_Position = projectionMatrix * viewMatrix * vec4(p + position * (0.02 + 0.035 * aSeed.z), 1.0);
      }`);

    // Wet stones from barrier to barrier, dry at the edge.
    const pool = new RingGeometry(0.001, 1, 40, 3).rotateX(-Math.PI / 2);
    const { position } = pool.attributes;
    pool.setAttribute('color', new BufferAttribute(Float32Array.from({ length: position!.count * 4 }, (_, i) => (i % 4 < 3 ? 1 : Math.hypot(position!.getX(i >> 2), position!.getZ(i >> 2)) > 0.9 ? 0 : 1)), 4));
    const wet = new Mesh(pool, new MeshStandardMaterial({ color: 0x0b0d0f, roughness: 0.05, transparent: true, opacity: 0.6, vertexColors: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
    wet.applyMatrix4(new Matrix4().makeBasis(uniforms.uSide.value, new Vector3(0, 1, 0), uniforms.uAlong.value).scale(new Vector3(4.5, 1, 3.6)).setPosition(spot.x, spot.y + 0.012, spot.z));
    wet.name = 'WetSpot';
    wet.receiveShadow = true;
    // A wet ribbon over the setts, along the line that is the fastest: it leads to the shower and out of it again.
    const [ribbon, tint, turn]: [number[], number[], number[]] = [[], [], []];
    const STEPS = 60;
    for (let k = 0; k <= STEPS; k++) {
      const along = k / STEPS;
      track.sample(track.pis - 34 + along * 62, spot);
      const wide = 1.15 + 0.3 * Math.sin(k * 0.9) + 0.2 * Math.sin(k * 2.3);
      for (const [out, much] of [[-wide, 0], [-wide * 0.55, 1], [wide * 0.55, 1], [wide, 0]] as const) {
        const lat = spot.line + out;
        ribbon.push(spot.x - spot.tz * lat, spot.y + 0.01, spot.z + spot.tx * lat);
        tint.push(1, 1, 1, much * Math.min(1, along * 6, (1 - along) * 6));
      }
      if (k < STEPS) for (let c = 0; c < 3; c++) {
        const a = k * 4 + c;
        turn.push(a, a + 1, a + 4, a + 1, a + 5, a + 4);
      }
    }
    const trail = new Mesh(new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(ribbon), 3)).setAttribute('color', new BufferAttribute(new Float32Array(tint), 4)).setIndex(turn),
      new MeshStandardMaterial({ color: 0x0d0f11, roughness: 0.36, transparent: true, opacity: 0.5, vertexColors: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }));
    trail.geometry.computeVertexNormals();
    trail.name = 'WetLine';
    trail.receiveShadow = true;
    this.group.add(trail, wet, beam, veil, splash);
    this.update(pranks);
  }

  /** The shape comes from the outlines of a drawing of four sides, and the drawing itself is wrapped round it. */
  private async stand(m: Matrix4): Promise<void> {
    const [model, sides] = await Promise.all([loadSculpture('manneke'), loadPicture('manneke', true)]);
    const body = model?.getObjectByName('Manneke');
    if (!(body instanceof Mesh) || !sides) return;
    const bronze = new MeshStandardMaterial({ roughness: 0.42, metalness: 0.2 });
    bronze.onBeforeCompile = (shader) => {
      const uniforms: Record<string, { value: Texture }> = { uSides: { value: sides } };
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vShape, vFacing;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvShape = position;\nvFacing = normal;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform sampler2D uSides;\nvarying vec3 vShape, vFacing;\nvec3 seen(float tile, float across) { return texture2D(uSides, vec2((tile + clamp(across * 2.0 + 0.5, 0.01, 0.99)) * 0.25, vShape.y)).rgb; }')
        .replace('#include <map_fragment>', /* glsl */ `
          vec4 weight = max(vec4(vFacing.z * 1.25, vFacing.x, -vFacing.z, -vFacing.x), 0.0);
          weight *= weight * weight * weight;
          vec3 cast_ = (seen(0.0, vShape.x) * weight.x + seen(1.0, -vShape.z) * weight.y + seen(2.0, -vShape.x) * weight.z + seen(3.0, vShape.z) * weight.w) / max(dot(weight, vec4(1.0)), 1e-4);
          diffuseColor.rgb = pow(cast_, vec3(1.2)) * vec3(1.7, 1.5, 1.32) + 0.004;`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(0.62 - 0.9 * dot(cast_, vec3(0.33)), 0.25, 0.7);');
    };
    bronze.customProgramCacheKey = () => 'manneke';
    const statue = new Mesh(body.geometry, bronze);
    statue.name = 'Statue';
    statue.applyMatrix4(m);
    this.group.add(statue);
  }

  update(pranks: KartPranks): void {
    const { x, y, z } = pranks.splash;
    this.to.value.set(x, y + 0.02, z);
  }
}
