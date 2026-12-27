import type { IUniform } from 'three';

/** ShaderPass definition: motion blur towards the edges, refracting drops, speed streaks and a periodic visor wipe. */
export const VisorRainShader: {
  name: string;
  uniforms: Record<'tDiffuse' | 'uTime' | 'uAmount' | 'uSpeed' | 'uAspect' | 'uWipe' | 'uRush', IUniform>;
  vertexShader: string;
  fragmentShader: string;
} = {
  name: 'VisorRain',
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    /** Water on the visor, 0..1. */
    uAmount: { value: 0 },
    /** 0..1 of top speed: static drops turn into streaks. */
    uSpeed: { value: 0 },
    uAspect: { value: 1.78 },
    /** Wiper position 0..1 across the screen; 2 when parked. */
    uWipe: { value: 2 },
    /** Motion blur away from the vanishing point, 0..1. */
    uRush: { value: 0 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    varying vec2 vUv;
    uniform sampler2D tDiffuse;
    uniform float uTime, uAmount, uSpeed, uAspect, uWipe, uRush;

    vec3 hash3(vec2 p) {
      return fract(sin(vec3(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)), dot(p, vec2(419.2, 371.9)))) * 43758.5453);
    }
    // Lens-shaped drops that appear, hold and evaporate. xy = refraction, z = coverage.
    vec3 drops(vec2 p, float scale, float seed) {
      vec2 q = p * scale;
      vec2 cell = floor(q);
      float t = uTime * 0.45;
      vec3 h = hash3(cell + seed);
      float epoch = floor(t + h.z);
      float life = fract(t + h.z);
      vec3 k = hash3(cell + seed + epoch * 17.0);
      if (k.z > uAmount * 0.75) return vec3(0.0);
      vec2 d = fract(q) - (0.25 + 0.5 * k.xy);
      float radius = (0.1 + 0.16 * k.x) * (1.0 - life * 0.6);
      float r = length(d * vec2(1.0, 0.85)) / radius;
      float body = 1.0 - smoothstep(0.75, 1.0, r);
      return vec3(d / radius * body, body);
    }
    void main() {
      vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0);
      vec2 offset = vec2(0.0);
      float cover = 0.0;
      if (uAmount > 0.002) {
        float calm = 1.0 - 0.7 * uSpeed;
        vec3 a = drops(p, 7.0, 1.0);
        vec3 b = drops(p, 15.0, 9.0);
        offset += (a.xy * 0.05 + b.xy * 0.026) * calm;
        cover = max(a.z, b.z) * calm;

        // At speed the water runs outwards from the vanishing point in thin rivulets.
        vec2 c = p - vec2(0.0, 0.04);
        float radius = length(c);
        float angle = atan(c.y, c.x) * 26.0;
        float lane = floor(angle);
        vec3 h = hash3(vec2(lane, 3.0));
        float run = fract(radius * (1.1 + h.x) - uTime * (0.8 + 2.4 * uSpeed) * (0.6 + h.y) + h.z);
        float across = fract(angle) - 0.5;
        float streak = smoothstep(0.32, 0.0, abs(across)) * smoothstep(0.55, 0.95, run) * smoothstep(1.0, 0.97, run);
        streak *= step(h.z, uAmount * 0.8) * smoothstep(0.18, 0.5, radius) * uSpeed;
        offset += vec2(-c.y, c.x) / max(radius, 0.01) * across * streak * 0.05;
        cover = max(cover, streak * 0.7);

        // Tear-off style wipe: everything just behind the blade is clean.
        float wiped = smoothstep(0.0, 0.03, uWipe - vUv.x) * (1.0 - smoothstep(0.25, 0.75, uWipe - vUv.x));
        offset *= 1.0 - wiped;
        cover *= 1.0 - wiped;
      }
      vec3 colour = texture2D(tDiffuse, vUv - offset).rgb;
      // The middle, with the car and the next corner, stays sharp.
      float edge = uRush * smoothstep(0.42, 0.95, length(p * vec2(1.0, 1.25)));
      if (edge > 0.01) {
        vec2 step1 = (vUv - vec2(0.5, 0.53)) * edge * 0.011;
        float start = hash3(gl_FragCoord.xy).x;
        for (int i = 0; i < 6; i++) colour += texture2D(tDiffuse, vUv - offset - step1 * (float(i) + start)).rgb;
        colour /= 7.0;
      }
      colour *= 1.0 + cover * 0.12;
      gl_FragColor = vec4(colour, 1.0);
    }
  `,
};
