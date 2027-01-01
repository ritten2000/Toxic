import { DataTexture, LinearFilter, LinearMipmapLinearFilter, SRGBColorSpace, type ColorSpace, type WebGLRenderer } from 'three';

const TO_LINEAR = Float32Array.from({ length: 256 }, (_, i) => {
  const c = i / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
});
/** Fine enough that the darkest steps of 8-bit sRGB stay apart. */
const STEPS = 8191;
const TO_SRGB = Uint8Array.from({ length: STEPS + 1 }, (_, i) => {
  const c = i / STEPS;
  return Math.round((c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055) * 255);
});

/** With `lean` the pixels are let go as soon as the graphics chip has them. Whoever sets it loads the page again after the chip lost its memory. */
export const thrift = {
  lean: false,
  /** Made, and not on the chip yet. */
  waiting: new Set<DataTexture>(),
  /** Hands over pictures for a few milliseconds; called every frame, so that no frame has to carry them all. */
  settle(renderer: WebGLRenderer): void {
    const until = performance.now() + 5;
    for (const texture of this.waiting) {
      this.waiting.delete(texture);
      renderer.initTexture(texture);
      if (performance.now() > until) return;
    }
  },
};
const GONE = new Uint8Array(0);

export interface Level {
  data: Uint8Array | Uint8ClampedArray;
  readonly width: number;
  readonly height: number;
}

/** Writes `from` at half its size into `to`. Colours count by their opacity and, in sRGB, by their light. */
function halve(from: Level, to: Level, channels: 1 | 4, srgb: boolean): void {
  const { data: a, width: w, height: h } = from;
  const { data: b, width, height } = to;
  for (let y = 0; y < height; y++) {
    const r0 = Math.min(y * 2, h - 1) * w;
    const r1 = Math.min(y * 2 + 1, h - 1) * w;
    for (let x = 0; x < width; x++) {
      const c0 = Math.min(x * 2, w - 1);
      const c1 = Math.min(x * 2 + 1, w - 1);
      const p = (r0 + c0) * channels;
      const q = (r0 + c1) * channels;
      const r = (r1 + c0) * channels;
      const s = (r1 + c1) * channels;
      const o = (y * width + x) * channels;
      if (channels === 1) {
        b[o] = (a[p]! + a[q]! + a[r]! + a[s]! + 2) >> 2;
        continue;
      }
      let wp = a[p + 3]!;
      let wq = a[q + 3]!;
      let wr = a[r + 3]!;
      let ws = a[s + 3]!;
      const sum = wp + wq + wr + ws;
      b[o + 3] = (sum + 2) >> 2;
      if (sum === 0) wp = wq = wr = ws = 1;
      const share = 1 / (sum || 4);
      for (let k = 0; k < 3; k++) {
        b[o + k] = srgb
          ? TO_SRGB[Math.round((TO_LINEAR[a[p + k]!]! * wp + TO_LINEAR[a[q + k]!]! * wq + TO_LINEAR[a[r + k]!]! * wr + TO_LINEAR[a[s + k]!]! * ws) * share * STEPS)]!
          : Math.round((a[p + k]! * wp + a[q + k]! * wq + a[r + k]! * wr + a[s + k]! * ws) * share);
      }
    }
  }
}

/** The picture itself and every smaller copy down to a single pixel. */
export function levels(data: Uint8Array | Uint8ClampedArray, width: number, height: number, channels: 1 | 4, srgb: boolean): Level[] {
  const all: Level[] = [{ data, width, height }];
  for (let last = all[0]!; last.width > 1 || last.height > 1; last = all[all.length - 1]!) {
    const w = Math.max(1, last.width >> 1);
    const h = Math.max(1, last.height >> 1);
    const next = { data: new Uint8Array(w * h * channels), width: w, height: h };
    halve(last, next, channels, srgb);
    all.push(next);
  }
  return all;
}

/**
 * Gives a texture smaller copies made here instead of on the graphics chip. On iPhones that step can fail without an error
 * for pictures drawn on a canvas; everything further than a few metres away then turns black.
 */
export function ownMipmaps(texture: DataTexture, channels: 1 | 4): void {
  const { data, width, height } = texture.image as Level;
  texture.mipmaps = levels(data, width, height, channels, texture.colorSpace === SRGBColorSpace) as unknown as typeof texture.mipmaps;
  if (thrift.lean) thrift.waiting.add(texture);
  texture.onUpdate = () => {
    thrift.waiting.delete(texture);
    if (!thrift.lean) return;
    const all = [texture.image, ...texture.mipmaps!] as unknown as Level[];
    const first = all[0]!.data;
    for (const level of all) {
      // Empties it at once, where the browser would only get round to it later. The pixels of a picture are its own; of other textures they may still be read.
      if (level.data.length > 0 && (level.data !== first || texture instanceof Picture)) (level.data.buffer as { transfer?: (size: number) => unknown }).transfer?.(0);
      level.data = GONE;
    }
  };
  texture.generateMipmaps = false;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  texture.needsUpdate = true;
}

/** A canvas as a texture. The pixels are copied, so nothing is lost when the browser throws the canvas or the graphics context away. */
export class Picture extends DataTexture {
  private readonly canvas: HTMLCanvasElement;
  private readonly half: boolean;

  /** `half` keeps the picture at half its size: a quarter of the memory. */
  constructor(canvas: HTMLCanvasElement, colorSpace: ColorSpace, anisotropy: number, flipY = true, half = false) {
    super(null, canvas.width, canvas.height);
    this.canvas = canvas;
    this.half = half;
    this.colorSpace = colorSpace;
    this.anisotropy = anisotropy;
    this.flipY = flipY;
    this.refresh();
  }

  /** Call after drawing on the canvas. */
  refresh(): void {
    const { width, height } = this.canvas;
    const pixels = this.canvas.getContext('2d')!.getImageData(0, 0, width, height).data;
    let base: Level = { data: pixels, width, height };
    if (this.half) {
      base = { data: new Uint8Array((width >> 1) * (height >> 1) * 4), width: width >> 1, height: height >> 1 };
      halve({ data: pixels, width, height }, base, 4, this.colorSpace === SRGBColorSpace);
    }
    Object.assign(this.image, base);
    ownMipmaps(this, 4);
  }
}
