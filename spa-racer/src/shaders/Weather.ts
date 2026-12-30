import type { MeshStandardMaterial } from 'three';

/** Smooth noise in space, 0..1, cheap enough for whole walls. */
export const NOISE_GLSL = /* glsl */ `
  float dustHash(vec3 p) {
    p = fract(p * vec3(0.1031, 0.1030, 0.0973));
    p += dot(p, p.yxz + 33.33);
    return fract((p.x + p.y) * p.z);
  }
  float dustNoise(vec3 p) {
    vec3 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    vec2 o = vec2(0.0, 1.0);
    return mix(
      mix(mix(dustHash(i), dustHash(i + o.yxx), f.x), mix(dustHash(i + o.xyx), dustHash(i + o.yyx), f.x), f.y),
      mix(mix(dustHash(i + o.xxy), dustHash(i + o.yxy), f.x), mix(dustHash(i + o.xyy), dustHash(i + o.yyy), f.x), f.y), f.z);
  }`;

interface Wear {
  /** Height above its own foot up to which splashes reach, metres. */
  readonly splash?: number;
  /** How dirty it gets, 0..1. */
  readonly dirt?: number;
  /** Black rubber that cars left on it, 0..1. */
  readonly rubs?: number;
}

/** Years outdoors on top of whatever a material already draws: rain streaks, blotches, splashes at the foot and black rubs. */
export function weather<T extends MeshStandardMaterial>(material: T, wear: Wear = {}): T {
  const { splash = 0, dirt = 0.5, rubs = 0 } = wear;
  const before = material.onBeforeCompile;
  const key = `${material.customProgramCacheKey()}|weather${splash}|${dirt}|${rubs}`;
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWeatherAt;\nvarying float vFoot;')
      .replace('#include <project_vertex>', /* glsl */ `#include <project_vertex>
        vec4 weatherAt = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          weatherAt = instanceMatrix * weatherAt;
        #endif
        vWeatherAt = (modelMatrix * weatherAt).xyz;
        vFoot = position.y;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vWeatherAt;\nvarying float vFoot;\n${NOISE_GLSL}`)
      .replace('#include <alphamap_fragment>', /* glsl */ `#include <alphamap_fragment>
        float weatherFine = 1.0 - smoothstep(0.05, 0.25, length(fwidth(vWeatherAt)));
        float blotch = dustNoise(vWeatherAt * 0.55);
        float drip = mix(0.5, dustNoise(vWeatherAt * vec3(5.0, 0.35, 5.0)), weatherFine);
        float grime = ${dirt.toFixed(2)} * (0.55 * blotch * blotch + 0.75 * drip * drip * drip);
        ${splash > 0 ? `grime += ${dirt.toFixed(2)} * (1.0 - smoothstep(0.0, ${splash.toFixed(2)} * (0.5 + drip), vFoot)) * (0.35 + 0.65 * blotch);` : ''}
        grime = min(grime, 0.85);
        diffuseColor.rgb *= mix(vec3(1.0), vec3(0.46, 0.42, 0.36), grime);
        ${rubs > 0 ? /* glsl */ `
        float rub = dustNoise(vec3(vWeatherAt.xz * 0.45, vFoot * 34.0)) * dustNoise(vec3(vWeatherAt.xz * 1.3, 4.0));
        rub = smoothstep(0.34, 0.6, rub) * (1.0 - smoothstep(0.55, 0.85, vFoot)) * ${rubs.toFixed(2)} * weatherFine;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.018), rub);` : ''}`)
      .replace('#include <normal_fragment_begin>', 'roughnessFactor = mix(roughnessFactor, 0.95, grime * 0.6);\n#include <normal_fragment_begin>');
  };
  material.customProgramCacheKey = () => key;
  return material;
}
