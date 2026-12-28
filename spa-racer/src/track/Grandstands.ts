import {
  BoxGeometry, BufferAttribute, Color, ConeGeometry, CylinderGeometry, DoubleSide, IcosahedronGeometry, MeshStandardMaterial, PlaneGeometry, Vector3, Vector4, type BufferGeometry,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { worldNoise } from '../core/Noise.ts';
import { BOARD_GLSL, BRAND_COUNT, sponsorBoards } from './SponsorBoards.ts';

/** Seating plan of one 12.4 m bay; local -X faces the track. */
export const ROWS = 9;
export const ROW_DEPTH = 0.95;
export const ROW_RISE = 0.55;
/** Height of the first step. */
export const ROW_FLOOR = 1.9;
export const SEATS = 16;
export const SEAT_PITCH = 0.68;
export const SEAT_FROM = -5.75;
const FRONT = -4.1;

export const FLAG_FOOT = new Vector3(-4.3, 10.65, 0);

/** Team-like colour pairs; a run of bays shares one. */
const BLOCKS = [0xc4060f, 0xff7a12, 0x1f4fb4, 0x0f6b4d, 0xe8c420, 0x12a5a0, 0xe9e6dc, 0x7a1f4d];

/** Which part of the dressing a vertex belongs to; the shader treats each differently. */
const PART = { fascia: 0, banner: 1, flag: 2, pole: 3, parasol: 4, lamp: 5, wall: 6, seat: 7 } as const;

/** Black, yellow and red; `x` runs from the pole (0) to the loose end (1). */
const BELGIAN_FLAG = /* glsl */ `
  vec3 belgianFlag(float x) {
    return x < 0.3333 ? vec3(0.012, 0.012, 0.014) : x < 0.6667 ? vec3(0.95, 0.66, 0.04) : vec3(0.8, 0.02, 0.04);
  }`;

const SHARED = /* glsl */ `
  uniform float uTime, uGust, uGloom;
  uniform vec4 uPasser;
  float hash21(vec2 p) { return fract(sin(dot(floor(p * 8.0), vec2(12.9898, 78.233))) * 43758.5453); }`;

/**
 * Materials and geometry that bring the stands to life. Everything moves in the vertex shader from one clock, with a
 * phase hashed from each instance's place, so no buffer is written after loading.
 */
export class Grandstands {
  readonly crowd = new MeshStandardMaterial({ roughness: 0.9, side: DoubleSide });
  readonly structure = new MeshStandardMaterial({ color: 0x8d959b, roughness: 0.75, metalness: 0.15 });
  readonly dressing = new MeshStandardMaterial({ roughness: 0.82, side: DoubleSide });
  private readonly uniforms = {
    uTime: { value: 0 },
    uGust: { value: 0 },
    uGloom: { value: 0 },
    /** Passing car: x, z and its excitement 0..1. */
    uPasser: { value: new Vector4() },
  };

  constructor() {
    this.crowd.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, this.uniforms);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>\n${SHARED}\nattribute float aBody;\nvarying vec3 vBody;\nflat varying float vWho;`)
        .replace('#include <begin_vertex>', /* glsl */ `#include <begin_vertex>
          vBody = vec3(aBody, position.y, normal.y + 0.35 * normal.x);
          vWho = 0.0;
          #ifdef USE_INSTANCING
            vec2 seat = instanceMatrix[3].xz;
            float phase = hash21(seat);
            float mood = hash21(seat.yx + 17.0);
            vWho = mood;
            float near = uPasser.z * (1.0 - smoothstep(25.0, 110.0, distance(seat, uPasser.xy)));
            float top = max(transformed.y, 0.0) * transformed.y;
            // Everyone shifts in the seat; some lean with the wind.
            transformed.x += top * 0.05 * sin(uTime * (0.7 + mood * 0.8) + phase * 6.283);
            transformed.z += top * 0.05 * cos(uTime * (0.5 + mood * 0.6) + phase * 9.1);
            // A car going by gets the livelier half on its feet.
            float up = near * step(0.45, mood);
            // Raised arms for the loudest fans, down for everyone else.
            bool flagBearer = fract(mood * 131.0) < 0.09;
            if (aBody > 3.5) {
              // One in eleven waves a small flag.
              vBody.z = position.z;
              float loose = max(0.0, position.z - 0.36);
              transformed.x += sin(uTime * (6.0 + 3.0 * phase) - loose * 9.0 + phase * 6.283) * 0.22 * loose;
              transformed.xz += (transformed.y - 0.9) * 0.3 * sin(uTime * 2.6 + phase * 20.0);
              if (!flagBearer) transformed = vec3(0.0, 0.3, 0.0);
            } else if (aBody > 2.5) transformed = mix(vec3(-0.02, 0.4, position.z * 0.5), transformed, max(near * step(0.62, mood), flagBearer ? step(0.0, position.z) : 0.0));
            transformed.y += up * (0.16 + 0.14 * abs(sin(uTime * (5.0 + 2.0 * phase) + phase * 6.283)));
          #endif`);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>\nuniform float uGloom;\nvarying vec3 vBody;\nflat varying float vWho;\n${BELGIAN_FLAG}`)
        .replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
          vec3 shirt = diffuseColor.rgb;
          float who = fract(vWho * 23.7);
          vec3 skin = mix(vec3(0.62, 0.4, 0.29), vec3(0.2, 0.11, 0.07), who * who);
          // Hair, or a cap in the colour of the shirt.
          vec3 hair = who < 0.35 ? shirt : mix(vec3(0.03, 0.02, 0.015), vec3(0.3, 0.2, 0.1), fract(vWho * 91.0));
          vec3 trousers = mix(vec3(0.03, 0.045, 0.09), vec3(0.14, 0.12, 0.1), fract(vWho * 57.0));
          diffuseColor.rgb = vBody.x < 0.5 ? shirt : vBody.x < 1.5 ? mix(skin, hair, step(0.25, vBody.z)) : vBody.x < 2.5 ? trousers : vBody.x < 3.5 ? skin : vBody.z < 0.36 ? vec3(0.5) : belgianFlag((vBody.z - 0.36) / 0.72);
          // Bodies shade each other towards the seats.
          diffuseColor.rgb *= 0.45 + 0.55 * smoothstep(-0.25, 0.5, vBody.y);`)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.8, 0.56) * uGloom * 0.55;');
    };

    this.structure.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, this.uniforms);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>\nattribute float aSteel;\nvarying vec3 vBay;\nvarying vec3 vFace;\nflat varying float vSteel, vBayHash;\n${SHARED}`)
        .replace('#include <begin_vertex>', /* glsl */ `#include <begin_vertex>
          vBay = position;
          vFace = normal;
          vSteel = aSteel;
          vBayHash = 0.0;
          #ifdef USE_INSTANCING
            vBayHash = hash21(instanceMatrix[3].xz);
          #endif`);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', /* glsl */ `#include <common>
          uniform float uGloom;
          varying vec3 vBay;
          varying vec3 vFace;
          flat varying float vSteel, vBayHash;
          float grit(vec2 p) {
            vec2 i = floor(p);
            vec2 f = fract(p);
            f = f * f * (3.0 - 2.0 * f);
            vec4 h = fract(sin(vec4(0.0, 1.0, 57.0, 58.0) + dot(i, vec2(1.0, 57.0))) * 43758.5453);
            return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y);
          }`)
        .replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
          float place = vBayHash * 37.0;
          float upright = 1.0 - abs(vFace.y);
          if (vSteel < 0.5) {
            // Poured concrete: blotches, streaks running down from every edge, and joints between the slabs.
            float blotch = grit(vec2(vBay.z * 0.7 + place, vBay.x * 0.9 + vBay.y * 0.8)) * 0.6 + grit(vec2(vBay.z * 2.9, vBay.x * 3.0 + vBay.y * 2.3 + place)) * 0.4;
            float streak = grit(vec2(vBay.z * 6.0 + place, vBay.y * 0.35)) * upright;
            diffuseColor.rgb = vec3(0.43, 0.42, 0.4) * (0.74 + 0.4 * blotch) * (1.0 - 0.34 * streak);
            float seam = abs(fract(vBay.z / 3.1 + 0.5) - 0.5) * 3.1;
            diffuseColor.rgb *= 0.72 + 0.28 * smoothstep(0.01, 0.05, seam);
          } else if (vSteel < 1.5) {
            diffuseColor.rgb = vec3(0.56, 0.58, 0.6) * (vBay.y > 9.9 ? 0.45 : 1.0) * (0.9 + 0.1 * grit(vBay.zy * 3.0));
          } else if (vSteel < 2.5) {
            // Corrugated sheet on the roof and the back wall.
            float rib = 0.5 + 0.5 * sin(vBay.z * 26.0);
            float dirt = grit(vec2(vBay.z * 1.7 + place, (vBay.x + vBay.y) * 0.4));
            diffuseColor.rgb = vec3(0.42, 0.45, 0.47) * (0.72 + 0.28 * rib) * (0.75 + 0.35 * dirt);
          } else {
            // Stairs with a yellow nosing.
            diffuseColor.rgb = mix(vec3(0.34, 0.33, 0.32), vec3(0.72, 0.52, 0.08), step(0.0, vFace.y - 0.5) * step(fract((vBay.x + 4.59) / 0.475), 0.16));
          }`)
        .replace('#include <aomap_fragment>', /* glsl */ `
          // Under the roof it gets darker towards the back; the ceiling only sees the seats.
          float deep = smoothstep(-5.0, 4.6, vBay.x) * step(vBay.y, 10.6) * step(vBay.x, 4.79);
          float shade = 1.0 - 0.55 * deep;
          if (vSteel > 1.5 && vFace.y < -0.5) shade = 1.5;
          reflectedLight.indirectDiffuse *= shade;`)
        .replace('#include <emissivemap_fragment>', /* glsl */ `#include <emissivemap_fragment>
          // Light from the lamps under the roof: on the seats, the inside of the back wall and the ceiling.
          float inside = vBay.y > 10.0 ? step(vFace.y, -0.5) * 0.8 : max(step(0.5, vFace.y), step(vFace.x, -0.5) * smoothstep(1.0, 7.0, vBay.y));
          totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.82, 0.58) * uGloom * inside * 0.75;`);
    };

    this.dressing.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, this.uniforms, { uBoards: { value: sponsorBoards().texture } });
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>\n${SHARED}\nattribute float aPart;\nflat varying float vPart, vBrand;\nvarying vec3 vBay;\nvarying float vBlock, vFold;`)
        .replace('#include <begin_vertex>', /* glsl */ `#include <begin_vertex>
          vPart = aPart;
          vBay = position;
          vBlock = 0.0;
          vBrand = 0.0;
          vFold = 0.0;
          #ifdef USE_INSTANCING
            vec2 bay = instanceMatrix[3].xz;
            vBlock = hash21(bay);
            vBrand = floor(fract(sin(dot(floor(bay), vec2(12.9898, 78.233))) * 43758.5453) * ${(BRAND_COUNT - 0.001).toFixed(3)});
            // One geometry for every bay: flags and parasols are folded away where the hash says so.
            float side = step(0.0, position.z);
            float keep = hash21(bay + 31.0 + side * 7.0);
            bool flag = aPart > ${PART.flag - 0.5} && aPart < ${PART.pole + 0.5};
            bool parasol = aPart > ${PART.parasol - 0.5} && aPart < ${PART.parasol + 0.5};
            if ((flag && keep > 0.62) || (parasol && keep < 0.45)) transformed = vec3(0.0, 5.0, 0.0);
            else if (aPart > ${PART.flag - 0.5} && aPart < ${PART.flag + 0.5}) {
              float out1 = clamp(side > 0.5 ? position.z - 5.8 : position.z + 5.8, 0.0, 1.8);
              float wind = 0.65 + 0.35 * uGust;
              float wave = sin(out1 * 4.2 - uTime * (5.0 + 3.0 * wind) + vBlock * 6.283 + side * 2.0);
              transformed.x += wave * 0.2 * out1 * wind;
              transformed.y -= out1 * out1 * 0.16 * (1.2 - wind);
              vFold = wave * out1;
            } else if (parasol) transformed.x += 0.02 * sin(uTime * 1.7 + vBlock * 6.283) * position.y;
          #endif`);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>\nuniform float uGloom;\nflat varying float vPart, vBrand;\nvarying vec3 vBay;\nvarying float vBlock, vFold;\n${BELGIAN_FLAG}\n${BOARD_GLSL}`)
        .replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
          vec3 block = diffuseColor.rgb;
          vec2 bannerAt = vec2(vBay.z / 6.05 + 1.0, vPart > 5.5 ? (vBay.y - 8.15) / 1.5 : (vBay.y - 0.375) / 1.35);
          vec4 bannerSlope = vec4(dFdx(bannerAt), dFdy(bannerAt));
          // Partner colour: pale on dark blocks, dark on pale ones.
          vec3 partner = dot(block, vec3(0.3, 0.6, 0.1)) > 0.32 ? vec3(0.03, 0.035, 0.05) : vec3(0.82, 0.81, 0.76);
          float mask = 0.0;
          if (vPart < 0.5) mask = step(vBay.y, 10.58);
          else if (vPart < 1.5) {
            // Two boards side by side on the banner, and two under the roof, four brands per bay.
            block = boardColour(mod(vBrand + 5.0 * floor(bannerAt.x), ${BRAND_COUNT.toFixed(1)}), vec2(fract(bannerAt.x), bannerAt.y), bannerSlope);
          } else if (vPart < 2.5) {
            block = belgianFlag((abs(vBay.z) - 5.8) / 1.7) * (1.0 + 0.22 * vFold);
          } else if (vPart < 3.5) { block = vec3(0.6); }
          else if (vPart < 4.5) mask = step(0.5, fract(atan(vBay.x + 5.9, abs(vBay.z) - 3.1) * 1.2732));
          else if (vPart < 5.5) block = vec3(0.75);
          else if (vPart > 6.5) {
            // One moulded seat per place, with dark gaps between them.
            float place = (vBay.z - ${SEAT_FROM.toFixed(2)}) / ${SEAT_PITCH.toFixed(2)} + 0.5;
            float gap = smoothstep(0.36, 0.44, abs(fract(place) - 0.5));
            block = mix(block * (0.62 + 0.2 * fract(sin(floor(place) * 12.9898 + floor(vBay.y * 1.8) * 78.233 + vBlock * 40.0) * 43758.5453)), vec3(0.03), gap);
          } else block = boardColour(mod(vBrand + 9.0 + 5.0 * floor(bannerAt.x), ${BRAND_COUNT.toFixed(1)}), vec2(fract(bannerAt.x), bannerAt.y), bannerSlope);
          diffuseColor.rgb = mix(block, partner, clamp(mask, 0.0, 1.0));`)
        .replace('#include <emissivemap_fragment>', /* glsl */ `#include <emissivemap_fragment>
          bool lamp = vPart > 4.5 && vPart < 5.5;
          totalEmissiveRadiance += lamp ? vec3(6.0, 4.9, 3.4) * uGloom : diffuseColor.rgb * vec3(1.0, 0.85, 0.65) * uGloom * (vPart < 1.5 || vPart > 5.5 ? 0.45 : 0.12);`);
    };
  }

  /** Colour of a bay. Neighbours belong together, and the noise decides where the next block begins. */
  static blockColour(bay: number): Color {
    const run = Math.floor(bay / 2 + worldNoise.hash(Math.floor(bay / 5)) * 2);
    return new Color(BLOCKS[Math.floor(worldNoise.hash(run + 211) * BLOCKS.length)]!);
  }

  /** Everything that hangs on, stands on or lights one 12.4 m bay. Local -X faces the track. */
  static dressing(): BufferGeometry {
    const parts: BufferGeometry[] = [];
    const add = (geometry: BufferGeometry, part: number): void => {
      geometry.deleteAttribute('uv');
      geometry.setAttribute('aPart', new BufferAttribute(new Float32Array(geometry.attributes.position!.count).fill(part), 1));
      parts.push(geometry);
    };
    add(new BoxGeometry(0.12, 0.62, 12.4).translate(-4.45, 10.62, 0), PART.fascia);
    add(new BoxGeometry(0.06, 1.35, 12.1).translate(-4.68, 1.05, 0), PART.banner);
    add(new BoxGeometry(0.05, 1.5, 12.1).translate(4.74, 8.9, 0), PART.wall);
    for (let r = 0; r < ROWS; r++) {
      const x = FRONT + r * ROW_DEPTH;
      const y = ROW_FLOOR + r * ROW_RISE;
      const length = SEATS * SEAT_PITCH;
      const z = SEAT_FROM + ((SEATS - 1) * SEAT_PITCH) / 2;
      add(new PlaneGeometry(0.42, length).rotateX(-Math.PI / 2).translate(x + 0.08, y + 0.43, z), PART.seat);
      add(new PlaneGeometry(length, 0.42).rotateY(-Math.PI / 2).rotateZ(-0.16).translate(x + 0.33, y + 0.64, z), PART.seat);
    }
    for (const x of [-3, 1.4]) add(new BoxGeometry(0.22, 0.09, 11.2).translate(x, 10.42 - 0.07 * (x - 0.4), 0), PART.lamp);
    for (const side of [-1, 1]) {
      add(new CylinderGeometry(0.03, 0.045, 2.6, 5, 1, true).translate(-4.3, 11.95, side * 5.8), PART.pole);
      add(new PlaneGeometry(1.7, 1.05, 7, 1).rotateY(Math.PI / 2).translate(-4.3, 12.65, side * 6.65), PART.flag);
      const canopy = new ConeGeometry(1.35, 0.5, 8, 1, true).toNonIndexed();
      canopy.computeVertexNormals();
      const indexed = canopy.setIndex(Array.from({ length: canopy.attributes.position!.count }, (_, i) => i));
      add(indexed.translate(-5.9, 3.5, side * 3.1), PART.parasol);
      add(new CylinderGeometry(0.03, 0.03, 2.6, 5, 1, true).translate(-5.9, 2.2, side * 3.1), PART.parasol);
    }
    return mergeGeometries(parts);
  }

  /** Only a pair of flags on their poles, with the foot of the poles at `FLAG_FOOT`. */
  static flags(): BufferGeometry {
    const parts: BufferGeometry[] = [];
    for (const side of [-1, 1]) {
      for (const [geometry, part] of [
        [new CylinderGeometry(0.03, 0.045, 2.6, 5, 1, true).translate(-4.3, 11.95, side * 5.8), PART.pole],
        [new PlaneGeometry(1.7, 1.05, 7, 1).rotateY(Math.PI / 2).translate(-4.3, 12.65, side * 6.65), PART.flag],
      ] as const) {
        geometry.deleteAttribute('uv');
        geometry.setAttribute('aPart', new BufferAttribute(new Float32Array(geometry.attributes.position!.count).fill(part), 1));
        parts.push(geometry);
      }
    }
    return mergeGeometries(parts);
  }

  /** Concrete tiers with stairs, a steel frame and a corrugated roof and back wall. */
  static building(): BufferGeometry {
    const parts: BufferGeometry[] = [];
    const add = (geometry: BufferGeometry, kind: number): void => {
      geometry.deleteAttribute('uv');
      geometry.setAttribute('aSteel', new BufferAttribute(new Float32Array(geometry.attributes.position!.count).fill(kind), 1));
      parts.push(geometry);
    };
    const [concrete, steel, sheet, stair] = [0, 1, 2, 3] as const;
    const stairs = SEAT_FROM + SEATS * SEAT_PITCH + 0.17;
    for (let r = 0; r < ROWS; r++) {
      const x = FRONT + r * ROW_DEPTH;
      const top = ROW_FLOOR + r * ROW_RISE;
      add(new BoxGeometry(ROW_DEPTH + 0.03, top, 12.4).translate(x, top / 2, 0), concrete);
      add(new BoxGeometry(ROW_DEPTH / 2, ROW_RISE / 2, 0.95).translate(x + ROW_DEPTH / 4, top + ROW_RISE / 4, stairs), stair);
    }
    // Walkway wall and hand rails in front of the first row.
    add(new BoxGeometry(0.16, 2.35, 12.4).translate(-4.9, 1.17, 0), concrete);
    for (const y of [2.62, 2.92]) add(new BoxGeometry(0.05, 0.05, 12.4).translate(-4.9, y, 0), steel);
    for (const z of [-4.1, 0, 4.1]) add(new BoxGeometry(0.05, 0.6, 0.05).translate(-4.9, 2.62, z), steel);
    // Frame: a column behind and one among the seats, with a raking beam that carries the roof.
    for (const z of [-6.1]) {
      add(new BoxGeometry(0.34, 10.3, 0.3).translate(4.6, 5.15, z), steel);
      add(new BoxGeometry(0.2, 7, 0.2).translate(1.2, 6.9, z), steel);
      add(new BoxGeometry(9.3, 0.34, 0.2).rotateZ(-0.07).translate(0.4, 10.12, z), steel);
      add(new BoxGeometry(4.6, 0.14, 0.14).rotateZ(-0.62).translate(-0.62, 8.75, z), steel);
    }
    for (const x of [-3.9, -1.6, 0.8, 3.1]) add(new BoxGeometry(0.12, 0.16, 12.4).translate(x, 10.26 - 0.07 * (x - 0.4), 0), steel);
    add(new BoxGeometry(9.6, 0.1, 12.4).rotateZ(-0.07).translate(0.4, 10.42, 0), sheet);
    add(new BoxGeometry(0.12, 9.6, 12.4).translate(4.86, 5.2, 0), sheet);
    return mergeGeometries(parts);
  }

  /** A seated fan facing -X: 0 is the shirt, 1 the head, 2 the legs, 3 raised arms, 4 a hand flag. The simple one is for the distance. */
  static spectator(detail: boolean): BufferGeometry {
    const add = (geometry: BufferGeometry, body: number): BufferGeometry => {
      const g = geometry.index ? geometry.toNonIndexed() : geometry;
      g.deleteAttribute('uv');
      return g.setAttribute('aBody', new BufferAttribute(new Float32Array(g.attributes.position!.count).fill(body), 1));
    };
    if (!detail) {
      return mergeGeometries([
        add(new CylinderGeometry(0.19, 0.24, 0.62, 4, 1, true).translate(0, 0.27, 0), 0),
        add(new CylinderGeometry(0.1, 0.12, 0.26, 4, 1, true).translate(-0.02, 0.72, 0), 1),
      ]);
    }
    return mergeGeometries([
      add(new CylinderGeometry(0.21, 0.17, 0.5, 6, 1, true).scale(0.68, 1, 1).translate(0, 0.27, 0), 0),
      add(new CylinderGeometry(0.07, 0.21, 0.1, 6, 1, true).scale(0.8, 1, 1).translate(0, 0.57, 0), 0),
      add(new IcosahedronGeometry(0.125, 0).scale(1, 1.15, 0.92).translate(-0.02, 0.73, 0), 1),
      add(new BoxGeometry(0.42, 0.15, 0.34).translate(-0.24, 0.07, 0), 2),
      add(new BoxGeometry(0.13, 0.42, 0.3).translate(-0.4, -0.2, 0), 2),
      ...[-1, 1].map((side) => add(new CylinderGeometry(0.035, 0.05, 0.62, 3, 1, true).rotateX(side * 0.35).translate(-0.02, 0.76, side * 0.3), 3)),
      add(new PlaneGeometry(0.025, 0.95).rotateY(-Math.PI / 2).translate(-0.02, 1.37, 0.34), 4),
      add(new PlaneGeometry(0.72, 0.48, 3, 1).rotateY(-Math.PI / 2).translate(-0.02, 1.6, 0.72), 4),
    ]);
  }

  setGloom(gloom: number): void {
    this.uniforms.uGloom.value = gloom;
  }

  animate(dt: number, x: number, z: number, speed: number, gust: number): void {
    const u = this.uniforms;
    u.uTime.value = (u.uTime.value + dt) % 3600;
    u.uGust.value = gust;
    const p = u.uPasser.value;
    p.x = x;
    p.y = z;
    // Applause fades slowly after the car has gone.
    const excited = Math.min(1, speed / 25);
    p.z += (excited - p.z) * (1 - Math.exp(-dt * (excited > p.z ? 4 : 0.6)));
  }
}
