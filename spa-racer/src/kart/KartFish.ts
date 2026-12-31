import { Color, DynamicDrawUsage, InstancedBufferAttribute, InstancedMesh, MathUtils, Matrix4, ShaderMaterial, SphereGeometry, Vector3, BufferAttribute, type BufferGeometry } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Noise, WORLD_SEED } from '../core/Noise.ts';
import type { KartTrack } from './KartTrack.ts';

const [INSIDE, LEAPING] = [46, 14];
/** Inside of the glass tunnel, and how far from it the fish swim. */
const TUBE = { r: 5.5, high: 0.94, off: 0.42 } as const;
/** A leap over the planks: metres to each side, height, and seconds between two leaps of one fish. */
const LEAP = { reach: 8.5, high: 5.2, lasts: 1.5, every: 4.2 } as const;
/** Body, bands and fins. */
const SORTS = [[0xf0701c, 0xf6f0e6], [0x1f6fe0, 0xf2cf2e], [0xf4c522, 0x2a2f38], [0xd23b52, 0xf3d9c0], [0x35c0c9, 0x14456b]] as const;

/** Fish that swim round the glass tunnel, and others that leap over the planks in the lake. */
export class KartFish {
  readonly mesh: InstancedMesh;
  private readonly track: KartTrack;
  private readonly time: { value: number };
  private readonly noise = new Noise(WORLD_SEED + 401);
  private readonly m = new Matrix4();
  private readonly size = new Vector3();
  private readonly from = new Vector3();
  private readonly to = new Vector3();
  private readonly up = new Vector3(0, 1, 0);

  constructor(track: KartTrack, time: { value: number }) {
    this.track = track;
    this.time = time;
    const count = INSIDE + LEAPING;
    const geometry = KartFish.body();
    const own = new Float32Array(count);
    const second = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      own[i] = this.noise.hash(i * 7) * 6.28;
      new Color(SORTS[i % SORTS.length]![1]).toArray(second, i * 3);
    }
    geometry.setAttribute('aOwn', new InstancedBufferAttribute(own, 1));
    geometry.setAttribute('aSecond', new InstancedBufferAttribute(second, 3));
    this.mesh = new InstancedMesh(geometry, new ShaderMaterial({
      side: 2,
      uniforms: { uTime: time },
      vertexShader: /* glsl */ `
        attribute float aOwn, aFin;
        attribute vec3 aSecond;
        uniform float uTime;
        varying vec3 vBody, vSecond, vN, vAt;
        varying float vFin;
        void main() {
          vec3 p = position;
          // The tail beats, the head hardly moves.
          float back = clamp(0.35 - p.z, 0.0, 1.0);
          p.x += sin(uTime * 9.0 + aOwn * 5.0 + p.z * 5.0) * 0.16 * back * back;
          vBody = instanceColor;
          vSecond = aSecond;
          vFin = aFin;
          vAt = position;
          vN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
          gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        varying vec3 vBody, vSecond, vN, vAt;
        varying float vFin;
        void main() {
          float band = smoothstep(0.42, 0.5, abs(fract(vAt.z * 2.6 + 0.1) - 0.5) * 2.0 * step(abs(vAt.z), 0.42));
          vec3 colour = mix(vBody, vSecond, max(band * 0.9, vFin * 0.55));
          float eye = length(vec2(vAt.z - 0.34, vAt.y - 0.055));
          colour = mix(colour, vec3(1.0), (1.0 - smoothstep(0.045, 0.055, eye)) * (1.0 - vFin));
          colour = mix(colour, vec3(0.01), (1.0 - smoothstep(0.026, 0.034, eye)) * (1.0 - vFin));
          colour *= 0.55 + 0.45 * vN.y + 0.35 * (1.0 - vFin) * smoothstep(-0.1, 0.25, vAt.y);
          gl_FragColor = vec4(colour * 1.15, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }), count);
    for (let i = 0; i < count; i++) this.mesh.setColorAt(i, new Color(SORTS[i % SORTS.length]![0]));
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.name = 'Fish';
  }

  /** One metre long, the head towards +Z. */
  private static body(): BufferGeometry {
    const trunk = new SphereGeometry(0.5, 12, 8).scale(0.27, 0.52, 1);
    const at = trunk.attributes.position!;
    for (let v = 0; v < at.count; v++) {
      const slim = 1 - 0.55 * MathUtils.smoothstep(-at.getZ(v), -0.05, 0.5);
      at.setXYZ(v, at.getX(v) * slim, at.getY(v) * slim, at.getZ(v));
    }
    const fin = (points: readonly (readonly [number, number])[]): BufferGeometry => {
      const g = new SphereGeometry(1, 3, 2, 0, 1, 0, 1).toNonIndexed();
      const flat = new Float32Array(points.flatMap(([z, y]) => [0, y, z]));
      const n = new Float32Array(points.flatMap(() => [1, 0, 0]));
      g.setAttribute('position', new BufferAttribute(flat, 3));
      g.setAttribute('normal', new BufferAttribute(n, 3));
      return g;
    };
    const mark = (g: BufferGeometry, value: number): BufferGeometry => {
      const plain = g.index ? g.toNonIndexed() : g;
      plain.deleteAttribute('uv');
      return plain.setAttribute('aFin', new BufferAttribute(new Float32Array(plain.attributes.position!.count).fill(value), 1));
    };
    return mergeGeometries([
      mark(trunk, 0),
      mark(fin([[-0.4, 0], [-0.74, 0.27], [-0.62, 0], [-0.4, 0], [-0.62, 0], [-0.74, -0.27]]), 1),
      mark(fin([[0.18, 0.2], [-0.12, 0.42], [-0.3, 0.12]]), 1),
      mark(fin([[0.1, -0.2], [-0.12, -0.36], [-0.2, -0.13]]), 1),
    ]);
  }

  /** `tunnel` and `lake` tell which of them can be seen. */
  update(tunnel: boolean, lake: boolean): void {
    this.mesh.visible = tunnel || lake;
    if (!this.mesh.visible) return;
    const { track, m, size, noise, time: { value: now } } = this;
    const [enter, leave] = track.tunnel;
    const length = leave - enter - 2;
    for (let i = 0; i < INSIDE; i++) {
      if (!tunnel) {
        this.mesh.setMatrixAt(i, m.makeScale(0, 0, 0));
        continue;
      }
      const [a, b, c] = [noise.hash(i * 5), noise.hash(i * 5 + 1), noise.hash(i * 5 + 2)];
      // Small ones in a row, a few large ones that take their time.
      const long = i % 9 === 0 ? 1.9 : 0.55 + 0.5 * a;
      const ahead = i % 3 === 0 ? -1 : 1;
      const at = (((a * length + ahead * now * (0.9 + 1.3 * b)) % length) + length) % length;
      const high = 0.18 + 0.72 * c + 0.05 * Math.sin(now * 0.9 + i);
      const angle = Math.PI * 0.5 * high;
      const r = TUBE.r - TUBE.off - long * 0.12;
      const lat = Math.cos(angle) * r * (i % 2 === 0 ? 1 : -1);
      track.frame(enter + 1 + at, lat, Math.sin(angle) * r * TUBE.high, m);
      if (ahead < 0) m.multiply(KartFish.turned);
      // They keep to the glass, at both ends as well.
      const grow = Math.min(1, Math.min(at, length - at) / 1.2);
      this.mesh.setMatrixAt(i, m.scale(size.setScalar(Math.max(0.001, long * grow))));
    }
    const [shore, end] = track.lake;
    for (let k = 0; k < LEAPING; k++) {
      const i = INSIDE + k;
      const t = ((now + k * 1.37) % LEAP.every) / LEAP.lasts;
      if (!lake || t >= 1) {
        this.mesh.setMatrixAt(i, m.makeScale(0, 0, 0));
        continue;
      }
      // Not where the road rolls over: there is no telling where a kart comes by.
      const { roll } = track;
      const before = roll[0] - 4 - shore - 14;
      const room = ((k + 0.5) / LEAPING) * (before + end - 12 - roll[1] - 4);
      const s = room < before ? shore + 14 + room : roll[1] + 4 + room - before;
      const way = k % 2 === 0 ? 1 : -1;
      this.arc(s, t, way, this.from);
      this.arc(s, t + 0.02, way, this.to);
      m.lookAt(this.to, this.from, this.up).setPosition(this.from).scale(size.setScalar(1.15 + 0.5 * noise.hash(k * 11)));
      this.mesh.setMatrixAt(i, m);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  private static readonly turned = new Matrix4().makeRotationY(Math.PI);

  private arc(s: number, t: number, way: number, out: Vector3): void {
    const { elements } = this.track.frame(s + t * 2, (t * 2 - 1) * LEAP.reach * way, 0, this.m);
    out.set(elements[12], -0.7 + 4 * (LEAP.high + elements[13] + 0.7) * t * (1 - t), elements[14]);
  }
}
