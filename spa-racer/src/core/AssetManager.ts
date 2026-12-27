import {
  CanvasTexture, LinearFilter, LinearMipmapLinearFilter, MathUtils, NoColorSpace, RepeatWrapping,
  SRGBColorSpace, type Group, type Texture, type WebGLRenderer,
} from 'three';
import { Noise, WORLD_SEED } from './Noise.ts';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

/** Tileable value noise on an integer lattice of the given period. */
function lattice(period: number, seed: number): (x: number, y: number) => number {
  let s = seed;
  const grid = Float32Array.from({ length: period * period }, () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  });
  const at = (x: number, y: number): number => grid[(((y % period) + period) % period) * period + (((x % period) + period) % period)]!;
  return (u, v) => {
    const x = u * period;
    const y = v * period;
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = MathUtils.smoothstep(x - ix, 0, 1);
    const fy = MathUtils.smoothstep(y - iy, 0, 1);
    return MathUtils.lerp(
      MathUtils.lerp(at(ix, iy), at(ix + 1, iy), fx),
      MathUtils.lerp(at(ix, iy + 1), at(ix + 1, iy + 1), fx),
      fy,
    );
  };
}

/** Tileable cellular noise: distance to the nearest stone centre and that stone's random value. */
function cells(period: number, seed: number): (u: number, v: number) => [number, number] {
  let s = seed;
  const rnd = (): number => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
  const pts = Array.from({ length: period * period }, () => [rnd(), rnd(), rnd()] as const);
  return (u, v) => {
    const x = u * period;
    const y = v * period;
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    let best = 9;
    let id = 0;
    for (let oy = -1; oy <= 1; oy++) {
      for (let ox = -1; ox <= 1; ox++) {
        const cx = ix + ox;
        const cy = iy + oy;
        const p = pts[(((cy % period) + period) % period) * period + (((cx % period) + period) % period)]!;
        const d = Math.hypot(cx + p[0] - x, cy + p[1] - y);
        if (d < best) {
          best = d;
          id = p[2];
        }
      }
    }
    return [best, id];
  };
}

type Field = (u: number, v: number) => number;
type Colour = (u: number, v: number) => [number, number, number];

export interface SurfaceTextures {
  readonly asphaltNormal: Texture;
  /** R = albedo multiplier, G = roughness, B = aggregate height. Linear data. */
  readonly asphaltDetail: Texture;
  /** Large-scale wear. R = damp patches, G = polished or coarse areas. Linear data. */
  readonly asphaltWear: Texture;
  readonly grassMap: Texture;
  readonly grassNormal: Texture;
  readonly gravelMap: Texture;
  readonly gravelNormal: Texture;
  readonly kerbMap: Texture;
  readonly kerbNormal: Texture;
  /** R = ambient occlusion, G = roughness, B = metalness. Linear data. */
  readonly kerbOrm: Texture;
  readonly brushedNormal: Texture;
  readonly pineCard: Texture;
  readonly beechCard: Texture;
  readonly fenceCard: Texture;
}

/** Generates every texture in code and loads optional .glb drop-ins. */
export class AssetManager {
  readonly textures: SurfaceTextures;
  /** Names of .glb files that were found and used. */
  readonly loadedModels: string[] = [];
  private readonly loader = new GLTFLoader();
  private readonly anisotropy: number;

  constructor(renderer: WebGLRenderer) {
    this.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const fine = lattice(96, 11);
    const mid = lattice(24, 12);
    const wide = lattice(6, 13);
    const patches = new Noise(WORLD_SEED + 1);
    // Fine, tileable micro-variation for the third channel of the wear map: bitumen spots and worn stone.
    const grit: (u: number, v: number) => number = (u, v) => MathUtils.clamp(
      (patches.tile2(u * 16, v * 16, 16) * 0.45 + patches.tile2(u * 48, v * 48, 48) * 0.35 + patches.tile2(u * 128, v * 128, 128) * 0.2 - 0.5) * 1.7 + 0.5, 0, 1);
    const stones = cells(46, 21);
    const pebbles = cells(26, 22);

    const aggregate: Field = (u, v) => (1 - Math.min(1, stones(u, v)[0] * 1.25)) * 0.75 + fine(u, v) * 0.25;
    const turf: Field = (u, v) => fine(u * 1, v * 1) * 0.6 + lattice96(u, v) * 0.4;
    const lattice96 = lattice(128, 14);
    const gravel: Field = (u, v) => 1 - Math.min(1, pebbles(u, v)[0] * 1.15) ** 2;

    // Dirt gathers along both edges of a kerb.
    const kerbDirt: Field = (u, v) => MathUtils.clamp((1 - MathUtils.smoothstep(Math.min(u, 1 - u), 0.02, 0.2)) * (0.55 + 0.6 * wide(u, v)), 0, 1);

    this.textures = {
      asphaltNormal: this.normalMap(512, aggregate, 2.4),
      asphaltDetail: this.colourMap(512, (u, v) => {
        const [d, id] = stones(u, v);
        const h = 1 - Math.min(1, d * 1.25);
        return [0.62 + 0.38 * id * h + 0.18 * wide(u, v), 0.78 + 0.2 * mid(u, v) - 0.1 * h * id, h];
      }, false),
      asphaltWear: this.colourMap(256, (u, v) => {
        const damp = wide(u, v) * 0.62 + mid(u, v) * 0.3 + fine(u, v) * 0.08;
        return [MathUtils.smoothstep(damp, 0.6, 0.72), mid(v, u) * 0.6 + wide(v, u) * 0.4, grit(u, v)];
      }, false),
      grassMap: this.colourMap(256, (u, v) => {
        const blade = turf(u, v);
        const dry = MathUtils.smoothstep(mid(u, v), 0.55, 0.95);
        const l = 0.5 + blade * 0.75;
        return [(0.21 + dry * 0.12) * l, (0.33 + dry * 0.03) * l, (0.105 + dry * 0.02) * l];
      }),
      grassNormal: this.normalMap(256, turf, 1.8),
      gravelMap: this.colourMap(256, (u, v) => {
        const [d, id] = pebbles(u, v);
        const l = (0.72 + id * 0.35) * (1 - 0.45 * Math.min(1, d * 1.1) ** 2);
        return [0.68 * l, 0.6 * l, 0.49 * l];
      }),
      gravelNormal: this.normalMap(256, gravel, 3),
      kerbMap: this.colourMap(256, (u, v) => {
        // u across the kerb (0 = track side), v along it: red / white, with a yellow sausage line outside.
        const grime = (0.78 + 0.22 * mid(u, v)) * (1 - 0.45 * kerbDirt(u, v));
        const paint = u > 0.8 ? [0.86, 0.66, 0.06] : v < 0.5 ? [0.72, 0.045, 0.04] : [0.86, 0.86, 0.84];
        // Chipped paint shows the concrete underneath, mostly where tyres run.
        const chip = 0.75 * MathUtils.smoothstep(fine(u, v) * 0.6 + mid(u, v) * 0.4 + 0.12 * (1 - u), 0.72, 0.84);
        const mix = (c: number, bare: number): number => MathUtils.lerp(c, bare, chip) * grime;
        return [mix(paint[0]!, 0.42), mix(paint[1]!, 0.41), mix(paint[2]!, 0.39)];
      }),
      kerbOrm: this.colourMap(256, (u, v) => {
        const groove = 1 - MathUtils.smoothstep(Math.abs(((v * 8) % 1) - 0.5), 0.1, 0.36);
        return [1 - 0.5 * kerbDirt(u, v) - 0.3 * groove, 0.72 + 0.16 * mid(u, v) + 0.12 * kerbDirt(u, v), 0];
      }, false),
      // Rumble strips: raised bars across the kerb, eight per tile.
      kerbNormal: this.normalMap(256, (_u, v) => MathUtils.smoothstep(Math.abs(((v * 8) % 1) - 0.5), 0.14, 0.34), 5),
      brushedNormal: this.normalMap(256, (u, v) => lattice128(u * 0.06, v) * 0.7 + fine(u * 0.12, v) * 0.3, 1.1),
      pineCard: this.pineCard(),
      beechCard: this.beechCard(),
      fenceCard: this.fenceCard(),
    };
  }

  /**
   * Fetches public/models/<name>. Resolves to null when the file is absent or is not a binary glTF
   * (dev servers answer unknown paths with index.html), so callers fall back to procedural meshes.
   */
  async loadModel(name: string): Promise<Group | null> {
    try {
      const response = await fetch(`${import.meta.env.BASE_URL}models/${name}`);
      if (!response.ok) return null;
      const buffer = await response.arrayBuffer();
      if (buffer.byteLength < 20 || new DataView(buffer).getUint32(0, true) !== 0x46546c67) return null;
      const gltf = await this.loader.parseAsync(buffer, '');
      this.loadedModels.push(name);
      return gltf.scene;
    } catch (error) {
      console.warn(`[AssetManager] ${name} could not be used, falling back to procedural geometry.`, error);
      return null;
    }
  }

  private finish(texture: Texture): Texture {
    texture.wrapS = texture.wrapT = RepeatWrapping;
    texture.minFilter = LinearMipmapLinearFilter;
    texture.magFilter = LinearFilter;
    texture.generateMipmaps = true;
    texture.anisotropy = this.anisotropy;
    texture.needsUpdate = true;
    return texture;
  }

  private normalMap(size: number, height: Field, strength: number): Texture {
    const h = new Float32Array(size * size);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) h[y * size + x] = height((x + 0.5) / size, (y + 0.5) / size);
    const [canvas, pen] = AssetManager.canvas(size, size);
    const image = pen.createImageData(size, size);
    const data = image.data;
    const at = (x: number, y: number): number => h[((y + size) % size) * size + ((x + size) % size)]!;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const nx = (at(x - 1, y) - at(x + 1, y)) * strength;
        const ny = (at(x, y - 1) - at(x, y + 1)) * strength;
        const l = 1 / Math.hypot(nx, ny, 1);
        const o = (y * size + x) * 4;
        data[o] = (nx * l * 0.5 + 0.5) * 255;
        data[o + 1] = (ny * l * 0.5 + 0.5) * 255;
        data[o + 2] = (l * 0.5 + 0.5) * 255;
        data[o + 3] = 255;
      }
    }
    pen.putImageData(image, 0, 0);
    const t = new CanvasTexture(canvas);
    // Row 0 is v = 0, as in the generator functions.
    t.flipY = false;
    t.colorSpace = NoColorSpace;
    return this.finish(t);
  }

  private colourMap(size: number, colour: Colour, srgb = true): Texture {
    const [canvas, pen] = AssetManager.canvas(size, size);
    const image = pen.createImageData(size, size);
    const data = image.data;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const c = colour((x + 0.5) / size, (y + 0.5) / size);
        const o = (y * size + x) * 4;
        for (let i = 0; i < 3; i++) data[o + i] = MathUtils.clamp(c[i]!, 0, 1) * 255;
        data[o + 3] = 255;
      }
    }
    pen.putImageData(image, 0, 0);
    const t = new CanvasTexture(canvas);
    // Row 0 is v = 0, as in the generator functions.
    t.flipY = false;
    t.colorSpace = srgb ? SRGBColorSpace : NoColorSpace;
    return this.finish(t);
  }

  static canvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
    const c = document.createElement('canvas');
    c.width = width;
    c.height = height;
    const g = c.getContext('2d');
    if (!g) throw new Error('2D canvas is unavailable');
    return [c, g];
  }

  private card(c: HTMLCanvasElement): Texture {
    const t = new CanvasTexture(c);
    t.colorSpace = SRGBColorSpace;
    t.anisotropy = this.anisotropy;
    return t;
  }

  private pineCard(): Texture {
    const [c, g] = AssetManager.canvas(256, 512);
    const r = mulberry(5);
    // Transparent texels carry foliage colour so mip levels do not bleed dark halos.
    g.fillStyle = 'rgba(30,48,30,0.004)';
    g.fillRect(0, 0, 256, 512);
    g.fillStyle = '#3b2c20';
    g.fillRect(122, 60, 12, 452);
    for (let y = 498; y > 14; y -= 5) {
      const t = 1 - y / 512;
      const half = 118 * (1 - t) ** 0.85 * (0.82 + 0.18 * Math.sin(y * 0.33)) + 4;
      if (y > 470) continue;
      for (let i = 0; i < 11; i++) {
        const side = r() < 0.5 ? -1 : 1;
        const len = half * (0.45 + 0.55 * r());
        const y0 = y - 10 * r();
        const lum = 16 + 20 * r() + 10 * t;
        g.strokeStyle = `hsl(${98 + 40 * r()} ${14 + 16 * r()}% ${lum * 0.7}%)`;
        g.lineWidth = 3 + 4 * r();
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(128, y0 - len * 0.22);
        g.quadraticCurveTo(128 + side * len * 0.55, y0 - len * 0.08, 128 + side * len, y0 + len * 0.2);
        g.stroke();
        for (let k = 0.3; k < 1; k += 0.22) {
          g.lineWidth = 2;
          g.beginPath();
          g.moveTo(128 + side * len * k, y0 - len * 0.1 + len * 0.22 * k);
          g.lineTo(128 + side * len * (k + 0.06), y0 + 7 + len * 0.22 * k);
          g.stroke();
        }
      }
    }
    return this.card(c);
  }

  private beechCard(): Texture {
    const [c, g] = AssetManager.canvas(512, 512);
    const r = mulberry(9);
    g.fillStyle = 'rgba(58,74,34,0.004)';
    g.fillRect(0, 0, 512, 512);
    g.strokeStyle = '#5a4f44';
    g.lineCap = 'round';
    const branch = (x: number, y: number, a: number, len: number, w: number): void => {
      const x1 = x + Math.sin(a) * len;
      const y1 = y - Math.cos(a) * len;
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x1, y1);
      g.stroke();
      if (w < 2.5) return;
      for (let i = 0; i < 3; i++) branch(x1, y1, a + (i - 1) * 0.55 + (r() - 0.5) * 0.4, len * 0.72, w * 0.62);
    };
    branch(256, 512, 0, 150, 20);
    for (let i = 0; i < 2600; i++) {
      const a = r() * Math.PI * 2;
      const d = Math.sqrt(r());
      const lump = 1 + 0.13 * Math.sin(a * 5 + 1) + 0.08 * Math.sin(a * 11);
      const x = 256 + Math.cos(a) * d * 212 * lump;
      const y = 205 + Math.sin(a) * d * 172 * lump;
      const shade = 0.5 + 0.5 * MathUtils.clamp((330 - y) / 300, 0, 1);
      g.fillStyle = `hsl(${76 + 26 * r()} ${30 + 18 * r()}% ${(15 + 17 * r()) * shade + 4}%)`;
      g.beginPath();
      g.ellipse(x, y, 4 + 7 * r(), 3 + 5 * r(), r() * 3, 0, 7);
      g.fill();
    }
    return this.card(c);
  }

  private fenceCard(): Texture {
    const [c, g] = AssetManager.canvas(256, 256);
    g.clearRect(0, 0, 256, 256);
    g.strokeStyle = 'rgba(150,156,160,0.62)';
    g.lineWidth = 2.6;
    for (let i = -256; i <= 256; i += 32) {
      g.beginPath();
      g.moveTo(i, 0);
      g.lineTo(i + 256, 256);
      g.moveTo(i + 256, 0);
      g.lineTo(i, 256);
      g.stroke();
    }
    g.strokeStyle = 'rgba(165,170,174,0.95)';
    g.lineWidth = 4;
    for (const y of [4, 128, 252]) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(256, y);
      g.stroke();
    }
    const t = this.card(c);
    t.wrapS = t.wrapT = RepeatWrapping;
    return t;
  }
}

const lattice128 = lattice(128, 31);

/** Small deterministic generator for scenery and textures. */
export function mulberry(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
