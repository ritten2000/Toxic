/** One seed drives every procedural variation, so all players see and race the same world. */
export const WORLD_SEED = 20_260;

const F2 = 0.5 * (Math.sqrt(3) - 1);
const G2 = (3 - Math.sqrt(3)) / 6;
const F3 = 1 / 3;
const G3 = 1 / 6;
/** Edge midpoints of a cube, flattened as x, y, z. */
const GRADIENTS = new Int8Array([
  1, 1, 0, -1, 1, 0, 1, -1, 0, -1, -1, 0, 1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, -1, 0, 1, 1, 0, -1, 1, 0, 1, -1, 0, -1, -1,
]);

const fade = (t: number): number => t * t * (3 - 2 * t);
const mix = (a: number, b: number, t: number): number => a + (b - a) * t;

/**
 * Seedable value, simplex and fractal noise in two and three dimensions. Tables are filled once in the constructor;
 * sampling allocates nothing, so every method is safe in the 120 Hz loop.
 * Value noise lies in 0..1, simplex and FBM in about -1..1.
 */
export class Noise {
  private readonly perm = new Uint8Array(512);
  private readonly values = new Float32Array(256);

  constructor(seed: number) {
    // Mulberry32: small, fast and identical in every engine.
    let a = seed >>> 0;
    const random = (): number => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    for (let i = 0; i < 256; i++) {
      this.perm[i] = i;
      this.values[i] = random();
    }
    for (let i = 255; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      const keep = this.perm[i]!;
      this.perm[i] = this.perm[j]!;
      this.perm[j] = keep;
    }
    this.perm.copyWithin(256, 0, 256);
  }

  /** Repeatable random number in 0..1 for an integer. */
  hash(i: number): number {
    return this.values[this.perm[(i & 255) + this.perm[(i >> 8) & 255]!]!]!;
  }

  private corner2(x: number, y: number): number {
    return this.values[this.perm[(x & 255) + this.perm[y & 255]!]!]!;
  }

  value2(x: number, y: number): number {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const u = fade(x - ix);
    const v = fade(y - iy);
    return mix(
      mix(this.corner2(ix, iy), this.corner2(ix + 1, iy), u),
      mix(this.corner2(ix, iy + 1), this.corner2(ix + 1, iy + 1), u), v);
  }

  /** Value noise that repeats after `period` cells, for textures that tile. */
  tile2(x: number, y: number, period: number): number {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const u = fade(x - ix);
    const v = fade(y - iy);
    const x0 = ((ix % period) + period) % period;
    const y0 = ((iy % period) + period) % period;
    const x1 = (x0 + 1) % period;
    const y1 = (y0 + 1) % period;
    return mix(mix(this.corner2(x0, y0), this.corner2(x1, y0), u), mix(this.corner2(x0, y1), this.corner2(x1, y1), u), v);
  }

  private corner3(x: number, y: number, z: number): number {
    return this.values[this.perm[(x & 255) + this.perm[(y & 255) + this.perm[z & 255]!]!]!]!;
  }

  value3(x: number, y: number, z: number): number {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const iz = Math.floor(z);
    const u = fade(x - ix);
    const v = fade(y - iy);
    const near = mix(
      mix(this.corner3(ix, iy, iz), this.corner3(ix + 1, iy, iz), u),
      mix(this.corner3(ix, iy + 1, iz), this.corner3(ix + 1, iy + 1, iz), u), v);
    const far = mix(
      mix(this.corner3(ix, iy, iz + 1), this.corner3(ix + 1, iy, iz + 1), u),
      mix(this.corner3(ix, iy + 1, iz + 1), this.corner3(ix + 1, iy + 1, iz + 1), u), v);
    return mix(near, far, fade(z - iz));
  }

  private kernel2(gradient: number, x: number, y: number): number {
    const t = 0.5 - x * x - y * y;
    if (t <= 0) return 0;
    const g = (gradient % 12) * 3;
    return t * t * t * t * (GRADIENTS[g]! * x + GRADIENTS[g + 1]! * y);
  }

  simplex2(x: number, y: number): number {
    const s = (x + y) * F2;
    const i = Math.floor(x + s);
    const j = Math.floor(y + s);
    const t = (i + j) * G2;
    const x0 = x - i + t;
    const y0 = y - j + t;
    const i1 = x0 > y0 ? 1 : 0;
    const j1 = 1 - i1;
    const ii = i & 255;
    const jj = j & 255;
    const p = this.perm;
    return 70 * (
      this.kernel2(p[ii + p[jj]!]!, x0, y0)
      + this.kernel2(p[ii + i1 + p[jj + j1]!]!, x0 - i1 + G2, y0 - j1 + G2)
      + this.kernel2(p[ii + 1 + p[jj + 1]!]!, x0 - 1 + 2 * G2, y0 - 1 + 2 * G2));
  }

  private kernel3(gradient: number, x: number, y: number, z: number): number {
    const t = 0.6 - x * x - y * y - z * z;
    if (t <= 0) return 0;
    const g = (gradient % 12) * 3;
    return t * t * t * t * (GRADIENTS[g]! * x + GRADIENTS[g + 1]! * y + GRADIENTS[g + 2]! * z);
  }

  simplex3(x: number, y: number, z: number): number {
    const s = (x + y + z) * F3;
    const i = Math.floor(x + s);
    const j = Math.floor(y + s);
    const k = Math.floor(z + s);
    const t = (i + j + k) * G3;
    const x0 = x - i + t;
    const y0 = y - j + t;
    const z0 = z - k + t;
    // Rank the offsets to find the tetrahedron that holds the point.
    const xy = x0 >= y0 ? 1 : 0;
    const xz = x0 >= z0 ? 1 : 0;
    const yz = y0 >= z0 ? 1 : 0;
    const i1 = xy & xz;
    const j1 = (1 - xy) & yz;
    const k1 = (1 - xz) & (1 - yz);
    const i2 = xy | xz;
    const j2 = (1 - xy) | yz;
    const k2 = (1 - xz) | (1 - yz);
    const ii = i & 255;
    const jj = j & 255;
    const kk = k & 255;
    const p = this.perm;
    return 32 * (
      this.kernel3(p[ii + p[jj + p[kk]!]!]!, x0, y0, z0)
      + this.kernel3(p[ii + i1 + p[jj + j1 + p[kk + k1]!]!]!, x0 - i1 + G3, y0 - j1 + G3, z0 - k1 + G3)
      + this.kernel3(p[ii + i2 + p[jj + j2 + p[kk + k2]!]!]!, x0 - i2 + 2 * G3, y0 - j2 + 2 * G3, z0 - k2 + 2 * G3)
      + this.kernel3(p[ii + 1 + p[jj + 1 + p[kk + 1]!]!]!, x0 - 1 + 3 * G3, y0 - 1 + 3 * G3, z0 - 1 + 3 * G3));
  }

  /** Layered simplex noise: each octave doubles the detail and halves the strength. */
  fbm2(x: number, y: number, octaves: number): number {
    let sum = 0;
    let amplitude = 0.5;
    let total = 0;
    for (let o = 0; o < octaves; o++) {
      sum += amplitude * this.simplex2(x, y);
      total += amplitude;
      amplitude *= 0.5;
      x = x * 2 + 17.3;
      y = y * 2 - 9.1;
    }
    return sum / total;
  }

  fbm3(x: number, y: number, z: number, octaves: number): number {
    let sum = 0;
    let amplitude = 0.5;
    let total = 0;
    for (let o = 0; o < octaves; o++) {
      sum += amplitude * this.simplex3(x, y, z);
      total += amplitude;
      amplitude *= 0.5;
      x = x * 2 + 17.3;
      y = y * 2 - 9.1;
      z = z * 2 + 4.7;
    }
    return sum / total;
  }
}

/** The shared instance for scenery, weather and opponents. */
export const worldNoise = new Noise(WORLD_SEED);
