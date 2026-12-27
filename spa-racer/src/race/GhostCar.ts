import {
  BufferAttribute, BufferGeometry, Color, Group, MathUtils, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, Vector3, type Object3D,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { LIVERIES, type LiveryId } from '../cars/Liveries.ts';
import { SpaSpline } from '../track/SpaSpline.ts';
import type { GhostPose } from './Ghost.ts';

const OPACITY = 0.55;
/** Far away the car is only a few pixels, so it turns more solid to stay readable. */
const FAR_OPACITY = 0.95;

/** Translucent copy of the car in two draw calls: a depth pass, then the visible shell. */
export class GhostCar {
  readonly root = new Group();
  private readonly spline: SpaSpline;
  private readonly material = new MeshStandardMaterial({ roughness: 0.35, metalness: 0.2, transparent: true, opacity: OPACITY, depthWrite: false });
  private readonly frame = SpaSpline.createFrame();
  private readonly forward = new Vector3();
  private readonly left = new Vector3();
  private readonly normal = new Vector3();
  private readonly basis = new Matrix4();

  /** `car` must stand at the origin in its rest pose. */
  constructor(spline: SpaSpline, car: Object3D) {
    this.spline = spline;
    const geometry = GhostCar.shell(car);
    const depth = new Mesh(geometry, new MeshBasicMaterial({ colorWrite: false }));
    const shell = new Mesh(geometry, this.material);
    // Right after everything opaque, so the road shows through and the car's own inside does not.
    depth.renderOrder = 1;
    shell.renderOrder = 2;
    (depth.material as MeshBasicMaterial).transparent = true;
    this.root.add(depth, shell);
    this.root.name = 'Ghost';
    this.root.visible = false;
  }

  /** One geometry from all solid car parts; hidden detail inside the wheels is left out. */
  private static shell(car: Object3D): BufferGeometry {
    car.updateMatrixWorld(true);
    const parts: BufferGeometry[] = [];
    const v = new Vector3();
    car.traverse((o) => {
      if (!(o instanceof Mesh)) return;
      const mesh = o as Mesh<BufferGeometry>;
      for (let p: Object3D | null = mesh; p; p = p.parent) if (p.name.startsWith('BrakeDisc_') || p.name === 'SteeringWheel') return;
      const source = mesh.geometry;
      const position = source.attributes.position!;
      const normal = source.attributes.normal!;
      const p = new Float32Array(position.count * 3);
      const n = new Float32Array(position.count * 3);
      for (let i = 0; i < position.count; i++) {
        v.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld).toArray(p, i * 3);
        v.fromBufferAttribute(normal, i).transformDirection(mesh.matrixWorld).toArray(n, i * 3);
      }
      const g = new BufferGeometry();
      g.setAttribute('position', new BufferAttribute(p, 3));
      g.setAttribute('normal', new BufferAttribute(n, 3));
      const index = source.index;
      g.setIndex(Array.from({ length: index ? index.count : position.count }, (_, i) => (index ? index.getX(i) : i)));
      parts.push(g);
    });
    return mergeGeometries(parts);
  }

  setLivery(id: LiveryId): void {
    const tint = new Color(LIVERIES[id].coats.accent.color).lerp(new Color(0xffffff), 0.25);
    this.material.color.copy(tint);
    this.material.emissive.copy(tint).multiplyScalar(0.45);
  }

  place(pose: GhostPose, eye: Vector3): void {
    const f = this.spline.sample(pose.s, this.frame);
    const position = this.root.position.set(f.x - f.tz * pose.lat, this.spline.heightAt(f, pose.lat), f.z + f.tx * pose.lat);
    // Road gradient: slope along the track, bank across it.
    this.normal.set(-(f.slope * f.tx - f.bank * f.tz), 1, -(f.slope * f.tz + f.bank * f.tx)).normalize();
    const yaw = f.heading + pose.yaw;
    this.forward.set(Math.sin(yaw), 0, Math.cos(yaw));
    this.left.crossVectors(this.normal, this.forward).normalize();
    this.forward.crossVectors(this.left, this.normal);
    this.root.quaternion.setFromRotationMatrix(this.basis.makeBasis(this.left, this.normal, this.forward));
    // Nearly vanishes when it would block the view.
    const d = position.distanceTo(eye);
    this.material.opacity = MathUtils.lerp(0.08, OPACITY, MathUtils.smoothstep(d, 4, 13)) + (FAR_OPACITY - OPACITY) * MathUtils.smoothstep(d, 20, 60);
  }
}
