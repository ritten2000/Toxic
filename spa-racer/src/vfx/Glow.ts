import { AdditiveBlending, DynamicDrawUsage, Float32BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, ShaderMaterial, Vector3, type Matrix4 } from 'three';
import type { StyleId } from '../cars/CarStyle.ts';

/** Trailing edge of the rear wing endplates, metres: how far out, then height and place of the foot and the top of each strip of LEDs. */
const STRIPS: Readonly<Record<StyleId, readonly [x: number, footY: number, footZ: number, topY: number, topZ: number]>> = {
  rookie: [0.446, 0.6, -2.366, 0.81, -2.372], challenger: [0.505, 0.66, -2.43, 0.89, -2.452], master: [0.495, 0.69, -2.425, 0.95, -2.452],
};
const DRS_GREEN = [0.06, 1, 0.3] as const;

/**
 * Light that spills from lamps into the air, all lamps in one draw call. It is drawn with the scene, so lamps also glow
 * on the Mobile preset, which has no bloom pass.
 */
export class Glow {
  readonly mesh: Mesh<InstancedBufferGeometry, ShaderMaterial>;
  private readonly from: InstancedBufferAttribute;
  private readonly to: InstancedBufferAttribute;
  private readonly colour: InstancedBufferAttribute;
  private readonly aim: InstancedBufferAttribute;
  private readonly capacity: number;
  private count = 0;
  private readonly a = new Vector3();
  private readonly b = new Vector3();
  private readonly back = new Vector3();

  constructor(capacity: number) {
    this.capacity = capacity;
    const g = new InstancedBufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3));
    g.setIndex([0, 1, 2, 1, 3, 2]);
    const buffer = (): InstancedBufferAttribute => new InstancedBufferAttribute(new Float32Array(capacity * 4), 4).setUsage(DynamicDrawUsage);
    g.setAttribute('iFrom', this.from = buffer());
    g.setAttribute('iTo', this.to = buffer());
    g.setAttribute('iColour', this.colour = buffer());
    g.setAttribute('iAim', this.aim = buffer());
    g.instanceCount = 0;
    this.mesh = new Mesh(g, new ShaderMaterial({
      transparent: true, depthWrite: false, blending: AdditiveBlending, side: 2, toneMapped: true,
      vertexShader: /* glsl */ `
        attribute vec4 iFrom;    // one end of the lamp, w how far the light reaches
        attribute vec4 iTo;      // the other end, w level
        attribute vec4 iColour;  // w half the width of the lit strip itself, 0 for the halo alone
        attribute vec4 iAim;     // the way the lamp shines
        varying vec2 vAt;
        varying vec4 vColour;
        varying vec3 vSize;      // half the length, reach, half width
        void main() {
          vec3 middle = 0.5 * (iFrom.xyz + iTo.xyz);
          vec3 along = iTo.xyz - iFrom.xyz;
          float length2 = length(along);
          vec3 toCam = cameraPosition - middle;
          float d = length(toCam);
          toCam /= d;
          vec3 up = length2 > 0.001 ? along / length2 : normalize(cross(toCam, vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0])));
          vec3 side = normalize(cross(up, toCam));
          vSize = vec3(0.5 * length2, iFrom.w + d * 0.0035, iColour.w > 0.0 ? max(iColour.w, d * 0.0011) : 0.0);
          vAt = position.xy * vec2(vSize.y, vSize.x + vSize.y);
          vColour = vec4(iColour.rgb, iTo.w * smoothstep(-0.05, 0.5, dot(toCam, iAim.xyz)));
          gl_Position = projectionMatrix * viewMatrix * vec4(middle + toCam * 0.05 + side * vAt.x + up * vAt.y, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        varying vec2 vAt;
        varying vec4 vColour;
        varying vec3 vSize;
        void main() {
          float r = length(vec2(vAt.x, max(abs(vAt.y) - vSize.x, 0.0)));
          float q = r / vSize.y;
          vec3 c = vColour.rgb * (0.42 * exp(-q * 4.5) + 0.3 * exp(-q * q * 26.0));
          if (vSize.z > 0.0) {
            // LEDs of 2 cm that melt together from further away.
            float led = 0.55 + 0.45 * cos(vAt.y * 314.0);
            led = mix(led, 0.6, smoothstep(0.004, 0.012, fwidth(vAt.y)));
            float lit = 1.0 - smoothstep(vSize.z * 0.7, vSize.z * 1.15, r);
            c += (vColour.rgb * 4.5 + 0.5) * lit * led;
          }
          gl_FragColor = vec4(c * vColour.w * (1.0 - smoothstep(0.6, 1.0, q)), 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }));
    this.mesh.name = 'Glow';
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 46;
  }

  begin(): void {
    this.count = 0;
  }

  /** A lamp from `a` to `b`, the same point for a round one, that shines towards `aim`. */
  add(a: Vector3, b: Vector3, aim: Vector3, colour: readonly [number, number, number], reach: number, width: number, level: number): void {
    if (this.count >= this.capacity) return;
    const i = this.count++;
    this.from.setXYZW(i, a.x, a.y, a.z, reach);
    this.to.setXYZW(i, b.x, b.y, b.z, level);
    this.colour.setXYZW(i, colour[0], colour[1], colour[2], width);
    this.aim.setXYZW(i, aim.x, aim.y, aim.z, 0);
  }

  /** Green strips on both rear wing endplates while the flap is open. `car` is the world matrix of the car. */
  drs(car: Matrix4, style: StyleId): void {
    const [x, footY, footZ, topY, topZ] = STRIPS[style];
    this.back.setFromMatrixColumn(car, 2).negate();
    for (let side = -1; side <= 1; side += 2) {
      this.a.set(side * x, footY, footZ).applyMatrix4(car);
      this.b.set(side * x, topY, topZ).applyMatrix4(car);
      this.add(this.a, this.b, this.back, DRS_GREEN, 0.17, 0.011, 1);
    }
  }

  end(): void {
    this.mesh.visible = this.count > 0;
    this.mesh.geometry.instanceCount = this.count;
    this.from.needsUpdate = this.to.needsUpdate = this.colour.needsUpdate = this.aim.needsUpdate = true;
  }
}
