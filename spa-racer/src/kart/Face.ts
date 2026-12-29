/** Makes a comic face out of a photo. Everything happens on this device: the photo is never sent or kept. */

export const FACE = { width: 320, height: 400 } as const;
/** Where the parts of a face belong in the picture, as shares of its width and height. */
export const FEATURES = { eyes: 0.42, eye: 0.19, nose: 0.57, mouth: 0.735 } as const;

export type Look = 'comic' | 'eyes' | 'grin';
export const LOOKS: readonly (readonly [Look, string])[] = [['comic', 'Comic'], ['eyes', 'Big eyes'], ['grin', 'Big grin']];

const KEY = 'spabrace.kart.face.v1';
const { width: W, height: H } = FACE;

/** A round part of the picture that is blown up: middle, radius and strength across and down, all in shares of the width. */
interface Bulge {
  readonly x: number;
  readonly y: number;
  readonly r: number;
  readonly across: number;
  readonly down: number;
}

const TALL = H / W;
const eyes = (r: number, k: number): Bulge[] => [-1, 1].map((s) => ({ x: 0.5 + s * FEATURES.eye, y: FEATURES.eyes * TALL, r, across: k, down: k }));
const BULGES: Record<Look, readonly Bulge[]> = {
  comic: [...eyes(0.17, 0.16), { x: 0.5, y: FEATURES.mouth * TALL, r: 0.24, across: 0.12, down: 0.08 }],
  eyes: [...eyes(0.22, 0.55), { x: 0.5, y: FEATURES.mouth * TALL, r: 0.22, across: -0.16, down: 0 }],
  grin: [...eyes(0.17, 0.12), { x: 0.5, y: FEATURES.mouth * TALL, r: 0.38, across: 0.62, down: 0.4 }],
};

const clamp = (v: number, low: number, high: number): number => Math.min(high, Math.max(low, v));
const smooth = (a: number, b: number, v: number): number => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

/** Enlarges eyes and mouth: every pixel looks for its colour a little closer to the middle of the part. */
function warp(from: Uint8ClampedArray, look: Look): Float32Array {
  const out = new Float32Array(W * H * 3);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      let sx = x / W;
      let sy = y / W;
      for (const b of BULGES[look]) {
        const dx = sx - b.x;
        const dy = sy - b.y;
        const d = (dx * dx + dy * dy) / (b.r * b.r);
        if (d >= 1) continue;
        const k = (1 - d) * (1 - d);
        sx -= dx * k * b.across;
        sy -= dy * k * b.down;
      }
      const px = clamp(sx * W, 0, W - 1.001);
      const py = clamp(sy * W, 0, H - 1.001);
      const ix = Math.floor(px);
      const iy = Math.floor(py);
      const fx = px - ix;
      const fy = py - iy;
      const o = (iy * W + ix) * 4;
      for (let c = 0; c < 3; c++) {
        const top = from[o + c]! * (1 - fx) + from[o + 4 + c]! * fx;
        const low = from[o + W * 4 + c]! * (1 - fx) + from[o + W * 4 + 4 + c]! * fx;
        out[(y * W + x) * 3 + c] = (top * (1 - fy) + low * fy) / 255;
      }
    }
  }
  return out;
}

const luma = (rgb: Float32Array): Float32Array => Float32Array.from({ length: W * H }, (_, i) => 0.3 * rgb[i * 3]! + 0.59 * rgb[i * 3 + 1]! + 0.11 * rgb[i * 3 + 2]!);

/** Brings a dark or pale photo to the same light: the dimmest and brightest parts of the face go to fixed levels. */
function level(rgb: Float32Array): void {
  const light: number[] = [];
  const l = luma(rgb);
  for (let y = 0; y < H; y += 3) for (let x = 0; x < W; x += 3) if (((x / W - 0.5) / 0.42) ** 2 + ((y / H - 0.5) / 0.45) ** 2 < 1) light.push(l[y * W + x]!);
  light.sort((a, b) => a - b);
  const low = light[Math.floor(light.length * 0.04)]!;
  const high = light[Math.floor(light.length * 0.95)]!;
  const gain = clamp(0.8 / Math.max(0.08, high - low), 0.75, 2.4);
  for (let i = 0; i < l.length; i++) {
    // The brightness moves; the colour keeps its own proportions, so nobody turns red.
    const to = clamp((l[i]! - low) * gain + 0.12, 0.02, 1) / Math.max(0.02, l[i]!);
    for (let c = 0; c < 3; c++) rgb[i * 3 + c] = clamp(rgb[i * 3 + c]! * to, 0, 1);
  }
}

/** Smooth areas with sharp borders, like paint: each pixel takes the mean of the calmest of the four squares around it. */
function paint(rgb: Float32Array, r: number): Float32Array {
  const l = luma(rgb);
  const w = W + 1;
  const sums = [0, 1, 2, 3, 4].map(() => new Float64Array(w * (H + 1)));
  for (let y = 0; y < H; y++) {
    const row = [0, 0, 0, 0, 0];
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      const v = [rgb[i * 3]!, rgb[i * 3 + 1]!, rgb[i * 3 + 2]!, l[i]!, l[i]! * l[i]!];
      for (let c = 0; c < 5; c++) {
        row[c]! += v[c]!;
        sums[c]![(y + 1) * w + x + 1] = sums[c]![y * w + x + 1]! + row[c]!;
      }
    }
  }
  const out = new Float32Array(rgb.length);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      let calm = Infinity;
      const o = (y * W + x) * 3;
      for (let k = 0; k < 4; k++) {
        const x0 = Math.max(0, k % 2 === 0 ? x - r : x);
        const x1 = Math.min(W, (k % 2 === 0 ? x : x + r) + 1);
        const y0 = Math.max(0, k < 2 ? y - r : y);
        const y1 = Math.min(H, (k < 2 ? y : y + r) + 1);
        const n = (x1 - x0) * (y1 - y0);
        const mean = (c: number): number => (sums[c]![y1 * w + x1]! - sums[c]![y0 * w + x1]! - sums[c]![y1 * w + x0]! + sums[c]![y0 * w + x0]!) / n;
        const m = mean(3);
        const spread = mean(4) - m * m;
        if (spread >= calm) continue;
        calm = spread;
        for (let c = 0; c < 3; c++) out[o + c] = mean(c);
      }
    }
  }
  return out;
}

function blur(from: Float32Array, sigma: number): Float32Array {
  const r = Math.ceil(sigma * 2.5);
  const weights = Array.from({ length: r * 2 + 1 }, (_, i) => Math.exp(-((i - r) ** 2) / (2 * sigma * sigma)));
  const total = weights.reduce((a, b) => a + b);
  const pass = (a: Float32Array, dx: number, dy: number): Float32Array => {
    const out = new Float32Array(a.length);
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        let sum = 0;
        for (let k = -r; k <= r; k++) sum += a[clamp(y + k * dy, 0, H - 1) * W + clamp(x + k * dx, 0, W - 1)]! * weights[k + r]!;
        out[y * W + x] = sum / total;
      }
    }
    return out;
  };
  return pass(pass(from, 1, 0), 0, 1);
}

/** The photo as it lies behind the guide, `FACE` in size, drawn as a comic on the same canvas. */
export function comic(canvas: HTMLCanvasElement, look: Look): void {
  const g = canvas.getContext('2d', { willReadFrequently: true })!;
  const image = g.getImageData(0, 0, W, H);
  const rgb = warp(image.data, look);
  level(rgb);
  const flat = paint(paint(rgb, 4), 3);
  const shade = luma(flat);
  // Ink where the picture is darker than its surroundings.
  const fine = blur(luma(rgb), 1.1);
  const broad = blur(fine, 2.6);
  const steps = 5;
  for (let i = 0; i < W * H; i++) {
    const l = Math.max(0.02, shade[i]!);
    // Light in a few steps with soft borders, over part of the original shading.
    const s = l * steps;
    const stepped = (Math.floor(s) + smooth(0.32, 0.68, s - Math.floor(s))) / steps;
    const light = (0.3 * l + 0.7 * stepped) * 0.9 + 0.1;
    const ink = 0.82 * smooth(0.022, 0.075, broad[i]! - fine[i]!);
    for (let c = 0; c < 3; c++) {
      const colour = (flat[i * 3 + c]! - l) * 1.12 + l;
      const v = clamp((colour * light) / l, 0, 1);
      image.data[i * 4 + c] = 255 * (v * (1 - ink) + [0.1, 0.06, 0.06][c]! * ink);
    }
    image.data[i * 4 + 3] = 255;
  }
  g.putImageData(image, 0, 0);
}

export function newFace(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  return canvas;
}

/** The face kept on this device, as the address of a picture. */
export function savedFace(): string | null {
  try {
    const value = localStorage.getItem(KEY);
    return value?.startsWith('data:image/') ? value : null;
  } catch {
    // Storage unavailable: there is no face.
    return null;
  }
}

/** Keeps the finished comic, never the photo. False when there is no room for it. */
export function saveFace(canvas: HTMLCanvasElement | null): boolean {
  try {
    if (canvas) localStorage.setItem(KEY, canvas.toDataURL('image/jpeg', 0.88));
    else localStorage.removeItem(KEY);
    return true;
  } catch {
    return false;
  }
}

export async function loadPicture(url: string): Promise<HTMLImageElement> {
  const image = new Image();
  image.src = url;
  await image.decode();
  return image;
}
