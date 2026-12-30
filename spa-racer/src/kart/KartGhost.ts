import { MathUtils, Matrix4, Mesh, ShaderMaterial, type Vector3 } from 'three';
import type { GhostLap, GhostPose } from './GhostLap.ts';
import { KartField } from './KartModel.ts';
import { LINE } from './KartRace.ts';
import { KartTrack } from './KartTrack.ts';

/** The best lap so far, driven again by a kart made of a bubble. */
export class KartGhost {
  readonly mesh: Mesh;
  /** Where it is, for the map. */
  readonly pose: GhostPose = { x: 0, y: 0, z: 0, yaw: 0 };
  private readonly track: KartTrack;
  private readonly strength = { value: 1 };
  private readonly spot = KartTrack.createSpot();
  private readonly lie = new Matrix4();

  constructor(track: KartTrack) {
    this.track = track;
    const material = new ShaderMaterial({
      transparent: true,
      uniforms: { uStrength: this.strength },
      vertexShader: /* glsl */ `
        varying vec3 vNormal, vView;
        void main() {
          vec4 p = modelViewMatrix * vec4(position, 1.0);
          vNormal = normalMatrix * normal;
          vView = -p.xyz;
          gl_Position = projectionMatrix * p;
        }`,
      fragmentShader: /* glsl */ `
        uniform float uStrength;
        varying vec3 vNormal, vView;
        void main() {
          // Clear in the middle and bright at the edges, like the skin of a bubble.
          float rim = pow(1.0 - abs(dot(normalize(vNormal), normalize(vView))), 1.5);
          vec3 colour = mix(vec3(0.16, 0.5, 0.72), vec3(0.8, 0.96, 1.0), rim);
          gl_FragColor = vec4(colour, (0.34 + 0.6 * rim) * uStrength);
          #include <colorspace_fragment>
        }`,
    });
    this.mesh = new Mesh(KartField.outline(), material);
    this.mesh.name = 'KartGhost';
    this.mesh.renderOrder = 4;
    this.mesh.rotation.order = 'YXZ';
    this.mesh.visible = false;
  }

  /** Puts the ghost where it was `t` seconds into its lap; it thins out close to the player and in front of the camera. */
  show(lap: GhostLap | null, t: number, me: Vector3, eye: Vector3): void {
    const { mesh, pose, spot } = this;
    mesh.visible = lap?.at(t, pose) ?? false;
    if (!mesh.visible) return;
    mesh.position.set(pose.x, pose.y, pose.z);
    const s = LINE + lap!.along(t);
    this.track.sample(s, spot);
    if (this.track.within(this.track.loop, s)) {
      mesh.quaternion.setFromRotationMatrix(this.track.frame(s, 0, 0, this.lie));
      mesh.rotateY(pose.yaw - Math.atan2(spot.tx, spot.tz));
    } else mesh.rotation.set(-Math.atan(spot.slope * (Math.sin(pose.yaw) * spot.tx + Math.cos(pose.yaw) * spot.tz)), pose.yaw, 0);
    this.strength.value = MathUtils.lerp(0.4, 1, MathUtils.smoothstep(mesh.position.distanceTo(me), 0.6, 3.5)) * MathUtils.smoothstep(mesh.position.distanceTo(eye), 1.2, 3);
  }
}
