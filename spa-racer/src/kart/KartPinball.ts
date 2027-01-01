import { BoxGeometry, BufferAttribute, Color, CylinderGeometry, DynamicDrawUsage, ExtrudeGeometry, InstancedMesh, Matrix4, Mesh, type Object3D, PlaneGeometry, ShaderMaterial, Shape, SphereGeometry, SRGBColorSpace, TorusGeometry } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Picture } from '../core/Picture.ts';
import { place, then } from './KartBatter.ts';
import { fuse, lit } from './KartFair.ts';
import { FLIPPER, type KartScooters, MARBLE, WORD_OF_LIGHT } from './KartScooters.ts';
import { paint } from './Roadside.ts';

const TINTS = [0xff2f8e, 0x1fb6ff, 0xffb020, 0x7cff4a].map((hex) => new Color(hex));
const SIGNS = `0123456789${WORD_OF_LIGHT}`;
const DIGITS = 5;

/** All figures and letters of the machine in one row, white on black. */
function signs(): Picture {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 128;
  const g = canvas.getContext('2d', { willReadFrequently: true })!;
  g.fillStyle = '#000';
  g.fillRect(0, 0, 2048, 128);
  g.fillStyle = '#fff';
  g.font = '900 112px "Arial Black", Impact, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  [...SIGNS].forEach((sign, i) => g.fillText(sign, i * 128 + 64, 70, 116));
  const picture = new Picture(canvas, SRGBColorSpace, 4);
  canvas.width = canvas.height = 0;
  return picture;
}

/** What makes the floor of the bumper cars half a pinball machine: mushrooms, flippers, letters to light up, steel balls, and a board that counts. */
export class KartPinball {
  readonly parts: Object3D[];
  private readonly scooters: KartScooters;
  private readonly hall: Matrix4;
  private readonly posts: InstancedMesh;
  private readonly flippers: InstancedMesh;
  private readonly marbles: InstancedMesh;
  private readonly lit = { value: WORD_OF_LIGHT.split('').map(() => 0) };
  private readonly score = { value: 0 };
  private readonly won = { value: 0 };
  private readonly m = new Matrix4();
  private readonly n = new Matrix4();
  private readonly tint = new Color();

  /** `tubes` is the GLSL of the light under the roof, that the steel balls mirror. */
  constructor(scooters: KartScooters, hall: Matrix4, time: { value: number }, tubes: string) {
    this.scooters = scooters;
    this.hall = hall;
    const sheet = signs();
    const star = new Shape();
    for (let k = 0; k < 16; k++) star[k ? 'lineTo' : 'moveTo'](Math.cos((k / 16) * Math.PI * 2) * (k % 2 ? 0.42 : 0.92), Math.sin((k / 16) * Math.PI * 2) * (k % 2 ? 0.42 : 0.92));
    const post = fuse([
      paint(new CylinderGeometry(1.12, 1.2, 0.22, 30).translate(0, 0.11, 0), 0x2a2c34), paint(new TorusGeometry(1.08, 0.13, 8, 30).rotateX(Math.PI / 2).translate(0, 0.42, 0), 0x0c0c10), paint(new CylinderGeometry(0.86, 0.94, 0.7, 24).translate(0, 0.56, 0), 0xffffff),
      paint(new CylinderGeometry(1, 1.32, 0.3, 30).translate(0, 1.08, 0), 0xffffff), paint(new CylinderGeometry(0.98, 1, 0.06, 30).translate(0, 1.25, 0), 0xe8e8e8), paint(new ExtrudeGeometry(star, { depth: 0.05, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, 1.28, 0), 0xfff2b8),
    ]);
    this.posts = new InstancedMesh(post, lit(0.55, 0.3), scooters.posts.length);
    scooters.posts.forEach((_, i) => this.posts.setColorAt(i, TINTS[i % TINTS.length]!));
    const { long } = FLIPPER;
    const arm = new Shape();
    arm.absarc(0, 0, 0.62, Math.PI / 2, Math.PI * 1.5, false);
    arm.absarc(long - 0.34, 0, 0.34, -Math.PI / 2, Math.PI / 2, false);
    this.flippers = new InstancedMesh(fuse([
      paint(new ExtrudeGeometry(arm, { depth: 0.5, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, 0.12, 0), 0xffe9c4), paint(new ExtrudeGeometry(arm, { depth: 0.16, bevelEnabled: false }).scale(1.03, 1.18, 1).rotateX(-Math.PI / 2).translate(0, 0.28, 0), 0xe01f3c),
      paint(new CylinderGeometry(0.34, 0.34, 0.2, 20).translate(0, 0.7, 0), 0xc4c9d0),
    ]), lit(0.4, 0.3), 2);
    this.marbles = new InstancedMesh(new SphereGeometry(MARBLE.r, 26, 18), new ShaderMaterial({
      uniforms: { uBack: { value: hall.clone().invert() } },
      vertexShader: /* glsl */ `
        uniform mat4 uBack;
        varying vec3 vAt, vTo, vEye;
        void main() {
          vec4 at = instanceMatrix * vec4(position, 1.0);
          vAt = (uBack * at).xyz;
          vTo = mat3(uBack) * mat3(instanceMatrix) * normal;
          vEye = (uBack * vec4(cameraPosition, 1.0)).xyz;
          gl_Position = projectionMatrix * viewMatrix * at;
        }`,
      fragmentShader: /* glsl */ `
        varying vec3 vAt, vTo, vEye;
        ${tubes}
        void main() {
          vec3 n = normalize(vTo), eye = normalize(vAt - vEye);
          vec3 ray = reflect(eye, n);
          // Steel: above it the tubes under the roof, below it the dark floor, and a bright line where they meet.
          float far = 4.6 / max(0.06, ray.y);
          vec3 hue = ray.y > 0.0 ? vec3(0.03, 0.04, 0.1) + 1.5 * tubes(vAt.xz + ray.xz * far, 0.16 + 0.02 * min(far, 30.0)) : vec3(0.1, 0.11, 0.15) * (1.0 + ray.y);
          hue += vec3(0.75, 0.5, 0.85) * exp(-abs(ray.y) * 9.0) * 0.8;
          hue += vec3(1.0) * pow(max(0.0, dot(ray, normalize(vec3(0.3, 0.9, -0.4)))), 60.0) * 2.0;
          gl_FragColor = vec4(min(hue, vec3(20.0)) * (0.75 + 0.5 * pow(1.0 + dot(eye, n), 3.0)), 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }), scooters.marbles.length);
    for (const [mesh, name] of [[this.posts, 'Mushrooms'], [this.flippers, 'Flippers'], [this.marbles, 'Marbles']] as const) {
      mesh.name = name;
      mesh.instanceMatrix.setUsage(DynamicDrawUsage);
      mesh.frustumCulled = false;
    }
    this.parts = [this.posts, this.flippers, this.marbles, this.letters(sheet, time), ...this.board(sheet, time)];
    this.update();
  }

  /** The letters in the floor, each in a round lamp. */
  private letters(sheet: Picture, time: { value: number }): Mesh {
    const all = this.scooters.letters.map(({ ahead, lat }, i) => {
      const g = new PlaneGeometry(3, 3).rotateX(-Math.PI / 2).rotateY(Math.PI).translate(-lat, 0.045, ahead);
      g.setAttribute('aOwn', new BufferAttribute(new Float32Array(4).fill(i), 1));
      return g;
    });
    const mesh = new Mesh(mergeGeometries(all).applyMatrix4(this.hall), new ShaderMaterial({
      transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
      uniforms: { uMap: { value: sheet }, uLit: this.lit, uTime: time, uWon: this.won },
      vertexShader: 'attribute float aOwn;\nvarying vec2 vUv;\nvarying float vOwn;\nvoid main() { vUv = uv; vOwn = aOwn; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap;
        uniform float uLit[${WORD_OF_LIGHT.length}];
        uniform float uTime, uWon;
        varying vec2 vUv;
        varying float vOwn;
        void main() {
          int own = int(vOwn + 0.5);
          float on = 0.0;
          for (int i = 0; i < ${WORD_OF_LIGHT.length}; i++) if (i == own) on = uLit[i];
          if (uWon > 0.0) on = step(0.5, fract(uTime * 4.0 + vOwn * 0.5));
          vec2 at = vUv * 2.0 - 1.0;
          float r = length(at);
          float aa = fwidth(r) + 1e-3;
          float sign_ = texture2D(uMap, vec2((${(SIGNS.length - WORD_OF_LIGHT.length).toFixed(1)} + vOwn + 0.5 + clamp(at.x * 0.72, -0.48, 0.48)) / 16.0, 0.5 + clamp(at.y * 0.72, -0.5, 0.5))).r;
          float ring = smoothstep(0.1 + aa, 0.1, abs(r - 0.86));
          float calls = 0.5 + 0.5 * sin(uTime * 5.0 - vOwn);
          vec3 dull = vec3(0.16, 0.03, 0.1) + ring * vec3(0.9, 0.12, 0.45) * (0.35 + 0.5 * calls) + sign_ * vec3(0.75, 0.4, 0.6);
          vec3 bright = mix(vec3(0.72, 0.34, 0.03), vec3(0.06, 0.01, 0.0), sign_) + ring * vec3(0.5, 0.36, 0.1);
          gl_FragColor = vec4(mix(dull, bright, on), smoothstep(1.0, 1.0 - aa * 1.5, r) * 0.95);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }));
    mesh.name = 'FloorLetters';
    return mesh;
  }

  /** The board over the way out: orange lamps that count, and that flicker for whoever lit every letter. */
  private board(sheet: Picture, time: { value: number }): Mesh[] {
    const m = then(this.hall, place(0, 4.75, this.scooters.long - 6.4, Math.PI));
    const [wide, high] = [10.4, 2.1];
    const frame = new Mesh(fuse([
      paint(new BoxGeometry(wide + 0.7, high + 0.6, 0.3).translate(0, 0, -0.2), 0x14161c), ...[-1, 1].flatMap((side) => [
        paint(new BoxGeometry(wide + 0.8, 0.14, 0.44).translate(0, side * (high / 2 + 0.28), -0.15), 0xd39a34), paint(new BoxGeometry(0.14, high + 0.7, 0.44).translate(side * (wide / 2 + 0.34), 0, -0.15), 0xd39a34),
      ]),
    ]).applyMatrix4(m), lit(0.35, 0.4, 0.3));
    const face = new Mesh(new PlaneGeometry(wide, high).applyMatrix4(m), new ShaderMaterial({
      uniforms: { uMap: { value: sheet }, uScore: this.score, uTime: time, uWon: this.won },
      vertexShader: 'varying vec2 vUv;\nvoid main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap;
        uniform float uScore, uTime, uWon;
        varying vec2 vUv;
        void main() {
          // Every lamp of the board is a small round one.
          vec2 lamps = vec2(${(DIGITS * 16).toFixed(1)}, 16.0);
          vec2 cell = vUv * lamps;
          vec2 at = (floor(cell) + 0.5) / lamps;
          float place_ = floor(at.x * ${DIGITS.toFixed(1)});
          float worth = floor(pow(10.0, ${(DIGITS - 1).toFixed(1)} - place_) + 0.5);
          float digit = mod(floor((floor(uScore + 0.5) + 0.01) / worth), 10.0);
          digit = floor(digit + 0.5);
          float x = fract(at.x * ${DIGITS.toFixed(1)});
          float on = smoothstep(0.35, 0.6, texture2D(uMap, vec2((digit + clamp(x, 0.02, 0.98)) / 16.0, at.y)).r);
          // No zeros in front.
          if (uScore < worth && place_ < ${(DIGITS - 1.5).toFixed(1)}) on = 0.0;
          if (uWon > 0.0) on = abs(on - step(0.5, fract(uTime * 3.0)));
          float aa = max(fwidth(cell.x), fwidth(cell.y));
          float lamp = mix(smoothstep(0.5, 0.3, length(fract(cell) - 0.5)), 0.55, smoothstep(0.3, 0.9, aa));
          gl_FragColor = vec4(vec3(0.012, 0.01, 0.014) + lamp * mix(vec3(0.07, 0.03, 0.012), vec3(2.6, 1.0, 0.14), on), 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }));
    face.name = 'Score';
    frame.name = 'ScoreFrame';
    return [frame, face];
  }

  update(): void {
    const { scooters, hall, m, n, tint } = this;
    scooters.posts.forEach((post, i) => {
      // Struck, it lights up and jumps.
      const hit = post.since < 0.6 ? Math.exp(-post.since * 7) : 0;
      const wide = 1 + 0.16 * hit * Math.cos(post.since * 34);
      this.posts.setMatrixAt(i, m.makeScale(wide, 1 + 0.22 * hit, wide).setPosition(post.x, 0.02, post.z));
      this.posts.setColorAt(i, tint.copy(TINTS[i % TINTS.length]!).multiplyScalar(0.8 + 0.9 * hit));
    });
    this.posts.instanceMatrix.needsUpdate = this.posts.instanceColor!.needsUpdate = true;
    for (const side of [0, 1] as const) {
      const t = scooters.strokes[side];
      const { rest, up, stroke, lat, back } = FLIPPER;
      const turn = t < 0.07 ? rest + ((up - rest) * t) / 0.07 : t < 0.24 ? up : t < stroke ? up + ((rest - up) * (t - 0.24)) / (stroke - 0.24) : rest;
      const s = side ? 1 : -1;
      m.copy(hall).multiply(n.makeTranslation(-s * lat, 0.02, scooters.long - back)).multiply(n.makeRotationY(s > 0 ? -turn : Math.PI + turn));
      this.flippers.setMatrixAt(side, m);
    }
    this.flippers.instanceMatrix.needsUpdate = true;
    scooters.marbles.forEach((ball, i) => {
      const [x, z] = scooters.at(ball.ahead, ball.lat);
      this.marbles.setMatrixAt(i, m.makeTranslation(x, MARBLE.r + 0.02, z));
    });
    this.marbles.instanceMatrix.needsUpdate = true;
    scooters.letters.forEach((letter, i) => (this.lit.value[i] = letter.lit ? 1 : 0));
    this.won.value = scooters.letters.every((letter) => letter.lit) ? 1 : 0;
    // It counts up, as such a board does.
    const left = scooters.score - this.score.value;
    this.score.value = left < 0 ? 0 : this.score.value + Math.ceil(left * 0.2);
  }
}
