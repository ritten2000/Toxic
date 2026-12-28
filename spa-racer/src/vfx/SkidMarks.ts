import { BufferAttribute, BufferGeometry, DynamicDrawUsage, Mesh, MeshLambertMaterial } from 'three';
import { Surface } from '../physics/TrackSurface.ts';
import { WHEELS, type VehiclePhysics } from '../physics/VehiclePhysics.ts';

/** Pieces of track that stay behind, for the four wheels together. The oldest make way for new ones. */
const CAPACITY = 2600;
/** Length of one piece, metres. */
const PIECE = 0.42;
const LIFT = 0.012;

/** Rubber on the tarmac and furrows in grass and gravel, laid by the player's own wheels in one draw call. */
export class SkidMarks {
  readonly mesh: Mesh<BufferGeometry, MeshLambertMaterial>;
  private readonly position: BufferAttribute;
  private readonly colour: BufferAttribute;
  private readonly last = WHEELS.map(() => ({ on: false, x: 0, y: 0, z: 0, nx: 0, nz: 0, alpha: 0 }));
  private head = 0;
  private dirtyFrom = 0;
  private dirty = 0;

  constructor() {
    const g = new BufferGeometry();
    this.position = new BufferAttribute(new Float32Array(CAPACITY * 12), 3).setUsage(DynamicDrawUsage);
    this.colour = new BufferAttribute(new Float32Array(CAPACITY * 16), 4).setUsage(DynamicDrawUsage);
    const normal = new Float32Array(CAPACITY * 12);
    // -1 and 1 on the two edges of a mark.
    const across = new Float32Array(CAPACITY * 4);
    const index = new Uint16Array(CAPACITY * 6);
    for (let i = 0; i < CAPACITY; i++) {
      for (let v = 0; v < 4; v++) normal[i * 12 + v * 3 + 1] = 1;
      across.set([-1, 1, -1, 1], i * 4);
      index.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2], i * 6);
    }
    g.setAttribute('position', this.position);
    g.setAttribute('color', this.colour);
    g.setAttribute('normal', new BufferAttribute(normal, 3));
    g.setAttribute('aAcross', new BufferAttribute(across, 1));
    g.setIndex(new BufferAttribute(index, 1));
    const material = new MeshLambertMaterial({
      vertexColors: true, transparent: true, depthWrite: false, side: 2, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6,
    });
    material.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float aAcross;\nvarying vec3 vMark;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMark = vec3(aAcross, position.xz);');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', /* glsl */ `#include <common>
          varying vec3 vMark;
          float speck(vec2 p) { return fract(sin(dot(floor(p), vec2(12.99, 78.23))) * 43758.5); }`)
        .replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
          // Soft edges and a worn middle; up close the mark breaks up on the grain of the ground.
          float edge = abs(vMark.x);
          float near = 1.0 - smoothstep(0.004, 0.03, fwidth(vMark.y) + fwidth(vMark.z));
          diffuseColor.a *= (1.0 - smoothstep(0.55, 1.0, edge)) * (0.8 + 0.2 * smoothstep(0.1, 0.5, edge)) * mix(0.8, 0.45 + 0.7 * speck(vMark.yz * 45.0), near);`);
    };
    this.mesh = new Mesh(g, material);
    this.mesh.name = 'SkidMarks';
    this.mesh.frustumCulled = false;
    this.mesh.receiveShadow = true;
    this.mesh.renderOrder = 5;
  }

  /** Runs at the physics rate; a piece is laid only once a wheel has moved far enough. */
  lay(car: VehiclePhysics): void {
    const p = car.pose;
    const sin = Math.sin(p.yaw);
    const cos = Math.cos(p.yaw);
    for (let i = 0; i < WHEELS.length; i++) {
      const w = car.wheels[i]!;
      const last = this.last[i]!;
      const id = w.surface.id;
      const loose = id === Surface.Grass || id === Surface.Gravel;
      const slide = Math.max(0, Math.abs(w.slipAngle) - 0.105) * 7 + Math.max(0, Math.abs(w.slipRatio) - 0.03) * 5;
      const launch = !w.front && car.throttle > 0.7 ? 0.6 * (1 - Math.min(1, car.speed / 14)) : 0;
      const alpha = w.load < 50 || car.speed < 0.8 ? 0
        : loose ? 0.45 + 0.35 * Math.min(1, slide) : Math.min(0.72, slide + launch) * (1 - 0.75 * Math.min(1, w.surface.wet * 2));
      if (alpha < 0.05) {
        last.on = false;
        continue;
      }
      const ox = sin * w.x - cos * w.y;
      const oz = cos * w.x + sin * w.y;
      const x = p.x + ox;
      const y = p.y + p.gradX * ox + p.gradZ * oz + LIFT;
      const z = p.z + oz;
      const dx = x - last.x;
      const dz = z - last.z;
      const moved = Math.hypot(dx, dz);
      if (last.on && moved < PIECE) continue;
      // Across the way the tyre moves; a tyre that slides sideways leaves a wider mark.
      const half = 0.15 * (1 + 0.5 * Math.min(1, Math.abs(w.slipAngle)));
      const nx = moved > 1e-3 ? (dz / moved) * half : cos * half;
      const nz = moved > 1e-3 ? (-dx / moved) * half : -sin * half;
      if (last.on && moved < 6) this.piece(last, x, y, z, nx, nz, alpha, id);
      last.on = true;
      last.x = x;
      last.y = y;
      last.z = z;
      last.nx = nx;
      last.nz = nz;
      last.alpha = alpha;
    }
  }

  private piece(a: { x: number; y: number; z: number; nx: number; nz: number; alpha: number }, x: number, y: number, z: number, nx: number, nz: number, alpha: number, id: number): void {
    const i = this.head * 4;
    this.position.setXYZ(i, a.x - a.nx, a.y, a.z - a.nz);
    this.position.setXYZ(i + 1, a.x + a.nx, a.y, a.z + a.nz);
    this.position.setXYZ(i + 2, x - nx, y, z - nz);
    this.position.setXYZ(i + 3, x + nx, y, z + nz);
    const r = id === Surface.Grass ? 0.075 : id === Surface.Gravel ? 0.2 : 0.012;
    const g = id === Surface.Grass ? 0.052 : id === Surface.Gravel ? 0.155 : 0.012;
    const b = id === Surface.Grass ? 0.03 : id === Surface.Gravel ? 0.1 : 0.013;
    for (let v = 0; v < 4; v++) this.colour.setXYZW(i + v, r, g, b, v < 2 ? a.alpha : alpha);
    if (this.dirty === 0) this.dirtyFrom = this.head;
    this.dirty = Math.min(CAPACITY, this.dirty + 1);
    this.head = (this.head + 1) % CAPACITY;
  }

  /** The next marks start afresh, for instance after the car has been put somewhere else. */
  lift(): void {
    for (const last of this.last) last.on = false;
  }

  /** Uploads the new pieces only; the renderer clears the ranges once it has sent them. */
  flush(): void {
    if (this.dirty === 0) return;
    const first = Math.min(this.dirty, CAPACITY - this.dirtyFrom);
    for (const attribute of [this.position, this.colour]) {
      const size = attribute.itemSize * 4;
      attribute.addUpdateRange(this.dirtyFrom * size, first * size);
      if (this.dirty > first) attribute.addUpdateRange(0, (this.dirty - first) * size);
      attribute.needsUpdate = true;
    }
    this.dirty = 0;
  }
}
