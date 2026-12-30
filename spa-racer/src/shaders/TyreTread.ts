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
 * A clean slick: even rubber with a fine grain and thin lines that run round the tread, upright when seen from behind.
 * Short breaks in the lines, at another place in each, show the wheel turning. `p` is a point of the wheel around its axle (x along it, metres). Returns brightness and roughness changes.
 */
export const TREAD_GLSL = /* glsl */ `
  float treadHash(vec2 c) { return fract(sin(dot(c, vec2(127.1, 311.7))) * 43758.5453); }
  vec2 treadWear(vec3 p, float blur) {
    float turn = atan(p.y, p.z) / 6.2831853 + 0.5;
    float radius = length(p.yz);
    float tread = smoothstep(0.345, 0.356, radius);
    float pixel = fwidth(p.x) + fwidth(radius) + 1e-5;
    // Metres across the tread to the nearest line.
    float lane = floor(p.x / 0.062 + 0.5);
    float away = abs(p.x - lane * 0.062);
    float width = 0.005 + pixel;
    // Two breaks a turn; at speed they run together and the line is even.
    float broken = smoothstep(0.05, 0.07, abs(fract(turn * 2.0 + lane * 0.37) - 0.5));
    float line = (1.0 - smoothstep(0.3 * width, width, away)) * mix(broken, 0.86, blur) * 0.7 * (1.0 - smoothstep(0.012, 0.035, pixel));
    // Grain finer than a millimetre or two, gone as soon as it would shimmer.
    float grain = (treadHash(floor(vec2(turn * 900.0, p.x * 400.0))) - 0.5) * (1.0 - blur) * (1.0 - smoothstep(0.0008, 0.003, pixel));
    // Moulded marks on the sidewall: plain blocks, no lettering.
    float ring = smoothstep(0.318, 0.321, radius) * (1.0 - smoothstep(0.330, 0.333, radius));
    float blocks = step(0.5, fract(turn * 36.0)) * step(0.62, fract(turn * 3.0));
    float side = ring * mix(blocks, 0.2, blur) * 0.8;
    return vec2(mix(side, 0.12 + line + 0.25 * grain, tread), tread * (0.35 + 0.5 * line));
  }
  vec3 treadColour(vec3 base, float light) { return base + vec3(0.056, 0.055, 0.053) * max(light, 0.0); }`;

/** Adds the tread to the tyre material of the player's car. The mesh must have its origin on the axle. */
export function wearTyre(material: MeshStandardMaterial): { readonly blur: { value: number }; readonly used: { value: number } } {
  const blur = { value: 0 };
  const used = { value: 0 };
  material.name = 'MAT_Tyre';
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uBlur = blur;
    shader.uniforms.uUsed = used;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWheel;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWheel = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', /* glsl */ `#include <common>
        uniform float uBlur, uUsed;
        varying vec3 vWheel;
        ${TREAD_GLSL}
        // Noise that closes after one turn of \`around\` cells.
        float rubber(float turn, float x, float around) {
          vec2 q = vec2(turn * around, x), c = floor(q), f = fract(q);
          f = f * f * (3.0 - 2.0 * f);
          float a = mod(c.x, around), b = mod(c.x + 1.0, around);
          return mix(mix(treadHash(vec2(a, c.y)), treadHash(vec2(b, c.y)), f.x), mix(treadHash(vec2(a, c.y + 1.0)), treadHash(vec2(b, c.y + 1.0)), f.x), f.y);
        }`)
      .replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
        vec2 wear = treadWear(vWheel, uBlur);
        diffuseColor.rgb = treadColour(diffuseColor.rgb, wear.x * (1.0 - 0.7 * uUsed));
        if (uUsed > 0.01) {
          float turnAt = atan(vWheel.y, vWheel.z) / 6.2831853 + 0.5;
          float onTread = smoothstep(0.34, 0.352, length(vWheel.yz));
          // Torn ridges across the tread, worn bands round it and bits of rubber picked up on the shoulders.
          float ridges = rubber(turnAt, vWheel.x * 16.0, 230.0) * (1.0 - 0.8 * uBlur);
          float bands = rubber(turnAt, vWheel.x * 34.0 + 7.0, 5.0);
          float bits = smoothstep(0.7, 0.82, rubber(turnAt, vWheel.x * 70.0, 150.0)) * (1.0 - uBlur);
          float torn = uUsed * onTread * clamp(0.25 + 0.75 * bands + 0.45 * (ridges - 0.5), 0.0, 1.0);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.115, 0.108, 0.1), torn);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.012), 0.8 * bits * uUsed * onTread);
          // Dust on the sidewall.
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.1, 0.088, 0.075), 0.45 * uUsed * (1.0 - onTread) * rubber(turnAt, length(vWheel.yz) * 30.0, 14.0));
        }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor - 0.3 * wear.y, 0.4, 1.0);');
  };
  return { blur, used };
}
