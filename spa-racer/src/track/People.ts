import {
  BufferAttribute, BufferGeometry, Color, DataTexture, DynamicDrawUsage, FloatType, InstancedBufferAttribute, InstancedMesh, MathUtils, Matrix4, MeshDepthMaterial,
  MeshStandardMaterial, NearestFilter, RGBADepthPacking, RGBAFormat, Vector3, type WebGLProgramParametersWithUniforms,
} from 'three';
import { BODIES, JOINTS, STRIDE } from './PeopleData.ts';
import { BOARD_GLSL, sponsorBoards } from './SponsorBoards.ts';

export type BodyName = keyof typeof BODIES;

/** What a vertex belongs to, as in tools/bake_people.py. */
export const KIND = { suit: 0, glove: 1, shoe: 2, skin: 3, helmet: 4, cap: 5, cloth: 6, glass: 7 } as const;

const BONES = 15;
const [PELVIS, CHEST, HEAD, UPPER, FORE, HAND, THIGH, SHIN, FOOT] = [0, 1, 2, 3, 5, 7, 9, 11, 13] as const;
/** Texels of one person: three for every bone, then the colours of suit, sleeves, helmet and skin. */
const TEXELS = BONES * 3 + 4;

const point = (p: readonly [number, number, number], side = 1): Vector3 => new Vector3(p[0] * side, p[1], p[2]);
const J = {
  hip: point(JOINTS.hip), knee: point(JOINTS.knee), ankle: point(JOINTS.ankle), shoulder: point(JOINTS.shoulder), elbow: point(JOINTS.elbow), wrist: point(JOINTS.wrist),
  grip: point(JOINTS.grip), waist: point(JOINTS.waist), neck: point(JOINTS.neck),
};
const LENGTH = { upper: J.shoulder.distanceTo(J.elbow), fore: J.elbow.distanceTo(J.grip), thigh: J.hip.distanceTo(J.knee), shin: J.knee.distanceTo(J.ankle) };
/** Height of the ankle of someone who stands. */
export const ANKLE = JOINTS.ankle[1];
const UP = new Vector3(0, 1, 0);

/** How somebody stands: where hands and feet are decides where everything in between goes. */
export class Stance {
  readonly at = new Vector3();
  /** Direction somebody faces: 0 is +Z, and it turns towards +X. */
  heading = 0;
  /** Height of the hips, metres. */
  hip = 0.95;
  /** Forward lean of the upper body, radians. */
  lean = 0;
  /** Lean of the upper body to the left, radians; the hips stay where they are. */
  aside = 0;
  /** Extra nod and turn of the head, radians. */
  nod = 0;
  look = 0;
  /** What the left and the right hand hold. */
  readonly hands = [new Vector3(), new Vector3()] as const;
  readonly ankles = [new Vector3(), new Vector3()] as const;
  /** How far the heels are up, radians. */
  readonly heels: [number, number] = [0, 0];
  /** Where the elbows point: outwards 0..1. */
  elbows = 0.45;
  /** The right knee is on the ground. */
  kneel = false;
  seated = false;
}

/** Turns a stance into one matrix per bone, which carries the body at rest to its place. */
export class Skeleton {
  readonly bones: readonly Matrix4[] = Array.from({ length: BONES }, () => new Matrix4());
  private readonly rest: readonly Matrix4[];
  private readonly ahead = new Vector3();
  private readonly left = new Vector3();
  private readonly tilt = new Vector3();
  private readonly mid = new Vector3();
  private readonly waist = new Vector3();
  private readonly from = new Vector3();
  private readonly to = new Vector3();
  private readonly pole = new Vector3();
  private readonly joint = new Vector3();
  private readonly dir = new Vector3();
  private readonly x = new Vector3();
  private readonly y = new Vector3();
  private readonly z = new Vector3();
  private readonly trunk = new Matrix4();

  constructor() {
    const rest = Array.from({ length: BONES }, () => new Matrix4());
    const forward = new Vector3(0, 0, 1);
    this.set(rest[PELVIS]!, new Vector3(0, J.hip.y, J.hip.z), UP, forward);
    this.set(rest[CHEST]!, J.waist, UP, forward);
    this.set(rest[HEAD]!, J.neck, UP, forward);
    for (let k = 0; k < 2; k++) {
      const [hip, knee, ankle, shoulder, elbow, wrist, grip] = [J.hip, J.knee, J.ankle, J.shoulder, J.elbow, J.wrist, J.grip].map((p) => new Vector3(k === 0 ? p.x : -p.x, p.y, p.z)) as [Vector3, Vector3, Vector3, Vector3, Vector3, Vector3, Vector3];
      const out = elbow.clone().sub(shoulder);
      const line = grip.clone().sub(shoulder).normalize();
      out.addScaledVector(line, -out.dot(line)).normalize();
      this.set(rest[UPPER + k]!, shoulder, elbow.clone().sub(shoulder), out);
      this.set(rest[FORE + k]!, elbow, grip.clone().sub(elbow), out);
      this.set(rest[HAND + k]!, wrist, grip.clone().sub(elbow), out);
      this.set(rest[THIGH + k]!, hip, knee.clone().sub(hip), forward);
      this.set(rest[SHIN + k]!, knee, ankle.clone().sub(knee), forward);
      this.set(rest[FOOT + k]!, ankle, UP, forward);
    }
    this.rest = rest.map((m) => m.clone().invert());
  }

  /** A frame at `at` with +Y along `y` and +Z as close to `z` as that allows. */
  private set(out: Matrix4, at: Vector3, y: Vector3, z: Vector3): void {
    this.y.copy(y).normalize();
    this.x.crossVectors(this.y, z).normalize();
    this.z.crossVectors(this.x, this.y);
    out.makeBasis(this.x, this.y, this.z).setPosition(at);
  }

  private place(bone: number, at: Vector3, y: Vector3, z: Vector3): void {
    const m = this.bones[bone]!;
    this.set(m, at, y, z);
    m.multiply(this.rest[bone]!);
  }

  solve(s: Stance): readonly Matrix4[] {
    const { ahead, left, tilt, mid, waist, from, to, pole, dir } = this;
    ahead.set(Math.sin(s.heading), 0, Math.cos(s.heading));
    left.set(ahead.z, 0, -ahead.x);
    // The hips take part of the lean, the back bends for the rest.
    const low = s.lean * 0.4;
    const high = s.lean * 1.12;
    mid.set(s.at.x, s.hip, s.at.z).addScaledVector(ahead, -0.16 * s.lean);
    tilt.copy(UP).multiplyScalar(Math.cos(low)).addScaledVector(ahead, Math.sin(low));
    dir.copy(ahead);
    this.place(PELVIS, mid, tilt, dir);
    waist.copy(J.waist).applyMatrix4(this.bones[PELVIS]!);
    tilt.copy(UP).multiplyScalar(Math.cos(high)).addScaledVector(ahead, Math.sin(high)).addScaledVector(left, Math.sin(s.aside));
    this.place(CHEST, waist, tilt, dir);
    this.trunk.copy(this.bones[CHEST]!);
    from.copy(J.neck).applyMatrix4(this.trunk);
    // The head stays up as far as a neck allows.
    const nod = high * 0.55 + s.nod;
    tilt.copy(UP).multiplyScalar(Math.cos(nod)).addScaledVector(ahead, Math.sin(nod)).addScaledVector(left, Math.sin(s.aside) * 0.45);
    dir.copy(ahead).multiplyScalar(Math.cos(s.look)).addScaledVector(left, Math.sin(s.look));
    this.place(HEAD, from, tilt, dir);

    for (let k = 0; k < 2; k++) {
      const side = k === 0 ? 1 : -1;
      from.set(J.shoulder.x * side, J.shoulder.y, J.shoulder.z).applyMatrix4(this.trunk);
      to.copy(s.hands[k]!);
      // A shoulder comes along with a hand that reaches far.
      const far = from.distanceTo(to) - (LENGTH.upper + LENGTH.fore) * 0.97;
      if (far > 0) from.addScaledVector(dir.subVectors(to, from).normalize(), Math.min(far, 0.06));
      pole.copy(UP).multiplyScalar(-1).addScaledVector(left, side * s.elbows * 1.6).addScaledVector(ahead, -0.55);
      this.bend(from, to, LENGTH.upper, LENGTH.fore, pole);
      this.place(UPPER + k, from, this.dir.subVectors(this.joint, from), pole);
      dir.subVectors(to, this.joint);
      this.place(FORE + k, this.joint, dir, pole);
      this.bones[HAND + k]!.copy(this.bones[FORE + k]!);

      from.set(J.hip.x * side, J.hip.y, J.hip.z).applyMatrix4(this.bones[PELVIS]!);
      to.copy(s.ankles[k]!);
      const down = s.kneel && k === 1;
      pole.copy(ahead).multiplyScalar(down ? 0.5 : 1).addScaledVector(left, side * 0.28);
      if (down) pole.y = -1;
      if (s.seated) pole.y = 1;
      this.bend(from, to, LENGTH.thigh, LENGTH.shin, pole);
      this.place(THIGH + k, from, this.dir.subVectors(this.joint, from), pole);
      dir.subVectors(to, this.joint);
      this.place(SHIN + k, this.joint, dir, pole);
      const heel = s.heels[k]!;
      tilt.copy(UP).multiplyScalar(Math.cos(heel)).addScaledVector(ahead, Math.sin(heel));
      dir.copy(ahead).addScaledVector(left, side * 0.16);
      this.place(FOOT + k, to, tilt, dir);
    }
    return this.bones;
  }

  /** Finds the joint between `a` and `b`; `b` moves closer when it is out of reach, and `pole` becomes square to the line. */
  private bend(a: Vector3, b: Vector3, l1: number, l2: number, pole: Vector3): void {
    const dir = this.dir.subVectors(b, a);
    const d = MathUtils.clamp(dir.length(), 0.12, (l1 + l2) * 0.998);
    dir.normalize();
    b.copy(a).addScaledVector(dir, d);
    const along = (d * d + l1 * l1 - l2 * l2) / (2 * d);
    pole.addScaledVector(dir, -pole.dot(dir)).normalize();
    this.joint.copy(a).addScaledVector(dir, along).addScaledVector(pole, Math.sqrt(Math.max(0, l1 * l1 - along * along)));
  }
}

interface Body {
  readonly geometry: BufferGeometry;
  readonly kind: Float32Array;
}

const bodies = new Map<BodyName, Body>();

/** One of the baked bodies at rest, shared by everybody who uses it. */
function body(name: BodyName): Body {
  const known = bodies.get(name);
  if (known) return known;
  const { vertices, indices, data } = BODIES[name];
  const text = atob(data);
  const bytes = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i++) bytes[i] = text.charCodeAt(i);
  const view = new DataView(bytes.buffer);
  const position = new Float32Array(vertices * 3);
  const normal = new Float32Array(vertices * 3);
  const colour = new Float32Array(vertices * 3);
  const kind = new Float32Array(vertices);
  const bones = new Float32Array(vertices * 3);
  const weights = new Float32Array(vertices * 3);
  const c = new Color();
  for (let i = 0; i < vertices; i++) {
    const o = i * STRIDE;
    for (let k = 0; k < 3; k++) {
      position[i * 3 + k] = view.getInt16(o + k * 2, true) / 1e4;
      normal[i * 3 + k] = view.getInt8(o + 6 + k) / 127;
      bones[i * 3 + k] = view.getUint8(o + 13 + k);
      weights[i * 3 + k] = view.getUint8(o + 16 + k) / 255;
    }
    kind[i] = view.getUint8(o + 9);
    c.setRGB(view.getUint8(o + 10) / 255, view.getUint8(o + 11) / 255, view.getUint8(o + 12) / 255);
    // Only skin is a picture; everywhere else the number is shade.
    if (kind[i] === KIND.skin) c.convertSRGBToLinear();
    c.toArray(colour, i * 3);
  }
  const index = new Uint16Array(indices);
  for (let i = 0; i < indices; i++) index[i] = view.getUint16(vertices * STRIDE + i * 2, true);
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(position, 3));
  g.setAttribute('normal', new BufferAttribute(normal, 3));
  g.setAttribute('color', new BufferAttribute(colour, 3));
  g.setAttribute('aKind', new BufferAttribute(kind, 1));
  g.setAttribute('aBones', new BufferAttribute(bones, 3));
  g.setAttribute('aWeights', new BufferAttribute(weights, 3));
  g.setIndex(new BufferAttribute(index, 1));
  const made = { geometry: g, kind };
  bodies.set(name, made);
  return made;
}

/** Somebody who does not move, as plain geometry: standing at the origin of the stance. */
export function statue(name: BodyName, stance: Stance): { geometry: BufferGeometry; kind: Float32Array } {
  const { geometry, kind } = body(name);
  const bones = new Skeleton().solve(stance);
  const g = new BufferGeometry();
  const p = geometry.attributes.position!;
  const n = geometry.attributes.normal!;
  const b = geometry.attributes.aBones!;
  const w = geometry.attributes.aWeights!;
  const position = new Float32Array(p.count * 3);
  const normal = new Float32Array(p.count * 3);
  const v = new Vector3();
  const sum = new Vector3();
  for (let i = 0; i < p.count; i++) {
    sum.set(0, 0, 0);
    for (let k = 0; k < 3; k++) sum.addScaledVector(v.fromBufferAttribute(p, i).applyMatrix4(bones[b.getComponent(i, k)]!), w.getComponent(i, k));
    sum.toArray(position, i * 3);
    sum.set(0, 0, 0);
    for (let k = 0; k < 3; k++) sum.addScaledVector(v.fromBufferAttribute(n, i).transformDirection(bones[b.getComponent(i, k)]!), w.getComponent(i, k));
    sum.normalize().toArray(normal, i * 3);
  }
  g.setAttribute('position', new BufferAttribute(position, 3));
  g.setAttribute('normal', new BufferAttribute(normal, 3));
  g.setAttribute('color', geometry.attributes.color!.clone());
  g.setIndex(geometry.index!.clone());
  return { geometry: g, kind };
}

export interface Dress {
  readonly suit: Color;
  readonly sleeves: Color;
  readonly helmet: Color;
  readonly skin: Color;
  /** Row of the advertising board on the back; below zero somebody wears a jacket, a shirt and a tie. */
  readonly brand: number;
}

const SKIN_GLSL = /* glsl */ `
  attribute vec3 aBones, aWeights;
  attribute float iRow;
  uniform highp sampler2D uPeople;
  mat4 boneAt(float bone) {
    int x = int(bone + 0.5) * 3;
    int y = int(iRow + 0.5);
    vec4 a = texelFetch(uPeople, ivec2(x, y), 0);
    vec4 b = texelFetch(uPeople, ivec2(x + 1, y), 0);
    vec4 c = texelFetch(uPeople, ivec2(x + 2, y), 0);
    return mat4(a.x, b.x, c.x, 0.0, a.y, b.y, c.y, 0.0, a.z, b.z, c.z, 0.0, a.w, b.w, c.w, 1.0);
  }
  mat4 bones() { return boneAt(aBones.x) * aWeights.x + boneAt(aBones.y) * aWeights.y + boneAt(aBones.z) * aWeights.z; }`;

/** A number of moving people in one draw call. Their bones and colours are rows of one texture. */
export class People {
  readonly mesh: InstancedMesh;
  private readonly data: Float32Array;
  private readonly texture: DataTexture;
  private readonly skeleton = new Skeleton();
  private readonly capacity: number;
  private count = 0;

  constructor(name: BodyName, capacity: number) {
    this.capacity = capacity;
    this.data = new Float32Array(TEXELS * capacity * 4);
    this.texture = new DataTexture(this.data, TEXELS, capacity, RGBAFormat, FloatType);
    this.texture.minFilter = this.texture.magFilter = NearestFilter;
    const g = body(name).geometry.clone();
    g.setAttribute('iRow', new InstancedBufferAttribute(Float32Array.from({ length: capacity }, (_, i) => i), 1));
    this.mesh = new InstancedMesh(g, this.material(), capacity);
    this.mesh.name = `People_${name}`;
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    const depth = new MeshDepthMaterial({ depthPacking: RGBADepthPacking });
    depth.onBeforeCompile = (shader) => this.skin(shader);
    this.mesh.customDepthMaterial = depth;
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    this.mesh.visible = false;
  }

  begin(): void {
    this.count = 0;
  }

  add(base: Matrix4, stance: Stance, dress: Dress): void {
    if (this.count >= this.capacity) return;
    const row = this.count++;
    this.mesh.setMatrixAt(row, base);
    const { data } = this;
    let o = row * TEXELS * 4;
    for (const { elements: e } of this.skeleton.solve(stance)) {
      for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) data[o++] = e[c * 4 + r]!;
    }
    for (const colour of [dress.suit, dress.sleeves, dress.helmet, dress.skin]) {
      colour.toArray(data, o);
      data[o + 3] = dress.brand;
      o += 4;
    }
  }

  end(): void {
    this.mesh.count = this.count;
    this.mesh.visible = this.count > 0;
    if (this.count === 0) return;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.texture.needsUpdate = true;
  }

  private skin(shader: WebGLProgramParametersWithUniforms): void {
    shader.uniforms.uPeople = { value: this.texture };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${SKIN_GLSL}`)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = (bones() * vec4(position, 1.0)).xyz;');
  }

  private material(): MeshStandardMaterial {
    const material = new MeshStandardMaterial({ roughness: 0.8, metalness: 0, vertexColors: true });
    material.name = 'People';
    material.onBeforeCompile = (shader) => {
      this.skin(shader);
      Object.assign(shader.uniforms, { uBoards: { value: sponsorBoards().texture } });
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', /* glsl */ `#include <common>
          attribute float aKind;
          flat varying vec4 vSuit;
          flat varying vec3 vSleeve, vHelmet, vSkin;
          varying float vKind;
          varying vec3 vRest, vRestNormal;`)
        .replace('#include <beginnormal_vertex>', /* glsl */ `#include <beginnormal_vertex>
          objectNormal = mat3(bones()) * objectNormal;
          int who = int(iRow + 0.5);
          vSuit = texelFetch(uPeople, ivec2(${BONES * 3}, who), 0);
          vSleeve = texelFetch(uPeople, ivec2(${BONES * 3 + 1}, who), 0).rgb;
          vHelmet = texelFetch(uPeople, ivec2(${BONES * 3 + 2}, who), 0).rgb;
          vSkin = texelFetch(uPeople, ivec2(${BONES * 3 + 3}, who), 0).rgb;
          vKind = aKind;
          vRest = position;
          vRestNormal = normal;`);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', /* glsl */ `#include <common>
          flat varying vec4 vSuit;
          flat varying vec3 vSleeve, vHelmet, vSkin;
          varying float vKind;
          varying vec3 vRest, vRestNormal;
          ${BOARD_GLSL}
          float within(float d, float edge) { float w = fwidth(d) + 1e-5; return 1.0 - smoothstep(edge - w, edge + w, d); }
          bool isKind(float k) { return abs(vKind - k) < 0.5; }
          /* Fine creases in the cloth, on top of the folds in the mesh. */
          float creases(vec3 p) {
            float bendy = 0.35 + exp(-abs(p.y - 0.53) * 9.0) + exp(-abs(p.y - 0.14) * 12.0) + exp(-length(vec2(abs(p.x) - 0.39, p.y - 1.24)) * 8.0) + 0.7 * exp(-abs(p.y - 1.12) * 14.0);
            vec3 q = p * 26.0 + 1.6 * sin(p.yzx * 31.0) + 0.8 * sin(p.zxy * 57.0);
            float fold = sin(q.y * 1.7 + q.x * 0.6) * sin(q.z * 0.9 - q.x * 0.8);
            return bendy * 0.0016 * (1.0 - abs(fold));
          }`)
        .replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
          vec3 dress = vColor.rgb;
          float rough = 0.82;
          if (isKind(0.0)) {
            float x = abs(vRest.x);
            // Way down the upper arm, for two rings in the second colour and the seam of the sleeve.
            float down = dot(vec2(x, vRest.y) - vec2(0.2006, 1.4503), vec2(0.6535, -0.757));
            float arm = step(0.205, x) * step(1.12, vRest.y);
            float rings = arm * (within(abs(down - 0.125), 0.017) + within(abs(down - 0.158), 0.005));
            vec3 paint = mix(vSuit.rgb, vSleeve, rings);
            // Middle of the leg at this height.
            vec2 bone = vRest.y > 0.537 ? mix(vec2(0.150, 0.031), vec2(0.110, -0.004), (vRest.y - 0.537) / 0.445) : mix(vec2(0.1965, 0.015), vec2(0.150, 0.031), (vRest.y - 0.086) / 0.451);
            float leg = within(vRest.y, 0.96);
            // Stripe down the side, seams, belt, knee pads and a zip under a flap.
            float beside = abs(vRest.z - bone.y);
            float stripe = leg * step(bone.x, x) * within(beside, 0.013);
            paint = mix(paint, vSleeve, stripe);
            float seam = leg * step(bone.x, x) * within(abs(beside - 0.016), 0.0012) + arm * within(abs(down - 0.012), 0.002);
            float pad = within(max(abs(vRest.y - 0.545) - 0.075, 0.15 - vRestNormal.z), 0.0);
            paint *= 1.0 - 0.45 * pad;
            float front = step(0.25, vRestNormal.z) * step(0.98, vRest.y);
            float zip = front * within(x, 0.0035);
            seam += front * within(abs(x - 0.019), 0.0012);
            float belt = within(abs(vRest.y - 1.055), 0.019) * step(x, 0.25);
            paint = mix(paint, vec3(0.018), max(belt, zip * 0.8));
            paint = mix(paint, vec3(0.55), belt * front * within(max(x - 0.024, abs(vRest.y - 1.055) - 0.013), 0.0));
            float collar = 1.0 - within(vRest.y, ${(JOINTS.neck[1] - 0.012).toFixed(3)});
            paint = mix(paint, vSleeve, collar * step(x, 0.12));
            paint *= 1.0 - 0.4 * clamp(seam, 0.0, 1.0);
            // The sponsor across the shoulders and on the chest.
            vec2 back = vec2(0.5 - vRest.x / 0.3 * sign(vRestNormal.z), (vRest.y - 1.31) / 0.075);
            if (vRestNormal.z > 0.0) back = vec2(0.5 + (vRest.x - 0.095) / 0.1, (vRest.y - 1.335) / 0.025);
            else back.x = 0.5 - vRest.x / 0.3;
            vec4 slope = vec4(dFdx(back), dFdy(back));
            float patch1 = within(max(abs(back.x - 0.5), abs(back.y - 0.5)), 0.49) * step(0.45, abs(vRestNormal.z)) * step(0.98, vRest.y);
            if (vSuit.w < -0.5) {
              // Everyday clothes: lapels round a white shirt, a tie and two buttons.
              paint = vSuit.rgb;
              float chest = step(0.2, vRestNormal.z) * step(1.0, vRest.y);
              float open_ = (vRest.y - 1.17) * 0.27;
              paint *= 1.0 - 0.35 * chest * within(abs(x - open_ - 0.028), 0.003);
              paint = mix(paint, vec3(0.72, 0.7, 0.66), chest * within(x, open_));
              paint = mix(paint, vSleeve, chest * step(1.17, vRest.y) * within(x, 0.014 + 0.06 * max(0.0, 1.3 - vRest.y)));
              paint = mix(paint, vec3(0.03), chest * step(vRest.y, 1.17) * within(min(length(vec2(x, vRest.y - 1.13)), length(vec2(x, vRest.y - 1.05))), 0.009));
            } else if (patch1 > 0.0) paint = mix(paint, boardColour(vSuit.w, back, slope), patch1);
            dress *= paint;
          } else if (isKind(1.0)) {
            dress *= vec3(0.028);
            rough = 0.7;
          } else if (isKind(2.0)) {
            dress *= vec3(0.02);
            rough = 0.45;
          } else if (isKind(3.0)) {
            dress *= vSkin;
            rough = 0.55;
          } else if (isKind(4.0)) {
            float across = abs(vRest.x);
            vec3 shellColour = mix(vHelmet, vSleeve, within(abs(across - 0.045), 0.012));
            dress *= shellColour;
            rough = 0.22;
          } else if (isKind(7.0)) {
            dress = mix(vec3(0.012, 0.014, 0.018), vec3(0.05, 0.06, 0.075), smoothstep(1.66, 1.74, vRest.y));
            rough = 0.07;
          } else dress *= vec3(0.045);
          diffuseColor.rgb = dress;`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = rough;')
        .replace('#include <normal_fragment_maps>', /* glsl */ `#include <normal_fragment_maps>
          if (isKind(0.0)) {
            float h = creases(vRest);
            vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition);
            vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);
            float det = dot(sx, r1);
            vec3 grad = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2);
            // Too fine to see from afar.
            normal = normalize(abs(det) * normal - grad * (1.0 - smoothstep(4.0, 14.0, length(vViewPosition))));
          }`);
    };
    material.customProgramCacheKey = () => 'people';
    return material;
  }
}
