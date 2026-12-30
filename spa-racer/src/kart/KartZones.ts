import type { BufferGeometry, DataTexture } from 'three';
import {
  BoxGeometry, BufferAttribute, CatmullRomCurve3, CircleGeometry, Color, ConeGeometry, CylinderGeometry, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  OctahedronGeometry, PlaneGeometry, ShaderMaterial, SphereGeometry, SRGBColorSpace, TorusGeometry, TubeGeometry, Vector3,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Noise, WORLD_SEED } from '../core/Noise.ts';
import { Picture } from '../core/Picture.ts';
import { weather } from '../shaders/Weather.ts';
import { SignKit } from '../track/SignKit.ts';
import { BRAND, createSignMaterial, POSTER } from '../track/SponsorBoards.ts';
import { HALF_WIDTH, KartTrack, TOWER } from './KartTrack.ts';
import { BUMP_GLSL, sweep, type Section } from './Sweep.ts';

/** The pond under the planks, and the open middle of the fair: x, z, half its length and width. */
export const POND = { x: 236, z: 48, a: 34, b: 76 } as const;
export const FAIR = { x: -119, z: 99, r: 22 } as const;
/** Inside of the ice: half its width and its height. */
const ICE = { wide: HALF_WIDTH + 1.5, high: 6.4 } as const;
/** Container: length, height, width, metres. */
const BOX = [6.06, 2.59, 2.44] as const;
const STEEL = 0x2b2f35;
const PALE = 0xc3c8ce;

/** One stretch outside, drawn only while it can matter. */
interface Zone {
  readonly group: Group;
  readonly x: number;
  readonly z: number;
}

/** Everything the long way round outside passes: containers, a pond, ice, a small town, a fair, a corkscrew and the looping. */
export class KartZones {
  readonly group = new Group();
  private readonly track: KartTrack;
  private readonly time: { value: number };
  private readonly noise = new Noise(WORLD_SEED + 97);
  private readonly zones: Zone[] = [];
  private readonly signs = weather(createSignMaterial(), { splash: 0.4, dirt: 0.5 });
  private readonly wheel = new Group();
  private readonly cabins: InstancedMesh;
  private readonly m = new Matrix4();

  constructor(track: KartTrack, grain: DataTexture, time: { value: number }) {
    this.track = track;
    this.time = time;
    this.cabins = this.bigWheel();
    this.zone(140, -82, this.yard());
    this.zone(POND.x, POND.z, this.pond(grain));
    this.zone(110, 232, this.logs());
    this.zone(84, 187, this.ice(grain));
    this.zone(68, 139, this.town());
    this.zone(FAIR.x, FAIR.z, this.fair());
    this.zone(TOWER.x, TOWER.z, this.tower());
    this.zone(130, 25, this.looping());
    this.group.traverse((o) => {
      if (o === this.wheel) return;
      o.updateMatrix();
      o.matrixAutoUpdate = false;
    });
  }

  /** The big wheel turns; what is far behind the hills or the haze is left out. */
  update(eye: Vector3): void {
    for (const { group, x, z } of this.zones) group.visible = Math.hypot(eye.x - x, eye.z - z) < 260;
    const turn = this.time.value * 0.16;
    this.wheel.rotation.z = turn;
    for (let i = 0; i < this.cabins.count; i++) {
      const a = turn + (i / this.cabins.count) * Math.PI * 2;
      this.cabins.setMatrixAt(i, this.m.makeTranslation(Math.cos(a) * 12.4, Math.sin(a) * 12.4 - 1, 0));
    }
    this.cabins.instanceMatrix.needsUpdate = true;
  }

  private zone(x: number, z: number, parts: readonly (Mesh | Group)[]): void {
    const group = new Group();
    group.add(...parts);
    this.group.add(group);
    this.zones.push({ group, x, z });
  }

  private site(kit: SignKit, name: string): Mesh {
    const mesh = new Mesh(kit.build(), this.signs);
    mesh.name = name;
    mesh.receiveShadow = true;
    return mesh;
  }

  /** Is there road within `reach` metres of this spot, lower than `under`? */
  private road(x: number, z: number, reach: number, under = 99): boolean {
    const { px, py, pz, count } = this.track;
    for (let i = 0; i < count; i += 2) if (py[i]! > -1 && py[i]! < under && (px[i]! - x) ** 2 + (pz[i]! - z) ** 2 < reach * reach) return true;
    return false;
  }

  /** Places beside a stretch: every `step` metres, `out` metres from the middle, facing the road. */
  private *beside([from, to]: readonly [number, number], step: number, out: number): Generator<{ m: Matrix4; x: number; z: number; side: number; s: number }> {
    const spot = KartTrack.createSpot();
    for (let s = from; s < to; s += step) {
      for (const side of [1, -1]) {
        this.track.sample(s, spot);
        const x = spot.x - spot.tz * out * side;
        const z = spot.z + spot.tx * out * side;
        // Z of the matrix looks back at the road.
        const m = new Matrix4().makeRotationY(Math.atan2(spot.tz * side, -spot.tx * side)).setPosition(x, 0, z);
        yield { m, x, z, side, s };
      }
    }
  }

  // ---------------------------------------------------------------------------------------------------- containers

  private yard(): Mesh[] {
    const kit = new SignKit();
    const { noise, track } = this;
    const colours = [0x8c2f27, 0x1d3f66, 0xb2552c, 0x4f5a66, 0xc4c0b6, 0x1f5a52, 0x7a6a4a].map((c) => new Color(c));
    const places: Matrix4[] = [];
    const paint: Color[] = [];
    let d = 0;
    const taken: [number, number][] = [];
    for (const { m, x, z } of this.beside(track.yard, 6.6, HALF_WIDTH + 2.6)) {
      if (this.road(x, z, HALF_WIDTH + 2.3) || taken.some(([a, b]) => Math.hypot(a - x, b - z) < 6.1)) continue;
      taken.push([x, z]);
      const high = 1 + Math.floor(noise.hash(d++) * 2.99);
      for (let k = 0; k < high; k++) {
        places.push(m.clone().multiply(new Matrix4().makeTranslation((noise.hash(d++) - 0.5) * 0.3, BOX[1] * (k + 0.5) + 0.02, 0)));
        paint.push(colours[Math.floor(noise.hash(d++) * colours.length)]!);
      }
      // Now and then one of the houses has its name on it.
      if (taken.length % 4 === 0) kit.board(m.clone().multiply(new Matrix4().makeTranslation(0, BOX[1] / 2, BOX[2] / 2 + 0.06)), 5.2, 1.3, [BRAND.stance, BRAND.daddy, BRAND.kimchi, BRAND.flavie, BRAND.hendrix][(taken.length / 4) % 5]!);
    }
    const material = new MeshStandardMaterial({ roughness: 0.6, metalness: 0.25 });
    material.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBox, vFace;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBox = position;\nvFace = normal;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vBox, vFace;')
        .replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
          // Folded sheet between the posts and beams of the frame.
          bool front = abs(vFace.z) > 0.5;
          float along = front ? vBox.x : vBox.z;
          float edge = min(${(BOX[1] / 2).toFixed(3)} - abs(vBox.y), (front ? ${(BOX[0] / 2).toFixed(3)} : ${(BOX[2] / 2).toFixed(3)}) - abs(along));
          float fold = along / 0.28;
          float sharp = 1.0 - smoothstep(0.25, 0.8, fwidth(fold));
          float wave = abs(fract(fold) - 0.5) * 2.0;
          diffuseColor.rgb *= mix(0.86, 0.6 + 0.4 * smoothstep(0.3, 0.45, wave) + 0.12 * step(0.72, wave), sharp * step(0.13, edge) * step(abs(vFace.y), 0.5));
          diffuseColor.rgb *= edge < 0.13 ? 0.8 : 1.0;`);
    };
    const boxes = new InstancedMesh(new BoxGeometry(...BOX), weather(material, { dirt: 0.8 }), places.length);
    places.forEach((p, i) => {
      boxes.setMatrixAt(i, p);
      boxes.setColorAt(i, paint[i]!);
    });
    boxes.receiveShadow = true;
    boxes.name = 'Containers';
    // Two cranes over the rows.
    for (const [x, turn] of [[96, 0], [172, 0]] as const) {
      const m = new Matrix4().makeRotationY(Math.PI / 2 + turn).setPosition(x, 0, -82);
      for (const side of [-1, 1]) {
        for (const leg of [-2.6, 2.6]) kit.box(m, [0.7, 15, 0.7], [side * 12.5, 7.5, leg], 0xb8862c);
        kit.box(m, [0.5, 0.5, 5.6], [side * 12.5, 4.5, 0], 0xb8862c);
        kit.box(m, [54, 1.2, 0.6], [0, 15.4, side * 2.6], 0xb8862c);
      }
      kit.box(m, [3.2, 2, 5.6], [-6, 14, 0], 0xc4c0b6);
      kit.box(m, [6, 0.4, 2.3], [-6, 8.6, 0], STEEL);
      for (const cx of [-2.4, 2.4]) kit.box(m, [0.06, 5, 0.06], [-6 + cx, 11.2, 0], STEEL);
      kit.board(m.clone().multiply(new Matrix4().makeTranslation(7, 15.4, 2.95)), 8, 1.1, BRAND.brace);
    }
    return [boxes, this.site(kit, 'Yard')];
  }

  // ----------------------------------------------------------------------------------------------------------- pond

  private pond(grain: DataTexture): Mesh[] {
    const { track, time, noise } = this;
    const water = new MeshStandardMaterial({ color: 0x0c2a33, roughness: 0.3, metalness: 0, envMapIntensity: 0.1 });
    water.onBeforeCompile = (shader) => {
      shader.uniforms.uGrain = { value: grain };
      shader.uniforms.uTime = time;
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vPond, vRim;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPond = position.xz;\nvRim = uv * 2.0 - 1.0;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>\nuniform sampler2D uGrain;\nuniform float uTime;\nvarying vec2 vPond, vRim;\n${BUMP_GLSL}`)
        .replace('#include <map_fragment>', /* glsl */ `
          float shore = length(vRim) + 0.05 * (texture2D(uGrain, vPond * 0.012).r - 0.5) * 2.0;
          if (shore > 0.99) discard;
          vec3 ripple = relief(uGrain, vPond * 0.045 + uTime * vec2(0.011, 0.007)) + relief(uGrain, vPond * 0.1 - uTime * vec2(0.013, -0.009));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.24, 0.2, 0.13), smoothstep(0.93, 0.99, shore));`)
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = embossed(-vViewPosition, normal, ripple.xy * 0.12);')
        .replace('#include <emissivemap_fragment>', /* glsl */ `#include <emissivemap_fragment>
          // The evening sky lies in it, more so far away.
          float glance = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 3.0);
          totalEmissiveRadiance += (0.04 + 0.75 * glance) * mix(vec3(0.26, 0.4, 0.58), vec3(0.8, 0.62, 0.5), glance * 0.6) * (0.75 + 0.3 * ripple.z) * step(shore, 0.96);`);
    };
    const lake = new Mesh(new CircleGeometry(1, 72).rotateX(-Math.PI / 2).scale(POND.a, 1, POND.b).translate(POND.x, 0.015, POND.z), water);
    lake.name = 'Pond';
    // Jets that leap over the planks from one side to the other.
    const [from, to] = track.lake;
    const jets: BufferGeometry[] = [];
    const spot = KartTrack.createSpot();
    for (let s = from + 18; s < to - 10; s += 21) {
      for (const shift of [-0.8, 0, 0.8]) {
        track.sample(s + shift * 1.4, spot);
        const path: Vector3[] = [];
        for (let k = 0; k <= 10; k++) {
          const t = k / 10;
          const lat = (t * 2 - 1) * 7.6 * (shift === 0 ? 1 : -1);
          path.push(new Vector3(spot.x - spot.tz * lat, 0.1 + 22 * t * (1 - t) + 0.3 * shift, spot.z + spot.tx * lat));
        }
        jets.push(new TubeGeometry(new CatmullRomCurve3(path), 26, 0.1, 6));
      }
    }
    const jet = new Mesh(mergeGeometries(jets), new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uTime: time },
      vertexShader: 'varying vec2 vAt;\nvarying float vRim;\nvoid main() { vAt = uv; vec4 p = modelViewMatrix * vec4(position + normal * 0.09 * uv.x, 1.0); vRim = abs(dot(normalize(normalMatrix * normal), normalize(-p.xyz))); gl_Position = projectionMatrix * p; }',
      fragmentShader: /* glsl */ `
        uniform float uTime;
        varying vec2 vAt;
        varying float vRim;
        float hash(float n) { return fract(sin(n * 91.7) * 43758.5453); }
        void main() {
          float flow = vAt.x * 26.0 - uTime * 11.0;
          float broken = mix(1.0, 0.35 + 0.65 * hash(floor(flow) + floor(vAt.y * 5.0) * 7.0), 0.3 + 0.7 * vAt.x);
          gl_FragColor = vec4(mix(vec3(0.62, 0.8, 0.88), vec3(1.0), vRim * broken), (0.25 + 0.5 * vRim) * broken);
          #include <colorspace_fragment>
        }`,
    }));
    jet.renderOrder = 5;
    jet.name = 'Jets';
    // Lamps along the planks, reeds on the shore.
    const kit = new SignKit();
    for (const { m, side, s } of this.beside([from + 6, to - 4], 13, HALF_WIDTH + 0.55)) {
      if (Math.round(s) % 2 === (side > 0 ? 0 : 1)) continue;
      kit.box(m, [0.1, 3.4, 0.1], [0, 1.7, 0], STEEL);
      kit.box(m, [0.34, 0.4, 0.34], [0, 3.5, 0], 0xfff0cf);
      kit.box(m, [0.42, 0.06, 0.42], [0, 3.73, 0], STEEL);
    }
    const blade = new ConeGeometry(0.035, 1.7, 3, 1, true).translate(0, 0.85, 0);
    const reeds = new InstancedMesh(blade, new MeshStandardMaterial({ color: 0x6b7038, roughness: 0.9 }), 700);
    const m = new Matrix4();
    let n = 0;
    for (let d = 0; n < 700 && d < 3000; d++) {
      const clump = Math.floor(d / 14);
      const a = noise.hash(clump * 5 + 1) * Math.PI * 2;
      const r = 0.9 + 0.07 * noise.hash(clump * 5 + 2);
      const x = POND.x + Math.cos(a) * POND.a * r + (noise.hash(d * 3) - 0.5) * 3;
      const z = POND.z + Math.sin(a) * POND.b * r + (noise.hash(d * 3 + 1) - 0.5) * 3;
      if (this.road(x, z, HALF_WIDTH + 1.2)) continue;
      const h = 0.7 + 0.7 * noise.hash(d * 3 + 2);
      reeds.setMatrixAt(n++, m.makeRotationZ((noise.hash(d * 7) - 0.5) * 0.3).scale(new Vector3(1, h, 1)).setPosition(x, 0, z));
    }
    reeds.count = n;
    reeds.name = 'Reeds';
    return [lake, reeds, jet, this.site(kit, 'Pier')];
  }

  // ----------------------------------------------------------------------------------------------------------- wood

  /** Stacks of felled trunks between the trees, and gates of trunks over the road. */
  private logs(): Mesh[] {
    const { track, noise } = this;
    const kit = new SignKit();
    const trunk = (m: Matrix4, r: number, length: number, x: number, y: number, z: number, upright = false): void => {
      const g = new CylinderGeometry(r, r * 1.06, length, 9);
      if (!upright) g.rotateZ(Math.PI / 2);
      kit.shape(g.translate(x, y, z), m, noise.hash(Math.round((x + y * 7 + z * 3) * 50) & 1023) > 0.5 ? 0x4a3524 : 0x5b4330);
    };
    let n = 0;
    for (const { m, x, z } of this.beside(track.wood, 23, HALF_WIDTH + 3.4)) {
      if (n++ % 3 === 1 || this.road(x, z, HALF_WIDTH + 2.6)) continue;
      for (let row = 0; row < 3; row++) for (let k = 0; k < 4 - row; k++) trunk(m, 0.3, 5.4, 0, 0.3 + row * 0.53, (k - (3 - row) / 2) * 0.62);
    }
    const spot = KartTrack.createSpot();
    for (let s = track.wood[0] + 24; s < track.wood[1] - 10; s += 88) {
      track.sample(s, spot);
      const m = new Matrix4().makeRotationY(Math.atan2(-spot.tx, -spot.tz)).setPosition(spot.x, spot.y, spot.z);
      for (const side of [-1, 1]) for (const back of [0, 0.75]) trunk(m, 0.27, 7.4, side * (HALF_WIDTH + 0.9), 2.7, -back, true);
      for (const y of [5.7, 6.3]) trunk(m, 0.25, 12.6, 0, y, -0.37);
      kit.board(m.clone().multiply(new Matrix4().makeTranslation(0, 5.1, 0.1)), 4.6, 0.95, [BRAND.brace, BRAND.millbrooks][Math.floor(s / 88) % 2]!);
      kit.box(m, [4.8, 1.1, 0.12], [0, 5.1, 0.02], 0x33251a);
    }
    return [this.site(kit, 'Logs')];
  }

  // ------------------------------------------------------------------------------------------------------------ ice

  private ice(grain: DataTexture): Mesh[] {
    const { track, noise, time } = this;
    const [from, to] = track.ice.map((s) => Math.round(s / track.spacing)) as [number, number];
    const arch: [number, number][] = [];
    const steps = 16;
    for (let k = 0; k <= steps; k++) {
      const a = Math.PI * (k / steps);
      arch.push([-Math.cos(a) * ICE.wide, Math.max(-1.8, Math.sin(a) ** 0.8 * ICE.high)]);
    }
    arch[0] = [-ICE.wide, -1.8];
    arch[steps] = [ICE.wide, -1.8];
    const shell = sweep(track, arch, from, to);
    const at = shell.attributes.position!;
    // Bulges; the feet stay where they are.
    for (let v = 0; v < at.count; v++) {
      const k = v % (steps + 1);
      if (k < 2 || k > steps - 2) continue;
      const [x, y, z] = [at.getX(v), at.getY(v), at.getZ(v)];
      at.setY(v, y + 0.55 * noise.simplex2(x * 0.22, z * 0.22 + k));
    }
    shell.computeVertexNormals();
    const ice = new Mesh(shell, new ShaderMaterial({
      side: 2,
      uniforms: { uGrain: { value: grain }, uTime: time },
      vertexShader: 'attribute vec3 aWay;\nvarying vec3 vAt, vN, vView;\nvarying float vS;\nvoid main() { vAt = position; vS = aWay.y; vec4 p = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vView = -p.xyz; gl_Position = projectionMatrix * p; }',
      fragmentShader: /* glsl */ `
        uniform sampler2D uGrain;
        uniform float uTime;
        varying vec3 vAt, vN, vView;
        varying float vS;
        void main() {
          vec2 wall = vec2(vAt.x + vAt.z * 0.7, vAt.y * 1.2);
          vec3 big = vec3(smoothstep(0.25, 0.75, texture2D(uGrain, wall * 0.021).r));
          vec3 fine = texture2D(uGrain, wall * 0.11).rrr;
          vec3 n = normalize(vN);
          vec3 v = normalize(vView);
          float rim = pow(1.0 - abs(dot(n, v)), 2.5);
          float up = clamp(vAt.y / ${ICE.high.toFixed(1)}, 0.0, 1.0);
          vec3 colour;
          if (gl_FrontFacing) {
            // Snow on the outside.
            colour = vec3(0.72, 0.76, 0.84) * (0.5 + 0.5 * up) * (0.75 + 0.4 * big.z);
          } else {
            // Daylight that comes through the roof, lamps frozen into the walls.
            float hoop = abs(fract(vS / 13.0) - 0.5) * 13.0;
            float lamp = exp(-hoop * hoop * 0.5);
            colour = mix(vec3(0.012, 0.075, 0.14), vec3(0.09, 0.32, 0.47), pow(up, 0.8) * (0.4 + 0.9 * big.z));
            float crack = 1.0 - smoothstep(0.0, 0.03, abs(big.z - 0.5 + 0.12 * (fine.z - 0.5)));
            colour += crack * vec3(0.05, 0.1, 0.115) + rim * vec3(0.3, 0.55, 0.66);
            colour += lamp * mix(vec3(0.15, 0.55, 0.9), vec3(0.5, 0.25, 0.85), 0.5 + 0.5 * sin(floor(vS / 13.0) * 1.3)) * (0.6 + 0.35 * fine.z);
            float glint = step(0.985, fract(sin(dot(floor(wall * 9.0), vec2(127.1, 311.7))) * 43758.5453));
            colour += glint * (0.5 + 0.5 * sin(uTime * 3.0 + wall.x * 20.0)) * 0.3 * (1.0 - smoothstep(6.0, 16.0, length(vView)));
          }
          gl_FragColor = vec4(colour, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }));
    ice.name = 'IceTunnel';
    // Crystals along the walls and hanging from the roof.
    const spots: Matrix4[] = [];
    let d = 0;
    for (const { x, z, side, s } of this.beside(track.ice, 2.3, HALF_WIDTH + 0.85)) {
      if (noise.hash(d++) < 0.35) continue;
      const y = track.sample(s, KartTrack.createSpot()).y;
      const h = 0.5 + 1.5 * noise.hash(d++);
      spots.push(new Matrix4().makeRotationZ((noise.hash(d++) - 0.5) * 0.5).multiply(new Matrix4().makeRotationY(d)).scale(new Vector3(0.3, h, 0.3)).setPosition(x, y + h * 0.4, z));
      if (noise.hash(d++) < 0.45) continue;
      const spot = track.sample(s, KartTrack.createSpot());
      const lat = side * 3 * noise.hash(d++);
      spots.push(new Matrix4().makeRotationX(Math.PI).scale(new Vector3(0.13, 0.9 + noise.hash(d++), 0.13)).setPosition(spot.x - spot.tz * lat, y + ICE.high - 0.5 - Math.abs(lat) * 0.12, spot.z + spot.tx * lat));
    }
    const crystals = new InstancedMesh(new OctahedronGeometry(1, 0), new MeshStandardMaterial({ color: 0x9fd6ea, roughness: 0.12, metalness: 0.1, emissive: 0x1d6f96, emissiveIntensity: 0.55, flatShading: true }), spots.length);
    spots.forEach((p, i) => crystals.setMatrixAt(i, p));
    crystals.name = 'Crystals';
    return [ice, crystals];
  }

  // ----------------------------------------------------------------------------------------------------------- town

  /** Four fronts of houses side by side, and the same with only the lit windows. */
  private static fronts(): readonly [Picture, Picture] {
    const [w, h] = [256, 512];
    const make = (): readonly [HTMLCanvasElement, CanvasRenderingContext2D] => {
      const c = document.createElement('canvas');
      c.width = w * 4;
      c.height = h;
      return [c, c.getContext('2d')!];
    };
    const [day, g] = make();
    const [night, e] = make();
    e.fillStyle = '#000';
    e.fillRect(0, 0, w * 4, h);
    const walls = ['#8a4a37', '#d8cdb6', '#a7a094', '#6f3a30'];
    const wood = ['#1f3b33', '#5b2622', '#20344d', '#e4dfd2'];
    walls.forEach((wall, k) => {
      const x0 = k * w;
      g.fillStyle = wall;
      g.fillRect(x0, 0, w, h);
      // Courses of brick or stone.
      g.fillStyle = 'rgb(0 0 0 / 0.13)';
      const course = k === 1 || k === 2 ? 26 : 9;
      for (let y = 0; y < h; y += course) {
        g.fillRect(x0, y, w, k === 1 || k === 2 ? 2 : 1.4);
        for (let x = (y / course) % 2 === 0 ? 0 : course; x < w; x += course * 2) g.fillRect(x0 + x, y, k === 1 || k === 2 ? 2 : 1.2, course);
      }
      g.fillStyle = '#6f6b64';
      g.fillRect(x0, h - 26, w, 26);
      const window = (x: number, y: number, ww: number, hh: number, lit: boolean): void => {
        g.fillStyle = '#d9d3c4';
        g.fillRect(x0 + x - 7, y - 9, ww + 14, hh + 17);
        g.fillStyle = lit ? '#e8b765' : '#26323d';
        g.fillRect(x0 + x, y, ww, hh);
        g.fillStyle = wood[k]!;
        for (const [a, b, c, d] of [[0, 0, ww, 4], [0, hh - 4, ww, 4], [0, 0, 4, hh], [ww - 4, 0, 4, hh], [ww / 2 - 2, 0, 4, hh], [0, hh * 0.36, ww, 4]] as const) g.fillRect(x0 + x + a, y + b, c, d);
        if (!lit) return;
        e.fillStyle = '#e09a45';
        e.fillRect(x0 + x + 4, y + 4, ww / 2 - 6, hh - 8);
        e.fillRect(x0 + x + ww / 2 + 2, y + 4, ww / 2 - 6, hh - 8);
      };
      for (let floor = 0; floor < 3; floor++) for (let c = 0; c < 3; c++) window(24 + c * 78, 34 + floor * 112, 50, 74, (floor * 3 + c * 5 + k * 7) % 4 < 2);
      // A shop with an awning, or a door between two windows.
      if (k % 2 === 0) {
        window(18, 386, 136, 92, true);
        for (let s = 0; s < 9; s++) {
          g.fillStyle = s % 2 === 0 ? wood[k]! : '#e9e2d0';
          g.fillRect(x0 + 8 + s * 17.5, 362, 17.5, 26);
        }
      } else {
        window(22, 392, 50, 78, false);
        window(100, 392, 50, 78, true);
      }
      g.fillStyle = '#d9d3c4';
      g.fillRect(x0 + 172, 376, 66, 136);
      g.fillStyle = wood[k]!;
      g.fillRect(x0 + 180, 388, 50, 124);
      g.fillStyle = '#c79a3b';
      g.fillRect(x0 + 222, 452, 4, 10);
    });
    return [new Picture(day, SRGBColorSpace, 4), new Picture(night, SRGBColorSpace, 4)];
  }

  private town(): Mesh[] {
    const { track, noise } = this;
    const kit = new SignKit();
    const parts: BufferGeometry[] = [];
    const tint = (g: BufferGeometry, colour: number, front?: number): BufferGeometry => {
      const count = g.attributes.position!.count;
      const rgb = new Float32Array(count * 3);
      const c = new Color(colour);
      for (let i = 0; i < count; i++) c.toArray(rgb, i * 3);
      g.setAttribute('color', new BufferAttribute(rgb, 3));
      const uv = g.attributes.uv!;
      // Plain walls and roofs take one light spot of the picture.
      for (let i = 0; i < uv.count; i++) {
        if (front === undefined) uv.setXY(i, 0.27, 0.985);
        else uv.setXY(i, (front + uv.getX(i)) / 4, uv.getY(i));
      }
      return g;
    };
    const roofs = [0x3a3f47, 0x5e3a30, 0x33373d];
    const sides = [0x9a5f4a, 0xd8cdb6, 0xa7a094, 0x8a5044];
    const deep = 6.5;
    const taken: [number, number][] = [];
    let d = 0;
    for (const { m, x, z } of this.beside(track.town, 6.3, HALF_WIDTH + 2.4 + deep / 2)) {
      if (this.road(x, z, HALF_WIDTH + 0.9 + deep / 2 + 0.6) || taken.some(([a, b]) => Math.hypot(a - x, b - z) < 5.7)) continue;
      taken.push([x, z]);
      const kind = Math.floor(noise.hash(d++) * 3.99);
      const wide = 6.2;
      const high = 8.4 + 2.4 * noise.hash(d++);
      const put = (g: BufferGeometry): void => void parts.push(g.applyMatrix4(m));
      put(tint(new BoxGeometry(wide, high, deep - 0.04).toNonIndexed().translate(0, high / 2, -0.02), sides[kind]!));
      put(tint(new PlaneGeometry(wide, high).toNonIndexed().translate(0, high / 2, deep / 2), 0xffffff, kind));
      // Stepped gable or a plain slope.
      const roof = roofs[Math.floor(noise.hash(d++) * 3)]!;
      const ridge = 2.6;
      if (kind % 3 === 0) {
        for (let k = 0; k < 4; k++) put(tint(new BoxGeometry(wide * (1 - k * 0.24), ridge / 3.4, 0.4).toNonIndexed().translate(0, high + (k + 0.5) * (ridge / 3.4), deep / 2 - 0.2), sides[kind]!));
        put(tint(new CylinderGeometry(0.01, wide * 0.5, ridge, 4, 1).toNonIndexed().rotateY(Math.PI / 4).scale(1.3, 0.92, 1.3 * (deep / wide)).translate(0, high + ridge * 0.46, -0.1), roof));
      } else {
        for (const side of [-1, 1]) put(tint(new BoxGeometry(wide + 0.2, 0.14, 4.25).toNonIndexed().rotateX(side * 0.66).translate(0, high + ridge / 2 - 0.05, side * 1.62), roof));
        for (const side of [-1, 1]) {
          const gable = new CylinderGeometry(deep / 2 / 0.866, deep / 2 / 0.866, 0.08, 3, 1).toNonIndexed().rotateX(Math.PI / 2).rotateZ(Math.PI).rotateY(Math.PI / 2);
          gable.computeBoundingBox();
          const box = gable.boundingBox!;
          put(tint(gable.scale(1, ridge / (box.max.y - box.min.y), deep / (box.max.z - box.min.z)).translate(side * (wide / 2 - 0.05), high + ridge / 3, 0), sides[kind]!));
        }
      }
      put(tint(new BoxGeometry(0.7, 1.7, 0.7).toNonIndexed().translate(wide * 0.28, high + ridge * 0.8, -1), 0x7a4a3a));
    }
    // The church on the inside of the bend at the end of the street.
    const church = new Matrix4().makeTranslation(28, 0, 161);
    for (const [w, h, l, y, z, colour] of [[6, 19, 6, 9.5, 0, 0xa7a094], [8, 9, 15, 4.5, 10, 0xb3ac9f], [6.4, 0.5, 6.4, 19, 0, 0x8f897e]] as const) parts.push(tint(new BoxGeometry(w, h, l).toNonIndexed().translate(0, y, z), colour).applyMatrix4(church));
    parts.push(tint(new ConeGeometry(4.3, 11, 4, 1).toNonIndexed().rotateY(Math.PI / 4).translate(0, 24.6, 0), 0x3a3f47).applyMatrix4(church));
    for (const p of parts) p.deleteAttribute('normal');
    const shape = mergeGeometries(parts);
    shape.computeVertexNormals();
    const [day, night] = KartZones.fronts();
    const houses = new Mesh(shape, weather(new MeshStandardMaterial({ map: day, emissiveMap: night, emissive: 0xffffff, emissiveIntensity: 1.3, vertexColors: true, roughness: 0.85, side: 2 }), { splash: 0.6, dirt: 0.4 }));
    houses.receiveShadow = true;
    houses.name = 'Houses';
    // Strings of lamps across the street.
    const bulbs: Vector3[] = [];
    const spot = KartTrack.createSpot();
    for (let s = track.town[0] + 4; s < track.town[1]; s += 11) {
      track.sample(s, spot);
      for (let k = 0; k <= 14; k++) {
        const t = (k / 14) * 2 - 1;
        const lat = t * (HALF_WIDTH + 2);
        bulbs.push(new Vector3(spot.x - spot.tz * lat, 5.3 + 1.1 * t * t, spot.z + spot.tx * lat));
      }
      const m = new Matrix4().makeRotationY(Math.atan2(spot.tx, spot.tz)).setPosition(spot.x, 0, spot.z);
      for (let k = 0; k < 6; k++) {
        const [a, b] = [(k / 6) * 2 - 1, ((k + 1) / 6) * 2 - 1];
        const [ya, yb] = [5.36 + 1.1 * a * a, 5.36 + 1.1 * b * b];
        const run = ((b - a) * (HALF_WIDTH + 2));
        kit.box(m.clone().multiply(new Matrix4().makeTranslation(((a + b) / 2) * (HALF_WIDTH + 2), (ya + yb) / 2, 0)), [Math.hypot(run, yb - ya), 0.03, 0.03], [0, 0, 0], STEEL, Math.atan2(yb - ya, run));
      }
    }
    return [houses, this.bulbs(bulbs, 0.085, () => new Color(0xffc56b).multiplyScalar(2.6)), this.site(kit, 'Strings')];
  }

  private bulbs(places: readonly Vector3[], size: number, colour: (i: number) => Color): InstancedMesh {
    const mesh = new InstancedMesh(new SphereGeometry(size, 6, 5), new MeshBasicMaterial(), places.length);
    const m = new Matrix4();
    places.forEach((p, i) => {
      mesh.setMatrixAt(i, m.makeTranslation(p.x, p.y, p.z));
      mesh.setColorAt(i, colour(i));
    });
    mesh.name = 'Bulbs';
    return mesh;
  }

  // ----------------------------------------------------------------------------------------------------------- fair

  /** The turning part stands in its own group; its cabins hang straight down. */
  private bigWheel(): InstancedMesh {
    const kit = new SignKit();
    const m = new Matrix4();
    const lights: Vector3[] = [];
    for (const side of [-0.9, 0.9]) {
      for (const r of [12.4, 9.6]) kit.shape(new TorusGeometry(r, 0.13, 5, 48).translate(0, 0, side), m, PALE);
      for (let k = 0; k < 16; k++) kit.box(new Matrix4().makeRotationZ((k / 16) * Math.PI * 2), [12.4, 0.12, 0.12], [6.2, 0, side], PALE);
      for (let k = 0; k < 64; k++) lights.push(new Vector3(Math.cos((k / 64) * Math.PI * 2) * 12.4, Math.sin((k / 64) * Math.PI * 2) * 12.4, side * 1.2));
      for (let k = 0; k < 16; k++) for (const r of [3, 5, 7]) lights.push(new Vector3(Math.cos((k / 16) * Math.PI * 2) * r, Math.sin((k / 16) * Math.PI * 2) * r, side * 1.15));
    }
    kit.shape(new CylinderGeometry(1, 1, 2.6, 16).rotateX(Math.PI / 2), m, 0xa8241c);
    this.wheel.add(this.site(kit, 'BigWheel'), this.bulbs(lights, 0.13, (i) => new Color().setHSL((i % 16) / 16, 0.85, 0.55).multiplyScalar(2)));
    const cabin = mergeGeometries([new BoxGeometry(1.7, 0.9, 1.5).translate(0, -0.5, 0), new BoxGeometry(1.8, 0.1, 1.6).translate(0, 0.9, 0), ...[-0.8, 0.8].flatMap((x) => [-0.7, 0.7].map((z) => new BoxGeometry(0.07, 1.1, 0.07).translate(x, 0.4, z)))]);
    const cabins = new InstancedMesh(cabin, new MeshStandardMaterial({ roughness: 0.45 }), 16);
    for (let i = 0; i < 16; i++) cabins.setColorAt(i, new Color([0xa8241c, 0xe8e2d2, 0x1d3f66, 0xc79a3b][i % 4]!));
    cabins.frustumCulled = false;
    cabins.name = 'Cabins';
    return cabins;
  }

  private fair(): (Mesh | Group)[] {
    const kit = new SignKit();
    const { noise, track } = this;
    // The big wheel faces the way in.
    const big = new Group();
    big.position.set(FAIR.x - 2, 14.4, FAIR.z + 4);
    big.rotation.y = 0.5;
    const legs = new SignKit();
    const m = new Matrix4();
    for (const side of [-1, 1]) for (const lean of [-0.38, 0.38]) legs.box(m, [0.5, 15.4, 0.4], [Math.sin(lean) * 7.2, -7.2, side * 1.9], 0x1d3f66, lean);
    legs.box(m, [13, 0.6, 5.4], [0, -14.2, 0], STEEL);
    legs.board(new Matrix4().makeTranslation(0, -12.6, 2.9), 8, 2, BRAND.brace);
    big.add(this.wheel, this.cabins, this.site(legs, 'WheelLegs'));
    // Striped tents and stalls beside the road.
    const stripes: BufferGeometry[] = [];
    const tent = (x: number, z: number, r: number, h: number, colour: number): void => {
      const n = 16;
      for (const [low, high, top, bottom] of [[0, h * 0.5, r, r], [h * 0.5, h, 0.05, r * 1.12]] as const) {
        const g = new CylinderGeometry(top, bottom, high - low, n, 1, true).toNonIndexed().translate(x, (low + high) / 2, z);
        const rgb = new Float32Array(g.attributes.position!.count * 3);
        const [a, b] = [new Color(colour), new Color(0xe8e2d2)];
        for (let v = 0; v < rgb.length / 3; v++) (Math.floor(v / 6) % 2 === 0 ? a : b).toArray(rgb, v * 3);
        g.setAttribute('color', new BufferAttribute(rgb, 3));
        stripes.push(g);
      }
    };
    tent(FAIR.x + 11, FAIR.z - 15, 6, 8, 0xa8241c);
    tent(FAIR.x - 18, FAIR.z - 17, 4.4, 6, 0x1d3f66);
    let d = 0;
    const lights: Vector3[] = [];
    for (const { m: place, x, z } of this.beside(track.fair, 17, HALF_WIDTH + 4.2)) {
      if (this.road(x, z, HALF_WIDTH + 3) || Math.hypot(x - FAIR.x, z - FAIR.z) < 10) continue;
      const colour = [0xa8241c, 0x1d3f66, 0xb8862c, 0x1f5a52][d++ % 4]!;
      if (noise.hash(d * 3) < 0.35) {
        tent(x, z, 2.6, 4.6, colour);
        continue;
      }
      // A stall with an awning, open towards the road.
      kit.box(place, [5, 1.05, 0.2], [0, 0.52, 1.4], colour);
      for (let k = 0; k < 8; k++) kit.box(place, [0.625, 2.9, 0.15], [-2.19 + k * 0.625, 1.45, -1.4], k % 2 === 0 ? colour : 0xcfc8b6);
      for (const side of [-2.45, 2.45]) {
        kit.box(place, [0.12, 1.05, 2.8], [side, 0.52, 0], colour);
        kit.box(place, [0.12, 2.9, 0.12], [side, 1.45, 1.4], 0xe8e2d2);
      }
      for (let k = 0; k < 10; k++) kit.box(place, [0.53, 0.08, 3.5], [-2.4 + k * 0.533, 3, 0.3], k % 2 === 0 ? colour : 0xe8e2d2);
      kit.board(place.clone().multiply(new Matrix4().makeTranslation(0, 3.55, 1.7)), 3.8, 0.95, [BRAND.popcorn, BRAND.kimchi, BRAND.seoul, BRAND.carter][d % 4]!);
      for (let k = 0; k < 8; k++) lights.push(new Vector3(-2.4 + k * 0.686, 2.9, 2.06).applyMatrix4(place));
    }
    // Strings of coloured lamps over the road.
    const spot = KartTrack.createSpot();
    for (let s = track.fair[0]; s < track.fair[1]; s += 19) {
      track.sample(s, spot);
      const g = new Matrix4().makeRotationY(Math.atan2(spot.tx, spot.tz)).setPosition(spot.x, spot.y, spot.z);
      for (const side of [-1, 1]) kit.box(g, [0.14, 6.4, 0.14], [side * (HALF_WIDTH + 0.8), 3.2, 0], PALE);
      for (let k = 0; k <= 16; k++) {
        const t = (k / 16) * 2 - 1;
        lights.push(new Vector3(t * (HALF_WIDTH + 0.8), 5.1 + 1.2 * t * t, 0).applyMatrix4(g));
      }
    }
    const canvas = mergeGeometries(stripes);
    canvas.computeVertexNormals();
    const tents = new Mesh(canvas, new MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: 2 }));
    tents.receiveShadow = true;
    tents.name = 'Tents';
    return [big, tents, this.site(kit, 'Stalls'), this.bulbs(lights, 0.1, (i) => new Color().setHSL([0.12, 0.98, 0.55, 0.33][i % 4]!, 0.8, 0.55).multiplyScalar(2.2))];
  }

  // -------------------------------------------------------------------------------------------- corkscrew and looping

  private tower(): Mesh[] {
    const kit = new SignKit();
    const top = TOWER.turns * TOWER.rise + 6;
    const lights: Vector3[] = [];
    const here = new Matrix4().makeTranslation(TOWER.x, 0, TOWER.z);
    kit.shape(new CylinderGeometry(1.5, 1.9, top, 20).translate(0, top / 2, 0), here, 0x1d3f66);
    kit.shape(new CylinderGeometry(3.4, 3.4, 0.5, 28).translate(0, top, 0), here, 0xc79a3b);
    // Arms that carry the road, one every eighth of a turn.
    for (let k = 0; k <= TOWER.turns * 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const y = 0.25 + (k / 8) * TOWER.rise - 0.62;
      if (y < 0.6) continue;
      const arm = here.clone().multiply(new Matrix4().makeRotationY(Math.PI / 2 - a));
      kit.box(arm, [TOWER.r + 3.6, 0.3, 0.36], [(TOWER.r + 3.6) / 2 + 0.6, y, 0], PALE);
      kit.box(arm, [TOWER.r * 0.8, 0.2, 0.24], [TOWER.r * 0.42 + 1, y - 1.1, 0], STEEL, 0.17);
    }
    for (let k = 0; k < 130; k++) lights.push(new Vector3(TOWER.x + Math.cos(k * 0.42) * 1.95, 0.6 + (k / 130) * (top - 1), TOWER.z + Math.sin(k * 0.42) * 1.95));
    for (let k = 0; k < 4; k++) kit.board(here.clone().multiply(new Matrix4().makeRotationY((k * Math.PI) / 2)).multiply(new Matrix4().makeTranslation(0, top + 1.6, 2.3)), 4.5, 1.12, BRAND.brace);
    for (let k = 0; k < 4; k++) kit.box(here.clone().multiply(new Matrix4().makeRotationY((k * Math.PI) / 2)), [4.7, 1.3, 0.1], [0, top + 1.6, 2.22], 0x14161a);
    return [this.site(kit, 'Tower'), this.bulbs(lights, 0.11, (i) => new Color().setHSL(0.1 + 0.5 * (i / 130), 0.9, 0.55).multiplyScalar(2.2))];
  }

  /** The back of the looping, lines of light along its edges that run ahead of the kart, and the frame it hangs in. */
  private looping(): Mesh[] {
    const { track, time } = this;
    const [from, to] = [Math.ceil(track.loop[0] / track.spacing) - 6, Math.floor(track.loop[1] / track.spacing) + 6];
    const w = HALF_WIDTH + 0.31;
    const back: Section = [[-w, -0.34], [-w * 0.6, -0.5], [w * 0.6, -0.5], [w, -0.34]];
    const under = new Mesh(sweep(track, back, from, to), new MeshStandardMaterial({ color: 0x23272d, roughness: 0.5, metalness: 0.4, side: 2 }));
    under.name = 'LoopBack';
    const strips = [-1, 1].map((side) => {
      const line: Section = [[side * (w + 0.02), 0.36], [side * (w + 0.16), 0.36], [side * (w + 0.16), 0.16]];
      return sweep(track, line, from - 80, to + 20);
    });
    const glow = new Mesh(mergeGeometries(strips), new ShaderMaterial({
      side: 2,
      uniforms: { uTime: time },
      vertexShader: 'attribute vec3 aWay;\nvarying float vS;\nvoid main() { vS = aWay.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: /* glsl */ `
        uniform float uTime;
        varying float vS;
        void main() {
          float run = fract(vS / 9.0 - uTime * 2.6);
          vec3 hue = clamp(abs(fract(vS / 70.0 + vec3(0.0, 0.667, 0.333)) * 6.0 - 3.0) - 1.0, 0.0, 1.0);
          gl_FragColor = vec4(mix(hue, vec3(1.0), 0.25) * (0.45 + 2.2 * smoothstep(0.55, 1.0, run)), 1.0);
          #include <colorspace_fragment>
        }`,
    }));
    glow.name = 'LoopGlow';
    const kit = new SignKit();
    const lie = new Matrix4();
    // Ribs on the back, and from the sides of every third one a post to the ground.
    for (let i = from + 10, n = 0; i < to - 8; i += 7, n++) {
      track.frame(i * track.spacing, 0, 0, lie);
      kit.box(lie, [w * 2 + 0.5, 0.36, 0.22], [0, -0.62, 0], 0xa8241c);
    }
    const mid = (track.loop[0] + track.loop[1]) / 2;
    const crown = track.frame(mid, 0, 0, new Matrix4()).elements;
    const [cx, cy, cz] = [crown[12]!, crown[13]!, crown[14]!];
    // Two masts beside the ring with a beam over it.
    for (const [z, lean] of [[cz - 14.5, 1], [cz + 14.5, -1]] as const) {
      for (const x of [-7.5, 7.5]) {
        const m = new Matrix4().makeTranslation(cx, 0, z);
        kit.box(m, [0.6, cy + 2.6, 0.6], [x * 0.55, (cy + 2.6) / 2, 0], STEEL, (x > 0 ? 1 : -1) * 0.18);
      }
      for (const y of [5, 10.5, 16]) kit.box(new Matrix4().makeTranslation(cx, 0, z), [0.36, 0.36, 9.6 - y * 0.32], [0, y, 0], STEEL);
      kit.box(new Matrix4().makeTranslation(cx, cy + 1.4, z + lean * 0.4), [8.4, 0.4, 0.8], [0, 0, 0], STEEL);
    }
    for (const x of [-2.2, 2.2]) kit.box(new Matrix4().makeTranslation(cx + x, cy + 1.6, cz), [0.4, 0.7, 29.6], [0, 0, 0], STEEL);
    for (const [turn, side] of [[Math.PI / 2, 1], [-Math.PI / 2, -1]] as const) {
      const m = new Matrix4().makeRotationY(turn).setPosition(cx + side * 2.6, cy + 3.3, cz);
      kit.board(m, 11, 2.75, BRAND.brace);
      kit.box(m, [11.3, 3, 0.16], [0, 0, -0.1], 0x14161a);
    }
    // Posters where the run-up begins.
    const m = new Matrix4().makeRotationY(Math.PI / 2).setPosition(cx - 24, 3.6, 36.5);
    kit.board(m, 8.6, 4.84, POSTER.stanceRacing);
    kit.box(m, [8.9, 5.1, 0.1], [0, 0, -0.08], 0x14161a);
    return [under, glow, this.site(kit, 'LoopFrame')];
  }
}
