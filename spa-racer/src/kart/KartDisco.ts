import {
  AdditiveBlending, Color, ConeGeometry, Group, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, PlaneGeometry, ShaderMaterial, SphereGeometry, SRGBColorSpace,
} from 'three';
import { Picture } from '../core/Picture.ts';
import { HALF_WIDTH, KartTrack } from './KartTrack.ts';
import { sweep } from './Sweep.ts';

const WIDE = HALF_WIDTH + 1.1;
const HIGH = 6.2;
/** Beats per second. */
export const BEAT = 2.05;

/** The dark stretch: black walls with bars that dance, spots from mirror balls and beams from the roof. The floor is part of the road. */
export class KartDisco {
  readonly group = new Group();
  private readonly balls: InstancedMesh;
  private readonly places: readonly [number, number, number][];
  private readonly m = new Matrix4();
  private readonly time: { value: number };

  constructor(track: KartTrack, time: { value: number }) {
    this.time = time;
    const [from, to] = track.disco.map((s) => Math.round(s / track.spacing)) as [number, number];
    const shell = sweep(track, [[-WIDE, -0.5], [-WIDE, HIGH - 1.2], [-WIDE + 1.2, HIGH], [WIDE - 1.2, HIGH], [WIDE, HIGH - 1.2], [WIDE, -0.5]], from, to);
    // Height above the road for the drawing on the walls, with a sign for the side.
    const ups = [-0.5, HIGH - 1.2, HIGH + 0.5, HIGH + 0.5 + WIDE * 2 - 2.4, HIGH + 2 + WIDE * 2, HIGH * 2 + WIDE * 2 + 3];
    const way = shell.attributes.aWay!;
    for (let i = 0; i < way.count; i++) way.setX(i, ups[i % 6]!);
    const walls = new Mesh(shell, new ShaderMaterial({
      side: 2,
      uniforms: { uTime: time },
      vertexShader: 'attribute vec3 aWay;\nvarying vec2 vAt;\nvoid main() { vAt = aWay.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: /* glsl */ `
        uniform float uTime;
        varying vec2 vAt;
        float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        vec3 hue(float h) { return clamp(abs(fract(h + vec3(0.0, 0.667, 0.333)) * 6.0 - 3.0) - 1.0, 0.0, 1.0); }
        void main() {
          if (gl_FrontFacing) {
            gl_FragColor = vec4(vec3(0.012), 1.0);
          } else {
            float whole = ${(HIGH * 2 + WIDE * 2 + 2.5).toFixed(2)};
            float up = min(vAt.x, whole - vAt.x);
            vec3 colour = vec3(0.004, 0.003, 0.008);
            // Bars on the walls that jump with the beat.
            float bar = floor(vAt.y / 0.6);
            float beat = uTime * ${BEAT.toFixed(2)};
            float kick = exp(-fract(beat) * 3.2);
            float level = 0.6 + (0.6 + 2.6 * hash(vec2(bar, floor(beat)))) * (0.35 + 0.65 * kick);
            float in_ = step(0.16, fract(vAt.y / 0.6)) * step(0.22, fract(up / 0.24)) * step(0.55, up) * step(up, 0.55 + level);
            colour += hue(0.55 + up * 0.07 + bar * 0.004) * in_ * 0.5;
            // Spots of the mirror balls, that drift along walls and roof.
            vec2 p = vec2(vAt.y * 0.62 + uTime * 0.5, vAt.x * 0.62 + 0.4 * sin(uTime * 0.31 + vAt.y * 0.04));
            vec2 cell = floor(p);
            vec2 q = fract(p) - 0.5 - 0.25 * (vec2(hash(cell), hash(cell + 9.0)) - 0.5);
            float dotted = 1.0 - smoothstep(0.1, 0.16 + fwidth(p.x), length(q * vec2(1.0, 1.35)));
            colour += dotted * step(0.35, hash(cell + 3.0)) * mix(vec3(1.0), hue(hash(cell + 5.0)), 0.55) * step(2.9, up) * 0.75;
            gl_FragColor = vec4(colour, 1.0);
          }
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }));
    walls.name = 'DiscoWalls';
    const spot = KartTrack.createSpot();
    const places: [number, number, number][] = [];
    for (let s = track.disco[0] + 6; s < track.disco[1]; s += 12) {
      track.sample(s, spot);
      places.push([spot.x, spot.y + HIGH - 1.1, spot.z]);
    }
    this.places = places;
    this.balls = new InstancedMesh(new SphereGeometry(0.62, 22, 14), new MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.08, flatShading: true, emissive: new Color(0x303848), emissiveIntensity: 0.6 }), places.length);
    this.balls.name = 'MirrorBalls';
    this.group.add(walls, this.balls, this.beams(track), this.sign(track));
    this.update();
  }

  /** Cones of light from the roof that swing across the road. */
  private beams(track: KartTrack): InstancedMesh {
    const spot = KartTrack.createSpot();
    const list: number[] = [];
    for (let s = track.disco[0] + 3; s < track.disco[1] - 1; s += 4) list.push(s);
    const cone = new ConeGeometry(0.8, HIGH, 14, 1, true).translate(0, -HIGH / 2, 0);
    const kind = new Float32Array(list.length * 2);
    const mesh = new InstancedMesh(cone, new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: 2,
      blending: AdditiveBlending,
      uniforms: { uTime: this.time },
      vertexShader: /* glsl */ `
        uniform float uTime;
        attribute vec2 aKind;
        varying float vDown;
        varying vec3 vTint;
        void main() {
          float a = 0.75 * sin(uTime * (1.1 + 0.5 * aKind.x) + aKind.x * 40.0);
          float b = 0.45 * sin(uTime * 0.83 + aKind.x * 17.0);
          vec3 p = position;
          p.yz = mat2(cos(a), sin(a), -sin(a), cos(a)) * p.yz;
          p.xy = mat2(cos(b), sin(b), -sin(b), cos(b)) * p.xy;
          vDown = -position.y / ${HIGH.toFixed(1)};
          vTint = clamp(abs(fract(aKind.y + vec3(0.0, 0.667, 0.333)) * 6.0 - 3.0) - 1.0, 0.0, 1.0);
          gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: 'varying float vDown;\nvarying vec3 vTint;\nvoid main() { gl_FragColor = vec4(vTint * 0.17 * (1.0 - vDown) * (1.0 - 0.4 * vDown), 1.0); }',
    }), list.length);
    const m = new Matrix4();
    list.forEach((s, i) => {
      track.sample(s, spot);
      kind.set([(i * 0.381966) % 1, (i * 0.27 + 0.55) % 1], i * 2);
      mesh.setMatrixAt(i, m.makeTranslation(spot.x - spot.tz * (i % 2 === 0 ? 2.6 : -2.6), spot.y + HIGH - 0.1, spot.z + spot.tx * (i % 2 === 0 ? 2.6 : -2.6)));
    });
    cone.setAttribute('aKind', new InstancedBufferAttribute(kind, 2));
    mesh.renderOrder = 3;
    mesh.frustumCulled = false;
    mesh.name = 'DiscoBeams';
    return mesh;
  }

  /** The name in neon over the way in. */
  private sign(track: KartTrack): Mesh {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 192;
    const g = canvas.getContext('2d')!;
    g.fillStyle = '#050308';
    g.fillRect(0, 0, 1024, 192);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = 'italic 900 150px "Avenir Next Condensed", "Roboto Condensed", "Arial Narrow", Arial, sans-serif';
    g.lineJoin = 'round';
    for (const [width, colour, blur] of [[10, '#ff2fa8', 34], [4, '#ffd7f0', 10]] as const) {
      g.lineWidth = width;
      g.strokeStyle = colour;
      g.shadowColor = '#ff2fa8';
      g.shadowBlur = blur;
      g.strokeText('DISCO', 512, 102, 900);
    }
    const spot = track.sample(track.disco[0], KartTrack.createSpot());
    const mesh = new Mesh(new PlaneGeometry(9, 1.7), new ShaderMaterial({
      uniforms: { uMap: { value: new Picture(canvas, SRGBColorSpace, 4) } },
      vertexShader: 'varying vec2 vUv;\nvoid main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform sampler2D uMap;\nvarying vec2 vUv;\nvoid main() { gl_FragColor = vec4(texture2D(uMap, vUv).rgb * 1.8, 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
    }));
    mesh.position.set(spot.x - spot.tx * 0.15, spot.y + HIGH + 0.5, spot.z - spot.tz * 0.15);
    mesh.rotation.y = Math.atan2(-spot.tx, -spot.tz);
    mesh.name = 'DiscoSign';
    return mesh;
  }

  update(): void {
    this.places.forEach(([x, y, z], i) => this.balls.setMatrixAt(i, this.m.makeRotationY(this.time.value * 0.7 + i).setPosition(x, y, z)));
    this.balls.instanceMatrix.needsUpdate = true;
  }
}
