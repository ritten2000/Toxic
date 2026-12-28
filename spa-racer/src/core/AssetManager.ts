import {
  CanvasTexture, LinearFilter, LinearMipmapLinearFilter, MathUtils, NoColorSpace, RepeatWrapping,
  SRGBColorSpace, type Group, type Texture, type WebGLRenderer,
} from 'three';
import { Noise, WORLD_SEED } from './Noise.ts';
import { broadleafCards, pineCards } from './TreeCards.ts';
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
    // Two sizes of crushed stone, with bitumen in between.
    const stones = cells(46, 21);
    const chips = cells(104, 23);
    const dust = lattice(256, 24);
    const pebbles = cells(26, 22);

    /** Rolled stone: a flat top with a steep edge, some pressed deeper than others. */
    const stone = (d: number, id: number): number => (1 - MathUtils.smoothstep(d, 0.3, 0.62)) * (0.45 + 0.55 * id);
    const aggregate: Field = (u, v) => Math.max(stone(...stones(u, v)), 0.72 * stone(...chips(u, v))) * 0.85 + dust(u, v) * 0.15;
    const turf = this.turf();
    const gravel: Field = (u, v) => 1 - Math.min(1, pebbles(u, v)[0] * 1.15) ** 2;

    // Dirt gathers along both edges of a kerb.
    const kerbDirt: Field = (u, v) => MathUtils.clamp((1 - MathUtils.smoothstep(Math.min(u, 1 - u), 0.02, 0.2)) * (0.55 + 0.6 * wide(u, v)), 0, 1);

    this.textures = {
      asphaltNormal: this.normalMap(512, aggregate, 1.15),
      asphaltDetail: this.colourMap(512, (u, v) => {
        const [d, id] = stones(u, v);
        const [e, id2] = chips(u, v);
        const big = stone(d, id);
        const small = stone(e, id2);
        const h = Math.max(big, 0.72 * small);
        // Mostly grey, now and then a pale quartz or a nearly black basalt.
        const tone = big > 0.72 * small ? id : id2;
        const mineral = tone > 0.93 ? 1.5 : 0.62 + 0.55 * tone;
        return [MathUtils.lerp(0.5, mineral, h) + 0.14 * wide(u, v) + 0.1 * (dust(u, v) - 0.5), 0.8 + 0.18 * mid(u, v) - 0.14 * h * tone, h];
      }, false),
      asphaltWear: this.colourMap(256, (u, v) => {
        const damp = wide(u, v) * 0.62 + mid(u, v) * 0.3 + fine(u, v) * 0.08;
        return [MathUtils.smoothstep(damp, 0.6, 0.72), mid(v, u) * 0.6 + wide(v, u) * 0.4, grit(u, v)];
      }, false),
      grassMap: turf.map,
      grassNormal: turf.normal,
      gravelMap: this.colourMap(256, (u, v) => {
        const [d, id] = pebbles(u, v);
        const l = (0.72 + id * 0.35) * (1 - 0.45 * Math.min(1, d * 1.1) ** 2);
        return [0.68 * l, 0.6 * l, 0.49 * l];
      }),
      gravelNormal: this.normalMap(256, gravel, 3),
      kerbMap: this.colourMap(512, (u, v) => {
        // u across the kerb (0 = track side), v along it: red / white, with a yellow sausage line outside.
        const grime = (0.78 + 0.22 * mid(u, v)) * (1 - 0.45 * kerbDirt(u, v));
        const paint = u > 0.8 ? [0.86, 0.66, 0.06] : v < 0.5 ? [0.72, 0.045, 0.04] : [0.86, 0.86, 0.84];
        // Chipped paint shows the concrete underneath, mostly where tyres run.
        const chip = 0.75 * MathUtils.smoothstep(fine(u, v) * 0.6 + mid(u, v) * 0.4 + 0.12 * (1 - u), 0.72, 0.84);
        // Black rubber dragged along the kerb, thickest on the crown.
        const streak = MathUtils.smoothstep(lattice128(u * 0.5, v * 0.05) * 0.7 + lattice128(u * 0.23 + 0.4, v * 0.02) * 0.3, 0.5, 0.86) * MathUtils.smoothstep(0.86 - u, 0, 0.3);
        const mix = (c: number, bare: number): number => MathUtils.lerp(MathUtils.lerp(c, bare, chip) * grime, 0.05, 0.62 * streak);
        return [mix(paint[0]!, 0.42), mix(paint[1]!, 0.41), mix(paint[2]!, 0.39)];
      }),
      kerbOrm: this.colourMap(256, (u, v) => {
        const groove = 1 - MathUtils.smoothstep(Math.abs(((v * 8) % 1) - 0.5), 0.1, 0.36);
        return [1 - 0.5 * kerbDirt(u, v) - 0.3 * groove, 0.72 + 0.16 * mid(u, v) + 0.12 * kerbDirt(u, v), 0];
      }, false),
      // Rumble strips: raised bars across the kerb, eight per tile.
      kerbNormal: this.normalMap(256, (_u, v) => MathUtils.smoothstep(Math.abs(((v * 8) % 1) - 0.5), 0.14, 0.34), 5),
      brushedNormal: this.normalMap(256, (u, v) => lattice128(u * 0.06, v) * 0.7 + fine(u * 0.12, v) * 0.3, 1.1),
      pineCard: pineCards(this.anisotropy),
      beechCard: broadleafCards(this.anisotropy),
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

  /** Grass seen from above: thousands of blades over dark ground, tileable, with a relief that follows them. */
  private turf(): { map: Texture; normal: Texture } {
    const size = 512;
    const [canvas, g] = AssetManager.canvas(size, size);
    const r = mulberry(31);
    const patch = lattice(5, 32);
    const clump = lattice(22, 33);
    g.fillStyle = '#38452a';
    g.fillRect(0, 0, size, size);
    g.lineCap = 'round';
    const count = 15000;
    for (let i = 0; i < count; i++) {
      const x = r() * size;
      const y = r() * size;
      const dry = MathUtils.smoothstep(patch(x / size, y / size) * 0.55 + clump(x / size, y / size) * 0.45, 0.52, 0.8);
      const depth = i / count;
      const angle = clump(y / size, x / size) * 5 + (r() - 0.5) * 2.4;
      const length = 4 + 6 * r();
      const straw = r() < 0.03 + 0.09 * dry;
      g.strokeStyle = straw ? `hsl(${54 + 10 * r()} ${24 + 8 * r()}% ${30 + 12 * r()}%)`
        : `hsl(${88 - 16 * dry + 14 * (r() - 0.5)} ${38 + 10 * r() - 6 * dry}% ${18 + 19 * depth * (0.55 + 0.6 * r()) + 3 * dry}%)`;
      g.lineWidth = 0.9 + 1.1 * r();
      const dx = Math.cos(angle) * length;
      const dy = Math.sin(angle) * length;
      g.beginPath();
      // Blades that cross an edge come back on the other side.
      for (const ox of x < 16 ? [0, size] : x > size - 16 ? [0, -size] : [0]) {
        for (const oy of y < 16 ? [0, size] : y > size - 16 ? [0, -size] : [0]) {
          g.moveTo(x + ox, y + oy);
          g.quadraticCurveTo(x + ox + dx * 0.6 - dy * 0.2, y + oy + dy * 0.6 + dx * 0.2, x + ox + dx, y + oy + dy);
        }
      }
      g.stroke();
    }
    const d = g.getImageData(0, 0, size, size).data;
    const map = new CanvasTexture(canvas);
    map.flipY = false;
    map.colorSpace = SRGBColorSpace;
    const light: Field = (u, v) => d[(Math.floor(v * size) * size + Math.floor(u * size)) * 4 + 1]! / 255;
    return { map: this.finish(map), normal: this.normalMap(size, light, 1.9) };
  }

  private card(c: HTMLCanvasElement): Texture {
    const t = new CanvasTexture(c);
    t.colorSpace = SRGBColorSpace;
    t.anisotropy = this.anisotropy;
    return t;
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
