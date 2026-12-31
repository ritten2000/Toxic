import { BufferAttribute, BufferGeometry, Color, DynamicDrawUsage, Group, InstancedBufferAttribute, InstancedMesh, Mesh, MeshBasicMaterial, SphereGeometry, Vector3, type Matrix4 } from 'three';
import type { Kart } from './Kart.ts';
import type { Surface } from './KartRough.ts';

const BUBBLES = 220;
const MARKS = 1400;
const PIECE = 0.28;
/** Clear bubbles first, blue once the small push is earned, gold for the large one. */
const TINTS = [new Color(0xdff4ff), new Color(0x58bfff), new Color(0xffc53d)] as const;

/** Pearl sugar, strawberry and caramel. */
const PEARLS = [new Color(0xf6f1e6), new Color(0xfff9ee), new Color(0xd8455a), new Color(0xc97a24)] as const;

/** Chips, with a little mayonnaise and the colours of the flag. */
const CHIPS = [new Color(0xe9b53a), new Color(0xd99a28), new Color(0xf3e6b0), new Color(0xb8231f), new Color(0x141414)] as const;

/** Water of the quay, splinters of the ramp and sparks of the bridge. */
const WATER = [new Color(0xaec4d2), new Color(0xdfe9ee), new Color(0x7f98a8)] as const;
const SPLINTERS = [new Color(0x8a6238), new Color(0x5f4226)] as const;
const SPARKS = [new Color(0xffc060).multiplyScalar(3), new Color(0xff8a30).multiplyScalar(2.4)] as const;

/** What a push throws about. */
export type Mess = 'bubbles' | 'pearls' | 'chips';

/** Bubbles from a slide and a push, and the marks of the rear tyres. */
export class KartFx {
  readonly group = new Group();
  private readonly bubbles: InstancedMesh;
  /** Sizes, how clear, and 1 for a pearl of sugar or 2 for a chip instead of a bubble. */
  private readonly look: InstancedBufferAttribute;
  private readonly tint: InstancedBufferAttribute;
  private readonly speed = new Float32Array(BUBBLES * 3);
  private readonly place = new Float32Array(BUBBLES * 3);
  private readonly life = new Float32Array(BUBBLES * 3);
  private next = 0;
  private dice = 1;
  private debt = 0;
  private fan = 0;
  private pushed = 0;
  private readonly marks: Mesh<BufferGeometry, MeshBasicMaterial>;
  private readonly markAt: BufferAttribute;
  private readonly markInk: BufferAttribute;
  private readonly last = [0, 1].map(() => ({ on: false, x: 0, y: 0, z: 0, nx: 0, nz: 0, ink: 0 }));
  private head = 0;
  private readonly v = new Vector3();

  constructor() {
    const sphere = new SphereGeometry(1, 9, 6);
    this.look = new InstancedBufferAttribute(new Float32Array(BUBBLES * 3), 3).setUsage(DynamicDrawUsage);
    this.tint = new InstancedBufferAttribute(new Float32Array(BUBBLES * 3), 3).setUsage(DynamicDrawUsage);
    const where = new InstancedBufferAttribute(this.place, 3).setUsage(DynamicDrawUsage);
    sphere.setAttribute('aLook', this.look);
    sphere.setAttribute('aTint', this.tint);
    sphere.setAttribute('aPlace', where);
    const material = new MeshBasicMaterial({ transparent: true, depthWrite: false });
    material.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec3 aLook, aTint, aPlace;\nvarying float vRim, vGlint, vFade, vPearl;\nvarying vec3 vTint;')
        .replace('#include <begin_vertex>', /* glsl */ `
          // A chip is long and square, and tumbles.
          float chip = step(1.5, aLook.z);
          vec3 body = mix(position, sign(position) * pow(abs(position), vec3(0.35)) * vec3(0.55, 0.55, 2.6), chip);
          float tumble = chip * (aPlace.x * 2.3 + aPlace.y * 7.0);
          body.yz = mat2(cos(tumble), sin(tumble), -sin(tumble), cos(tumble)) * body.yz;
          body.xz = mat2(cos(tumble * 0.7), sin(tumble * 0.7), -sin(tumble * 0.7), cos(tumble * 0.7)) * body.xz;
          vec3 transformed = body * aLook.x + aPlace;
          vec3 facing = normalize(normalMatrix * normal);
          vRim = pow(1.0 - abs(facing.z), 1.5);
          vGlint = smoothstep(0.86, 0.95, dot(facing, normalize(vec3(-0.45, 0.6, 0.66))));
          vFade = aLook.y;
          vPearl = min(1.0, aLook.z);
          vGlint *= 1.0 - chip;
          vTint = aTint;`);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vRim, vGlint, vFade, vPearl;\nvarying vec3 vTint;')
        .replace('#include <color_fragment>', 'diffuseColor = vec4(mix(vTint * mix(1.0, 1.0 - 0.45 * vRim, vPearl), vec3(1.0), vGlint * 0.8), mix(clamp(0.1 + 0.85 * vRim + vGlint, 0.0, 1.0), 1.0, vPearl) * vFade);');
    };
    this.bubbles = new InstancedMesh(sphere, material, BUBBLES);
    this.bubbles.instanceMatrix.array.fill(0);
    for (let i = 0; i < BUBBLES; i++) for (const k of [0, 5, 10, 15]) this.bubbles.instanceMatrix.array[i * 16 + k] = 1;
    this.bubbles.frustumCulled = false;
    this.bubbles.renderOrder = 6;
    this.bubbles.name = 'SlideBubbles';

    const g = new BufferGeometry();
    this.markAt = new BufferAttribute(new Float32Array(MARKS * 12), 3).setUsage(DynamicDrawUsage);
    this.markInk = new BufferAttribute(new Float32Array(MARKS * 16), 4).setUsage(DynamicDrawUsage);
    const index = new Uint16Array(MARKS * 6);
    for (let i = 0; i < MARKS; i++) index.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2], i * 6);
    g.setAttribute('position', this.markAt);
    g.setAttribute('color', this.markInk);
    g.setIndex(new BufferAttribute(index, 1));
    this.marks = new Mesh(g, new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: 2, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }));
    this.marks.frustumCulled = false;
    this.marks.renderOrder = 1;
    this.marks.name = 'KartMarks';
    this.group.add(this.marks, this.bubbles);
  }

  private random(): number {
    this.dice = (Math.imul(this.dice, 48271) >>> 0) % 0x7fffffff || 1;
    return this.dice / 0x7fffffff;
  }

  private blow(x: number, y: number, z: number, vx: number, vy: number, vz: number, size: number, seconds: number, tint: Color, kind: number): void {
    const i = this.next;
    this.next = (i + 1) % BUBBLES;
    this.place.set([x, y, z], i * 3);
    this.speed.set([vx, vy, vz], i * 3);
    this.life.set([seconds, seconds, size], i * 3);
    this.look.array[i * 3 + 2] = kind;
    tint.toArray(this.tint.array as Float32Array, i * 3);
  }

  /** `frame` is the matrix of the kart as drawn. What a push throws about depends on the place. */
  update(dt: number, kart: Kart, frame: Matrix4, mess: Mess, ground: Surface): void {
    const { v } = this;
    this.throwUp(dt, kart, frame, ground);
    const sliding = kart.sliding !== 0 && !kart.airborne;
    // A new push starts with a burst.
    if (kart.boost > this.pushed + 0.1 && mess !== 'bubbles') this.debt += 34;
    this.pushed = kart.boost;
    const rate = kart.boost > 0 ? 95 : sliding ? 34 + 22 * kart.level : 0;
    this.debt = Math.min(40, this.debt + rate * dt);
    while (this.debt >= 1) {
      this.debt--;
      const side = this.random() < 0.5 ? 1 : -1;
      const pearl = mess !== 'bubbles' && kart.boost > 0;
      const set = mess === 'chips' ? CHIPS : PEARLS;
      const tint = pearl ? set[Math.floor(this.random() ** 1.6 * set.length)]! : TINTS[kart.boost > 0 ? (kart.boost > 0.7 ? 2 : 1) : kart.level]!;
      v.set(side * (0.45 + 0.2 * this.random()), 0.08 + 0.1 * this.random(), -0.62 - 0.2 * this.random()).applyMatrix4(frame);
      const drag = kart.speed * (kart.boost > 0 ? 0.25 : 0.42);
      this.blow(
        v.x, v.y, v.z, Math.sin(kart.course) * drag + (this.random() - 0.5) * 1.8, (pearl ? 2.2 : 0.5) + (pearl ? 2.6 : 1.3) * this.random(), Math.cos(kart.course) * drag + (this.random() - 0.5) * 1.8,
        0.025 + 0.06 * this.random() ** 2 + 0.012 * kart.level, 0.6 + 0.8 * this.random(), tint, pearl ? (mess === 'chips' ? 2 : 1) : 0,
      );
    }
    const { place, speed, life } = this;
    const look = this.look.array as Float32Array;
    for (let i = 0; i < BUBBLES; i++) {
      const o = i * 3;
      if (life[o]! <= 0) {
        look[o] = 0;
        continue;
      }
      life[o] = life[o]! - dt;
      const pearl = look[o + 2]! > 0;
      const slow = Math.exp(-dt * (pearl ? 1.1 : 2.6));
      speed[o] = speed[o]! * slow;
      speed[o + 1] = speed[o + 1]! * slow + (pearl ? -8 : 0.9) * dt;
      speed[o + 2] = speed[o + 2]! * slow;
      for (let k = 0; k < 3; k++) place[o + k] = place[o + k]! + speed[o + k]! * dt;
      const t = Math.max(0, life[o]! / life[o + 1]!);
      // It grows a little and then bursts.
      look[o] = life[o + 2]! * (pearl ? 0.62 : 1.5 - 0.7 * t);
      look[o + 1] = Math.min(1, t * 7) * 0.9;
    }
    this.look.needsUpdate = this.tint.needsUpdate = true;
    this.bubbles.geometry.attributes.aPlace!.needsUpdate = true;
    this.mark(kart, frame);
  }

  /** From under the rear wheels: a fan of water, and in a slide splinters or sparks. */
  private throwUp(dt: number, kart: Kart, frame: Matrix4, ground: Surface): void {
    const wet = kart.spray > 0;
    const loose = !kart.airborne && (kart.sliding !== 0 || kart.brake > 0.5) && kart.speed > 5 && (ground === 'timber' || ground === 'grate');
    this.fan = Math.min(12, wet || loose ? this.fan + (wet ? 130 * Math.min(1, kart.speed / 14) : 45) * dt : 0);
    const { v } = this;
    while (this.fan >= 1) {
      this.fan--;
      const side = this.random() < 0.5 ? 1 : -1;
      const set = wet ? WATER : ground === 'timber' ? SPLINTERS : SPARKS;
      v.set(side * (0.5 + 0.18 * this.random()), 0.05, -0.55 - 0.15 * this.random()).applyMatrix4(frame);
      const [ahead, out, up] = [kart.speed * (wet ? 0.35 : 0.5), side * (wet ? 1 + 2.6 * this.random() : 0.8 * this.random()), wet ? 1.2 + 2.4 * this.random() : 0.8 + 1.4 * this.random()];
      const [sin, cos] = [Math.sin(kart.course), Math.cos(kart.course)];
      this.blow(v.x, v.y, v.z, sin * ahead + cos * out, up, cos * ahead - sin * out, wet ? 0.018 + 0.035 * this.random() : 0.012 + 0.012 * this.random(), 0.35 + 0.35 * this.random(), set[Math.floor(this.random() * set.length)]!, 1);
    }
  }

  private mark(kart: Kart, frame: Matrix4): void {
    const ink = kart.airborne || kart.looping ? 0 : kart.sliding !== 0 ? 0.66 : kart.screech > 0.4 ? 0.5 * kart.screech : 0;
    this.last.forEach((last, w) => {
      if (ink === 0) {
        last.on = false;
        return;
      }
      const p = this.v.set(w === 0 ? 0.56 : -0.56, 0.009, -0.5).applyMatrix4(frame);
      const dx = p.x - last.x;
      const dz = p.z - last.z;
      const moved = Math.hypot(dx, dz);
      if (last.on && moved < PIECE) return;
      const half = 0.085;
      const nx = moved > 1e-3 ? (dz / moved) * half : half;
      const nz = moved > 1e-3 ? (-dx / moved) * half : 0;
      if (last.on && moved < 2) {
        const i = this.head * 4;
        this.head = (this.head + 1) % MARKS;
        this.markAt.setXYZ(i, last.x - last.nx, last.y, last.z - last.nz);
        this.markAt.setXYZ(i + 1, last.x + last.nx, last.y, last.z + last.nz);
        this.markAt.setXYZ(i + 2, p.x - nx, p.y, p.z - nz);
        this.markAt.setXYZ(i + 3, p.x + nx, p.y, p.z + nz);
        for (let c = 0; c < 4; c++) this.markInk.setXYZW(i + c, 0.008, 0.008, 0.009, c < 2 ? last.ink : ink);
        this.markAt.addUpdateRange(i * 3, 12);
        this.markInk.addUpdateRange(i * 4, 16);
        this.markAt.needsUpdate = this.markInk.needsUpdate = true;
      }
      Object.assign(last, { on: true, x: p.x, y: p.y, z: p.z, nx, nz, ink: last.on ? ink : 0 });
    });
  }

  clear(): void {
    this.life.fill(0);
    this.debt = 0;
    for (const last of this.last) last.on = false;
  }
}
