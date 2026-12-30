import type { Footprint } from '../vfx/ContactShadow.ts';
import { WHEEL_LAYOUT } from './CarBuilder.ts';

/** Where a racing car keeps the light off the road. */
export const CAR_FOOTPRINT: Footprint = {
  half: [2.6, 4.6],
  glsl: /* glsl */ `
    float body(vec2 p) {
      float floorPan = exp(-outside(p - vec2(0.0, -0.4), vec2(0.62, 1.35)) * 4.2);
      float nose = exp(-outside(p - vec2(0.0, 1.8), vec2(0.12, 0.9)) * 5.0);
      float wings = exp(-min(outside(p - vec2(0.0, 2.45), vec2(0.8, 0.16)), outside(p - vec2(0.0, -2.05), vec2(0.4, 0.2))) * 5.5);
      return max(floorPan * 0.8, max(nose * 0.55, wings * 0.6));
    }
    float tyres(vec2 p, float hard) {
      vec2 q = vec2(abs(p.x), p.y);
      float front = outside(q - vec2(${WHEEL_LAYOUT[0].x.toFixed(3)}, ${WHEEL_LAYOUT[0].z.toFixed(3)}), vec2(0.13, 0.06));
      float rear = outside(q - vec2(${WHEEL_LAYOUT[2].x.toFixed(3)}, ${WHEEL_LAYOUT[2].z.toFixed(3)}), vec2(0.17, 0.06));
      return exp(-min(front, rear) * hard);
    }`,
};
