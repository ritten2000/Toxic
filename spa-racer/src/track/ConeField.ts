import {
  BoxGeometry, BufferAttribute, Color, DynamicDrawUsage, Euler, InstancedMesh, LatheGeometry, Matrix4, MeshStandardMaterial, Quaternion,
  Vector2, Vector3, type BufferGeometry,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mulberry } from '../core/AssetManager.ts';
import type { TrackSurface } from '../physics/TrackSurface.ts';
import { CORNERS, SpaSpline } from './SpaSpline.ts';

interface Cone {
  readonly home: Vector3;
  readonly yaw: number;
  readonly scale: number;
  readonly position: Vector3;
  readonly velocity: Vector3;
  readonly spin: Vector3;
  readonly tilt: Euler;
  moving: boolean;
  displaced: boolean;
}

const GRAVITY = 9.81;
const REACH = 1.35;

/** Traffic cones on the paved escape roads. Purely visual: they fly off when hit and return once the car is far away. */
export class ConeField {
  readonly mesh: InstancedMesh;
  private readonly cones: Cone[] = [];
  private readonly matrix = new Matrix4();
  private readonly rotation = new Quaternion();
  private readonly size = new Vector3();
  private readonly random = mulberry(909);

  constructor(spline: SpaSpline, surface: TrackSurface) {
    const f = SpaSpline.createFrame();
    for (const corner of CORNERS) {
      const at = Math.floor(spline.wrap(corner.s + 20) / spline.spacing) % spline.count;
      const side = surface.runoffR[at]! > surface.runoffL[at]! ? 1 : -1;
      const width = side > 0 ? surface.runoffR : surface.runoffL;
      if (width[at]! < 3.5) continue;
      for (let k = 0; k < 9; k++) {
        const s = corner.s + k * 6;
        spline.sample(s, f);
        const paved = width[Math.floor(spline.wrap(s) / spline.spacing) % spline.count]!;
        if (paved < 3) continue;
        const lat = side * (f.halfWidth + paved * 0.82 + (this.random() - 0.5) * 0.3);
        const home = new Vector3(f.x - f.tz * lat, spline.heightAt(f, lat), f.z + f.tx * lat);
        this.cones.push({
          home, yaw: this.random() * 6.28, scale: 0.92 + this.random() * 0.18,
          position: home.clone(), velocity: new Vector3(), spin: new Vector3(), tilt: new Euler(), moving: false, displaced: false,
        });
      }
    }
    this.mesh = new InstancedMesh(ConeField.geometry(), new MeshStandardMaterial({ roughness: 0.7, vertexColors: true }), this.cones.length);
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.mesh.name = 'Cones';
    // Cones lie all around the lap and may fly, so one bounding sphere would never be culled anyway.
    this.mesh.frustumCulled = false;
    const tint = new Color();
    this.cones.forEach((c, i) => {
      this.mesh.setColorAt(i, tint.setScalar(0.78 + this.random() * 0.3));
      this.write(c, i);
    });
  }

  private static geometry(): BufferGeometry {
    const paint = (g: BufferGeometry, hex: number): BufferGeometry => {
      const c = new Color(hex);
      const n = g.attributes.position!.count;
      const data = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) data.set([c.r, c.g, c.b], i * 3);
      g.setAttribute('color', new BufferAttribute(data, 3));
      return g;
    };
    const ring = (r0: number, y0: number, r1: number, y1: number, hex: number): BufferGeometry =>
      paint(new LatheGeometry([new Vector2(r0, y0), new Vector2(r1, y1)], 10), hex);
    return mergeGeometries([
      paint(new BoxGeometry(0.42, 0.04, 0.42).translate(0, 0.02, 0), 0x1b1b1d),
      ring(0.16, 0.04, 0.115, 0.28, 0xf0500e),
      ring(0.115, 0.28, 0.08, 0.47, 0xeeeeea),
      ring(0.08, 0.47, 0.035, 0.72, 0xf0500e),
    ]);
  }

  private write(c: Cone, i: number): void {
    this.rotation.setFromEuler(c.tilt);
    this.matrix.compose(c.position, this.rotation, this.size.setScalar(c.scale));
    this.mesh.setMatrixAt(i, this.matrix);
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  /** Car position and world velocity on the ground plane. */
  update(dt: number, x: number, z: number, vx: number, vz: number, yaw: number): void {
    if (dt <= 0) return;
    const sin = Math.sin(yaw);
    const cos = Math.cos(yaw);
    this.cones.forEach((c, i) => {
      const dx = c.position.x - x;
      const dz = c.position.z - z;
      if (c.displaced && dx * dx + dz * dz > 260 * 260) {
        c.position.copy(c.home);
        c.velocity.set(0, 0, 0);
        c.tilt.set(0, c.yaw, 0);
        c.moving = c.displaced = false;
        this.write(c, i);
        return;
      }
      // Nearest point on the car's centre line, so nose and rear wheels both hit.
      const along = Math.max(-2.3, Math.min(2.6, dx * sin + dz * cos));
      const ox = dx - sin * along;
      const oz = dz - cos * along;
      const d = Math.hypot(ox, oz);
      const speed = Math.hypot(vx, vz);
      if (d < REACH && speed > 1.5 && c.position.y - c.home.y < 0.8 && c.velocity.lengthSq() < speed * speed * 0.25) {
        const push = (2 + speed * 0.12) / Math.max(d, 0.2);
        c.velocity.set(vx * 0.75 + ox * push, 1.6 + Math.min(7, speed * 0.09), vz * 0.75 + oz * push);
        c.spin.set((this.random() - 0.5) * 22, (this.random() - 0.5) * 14, (this.random() - 0.5) * 22);
        c.moving = c.displaced = true;
      }
      if (!c.moving) return;
      c.velocity.y -= GRAVITY * dt;
      c.position.addScaledVector(c.velocity, dt);
      c.tilt.x += c.spin.x * dt;
      c.tilt.y += c.spin.y * dt;
      c.tilt.z += c.spin.z * dt;
      const ground = c.home.y + 0.14;
      if (c.position.y < ground) {
        c.position.y = ground;
        c.velocity.set(c.velocity.x * 0.6, Math.abs(c.velocity.y) * 0.35, c.velocity.z * 0.6);
        c.spin.multiplyScalar(0.55);
        if (c.velocity.lengthSq() < 0.6) {
          c.tilt.set(Math.PI * 0.47, c.tilt.y, 0);
          c.moving = false;
        }
      }
      this.write(c, i);
    });
  }
}
