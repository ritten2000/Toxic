import type { Vector2} from 'three';
import {
  HalfFloatType, Matrix4, MeshStandardMaterial, NoColorSpace, PerspectiveCamera, Plane, RedFormat, RepeatWrapping, DataTexture,
  LinearFilter, LinearMipmapLinearFilter, Vector3, Vector4, WebGLRenderTarget,
  type IUniform, type Object3D, type Scene, type Texture, type WebGLRenderer,
} from 'three';
import type { SurfaceTextures } from '../core/AssetManager.ts';
import type { PuddleField } from '../physics/TrackSurface.ts';
import { PAINTED_RUNOFF } from '../track/SpaSpline.ts';
import { PARALLAX, PARALLAX_GLSL } from './Parallax.ts';

export interface AsphaltUniforms {
  [name: string]: IUniform;
  uWetness: IUniform<number>;
  uPuddles: IUniform<number>;
  uDryLine: IUniform<number>;
  uRain: IUniform<number>;
  uTime: IUniform<number>;
  uPuddleMap: IUniform<Texture>;
  uDetailMap: IUniform<Texture>;
  uAggregateMap: IUniform<Texture>;
  uWearMap: IUniform<Texture>;
  /** roughness, racing line, damp, damp amount; see ASPHALT_LOOK. */
  uLook: IUniform<Vector4>;
  uReflection: IUniform<Texture | null>;
  uReflectionMatrix: IUniform<Matrix4>;
  uReflectionCentre: IUniform<Vector3>;
  uReflectionStrength: IUniform<number>;
  /** Motion blur of the road close to the camera, 0..1. */
  uRush: IUniform<number>;
  /** Car on the ground plane: x, z, sin(yaw), cos(yaw). */
  uCar: IUniform<Vector4>;
}

/** How much darker the rubbered racing line is than the tarmac beside it, 0 to 1. */
const LINE_DARKNESS = 0.56;

/** Dry-weather look of the tarmac: the values to tune first. 0 is a mirror, 1 is fully matt. */
export const ASPHALT_LOOK = {
  /** Multiplies the roughness of the bare tarmac. */
  roughness: 1,
  /** Roughness of the polished racing line. Lower is shinier. */
  racingLine: 0.5,
  /** Roughness inside a damp patch. */
  damp: 0.3,
  /** Strength of the damp patches, 0 to 1. Visual only: grip follows the weather, not these. */
  dampAmount: 0.55,
} as const;

const PUDDLE_GLSL = /* glsl */ `
  uniform sampler2D uPuddleMap;
  // Mirrors PuddleField.depth() so that grip and visuals agree.
  float puddleMask(vec2 xz, float level) {
    vec2 uv = xz / PUDDLE_TILE;
    float n = texture2D(uPuddleMap, uv).r * 0.7 + texture2D(uPuddleMap, uv * 0.37 + vec2(0.31, 0.77)).r * 0.3;
    float threshold = 0.86 - level * 0.28;
    return smoothstep(threshold - 0.035, threshold + 0.06, n) * step(0.001, level);
  }
`;

/**
 * Tarmac material on top of MeshStandardMaterial. Geometry supplies aTrack = (lateral offset,
 * racing-line offset, half width, lap distance), all in metres. `braking` holds the start and end of the braking zones.
 */
export function createAsphaltMaterial(textures: SurfaceTextures, puddles: PuddleField, braking: readonly Vector2[]): { material: MeshStandardMaterial; uniforms: AsphaltUniforms } {
  const puddleMap = new DataTexture(puddles.data, puddles.size, puddles.size, RedFormat);
  puddleMap.wrapS = puddleMap.wrapT = RepeatWrapping;
  puddleMap.magFilter = LinearFilter;
  puddleMap.minFilter = LinearMipmapLinearFilter;
  puddleMap.generateMipmaps = true;
  puddleMap.unpackAlignment = 1;
  puddleMap.colorSpace = NoColorSpace;
  puddleMap.needsUpdate = true;

  const uniforms: AsphaltUniforms = {
    uWetness: { value: 0 },
    uPuddles: { value: 0 },
    uDryLine: { value: 0 },
    uRain: { value: 0 },
    uTime: { value: 0 },
    uPuddleMap: { value: puddleMap },
    uDetailMap: { value: textures.asphaltDetail },
    uAggregateMap: { value: textures.asphaltNormal },
    uWearMap: { value: textures.asphaltWear },
    uLook: { value: new Vector4(ASPHALT_LOOK.roughness, ASPHALT_LOOK.racingLine, ASPHALT_LOOK.damp, ASPHALT_LOOK.dampAmount) },
    uReflection: { value: null },
    uReflectionMatrix: { value: new Matrix4() },
    uReflectionCentre: { value: new Vector3() },
    uReflectionStrength: { value: 0 },
    uRush: { value: 0 },
    uCar: { value: new Vector4(0, 0, 0, 1) },
  };

  const material = new MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0, vertexColors: true });
  material.name = 'Asphalt';
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms, PARALLAX, { uBraking: { value: braking } });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', /* glsl */ `#include <common>
        attribute vec4 aTrack;
        uniform vec2 uBraking[${braking.length}];
        varying vec4 vTrack;
        varying vec3 vWorld;
        varying float vBraking;`)
      .replace('#include <project_vertex>', /* glsl */ `#include <project_vertex>
        vTrack = aTrack;
        vBraking = 0.0;
        for (int i = 0; i < ${braking.length}; i++) {
          vBraking = max(vBraking, smoothstep(0.0, 24.0, aTrack.w - uBraking[i].x) * smoothstep(0.0, 26.0, uBraking[i].y - aTrack.w));
        }
        vWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', /* glsl */ `#include <common>
        #define PUDDLE_TILE ${puddles.tile.toFixed(1)}
        varying vec4 vTrack;
        varying vec3 vWorld;
        varying float vBraking;
        uniform float uWetness, uPuddles, uDryLine, uRain, uTime, uReflectionStrength, uRush;
        uniform sampler2D uDetailMap, uAggregateMap, uWearMap, uReflection;
        uniform vec4 uLook;
        uniform mat4 uReflectionMatrix;
        uniform vec3 uReflectionCentre;
        uniform vec4 uCar;
        ${PUDDLE_GLSL}
        float groundHeight(vec2 uv, vec4 slope) { return textureGrad(uDetailMap, uv, slope.xy, slope.zw).b; }
        ${PARALLAX_GLSL}
        // Expanding drop rings, one per cell and period; returns a surface slope.
        vec2 rainRipples(vec2 p, float t) {
          vec2 slope = vec2(0.0);
          for (int layer = 0; layer < 2; layer++) {
            vec2 q = p * (layer == 0 ? 3.1 : 4.7) + float(layer) * 7.3;
            vec2 cell = floor(q);
            vec3 h = fract(sin(vec3(dot(cell, vec2(127.1, 311.7)), dot(cell, vec2(269.5, 183.3)), dot(cell, vec2(419.2, 371.9)))) * 43758.5453);
            float phase = fract(t * (1.1 + h.z) + h.x);
            vec2 d = fract(q) - 0.25 - 0.5 * h.xy;
            float r = length(d);
            float ring = r - phase * 0.42;
            slope += (d / max(r, 1e-3)) * sin(ring * 46.0) * exp(-ring * ring * 260.0) * (1.0 - phase);
          }
          return slope;
        }`)
      .replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
        // At speed the stones close by smear into streaks along the road.
        float smear = uRush * (1.0 - smoothstep(10.0, 48.0, length(vViewPosition)));
        // Slow enough to see single stones, they stand out of the bitumen; a film of water levels them.
        vec2 stoneUv = groundParallax(vWorld.xz * 0.55, 0.011 * (1.0 - smoothstep(0.1, 0.5, smear)) * (1.0 - 0.8 * uWetness), vViewPosition, normalize(vNormal));
        vec3 detailA = texture2D(uDetailMap, stoneUv).rgb;
        detailA = mix(detailA, texture2D(uDetailMap, vec2(vTrack.x * 0.8, vTrack.w * 0.02)).rgb, smear);
        vec3 detailB = texture2D(uDetailMap, vWorld.xz * 0.071 + 0.37).rgb;
        float lineOffset = vTrack.x - vTrack.y;
        float onTrack = 1.0 - smoothstep(vTrack.z - 0.05, vTrack.z + 0.05, abs(vTrack.x));
        // Rubber: a dark, smoother band on the racing line with twin tyre tracks.
        float rubber = exp(-pow(lineOffset / 2.1, 2.0)) * onTrack;
        rubber *= 0.72 + 0.28 * (exp(-pow((abs(lineOffset) - 0.8) / 0.32, 2.0)));
        float dried = uDryLine * exp(-pow(lineOffset / 1.7, 2.0));
        float wet = uWetness * (1.0 - dried);
        float puddle = puddleMask(vWorld.xz, uPuddles) * (1.0 - dried);
        float film = 1.0 - (1.0 - wet) * (1.0 - wet);

        vec2 wear = texture2D(uWearMap, vWorld.xz * 0.017).rg;
        // Micro-variation at two scales that never line up: metres and decimetres.
        float micro = texture2D(uWearMap, vWorld.xz * 0.043 + 0.21).b * 0.6 + texture2D(uWearMap, vWorld.zx * 0.19 + 0.63).b * 0.4;
        // Tyres dry the racing line first, and real rain takes over from the patches.
        float damp = wear.r * uLook.w * (1.0 - 0.8 * rubber) * (1.0 - film);

        vec3 tarmac = vec3(0.098, 0.099, 0.103) * detailA.r * (0.72 + 0.4 * detailB.r);
        tarmac *= 0.86 + 0.28 * micro;
        tarmac *= 1.0 - ${LINE_DARKNESS.toFixed(2)} * rubber;
        // Repairs: now and then a rectangle of newer, darker tarmac with a sealed joint around it.
        vec2 lot = vec2(vTrack.w / 31.0, vTrack.x / 3.7 + 0.5);
        vec2 lotAt = fract(lot);
        vec3 lotHash = fract(sin(vec3(dot(floor(lot), vec2(127.1, 311.7)), dot(floor(lot), vec2(269.5, 183.3)), dot(floor(lot), vec2(419.2, 371.9)))) * 43758.5453);
        vec2 lotEdge = min(lotAt - lotHash.xy * vec2(0.4, 0.06), 1.0 - lotAt - lotHash.yx * vec2(0.4, 0.06)) * vec2(31.0, 3.7);
        float lotIn = min(lotEdge.x, lotEdge.y) + 0.05 * (wear.g - 0.5);
        float soft = max(fwidth(lotIn), 0.012);
        float patched = step(0.88, lotHash.z) * onTrack;
        tarmac *= 1.0 - 0.24 * patched * smoothstep(-soft, soft, lotIn);
        // Joints between the lanes the paver laid, sealed with bitumen that wanders a little.
        float wander = 0.12 * (wear.g - 0.5) + 0.05 * (micro - 0.5);
        float lane = abs(abs(vTrack.x + wander) - 1.85);
        float across = abs(fract(vTrack.w / 87.0) - 0.5) * 87.0 + wander;
        float jointSoft = max(fwidth(vTrack.x), 0.01);
        float joint = 1.0 - smoothstep(0.018, 0.018 + jointSoft, lane);
        joint = max(joint, 1.0 - smoothstep(0.03, 0.03 + max(fwidth(vTrack.w), 0.012), across));
        joint = max(joint, patched * (1.0 - smoothstep(0.03, 0.03 + soft, abs(lotIn))));
        float seal = joint * onTrack * min(1.0, 0.03 / jointSoft) * (1.0 - smear);
        tarmac *= 1.0 - 0.55 * seal;
        // Skid marks: pairs of dark stripes that begin hard and fade out.
        float skidCell = floor(vTrack.w / 46.0);
        vec3 skidHash = fract(sin(skidCell * vec3(12.9898, 78.233, 37.719)) * 43758.5453);
        float skidAt = fract(vTrack.w / 46.0);
        float skidLat = abs(abs(lineOffset - (skidHash.x - 0.5) * 3.4 - (skidAt - 0.5) * (skidHash.z - 0.5) * 1.6) - 0.79);
        float skid = step(0.45, skidHash.y) * smoothstep(0.02, 0.05, skidAt) * (1.0 - smoothstep(0.25, 0.4 + 0.55 * skidHash.z, skidAt));
        skid *= (1.0 - smoothstep(0.11, 0.17, skidLat)) * onTrack;
        tarmac *= 1.0 - 0.4 * skid * (0.65 + 0.35 * detailA.b);
        // Braking zones: many cars have left pairs of stripes there, on and around the racing line.
        if (vBraking > 0.01) {
          float stripeSoft = 0.03 + fwidth(vTrack.x);
          float marks = 0.0;
          for (int i = 0; i < 4; i++) {
            float k = float(i);
            float run = vTrack.w / (37.0 + 11.0 * k) + 0.31 * k;
            vec3 h = fract(sin((floor(run) + 17.0 * k) * vec3(12.9898, 78.233, 37.719) + k) * 43758.5453);
            float t = fract(run);
            float away = abs(lineOffset - (h.x - 0.5) * (1.2 + 0.9 * k) - (t - 0.5) * (h.z - 0.5) * 0.9);
            float stripe = 1.0 - smoothstep(0.1, 0.1 + stripeSoft, abs(away - 0.79));
            // Tyres bite at once; the stripe ends where the driver comes off the pedal.
            stripe *= smoothstep(0.03, 0.06, t) * (1.0 - smoothstep(0.45 + 0.4 * h.y, 0.6 + 0.4 * h.y, t));
            marks = 1.0 - (1.0 - marks) * (1.0 - stripe * (0.28 + 0.32 * h.z));
          }
          tarmac *= 1.0 - marks * vBraking * onTrack * (0.75 + 0.25 * detailA.b) * (1.0 - 0.5 * smear);
        }
        tarmac *= 1.0 - 0.38 * damp;
        // Painted white line, worn by the aggregate underneath.
        float aa = max(fwidth(vTrack.x), 1e-4);
        float edge = abs(abs(vTrack.x) - (vTrack.z - 0.16));
        float paint = (1.0 - smoothstep(0.075 - aa, 0.075 + aa, edge)) * (0.86 + 0.14 * detailA.b);
        diffuseColor.rgb = mix(diffuseColor.rgb * tarmac, vec3(0.62), paint);
        // Waves of black, yellow, red and white on the run-off of Raidillon.
        float off = -vTrack.x - vTrack.z - 1.7;
        if (off > 0.0 && vTrack.w > ${PAINTED_RUNOFF.from.toFixed(1)} && vTrack.w < ${PAINTED_RUNOFF.to.toFixed(1)}) {
          float t = (vTrack.w - ${PAINTED_RUNOFF.from.toFixed(1)}) / ${(PAINTED_RUNOFF.to - PAINTED_RUNOFF.from).toFixed(1)};
          float w = (off + 5.5 * sin(t * 7.2 + off * 0.05) + 9.0 * t) / 2.5;
          float soft2 = clamp(fwidth(w), 0.004, 0.5);
          float band = mod(floor(w), 6.0);
          float next = mod(band + 1.0, 6.0);
          vec4 bandA = band < 0.5 ? vec4(0.55, 0.02, 0.03, 1.0) : band < 1.5 ? vec4(0.62, 0.61, 0.58, 1.0) : band < 2.5 ? vec4(0.02, 0.02, 0.022, 0.8) : band < 3.5 ? vec4(0.72, 0.42, 0.015, 1.0) : band < 4.5 ? vec4(0.02, 0.02, 0.022, 0.0) : vec4(0.72, 0.42, 0.015, 1.0);
          vec4 bandB = next < 0.5 ? vec4(0.55, 0.02, 0.03, 1.0) : next < 1.5 ? vec4(0.62, 0.61, 0.58, 1.0) : next < 2.5 ? vec4(0.02, 0.02, 0.022, 0.8) : next < 3.5 ? vec4(0.72, 0.42, 0.015, 1.0) : next < 4.5 ? vec4(0.02, 0.02, 0.022, 0.0) : vec4(0.72, 0.42, 0.015, 1.0);
          vec4 wave = mix(bandA, bandB, smoothstep(1.0 - soft2, 1.0, fract(w)));
          float ends = smoothstep(0.0, 14.0, min(vTrack.w - ${PAINTED_RUNOFF.from.toFixed(1)} - off * 0.9, ${PAINTED_RUNOFF.to.toFixed(1)} - vTrack.w - off * 0.9));
          float coat = wave.a * step(0.5, ends) * (0.8 + 0.2 * detailA.b) * (0.86 + 0.14 * wear.g);
          diffuseColor.rgb = mix(diffuseColor.rgb, wave.rgb * (0.75 + 0.35 * detailA.r), coat);
          paint = max(paint, coat);
        }
        // Water fills the pores: darker, more saturated base.
        diffuseColor.rgb *= mix(1.0, 0.5, film);
        diffuseColor.rgb *= mix(1.0, 0.55, puddle);`)
      .replace('#include <roughnessmap_fragment>', /* glsl */ `
        float dryRoughness = min(1.0, detailA.g * uLook.x * (0.82 + 0.2 * wear.g + 0.16 * micro));
        dryRoughness = mix(dryRoughness, uLook.y, rubber * 0.7);
        dryRoughness = mix(dryRoughness, 0.42, 0.7 * seal);
        dryRoughness = mix(dryRoughness, uLook.z, damp);
        dryRoughness = mix(dryRoughness, 0.55, paint);
        float roughnessFactor = mix(dryRoughness, 0.27 + 0.1 * detailB.g, film);
        roughnessFactor = mix(roughnessFactor, 0.04, puddle);`)
      .replace('#include <normal_fragment_maps>', /* glsl */ `
        vec3 roadNormal = transformDirectionByInverseViewMatrix(normal, viewMatrix);
        vec2 grain = texture2D(uAggregateMap, stoneUv).xy * 2.0 - 1.0;
        vec2 slope = grain * mix(0.6, 0.16, film) * (1.0 - puddle) * (1.0 - 0.8 * smear);
        slope += (texture2D(uAggregateMap, vWorld.xz * 0.031).xy * 2.0 - 1.0) * 0.05 * (1.0 - puddle);
        if (uRain > 0.01) {
          float near = 1.0 - smoothstep(12.0, 45.0, length(vViewPosition));
          if (near > 0.0) slope += rainRipples(vWorld.xz, uTime) * (0.05 + 0.3 * puddle) * film * uRain * near;
        }
        roadNormal = normalize(roadNormal + vec3(slope.x, 0.0, slope.y));
        normal = normalize((viewMatrix * vec4(roadNormal, 0.0)).xyz);`)
      .replace('#include <aomap_fragment>', /* glsl */ `
        // Ambient occlusion: pores between the stones, and the car body shading the road beneath it.
        vec2 fromCar = vWorld.xz - uCar.xy;
        vec2 local = abs(vec2(fromCar.x * uCar.w - fromCar.y * uCar.z, fromCar.x * uCar.z + fromCar.y * uCar.w)) - vec2(0.62, 2.1);
        float underCar = exp(-2.6 * length(max(local, 0.0)));
        float ambientOcclusion = mix(0.68, 1.0, max(detailA.b, film)) * (1.0 - 0.82 * underCar);
        reflectedLight.indirectDiffuse *= ambientOcclusion;
        reflectedLight.indirectSpecular *= ambientOcclusion;`)
      .replace('#include <opaque_fragment>', /* glsl */ `
        #ifdef USE_ENVMAP
          // Water film: extra dielectric layer over the tarmac, driven by the live environment map.
          vec3 waterView = normalize(vViewPosition);
          float fresnel = 0.02 + 0.98 * pow(1.0 - saturate(dot(normal, waterView)), 5.0);
          float layer = film * (0.35 + 0.65 * puddle);
          vec3 mirror = getIBLRadiance(waterView, normal, mix(0.3, 0.05, puddle));
          if (uReflectionStrength > 0.0) {
            vec4 rc = uReflectionMatrix * vec4(vWorld, 1.0);
            vec2 ruv = rc.xy / rc.w + slope * 0.06;
            // The mirror plane is fitted to the road around the car, so trust it only nearby.
            float trust = uReflectionStrength * (1.0 - smoothstep(35.0, 130.0, distance(vWorld, uReflectionCentre)));
            trust *= step(0.0, rc.w) * smoothstep(0.0, 0.03, ruv.x) * smoothstep(0.0, 0.03, ruv.y);
            trust *= smoothstep(0.0, 0.03, 1.0 - ruv.x) * smoothstep(0.0, 0.03, 1.0 - ruv.y);
            vec3 blurred = texture2D(uReflection, ruv, mix(3.5, 0.0, puddle)).rgb;
            mirror = mix(mirror, blurred, trust);
          }
          outgoingLight = mix(outgoingLight, mirror, saturate(fresnel * layer * 1.35) * (1.0 - 0.9 * underCar));
        #endif
        #include <opaque_fragment>`);
  };
  return { material, uniforms };
}

const BIAS = new Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);

/** Mirror pass about the road plane under the car, with an oblique near plane. Ultra preset only. */
export class PlanarReflection {
  enabled = false;
  private readonly target = new WebGLRenderTarget(512, 288, { type: HalfFloatType, generateMipmaps: true, minFilter: LinearMipmapLinearFilter });
  private readonly mirror = new PerspectiveCamera();
  private readonly uniforms: AsphaltUniforms;
  private readonly normal = new Vector3();
  private readonly view = new Vector3();
  private readonly camPos = new Vector3();
  private readonly lookAt = new Vector3();
  private readonly plane = new Plane();
  private readonly clip = new Vector4();
  private readonly q = new Vector4();
  private readonly rotation = new Matrix4();

  constructor(uniforms: AsphaltUniforms) {
    this.uniforms = uniforms;
    uniforms.uReflection.value = this.target.texture;
  }

  setSize(width: number, height: number): void {
    this.target.setSize(Math.max(16, Math.round(width * 0.5)), Math.max(16, Math.round(height * 0.5)));
  }

  /** `hidden` holds the road itself, which must not appear in its own reflection. */
  render(renderer: WebGLRenderer, scene: Scene, camera: PerspectiveCamera, point: Vector3, normal: Vector3, hidden: readonly Object3D[]): void {
    const u = this.uniforms;
    const active = this.enabled && u.uWetness.value > 0.05;
    u.uReflectionStrength.value = active ? 1 : 0;
    if (!active) return;
    const n = this.normal.copy(normal).normalize();
    this.camPos.setFromMatrixPosition(camera.matrixWorld);
    this.view.subVectors(point, this.camPos);
    if (this.view.dot(n) > -0.05) {
      u.uReflectionStrength.value = 0;
      return;
    }
    this.view.reflect(n).negate().add(point);
    this.rotation.extractRotation(camera.matrixWorld);
    this.lookAt.set(0, 0, -1).applyMatrix4(this.rotation).add(this.camPos);
    this.lookAt.subVectors(point, this.lookAt).reflect(n).negate().add(point);

    const m = this.mirror;
    m.position.copy(this.view);
    m.up.set(0, 1, 0).applyMatrix4(this.rotation).reflect(n);
    m.lookAt(this.lookAt);
    m.near = camera.near;
    m.far = camera.far;
    m.updateMatrixWorld();
    m.projectionMatrix.copy(camera.projectionMatrix);

    u.uReflectionMatrix.value.copy(BIAS).multiply(m.projectionMatrix).multiply(m.matrixWorldInverse);
    u.uReflectionCentre.value.copy(point);

    // Lengyel's oblique near-plane clipping, so nothing below the road leaks in.
    this.plane.setFromNormalAndCoplanarPoint(n, point).applyMatrix4(m.matrixWorldInverse);
    this.clip.set(this.plane.normal.x, this.plane.normal.y, this.plane.normal.z, this.plane.constant);
    const p = m.projectionMatrix.elements;
    this.q.set((Math.sign(this.clip.x) + p[8]!) / p[0]!, (Math.sign(this.clip.y) + p[9]!) / p[5]!, -1, (1 + p[10]!) / p[14]!);
    this.clip.multiplyScalar(2 / this.clip.dot(this.q));
    p[2] = this.clip.x;
    p[6] = this.clip.y;
    p[10] = this.clip.z + 1 - 0.003;
    p[14] = this.clip.w;
    m.projectionMatrixInverse.copy(m.projectionMatrix).invert();

    for (const o of hidden) o.visible = false;
    const shadows = renderer.shadowMap.autoUpdate;
    renderer.shadowMap.autoUpdate = false;
    // The target must not be sampled while it is being written.
    u.uReflection.value = null;
    renderer.setRenderTarget(this.target);
    renderer.clear();
    renderer.render(scene, m);
    renderer.setRenderTarget(null);
    u.uReflection.value = this.target.texture;
    renderer.shadowMap.autoUpdate = shadows;
    for (const o of hidden) o.visible = true;
  }
}
