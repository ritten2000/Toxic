/**
 * Subsurface scattering, cheap enough for a phone: light goes some way into leaves, cream, sugar and fruit and comes out
 * elsewhere. So the edge of the shadow is soft and takes the colour of the stuff, and thin things glow when the sun is
 * behind them. Call `scattered` after the lights; `much` 0..1 is how well the stuff lets light through, `thin` 0..1 how little of
 * it there is.
 */
export const SCATTER_GLSL = /* glsl */ `
  vec3 scattered(vec3 n, vec3 toEye, vec3 tone, float much, float thin) {
    #if NUM_DIR_LIGHTS > 0
      vec3 sun = directionalLights[0].direction;
      float face = dot(n, sun);
      // Round the corner of light and dark.
      float wrap_ = max(0.0, (face + 0.55) / 1.55) - max(0.0, face);
      // Straight through, seen against the light.
      float through = pow(clamp(dot(toEye, -normalize(sun + n * 0.35)), 0.0, 1.0), 3.0);
      // What goes deep comes out redder, or greener in a leaf: the colour of the stuff twice over.
      vec3 deep_ = tone * sqrt(max(tone, vec3(0.0)));
      return directionalLights[0].color * RECIPROCAL_PI * much * (deep_ * wrap_ * 1.1 + deep_ * through * (0.5 + 1.6 * thin));
    #else
      return vec3(0.0);
    #endif
  }`;
