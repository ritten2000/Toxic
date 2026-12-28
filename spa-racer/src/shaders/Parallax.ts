import type { IUniform, MeshStandardMaterial } from 'three';

/** Samples along the view ray; 0 switches the effect off. Set by the quality preset. */
export const PARALLAX: { uParallaxSteps: IUniform<number> } = { uParallaxSteps: { value: 0 } };

/** Beyond this many metres from the camera the relief is smaller than a pixel. */
const REACH = 13;

/**
 * Parallax occlusion: `groundParallax` walks along the view ray through a height field and returns where the eye really
 * hits it. The slope of the texture over the surface comes from screen derivatives, so it needs no tangents and the depth
 * is in metres. The caller defines `groundHeight(vec2 uv, vec4 slope)`, 0 for the deepest and 1 for the highest point.
 */
export const PARALLAX_GLSL = /* glsl */ `
  uniform float uParallaxSteps;
  vec2 groundParallax(vec2 uv, float depth, vec3 toEye, vec3 n) {
    vec3 dp1 = dFdx(toEye);
    vec3 dp2 = dFdy(toEye);
    vec4 slope = vec4(dFdx(uv), dFdy(uv));
    float range = length(toEye);
    float fade = 1.0 - smoothstep(${(REACH * 0.45).toFixed(1)}, ${REACH.toFixed(1)}, range);
    if (uParallaxSteps < 0.5 || depth * fade < 0.0005) return uv;
    vec3 perp2 = cross(dp2, n);
    vec3 perp1 = cross(n, dp1);
    float area = dot(dp1, perp2);
    if (abs(area) < 1e-12) return uv;
    // toEye runs against the position, hence the sign.
    vec3 gradU = -(perp2 * slope.x + perp1 * slope.z) / area;
    vec3 gradV = -(perp2 * slope.y + perp1 * slope.w) / area;
    vec3 v = toEye / range;
    float facing = dot(v, n);
    // A flat view would smear the texture over metres, so the ray is kept from grazing.
    vec3 into = (n * facing - v) / max(facing, 0.28) * depth * fade;
    vec2 total = vec2(dot(gradU, into), dot(gradV, into));
    float part = 1.0 / uParallaxSteps;
    float ray = 1.0;
    float before = 0.0;
    vec2 at = uv;
    for (int i = 0; i < 16; i++) {
      float gap = groundHeight(at, slope) - ray;
      if (gap >= 0.0 || float(i) >= uParallaxSteps) {
        // Between the last two samples the surface is taken as straight.
        float back = i == 0 ? 0.0 : clamp(gap / max(gap - before, 1e-4), 0.0, 1.0);
        return at - total * part * back;
      }
      before = gap;
      at += total * part;
      ray -= part;
    }
    return at;
  }`;

/**
 * Gives a textured surface real depth close to the camera. `height` is a GLSL expression in `uv` and `slope`.
 */
export function addParallax<T extends MeshStandardMaterial>(material: T, name: string, depth: number, height: string): T {
  const inner = material.onBeforeCompile.bind(material);
  const key = material.customProgramCacheKey.bind(material);
  material.onBeforeCompile = (shader, renderer) => {
    inner(shader, renderer);
    Object.assign(shader.uniforms, PARALLAX);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <clipping_planes_pars_fragment>', `#include <clipping_planes_pars_fragment>
        float groundHeight(vec2 uv, vec4 slope) { return ${height}; }
        ${PARALLAX_GLSL}`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        vec2 groundUv = groundParallax(vMapUv, ${depth.toFixed(4)}, vViewPosition, normalize(vNormal));`)
      // Everything after this point reads the shifted coordinates.
      .replace('#include <map_fragment>', '#define vMapUv groundUv\n#include <map_fragment>')
      .replace('#include <roughnessmap_fragment>', '#define vRoughnessMapUv groundUv\n#include <roughnessmap_fragment>')
      .replace('#include <normal_fragment_maps>', '#define vNormalMapUv groundUv\n#include <normal_fragment_maps>');
  };
  material.customProgramCacheKey = () => `${key()}-parallax-${name}`;
  return material;
}

/** Height read from the brightness of the colour map: dark is deep. */
export const heightFromMap = (gain: number): string => `clamp(textureGrad(map, uv, slope.xy, slope.zw).g * ${gain.toFixed(1)}, 0.0, 1.0)`;
