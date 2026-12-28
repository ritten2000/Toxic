import { DynamicDrawUsage, Float32BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, ShaderMaterial, type Matrix4 } from 'three';
import { WHEEL_LAYOUT } from '../cars/CarBuilder.ts';

/** Half the size of the dark patch, metres, with room for the soft edge and the reflection. */
const HALF = [2.6, 4.6] as const;

/**
 * Darkness between a car and the ground, which ties it to the road: no sky reaches the tarmac under the floor and right
 * around the tyres. In the wet it also stretches towards the viewer, where the road mirrors the dark car instead of the
 * sky. All cars in one draw call, on every surface.
 */
export class ContactShadow {
  readonly mesh: Mesh<InstancedBufferGeometry, ShaderMaterial>;
  private readonly rows: readonly InstancedBufferAttribute[];
  private readonly capacity: number;
  private count = 0;

  constructor(capacity: number) {
    this.capacity = capacity;
    const g = new InstancedBufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute([-1, 0, -1, 1, 0, -1, -1, 0, 1, 1, 0, 1], 3));
    g.setIndex([0, 2, 1, 1, 2, 3]);
    this.rows = ['iLeft', 'iUp', 'iAhead', 'iAt'].map((name) => {
      const a = new InstancedBufferAttribute(new Float32Array(capacity * 3), 3).setUsage(DynamicDrawUsage);
      g.setAttribute(name, a);
      return a;
    });
    g.instanceCount = 0;
    this.mesh = new Mesh(g, new ShaderMaterial({
      uniforms: { uWet: { value: 0 } },
      transparent: true, depthWrite: false, side: 2, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8,
      vertexShader: /* glsl */ `
        attribute vec3 iLeft, iUp, iAhead, iAt;
        varying vec2 vAt;
        varying vec2 vToEye;
        void main() {
          vAt = position.xz * vec2(${HALF[0].toFixed(2)}, ${HALF[1].toFixed(2)});
          vec3 world = iAt + iLeft * vAt.x + iAhead * vAt.y + iUp * 0.018;
          vec3 eye = cameraPosition - iAt;
          vec2 flat2 = vec2(dot(eye, iLeft), dot(eye, iAhead));
          // How far the mirror image of the car reaches: half its height, seen at this angle.
          vToEye = flat2 / max(length(flat2), 0.01) * min(1.5, 0.45 * length(flat2) / max(dot(eye, iUp), 0.4));
          gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform float uWet;
        varying vec2 vAt;
        varying vec2 vToEye;
        float outside(vec2 p, vec2 halfSize) { return length(max(abs(p) - halfSize, 0.0)); }
        float body(vec2 p) {
          float floorPan = exp(-outside(p - vec2(0.0, -0.4), vec2(0.62, 1.35)) * 4.2);
          float nose = exp(-outside(p - vec2(0.0, 1.8), vec2(0.12, 0.9)) * 5.0);
          float wings = exp(-min(outside(p - vec2(0.0, 2.45), vec2(0.8, 0.16)), outside(p - vec2(0.0, -2.05), vec2(0.4, 0.2))) * 5.5);
          return max(floorPan * 0.8, max(nose * 0.55, wings * 0.6));
        }
        float tyres(vec2 p, float hard) {
          vec2 q = vec2(abs(p.x), p.y);
          float front = outside(q - vec2(${WHEEL_LAYOUT[0].x.toFixed(3)}, ${WHEEL_LAYOUT[0].z.toFixed(3)}), vec2(0.13, 0.06));
          float rear = outside(q - vec2(${WHEEL_LAYOUT[2].x.toFixed(3)}, ${WHEEL_LAYOUT[2].z.toFixed(3)}), vec2(0.17, 0.06));
          return exp(-min(front, rear) * hard);
        }
        void main() {
          float a = max(body(vAt), 0.92 * tyres(vAt, 7.0));
          if (uWet > 0.01) {
            float mirror = 0.0;
            for (int i = 1; i <= 3; i++) {
              vec2 p = vAt - vToEye * (float(i) / 3.0);
              mirror = max(mirror, max(body(p) * 0.8, 0.95 * tyres(p, 5.0)) * (1.15 - 0.2 * float(i)));
            }
            a = max(a, mirror * uWet * 0.8);
          }
          vec2 rim = 1.0 - smoothstep(vec2(0.8), vec2(1.0), abs(vAt) / vec2(${HALF[0].toFixed(2)}, ${HALF[1].toFixed(2)}));
          gl_FragColor = vec4(vec3(0.0), min(a, 0.92) * rim.x * rim.y);
        }`,
    }));
    this.mesh.name = 'ContactShadow';
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 6;
  }

  begin(): void {
    this.count = 0;
  }

  /** `car` is the world matrix of a car: +Z forward, origin on the road. */
  add(car: Matrix4): void {
    if (this.count >= this.capacity) return;
    const e = car.elements;
    this.rows.forEach((row, i) => row.setXYZ(this.count, e[i * 4]!, e[i * 4 + 1]!, e[i * 4 + 2]!));
    this.count++;
  }

  /** `wet` is the film of water on the road, 0..1. */
  end(wet: number): void {
    this.mesh.geometry.instanceCount = this.count;
    this.mesh.material.uniforms.uWet!.value = wet;
    for (const row of this.rows) row.needsUpdate = true;
  }
}
