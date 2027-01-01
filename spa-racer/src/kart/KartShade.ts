import { DataTexture, LinearFilter, RedFormat, Vector2, type IUniform } from 'three';
import { SUN } from './KartOutside.ts';

export type Point = readonly [number, number];

/** The ground of Waffletown, Bruges and Brussels that is covered: from x and z, and its size, metres. */
const AREA = { x: -250, z: 26, w: 450, d: 156 } as const;
/** Dots per metre. */
const FINE = 4;
const [WIDE, HIGH] = [AREA.w * FINE, AREA.d * FINE];

/** Outline of a set of points, counter-clockwise. */
function hull(points: readonly Point[]): Point[] {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list: readonly Point[]): Point[] => {
    const out: Point[] = [];
    for (const p of list) {
      while (out.length > 1) {
        const [a, b] = [out[out.length - 2]!, out[out.length - 1]!];
        if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0) break;
        out.pop();
      }
      out.push(p);
    }
    out.pop();
    return out;
  };
  return [...half(sorted), ...half(sorted.reverse())];
}

/**
 * Long shadows of buildings, worked out once: neither they nor the sun move, so a phone does not have to draw every
 * waffle a second time for the light. What moves still has its own shadow.
 */
export class KartShade {
  readonly map: DataTexture;
  private readonly data = new Uint8Array(WIDE * HIGH);
  /** How far the shadow of a point moves for every metre of height. */
  private readonly lean: Point = [-SUN.x / SUN.y, -SUN.z / SUN.y];

  constructor() {
    this.map = new DataTexture(this.data, WIDE, HIGH, RedFormat);
    this.map.minFilter = this.map.magFilter = LinearFilter;
    this.map.needsUpdate = true;
  }

  /** Is this spot on the map? */
  static covers(x: number, z: number): boolean {
    return x > AREA.x && x < AREA.x + AREA.w && z > AREA.z && z < AREA.z + AREA.d;
  }

  /** Something with an upright wall round these points, between two heights. */
  cast(outline: readonly Point[], low: number, high: number): void {
    const [lx, lz] = this.lean;
    this.fill(hull([low, high].flatMap((y) => outline.map(([x, z]): Point => [x + lx * y, z + lz * y]))), 0.35, 1);
    // It is darker in the corner between a wall and the ground.
    if (low < 0.5) this.fill(hull(outline), 1.8, 0.7);
  }

  /** Points in the air whose outline throws the shadow, such as a slanting lid. */
  plate(corners: readonly (readonly [number, number, number])[]): void {
    const [lx, lz] = this.lean;
    this.fill(hull(corners.map(([x, y, z]): Point => [x + lx * y, z + lz * y])), 0.6, 1);
  }

  finish(): void {
    this.map.needsUpdate = true;
  }

  uniforms(): Record<'uShade' | 'uLean', IUniform> {
    return { uShade: { value: this.map }, uLean: { value: new Vector2(...this.lean) } };
  }

  private fill(edge: readonly Point[], soft: number, strength: number): void {
    const [xs, zs] = [edge.map((p) => (p[0] - AREA.x) * FINE), edge.map((p) => (p[1] - AREA.z) * FINE)];
    const wide = soft * FINE;
    const from = (v: number[]): number => Math.max(0, Math.floor(Math.min(...v) - wide));
    for (let j = from(zs); j < Math.min(HIGH, Math.max(...zs) + wide); j++) {
      for (let i = from(xs); i < Math.min(WIDE, Math.max(...xs) + wide); i++) {
        let inside = Infinity;
        for (let k = 0; k < edge.length && inside > -wide; k++) {
          const n = (k + 1) % edge.length;
          const [dx, dz] = [xs[n]! - xs[k]!, zs[n]! - zs[k]!];
          const long = Math.hypot(dx, dz);
          if (long > 1e-6) inside = Math.min(inside, (dx * (j - zs[k]!) - dz * (i - xs[k]!)) / long);
        }
        const dark = Math.round(255 * strength * Math.min(1, Math.max(0, inside / (2 * wide) + 0.5)));
        const at = j * WIDE + i;
        if (dark > this.data[at]!) this.data[at] = dark;
      }
    }
  }
}

/** `sunlit` is 1 in the sun and 0 in the shadow of a building. */
export const SHADE_GLSL = /* glsl */ `
  uniform sampler2D uShade;
  uniform vec2 uLean;
  float sunlit(vec3 at) {
    vec2 uv = (at.xz + uLean * at.y - vec2(${AREA.x.toFixed(1)}, ${AREA.z.toFixed(1)})) / vec2(${AREA.w.toFixed(1)}, ${AREA.d.toFixed(1)});
    vec2 in_ = step(vec2(0.0), uv) * step(uv, vec2(1.0));
    return 1.0 - in_.x * in_.y * textureLod(uShade, uv, 0.0).r;
  }`;
/** Goes after the lights: takes the sun away where a building stands before it. */
export const SHADED_GLSL = /* glsl */ `#include <lights_fragment_end>
  reflectedLight.directDiffuse *= lit_;
  reflectedLight.directSpecular *= lit_;
  reflectedLight.indirectDiffuse *= 0.72 + 0.28 * lit_;`;
