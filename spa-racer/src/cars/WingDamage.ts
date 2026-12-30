import { Float32BufferAttribute, MathUtils, Vector3, type Matrix4, type BufferAttribute, type BufferGeometry, type Mesh, type Object3D } from 'three';
import type { Rest } from './CarStyle.ts';

/** The damage is drawn in this many steps, so the wings are only reshaped after a hit. */
const STEPS = 12;
/** From here the right front endplate is gone; in car space the plates and the tips of the wings stand outside this many metres. */
const PLATE = { lost: 0.34, at: 0.94, full: 0.962 } as const;

interface Part {
  readonly mesh: Mesh;
  readonly geometry: BufferGeometry;
  /** Points of the undamaged part in car space, and the way back to the space of the mesh. */
  readonly points: readonly Vector3[];
  readonly back: Matrix4;
  /** How far the node of the mesh stands from where it stood for `back`. */
  readonly shift: Vector3;
  readonly index: readonly number[];
  readonly front: boolean;
}

/** Bends the wings and breaks a piece off as the bodywork gets worse. Works on copies of the geometry, for the player's car alone. */
export class WingDamage {
  private readonly parts: Part[] = [];
  private step = 0;
  /** Width of the front wing, compared with that of the full car. */
  private span = 1;
  private readonly v = new Vector3();

  /** The car must stand at the origin. */
  constructor(front: Object3D, rear: readonly Object3D[]) {
    for (const node of [front, ...rear]) {
      node.traverse((child) => {
        const mesh = child as Mesh;
        if (!mesh.isMesh) return;
        const geometry = (mesh.geometry = mesh.geometry.clone());
        const position = geometry.attributes.position as BufferAttribute;
        const points = Array.from({ length: position.count }, (_, i) => new Vector3().fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld));
        const index = geometry.index ? Array.from(geometry.index.array) : points.map((_, i) => i);
        // The exported points may be stored in whole steps, too coarse for a bent wing.
        geometry.setAttribute('position', new Float32BufferAttribute(points.length * 3, 3));
        const part = { mesh, geometry, points, back: mesh.matrixWorld.clone().invert(), shift: new Vector3(), index, front: node === front };
        this.parts.push(part);
        this.shape(part, 0);
      });
    }
  }

  /** 0 as new, 1 when the bodywork is at its end. */
  set(amount: number): void {
    const step = Math.round(MathUtils.clamp(amount, 0, 1) * STEPS);
    if (step === this.step) return;
    this.step = step;
    for (const part of this.parts) this.shape(part, step / STEPS);
  }

  /** Takes the wings of another car: their points and normals in car space, and how far the hinge of the flap moved. */
  rest(of: (mesh: Mesh) => Rest, moved: Vector3, flap: Object3D): void {
    let wide = 0;
    for (const { mesh, front } of this.parts) if (front) of(mesh).points.forEach((x, i) => (wide = i % 3 === 0 ? Math.max(wide, x) : wide));
    this.span = wide / PLATE.full;
    for (const part of this.parts) {
      const { mesh, geometry, points } = part;
      const next = of(mesh);
      points.forEach((p, i) => p.fromArray(next.points, i * 3));
      let hangs = false;
      for (let p: Object3D | null = mesh; p; p = p.parent) hangs ||= p === flap;
      if (hangs) part.shift.copy(moved);
      const normal = new Float32Array(next.normals.length);
      for (let i = 0; i < normal.length; i += 3) this.v.fromArray(next.normals, i).transformDirection(part.back).toArray(normal, i);
      geometry.setAttribute('normal', new Float32BufferAttribute(normal, 3));
      this.shape(part, this.step / STEPS);
    }
  }

  private shape({ geometry, points, back, shift, index, front }: Part, amount: number): void {
    const { v } = this;
    const plate = PLATE.at * this.span;
    const position = geometry.attributes.position as BufferAttribute;
    const lost = front && amount >= PLATE.lost;
    points.forEach((p, i) => {
      v.copy(p);
      if (front) {
        // The right tip took the hit: pushed back, down and out of line. The left one follows much later.
        const side = p.x < 0 ? amount : Math.max(0, amount - 0.5) * 0.9;
        const tip = MathUtils.smoothstep(Math.abs(p.x), 0.35, 0.95) * side;
        v.z -= 0.2 * tip;
        v.y += tip * (0.3 * (p.z - 2.45) - 0.03);
        // Where the plate broke off, the elements end at different places.
        if (lost && -p.x > plate - 0.03) v.x = -this.span * (0.74 + 0.13 * Math.abs(Math.sin(p.z * 23 + p.y * 41)));
      } else {
        const high = MathUtils.smoothstep(p.y, 0.55, 1) * Math.max(0, amount - 0.25);
        const right = MathUtils.clamp(0.5 - p.x, 0, 1);
        v.y -= 0.12 * high * right;
        v.z -= 0.08 * high * right;
        v.x -= 0.05 * high;
      }
      v.sub(shift).applyMatrix4(back);
      position.setXYZ(i, v.x, v.y, v.z);
    });
    position.needsUpdate = true;
    const kept: number[] = [];
    for (let i = 0; i < index.length; i += 3) {
      const corners = index.slice(i, i + 3);
      if (!lost || !corners.every((n) => -points[n]!.x > plate)) kept.push(...corners);
    }
    geometry.setIndex(kept);
    geometry.computeBoundingSphere();
  }
}
