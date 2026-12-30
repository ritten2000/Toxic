import { Box3, Float32BufferAttribute, MathUtils, Mesh, Vector3, type BufferGeometry, type Matrix4, type Object3D } from 'three';
import type { WingDamage } from './WingDamage.ts';

/** Every series drives a car of its own: small and plain first, then stronger, then the real thing. */
export type StyleId = 'rookie' | 'challenger' | 'master';

/** What the car is made of for a style: all pieces that hang together, with the size they have on the full car. */
interface Piece {
  readonly node: string;
  readonly detail: boolean;
  readonly min: Vector3;
  readonly max: Vector3;
  readonly mid: Vector3;
  readonly points: readonly number[];
}

/** Every mesh of the car at rest, in car space. */
export interface Rest {
  readonly points: Float32Array;
  readonly normals: Float32Array;
  /** Place of the axle for a part of a wheel. */
  readonly hub: Vector3 | null;
}

interface Part extends Rest {
  readonly mesh: Mesh;
  readonly node: string;
  readonly from: { readonly points: Float32Array; readonly normals: Float32Array };
  readonly toCar: Matrix4;
  readonly pieces: readonly Piece[];
  readonly wing: boolean;
}

interface Style {
  /** Part of the width that is left of the front and the rear tyres. */
  readonly tyres: readonly [front: number, rear: number];
  /** Pieces that this car does not have. */
  drops(piece: Piece): boolean;
  /** Moves a point of the full car to where it belongs on this one. */
  move(p: Vector3, piece: Piece): void;
}

const { smoothstep, lerp } = MathUtils;
const FLAP = 'RearWing_DRS_Flap';
const isFin = (p: Piece): boolean => p.node === 'EngineCover' && p.max.x - p.min.x < 0.03 && p.mid.z < -1;
/** Endplate of a wing: thin and standing outside. */
const isPlate = (p: Piece, at: number): boolean => p.max.x - p.min.x < 0.05 && Math.abs(p.mid.x) > at;

/** How far a point belongs to the sidepods and the edge of the floor, 0..1. */
const podded = (p: Vector3): number => smoothstep(Math.abs(p.x), 0.27, 0.42) * smoothstep(p.y, 0.68, 0.6);

const STYLES: Readonly<Record<Exclude<StyleId, 'master'>, Style>> = {
  rookie: {
    tyres: [0.7, 0.66],
    drops: (p) => {
      if (isFin(p)) return true;
      if (p.node === 'FrontWing') return p.detail ? !(Math.abs(p.mid.x) < 0.85 && p.mid.y < 0.1) : !isPlate(p, 0.9) && p.mid.y > 0.18;
      if (p.node === 'RearWing') return p.detail ? Math.abs(p.mid.x) > 0.4 : p.max.y < 0.55;
      // No vanes ahead of the floor, winglets, raised edges or fences in the diffuser.
      if (p.detail) return Math.abs(p.mid.x) > 0.34 && p.mid.y < 0.2 && p.mid.z > -0.75;
      return (p.node === 'Floor' && isPlate(p, 0.7)) || (p.node === 'Diffuser' && isPlate(p, 0.05) && p.max.x - p.min.x < 0.03 && Math.abs(p.mid.x) < 0.4);
    },
    move: (p, piece) => {
      if (piece.node === 'FrontWing') {
        if (isPlate(piece, 0.9)) {
          p.y = 0.06 + (p.y - 0.06) * 0.56;
          p.z = 2.62 - (2.62 - p.z) * 0.74;
        }
        p.x *= 0.92;
        return;
      }
      if (piece.node === 'RearWing' || piece.node === FLAP) {
        // One low wing on two posts, between small square plates.
        if (isPlate(piece, 0.4)) {
          p.y = lerp(0.53, 0.84, MathUtils.clamp((p.y - 0.26) / 0.755, 0, 1));
          p.z = lerp(-1.86, -2.36, MathUtils.clamp((-1.83 - p.z) / 0.6, 0, 1));
        } else if (piece.node === 'RearWing' && piece.min.y < 0.5) p.y = 0.44 + (p.y - 0.44) * 0.56;
        else p.y -= 0.165;
        p.x *= 0.9;
        return;
      }
      if (piece.node === 'Diffuser') {
        p.y = 0.055 + (p.y - 0.055) * 0.62;
        p.x *= 0.9;
        return;
      }
      if (piece.node === 'Halo' || piece.node === 'Mirrors' || piece.node === 'RainLight') return;
      // Short, slim sidepods that start further back.
      const pod = podded(p);
      p.z -= 0.24 * pod * smoothstep(p.z, -1.0, 0.45);
      p.y -= 0.17 * pod * Math.max(0, p.y - 0.06);
      p.x -= Math.sign(p.x) * 0.1 * pod * smoothstep(Math.abs(p.x), 0.3, 0.72);
      // Low, narrow engine cover.
      if (p.z < -0.2 && p.y > 0.6) {
        const high = smoothstep(p.y, 0.62, 0.95);
        p.y -= 0.075 * high * smoothstep(-p.z, 0.2, 0.55);
        p.x *= 1 - 0.18 * high;
      }
      // A broad, blunt nose.
      p.x *= 1 + 0.42 * smoothstep(p.z, 1.7, 2.7);
    },
  },
  challenger: {
    tyres: [0.86, 0.84],
    drops: (p) => {
      if (isFin(p)) return true;
      if (p.node === 'FrontWing' && !p.detail) return !isPlate(p, 0.9) && p.mid.y > 0.255;
      if (p.node === 'FrontWing') return Math.abs(p.mid.x) < 0.3;
      return p.detail && Math.abs(p.mid.x) > 0.7 && p.mid.y < 0.12 && p.mid.z > -0.5;
    },
    move: (p, piece) => {
      if (piece.node === 'FrontWing') {
        if (isPlate(piece, 0.9)) p.y = 0.06 + (p.y - 0.06) * 0.8;
        p.x *= 0.97;
        return;
      }
      if (piece.node === 'RearWing' || piece.node === FLAP) {
        // A straight plate from the floor of the wing up, instead of the waist of the full car.
        if (isPlate(piece, 0.4)) {
          p.y = lerp(0.36, 0.945, MathUtils.clamp((p.y - 0.26) / 0.755, 0, 1));
          p.z -= 0.12 * smoothstep(p.y, 0.72, 0.4) * smoothstep(p.z, -2.42, -2.0);
        } else if (piece.max.y > 0.55 && piece.min.y > 0.5) p.y -= 0.075;
        p.x *= 1.02;
        return;
      }
      if (piece.node === 'Halo' || piece.node === 'Mirrors' || piece.node === 'RainLight' || piece.node === 'Diffuser') return;
      // Full, square sidepods that keep their height to the back.
      const pod = podded(p);
      p.y += 0.2 * pod * Math.max(0, p.y - 0.16) * smoothstep(-p.z, -0.3, 0.7);
      p.z -= 0.09 * pod * smoothstep(p.z, -0.6, 0.5);
      if (p.z < -0.5 && p.y > 0.55) p.y -= 0.05 * smoothstep(-p.z, 0.5, 1.2);
      p.x *= 1 + 0.2 * smoothstep(p.z, 1.9, 2.7);
    },
  },
};

/** Rebuilds the bodywork of the one car model for the series that is driven. Materials, livery and moving parts stay the same. */
export class CarStyle {
  private readonly parts: Part[] = [];
  private readonly wings: WingDamage;
  private readonly flap: Object3D;
  private readonly hinge: Vector3;
  private now: StyleId = 'master';

  /** The car must stand at the origin in its rest pose, dressed and complete. */
  constructor(root: Object3D, wings: WingDamage) {
    this.wings = wings;
    this.flap = root.getObjectByName(FLAP)!;
    this.hinge = this.flap.position.clone();
    root.updateMatrixWorld(true);
    root.traverse((o) => {
      if (!(o instanceof Mesh)) return;
      const mesh = o as Mesh<BufferGeometry>;
      const { position, normal } = mesh.geometry.attributes;
      if (!position || !normal) return;
      let node = '';
      let hub: Vector3 | null = null;
      for (let p: Object3D | null = mesh; p; p = p.parent) {
        if (!node && /^(Chassis|Cockpit|EngineCover|Sidepods|Halo|Mirrors|Floor|Diffuser|FrontWing|RearWing|RearWing_DRS_Flap|Driver|SteeringWheel|RainLight|Body|(Wheel|BrakeDisc|Suspension)_[FR][LR])$/.test(p.name)) node = p.name;
        if (p.name.startsWith('Wheel_') || p.name.startsWith('BrakeDisc_')) hub = p.getWorldPosition(new Vector3());
      }
      const v = new Vector3();
      const points = new Float32Array(position.count * 3);
      const normals = new Float32Array(position.count * 3);
      for (let i = 0; i < position.count; i++) {
        v.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld).toArray(points, i * 3);
        v.fromBufferAttribute(normal, i).transformDirection(mesh.matrixWorld).toArray(normals, i * 3);
      }
      const part: Part = {
        mesh, node, hub, points, normals, from: { points: points.slice(), normals: normals.slice() }, toCar: mesh.matrixWorld.clone(),
        pieces: pieces(mesh, node, points), wing: node === 'FrontWing' || node === 'RearWing' || node === FLAP,
      };
      mesh.userData.rest = part satisfies Rest;
      this.parts.push(part);
    });
  }

  get id(): StyleId {
    return this.now;
  }

  /** Returns true when the car changed. */
  set(id: StyleId): boolean {
    if (id === this.now) return false;
    this.now = id;
    const style = id === 'master' ? null : STYLES[id];
    for (const part of this.parts) {
      const { node, from, points, normals, hub } = part;
      if (/^(Driver|SteeringWheel|Suspension_.*|)$/.test(node)) continue;
      points.set(from.points);
      normals.set(from.normals);
      if (style && hub) {
        // The inside of the tyre stays where the wishbones end.
        const front = hub.z > 0;
        const left = style.tyres[front ? 0 : 1];
        const lost = (1 - left) * (front ? 0.15 : 0.1925) * Math.sign(hub.x);
        for (let i = 0; i < points.length; i += 3) points[i] = hub.x + (points[i]! - hub.x) * left - lost;
      } else if (style) for (const piece of part.pieces) CarStyle.reshape(part, piece, style);
      if (!part.wing) this.write(part);
    }
    // The flap turns about its own hinge, so that moves along with it.
    const hinge = this.hinge.clone();
    if (style) style.move(hinge, { node: FLAP, detail: false, min: hinge, max: hinge, mid: hinge, points: [] });
    this.flap.position.copy(hinge);
    this.wings.rest((mesh) => mesh.userData.rest as Rest, new Vector3().subVectors(hinge, this.hinge), this.flap);
    return true;
  }

  private static reshape({ from, points, normals }: Part, piece: Piece, style: Style): void {
    if (style.drops(piece)) {
      // Folded into one point, no triangle of it is drawn.
      for (const i of piece.points) piece.mid.toArray(points, i * 3);
      return;
    }
    const p = new Vector3();
    const along = [new Vector3(), new Vector3(), new Vector3()] as const;
    const n = new Vector3();
    const e = 0.002;
    for (const i of piece.points) {
      p.fromArray(from.points, i * 3);
      style.move(p, piece);
      p.toArray(points, i * 3);
      along.forEach((axis, k) => {
        axis.fromArray(from.points, i * 3).setComponent(k, from.points[i * 3 + k]! + e);
        style.move(axis, piece);
        axis.sub(p).divideScalar(e);
      });
      // A normal turns with the inverse transpose, which the cross products of the axes give.
      const [x, y, z] = along;
      const [a, b, c] = [from.normals[i * 3]!, from.normals[i * 3 + 1]!, from.normals[i * 3 + 2]!];
      n.set(0, 0, 0).addScaledVector(p.crossVectors(y, z), a).addScaledVector(p.crossVectors(z, x), b).addScaledVector(p.crossVectors(x, y), c);
      if (n.lengthSq() > 1e-8) n.normalize().toArray(normals, i * 3);
    }
  }

  private write({ mesh, points, normals, toCar }: Part): void {
    const back = toCar.clone().invert();
    const v = new Vector3();
    const { geometry } = mesh;
    const count = points.length / 3;
    const position = new Float32Array(points.length);
    const normal = new Float32Array(points.length);
    for (let i = 0; i < count; i++) {
      v.fromArray(points, i * 3).applyMatrix4(back).toArray(position, i * 3);
      v.fromArray(normals, i * 3).transformDirection(back).toArray(normal, i * 3);
    }
    // The exported points are stored in whole steps, so they get arrays of their own once.
    for (const [name, data] of [['position', position], ['normal', normal]] as const) {
      const old = geometry.attributes[name];
      if (old instanceof Float32BufferAttribute && !old.normalized) {
        old.copyArray(data);
        old.needsUpdate = true;
      } else geometry.setAttribute(name, new Float32BufferAttribute(data, 3));
    }
    geometry.computeBoundingSphere();
    if (geometry.boundingBox) geometry.computeBoundingBox();
  }
}

/** Splits a mesh into what hangs together, with points at the same place taken as one. */
function pieces(mesh: Mesh<BufferGeometry>, node: string, points: Float32Array): Piece[] {
  const count = points.length / 3;
  const parent = Int32Array.from({ length: count }, (_, i) => i);
  const find = (i: number): number => {
    while (parent[i] !== i) i = parent[i] = parent[parent[i]!]!;
    return i;
  };
  const spots = new Map<string, number>();
  for (let i = 0; i < count; i++) {
    const key = `${Math.round(points[i * 3]! * 5000)}|${Math.round(points[i * 3 + 1]! * 5000)}|${Math.round(points[i * 3 + 2]! * 5000)}`;
    const other = spots.get(key);
    if (other === undefined) spots.set(key, i);
    else parent[i] = find(other);
  }
  const { index } = mesh.geometry;
  const corners = index ? index.count : count;
  const at = (i: number): number => find(index ? index.getX(i) : i);
  for (let i = 0; i < corners; i += 3) {
    const a = at(i);
    parent[at(i + 1)] = a;
    parent[at(i + 2)] = at(i);
  }
  const groups = new Map<number, number[]>();
  for (let i = 0; i < count; i++) {
    const root = find(i);
    const list = groups.get(root);
    if (list) list.push(i);
    else groups.set(root, [i]);
  }
  const v = new Vector3();
  return [...groups.values()].map((list) => {
    const box = new Box3();
    for (const i of list) box.expandByPoint(v.fromArray(points, i * 3));
    return { node, detail: mesh.userData.detail === true, min: box.min, max: box.max, mid: box.getCenter(new Vector3()), points: list };
  });
}
