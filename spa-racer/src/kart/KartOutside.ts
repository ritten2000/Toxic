import type { DataTexture } from 'three';
import { BackSide, Color, Group, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, PlaneGeometry, ShaderMaterial, SphereGeometry, Vector3 } from 'three';
import { fir, LEAF_GLSL, leafPicture } from './KartLeaves.ts';
import { SCATTER_GLSL } from './KartScatter.ts';
import { Noise, WORLD_SEED } from '../core/Noise.ts';
import { SignKit } from '../track/SignKit.ts';
import { BRAND, createSignMaterial, POSTER } from '../track/SponsorBoards.ts';
import { HALF_WIDTH, HALL, TOWER, type KartTrack } from './KartTrack.ts';
import { APRON, areaGlsl, BASIN } from './KartHarbour.ts';
import { PAVED } from './KartTowns.ts';
import { SUGAR_GLSL } from './KartWaffles.ts';
import { SQUARE_GLSL } from './KartSquare.ts';
import { POND } from './KartZones.ts';
import { FAIR } from './KartFair.ts';
import { glades, WOOD_GLSL } from './KartForest.ts';
import { BUMP_GLSL } from './Sweep.ts';

/** Where the sun stands, seen from the ground. */
export const SUN = new Vector3(0.5, 0.47, -0.73).normalize();
const TREES = 1250;
/** Side of the squares in which the trees are drawn together, metres. */
const FIELD = 120;

/** The world round the hall: evening sky, hills, grass and pines. */
/** The field with the humps: seen whole, so no trees on it. */
const clayey = (x: number, z: number): boolean => x > -234 && x < -50 && z > 198 && z < 313;

export class KartOutside {
  readonly group = new Group();
  private readonly sky: Mesh<SphereGeometry, ShaderMaterial>;

  constructor(track: KartTrack, grain: DataTexture) {
    this.sky = KartOutside.dome();
    const kit = new SignKit();
    const m = new Matrix4();
    // The name of the house on the wall that the landing looks away from and the leaning bend looks at.
    m.makeRotationY(Math.PI / 2).setPosition(HALL.x + 0.42, 8.6, 18.5);
    kit.board(m, 14, 3.5, BRAND.brace);
    kit.box(m, [14.4, 3.9, 0.1], [0, 0, -0.08], 0x14161a);
    for (const [x, z, turn, cell] of [[164, -24, -Math.PI / 2, POSTER.stance], [104, -29, 0, POSTER.flavie], [206, 6, -Math.PI / 2, POSTER.daddy], [92, 5, 0, POSTER.kimchi]] as const) {
      m.makeRotationY(turn).setPosition(x, 3.4, z);
      kit.board(m, 8.6, 4.84, cell);
      kit.box(m, [8.9, 5.1, 0.1], [0, 0, -0.08], 0x14161a);
      for (const side of [-3.6, 3.6]) kit.box(m, [0.2, 6, 0.2], [side, -1.5, -0.2], 0x2b2f35);
    }
    const site = new Mesh(kit.build(), createSignMaterial());
    site.name = 'OutsideSigns';
    this.group.add(this.sky, KartOutside.grass(grain), site, ...KartOutside.pines(track));
  }

  /** The sky goes with the camera. */
  update(eye: Vector3, haze: number, air: Color, time = 0, snowing = false, night = 0, late = false): void {
    this.sky.position.copy(eye);
    const { uHaze, uAir, uTime, uSnow, uNight, uLate } = this.sky.material.uniforms;
    uNight!.value = night;
    uLate!.value += ((late ? 1 : 0) - uLate!.value) * 0.06;
    uTime!.value = time;
    uSnow!.value += ((snowing ? 1 : 0) - uSnow!.value) * 0.03;
    uHaze!.value = Math.min(1, Math.max(0, (haze - 0.0016) / 0.0064));
    (uAir!.value as Color).copy(air);
  }

  private static dome(): Mesh<SphereGeometry, ShaderMaterial> {
    const sky = new Mesh(new SphereGeometry(330, 32, 18), new ShaderMaterial({
      side: BackSide,
      depthWrite: false,
      uniforms: { uSun: { value: SUN }, uHaze: { value: 0 }, uTime: { value: 0 }, uSnow: { value: 0 }, uNight: { value: 0 }, uLate: { value: 0 }, uAir: { value: new Color(0xdcc29e) } },
      vertexShader: 'varying vec3 vWay;\nvoid main() { vWay = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: /* glsl */ `
        uniform vec3 uSun, uAir;
        uniform float uHaze, uTime, uSnow, uNight, uLate;
        varying vec3 vWay;
        float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
        }
        float fbm(vec2 p) { return 0.5 * noise(p) + 0.25 * noise(p * 2.1 + 3.0) + 0.125 * noise(p * 4.3 + 7.0) + 0.0625 * noise(p * 8.7); }
        void main() {
          vec3 d = normalize(vWay);
          float up = max(d.y, 0.0);
          float to = max(dot(d, uSun), 0.0);
          vec3 colour = mix(vec3(0.95, 0.72, 0.5), vec3(0.16, 0.32, 0.6), smoothstep(0.0, 0.5, pow(up, 0.62)));
          colour += vec3(1.0, 0.62, 0.3) * (0.35 * pow(to, 6.0) + 0.6 * pow(to, 60.0)) + vec3(9.0, 7.0, 4.6) * smoothstep(0.9993, 0.9997, to);
          vec2 p = d.xz / (up + 0.12) * 1.3;
          float cloud = smoothstep(0.42, 0.72, fbm(p) + 0.1) * smoothstep(0.02, 0.16, up);
          colour = mix(colour, mix(vec3(0.62, 0.56, 0.6), vec3(1.25, 1.05, 0.88), 0.4 + 0.6 * to), cloud * 0.75);
          // Wooded hills in three rows, paler with the distance.
          vec2 turn = normalize(d.xz + 1e-5);
          for (int i = 0; i < 3; i++) {
            float k = float(i);
            float ridge = 0.105 - 0.03 * k + 0.05 * (noise(turn * (3.0 + 2.0 * k) + 40.0 + k * 17.0) - 0.4) + 0.006 * noise(turn * (60.0 + 40.0 * k) + 400.0);
            float hill = 1.0 - smoothstep(ridge - 0.002, ridge + 0.001, d.y);
            colour = mix(colour, mix(vec3(0.34, 0.36, 0.42), vec3(0.055, 0.085, 0.055), (k + 0.6) / 2.6), hill);
          }
          if (uLate > 0.01) {
            // An hour that does not exist: a clear blue day with white clouds above, and the night has begun below.
            vec3 day = mix(vec3(0.3, 0.5, 0.74), vec3(0.055, 0.2, 0.52), smoothstep(0.02, 0.55, up));
            float puff = smoothstep(0.4, 0.66, fbm(p * 1.15 + 11.0 + uTime * 0.004) + 0.06) * smoothstep(0.03, 0.2, up);
            float shade = fbm(p * 1.15 + 11.35) - 0.45;
            day = mix(day, mix(vec3(0.44, 0.53, 0.68), vec3(0.8, 0.82, 0.84), clamp(0.6 - 2.2 * shade, 0.0, 1.0)), puff * 0.92);
            float land = 0.0;
            for (int i = 0; i < 3; i++) land = max(land, 1.0 - smoothstep(0.078 - 0.025 * float(i), 0.084 - 0.025 * float(i), d.y - 0.05 * (noise(turn * (3.0 + 2.0 * float(i)) + 40.0 + float(i) * 17.0) - 0.4)));
            colour = mix(colour, mix(day * 0.72, vec3(0.012, 0.02, 0.04), land), uLate);
          }
          if (uSnow > 0.01) {
            // A sky full of icing sugar: thick, soft clouds lit gold from the side, and flakes in three depths.
            float bank = smoothstep(0.36, 0.62, fbm(p * 0.8 + uTime * 0.012) + 0.02);
            vec3 late = mix(vec3(0.98, 0.6, 0.3), vec3(0.2, 0.3, 0.44), smoothstep(0.02, 0.55, up));
            colour = mix(colour, late + vec3(1.0, 0.55, 0.22) * (0.3 * pow(to, 4.0) + 0.6 * pow(to, 40.0)), uSnow * 0.85);
            float puff = fbm(p * 1.9 + 5.0) - fbm(p * 1.9 + 5.0 + normalize(uSun.xz) * 0.22);
            vec3 heap = mix(vec3(0.3, 0.25, 0.28), vec3(1.25, 0.78, 0.4), clamp(0.42 + 2.6 * puff + 0.4 * pow(to, 3.0), 0.0, 1.0));
            colour = mix(colour, heap, uSnow * 0.8 * bank * smoothstep(0.0, 0.12, up));
            float fall = 0.0;
            for (int i = 0; i < 3; i++) {
              float k = float(i);
              vec2 q = vec2(atan(d.x, d.z) * (16.0 + 11.0 * k), d.y * (18.0 + 12.0 * k) + uTime * (0.9 - 0.12 * k));
              q.x += 0.35 * sin(q.y * 1.3 + k * 2.0);
              vec2 cell = floor(q);
              vec2 spot = vec2(hash(cell + k * 19.0), hash(cell + k * 19.0 + 7.0)) * 0.7 + 0.15;
              fall += (1.0 - smoothstep(0.03, 0.1 - 0.015 * k, length(fract(q) - spot))) * step(0.35, hash(cell + 3.0)) * (0.9 - 0.2 * k);
            }
            colour = mix(colour, vec3(1.5, 1.4, 1.25), uSnow * min(1.0, fall) * 0.8 * smoothstep(0.95, 0.6, d.y));
          }
          if (uNight > 0.01) {
            // Night over the port: the lamps of the town light the clouds from below, and higher up there are stars.
            float bank = smoothstep(0.4, 0.75, fbm(p * 0.7 + uTime * 0.004) + 0.1);
            vec3 dark = mix(vec3(0.115, 0.075, 0.05), vec3(0.008, 0.014, 0.036), smoothstep(0.0, 0.42, pow(up, 0.75)));
            dark += bank * smoothstep(0.03, 0.2, up) * mix(vec3(0.1, 0.066, 0.045), vec3(0.03, 0.034, 0.05), smoothstep(0.1, 0.6, up));
            vec2 sky_ = vec2(atan(d.x, d.z) * 52.0, d.y * 60.0);
            float star = hash(floor(sky_));
            dark += vec3(0.8, 0.88, 1.0) * step(0.93, star) * (1.0 - smoothstep(0.04, 0.12, length(fract(sky_) - 0.5))) * (1.0 - bank) * smoothstep(0.08, 0.3, up) * (0.4 + 0.6 * sin(uTime * 2.0 + star * 900.0) * sin(uTime * 1.3 + star * 400.0) + 0.3);
            dark += vec3(0.8, 0.88, 1.0) * (1.6 * smoothstep(0.9988, 0.9992, to) + 0.12 * pow(to, 90.0) + 0.05 * pow(to, 12.0));
            // The other bank: low and black, with thousands of lamps.
            float bend_ = atan(d.x, d.z);
            float far_ = 0.022 + 0.014 * noise(vec2(bend_ * 9.0, 1.0)) + 0.018 * step(0.72, hash(vec2(floor(bend_ * 60.0), 2.0))) * hash(vec2(floor(bend_ * 60.0), 5.0));
            vec2 lamp_ = vec2(bend_ * 150.0, d.y * 190.0);
            float on_ = step(0.62, hash(floor(lamp_))) * (1.0 - smoothstep(0.1, 0.34, length(fract(lamp_) - 0.5)));
            vec3 shore = vec3(0.012, 0.014, 0.02) + on_ * mix(vec3(1.0, 0.55, 0.2), vec3(0.75, 0.9, 1.0), step(0.7, hash(floor(lamp_) + 9.0))) * 0.9;
            dark = mix(dark, shore, 1.0 - smoothstep(far_ - 0.001, far_ + 0.001, d.y));
            colour = mix(colour, dark, uNight);
          }
          // Haze hides the hills; higher up the sky stays clear.
          colour = mix(colour, uAir * (1.0 + 0.5 * pow(to, 4.0)), uHaze * (1.0 - uNight) * (1.0 - 0.75 * uLate) * 0.85 * (1.0 - smoothstep(0.0, 0.3, d.y)));
          gl_FragColor = vec4(colour, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }));
    sky.renderOrder = -10;
    sky.frustumCulled = false;
    sky.name = 'Sky';
    return sky;
  }

  private static grass(grain: DataTexture): Mesh {
    const material = new MeshStandardMaterial({ color: 0x44532a, roughness: 0.95 });
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uGrain = { value: grain };
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vField;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvField = position.xz;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>\nuniform sampler2D uGrain;\nvarying vec2 vField;\n${BUMP_GLSL}\n${SQUARE_GLSL}\n${SUGAR_GLSL}\n${WOOD_GLSL}`)
        .replace('#include <map_fragment>', /* glsl */ `
          // Nothing under the hall: its own floor lies there.
          if (abs(vField.x) < ${HALL.x.toFixed(1)} && abs(vField.y) < ${HALL.z.toFixed(1)}) discard;
          float drift;
          if (${PAVED.map(([a, b, c, d]) => `(vField.x > ${a.toFixed(1)} && vField.x < ${b.toFixed(1)} && vField.y > ${c.toFixed(1)} && vField.y < ${d.toFixed(1)})`).join(' || ')} || ${areaGlsl(APRON, 'vField')} || ${areaGlsl(BASIN, 'vField')} || onSquare(vField) || sugared(uGrain, vField, drift)) discard;
          vec3 tufts = relief(uGrain, vField * 0.33);
          float patchy = texture2D(uGrain, vField * 0.017).r;
          float worn = smoothstep(0.52, 0.72, texture2D(uGrain, vField * 0.031 + 0.4).r);
          diffuseColor.rgb = mix(diffuseColor.rgb * (0.4 + 0.75 * tufts.z + 0.4 * patchy), vec3(0.2, 0.15, 0.09) * (0.6 + 0.8 * tufts.z), worn * 0.7);
          // Ridden bare round the humps.
          vec2 yard_ = smoothstep(vec2(-232.0, 200.0), vec2(-219.0, 211.0), vField) * smoothstep(vec2(-46.0, 312.0), vec2(-58.0, 302.0), vField);
          float bare = yard_.x * yard_.y * smoothstep(0.34, 0.6, 0.7 * patchy + 0.5 * worn + 0.14);
          diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.3, 0.17, 0.085), vec3(0.2, 0.11, 0.055), patchy) * (0.5 + 0.7 * tufts.z), bare);
          // Needles, dead leaves and moss under the trees.
          float below = wooded(vField) * smoothstep(0.3, 0.55, patchy + 0.35);
          vec3 litter = mix(vec3(0.19, 0.105, 0.05), vec3(0.1, 0.145, 0.035), smoothstep(0.46, 0.6, texture2D(uGrain, vField * 0.052).r)) * (0.35 + 1.1 * tufts.z);
          diffuseColor.rgb = mix(diffuseColor.rgb, litter, below);`)
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = embossed(-vViewPosition, normal, tufts.xy * 0.35);');
    };
    const mesh = new Mesh(new PlaneGeometry(920, 760).rotateX(-Math.PI / 2).translate(-40, -0.06, 0), material);
    mesh.receiveShadow = true;
    mesh.name = 'Grass';
    return mesh;
  }

  private static pines(track: KartTrack): InstancedMesh[] {
    const noise = new Noise(WORLD_SEED + 83);
    const shape = fir(noise);
    const kept = glades(track);
    const spots: [number, number, number][] = [];
    for (let d = 0; spots.length < TREES && d < 9000; d++) {
      // Half of them in the wood that the road runs through.
      const wood = d % 3 !== 0;
      const x = wood ? 90 + (noise.hash(d * 3) - 0.5) * 350 : 45 + (noise.hash(d * 3) - 0.5) * 500;
      const z = wood ? 242 + (noise.hash(d * 3 + 1) - 0.5) * 88 : 60 + (noise.hash(d * 3 + 1) - 0.5) * 460;
      if (Math.abs(x) < HALL.x + 9 && Math.abs(z) < HALL.z + 9) continue;
      if (((x - POND.x) / (POND.a + 4)) ** 2 + ((z - POND.z) / (POND.b + 4)) ** 2 < 1 || (x > FAIR.left && x < FAIR.right && z > FAIR.near && z < FAIR.far) || Math.hypot(x - TOWER.x, z - TOWER.z) < TOWER.r + 10) continue;
      // Between the containers, behind the houses and round the looping nothing grows.
      if ((z < -42 && x > -80) || (z < -2 && x > 60 && x < 204) || z < -118 || (z > 88 && z < 182 && x > -32 && x < 186) || (z > 40 && z < 104 && x > 22 && x < 200) || (Math.abs(x - 118) < 24 && Math.abs(z - 24) < 26)) continue;
      let near = false;
      for (let i = 0; i < track.count && !near; i += 6) {
        // Wide of the book, or the branches come through its walls.
        const cold = track.within([track.comic[0] - 34, track.comic[1] + 12], i * track.spacing);
        near = track.py[i]! > -0.5 && (track.px[i]! - x) ** 2 + (track.pz[i]! - z) ** 2 < (HALF_WIDTH + (cold ? 15 : wood ? 3.6 : 9)) ** 2;
      }
      // In groups, with fields between them.
      if (clayey(x, z) || near || kept.some(([a, c, r]) => Math.hypot(a - x, c - z) < r) || (!wood && noise.simplex2(x * 0.02, z * 0.02) < -0.15)) continue;
      spots.push([x, z, (z > 196 ? 13 : 7) + 10 * noise.hash(d * 3 + 2)]);
    }
    // Beyond the gallery: a park with wide lawns, and trees along its edges only, so that what stands there is seen from afar.
    for (let d = 0, n = 0; n < 170 && d < 2600; d++) {
      const x = -205 - 210 * noise.hash(d * 3 + 30001);
      const z = 40 + 220 * noise.hash(d * 3 + 30002);
      if (clayey(x, z) || (x > FAIR.left && z < FAIR.far) || (x > -372 && z > 88 && z < 212) || noise.simplex2(x * 0.03, z * 0.03) < -0.1) continue;
      spots.push([x, z, 10 + 9 * noise.hash(d * 3 + 30003)]);
      n++;
    }
    const material = new MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: 2 });
    material.defines = { ...material.defines, USE_UV: '' };
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uLeaf = { value: leafPicture() };
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\nuniform sampler2D uLeaf;\n${LEAF_GLSL}`)
        .replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
          vec4 spray = texture2D(uLeaf, max(vUv, vec2(0.0)));
          float needle = step(0.0, vUv.x);
          if (needle > 0.5 && holed(spray, vUv)) discard;
          diffuseColor.rgb *= mix(1.0, 0.5 + spray.g, needle);`)
        .replace('#include <normal_fragment_maps>', 'normal = normalize(vNormal);')
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += scattered(normal, normalize(vViewPosition), diffuseColor.rgb, needle, 0.55);')
        .replace('#include <lights_pars_begin>', `#include <lights_pars_begin>\n${SCATTER_GLSL}`);
    };
    material.customProgramCacheKey = () => 'fir';
    const fields = new Map<string, typeof spots>();
    for (const spot of spots) {
      const key = `${Math.floor(spot[0] / FIELD)},${Math.floor(spot[1] / FIELD)}`;
      const list = fields.get(key);
      if (list) list.push(spot);
      else fields.set(key, [spot]);
    }
    const m = new Matrix4();
    return [...fields.values()].map((list) => {
      const mesh = new InstancedMesh(shape, material, list.length);
      list.forEach(([x, z, h], i) => mesh.setMatrixAt(i, m.makeRotationY(i * 1.7).scale(new Vector3(h, h, h)).setPosition(x, -0.1, z)));
      mesh.name = 'Pines';
      return mesh;
    });
  }
}
