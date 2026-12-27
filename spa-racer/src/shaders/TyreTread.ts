import type { MeshStandardMaterial } from 'three';

/** Above this speed, rad/s, the drawn wheel turns slower than the real one: 60 pictures a second cannot show more. */
const VISIBLE_SPIN = 9;
/** Fastest turning that still reads as forward motion with ten spokes. */
const MAX_SPIN = 15;

/** Turning speed to draw for a real one, rad/s. A film camera would show faster wheels standing still or running backwards. */
export function drawnSpin(omega: number): number {
  const fast = Math.abs(omega);
  if (fast <= VISIBLE_SPIN) return omega;
  const room = MAX_SPIN - VISIBLE_SPIN;
  return Math.sign(omega) * (VISIBLE_SPIN + room * (1 - Math.exp(-(fast - VISIBLE_SPIN) / 60)));
}

/** Motion blur of the tread, 0 at walking pace to 1 at full speed. */
export function spinBlur(omega: number): number {
  const t = Math.min(1, Math.max(0, (Math.abs(omega) - 12) / 130));
  return t * (2 - t);
}

/**
 * Wear of a slick: graining, rubber picked up off the road and scuffs across the tread. `p` is a point of the wheel
 * around its axle (x along it, metres), so the marks turn with the wheel. Returns brightness and roughness changes.
 */
export const TREAD_GLSL = /* glsl */ `
  float treadHash(vec2 c) { return fract(sin(dot(c, vec2(127.1, 311.7))) * 43758.5453); }
  /** Value noise on a strip that closes on itself after n cells. */
  float treadNoise(vec2 q, float n) {
    vec2 c = floor(q), f = fract(q);
    f = f * f * (3.0 - 2.0 * f);
    float x0 = mod(c.x, n), x1 = mod(c.x + 1.0, n);
    return mix(mix(treadHash(vec2(x0, c.y)), treadHash(vec2(x1, c.y)), f.x),
      mix(treadHash(vec2(x0, c.y + 1.0)), treadHash(vec2(x1, c.y + 1.0)), f.x), f.y);
  }
  vec2 treadWear(vec3 p, float blur) {
    float turn = atan(p.y, p.z) / 6.2831853 + 0.5;
    float radius = length(p.yz);
    float tread = smoothstep(0.345, 0.356, radius);
    float pixel = fwidth(p.x) + fwidth(radius) + 1e-5;
    // Broad patches stay visible at any speed; the fine grain smears out.
    float patches = treadNoise(vec2(turn * 7.0, p.x * 5.0 + 3.0), 7.0);
    float scuff = smoothstep(0.56, 0.8, treadNoise(vec2(turn * 19.0 + p.x * 3.0, p.x * 9.0), 19.0));
    float grain = treadNoise(vec2(turn * 170.0, p.x * 60.0), 170.0) * (1.0 - smoothstep(0.002, 0.012, pixel));
    float sharp = 1.0 - blur;
    // Two worn stretches and a few bars of picked-up rubber right across the tread: the marks the eye can follow.
    float bars = smoothstep(0.7, 0.86, treadNoise(vec2(turn * 11.0, p.x * 1.5 + 8.0), 11.0));
    float light = smoothstep(0.42, 0.78, patches) * mix(0.8, 0.65, blur) + bars * mix(1.1, 0.8, blur) + scuff * mix(0.75, 0.3, blur) + (grain - 0.35) * 0.6 * sharp;
    // Moulded marks on the sidewall: plain blocks, no lettering.
    float ring = smoothstep(0.318, 0.321, radius) * (1.0 - smoothstep(0.330, 0.333, radius));
    float blocks = step(0.5, fract(turn * 36.0)) * step(0.62, fract(turn * 3.0));
    float side = ring * mix(blocks, 0.25, blur) * 0.9;
    return vec2(mix(side, light, tread), mix(0.0, patches - 0.5, tread));
  }
  vec3 treadColour(vec3 base, float light) { return base * (1.0 + 0.2 * light) + vec3(0.125, 0.119, 0.111) * max(light, 0.0); }`;

/** Adds the wear to the tyre material of the player's car. The mesh must have its origin on the axle. */
export function wearTyre(material: MeshStandardMaterial): { value: number } {
  const blur = { value: 0 };
  material.name = 'MAT_Tyre';
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uBlur = blur;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWheel;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWheel = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform float uBlur;\nvarying vec3 vWheel;\n${TREAD_GLSL}`)
      .replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
        vec2 wear = treadWear(vWheel, uBlur);
        diffuseColor.rgb = treadColour(diffuseColor.rgb, wear.x);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor - 0.34 * wear.y - 0.06, 0.4, 1.0);');
  };
  return blur;
}
