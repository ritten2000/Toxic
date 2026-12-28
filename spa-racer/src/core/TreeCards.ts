import { DataTexture, LinearFilter, LinearMipmapLinearFilter, MathUtils, RGBAFormat, SRGBColorSpace, type Texture } from 'three';
import { AssetManager, mulberry } from './AssetManager.ts';

type Pen = CanvasRenderingContext2D;
type Random = () => number;

/** Every card texture holds this many different trees; the shader picks one per instance. */
export const PINE_CELLS = [4, 1] as const;
export const BROADLEAF_CELLS = [2, 2] as const;

/**
 * Turns a painted canvas into a texture whose transparent texels carry foliage colour. A canvas cannot store colour
 * without opacity, and the black it leaves there would edge every distant tree.
 */
function cardTexture(canvas: HTMLCanvasElement, pen: Pen, anisotropy: number): Texture {
  const { width, height } = canvas;
  const image = pen.getImageData(0, 0, width, height);
  const d = image.data;
  let r = 0;
  let g = 0;
  let b = 0;
  let n = 0;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3]! < 200) continue;
    r += d[i]!;
    g += d[i + 1]!;
    b += d[i + 2]!;
    n++;
  }
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3]! > 40) continue;
    d[i] = r / n;
    d[i + 1] = g / n;
    d[i + 2] = b / n;
  }
  const t = new DataTexture(new Uint8Array(d.buffer), width, height, RGBAFormat);
  t.colorSpace = SRGBColorSpace;
  t.flipY = true;
  t.generateMipmaps = true;
  t.minFilter = LinearMipmapLinearFilter;
  t.magFilter = LinearFilter;
  t.anisotropy = anisotropy;
  t.needsUpdate = true;
  return t;
}

/** One drooping spruce branch with twigs hanging from it, dark at the trunk and light at the tips. */
function bough(g: Pen, r: Random, x: number, y: number, reach: number, side: number, hue: number, light: number): void {
  const lift = reach * (0.1 + 0.14 * r());
  const droop = reach * (0.16 + 0.24 * r());
  const steps = Math.max(4, Math.round(reach / 9));
  for (let k = 1; k <= steps; k++) {
    const t = k / steps;
    const px = x + side * reach * t;
    const py = y - lift * Math.sin(t * Math.PI * 0.7) + droop * t * t;
    const twig = (10 + 15 * r()) * (1.1 - 0.55 * t);
    const lum = light * (0.42 + 0.75 * t) * (0.75 + 0.5 * r());
    g.strokeStyle = `hsl(${hue + 16 * (r() - 0.5)} ${24 + 12 * r()}% ${lum}%)`;
    g.lineWidth = 1.3 + 2 * r();
    g.beginPath();
    for (let q = 0; q < 3; q++) {
      const lean = side * (0.15 + 0.75 * r());
      g.moveTo(px + 5 * (r() - 0.5), py - 2);
      g.lineTo(px + lean * twig, py + twig * (0.35 + 0.65 * r()));
    }
    // Young needles on top of the branch.
    g.moveTo(px - side * 6, py + 1);
    g.lineTo(px + side * 7, py - 4 - 4 * r());
    g.stroke();
  }
}

interface Spruce {
  /** Half width of the skirt as a part of the cell. */
  readonly width: number;
  /** Gap between the whorls of branches, pixels. */
  readonly step: number;
  readonly hue: number;
  readonly light: number;
  /** Height at which the living branches begin, 0..1. */
  readonly bare: number;
  readonly ragged: number;
}

function drawSpruce(g: Pen, r: Random, cx: number, w: number, h: number, o: Spruce): void {
  const trunk = g.createLinearGradient(cx - 9, 0, cx + 9, 0);
  trunk.addColorStop(0, '#2a211a');
  trunk.addColorStop(0.7, '#57483a');
  trunk.addColorStop(1, '#3a2e24');
  g.fillStyle = trunk;
  g.beginPath();
  g.moveTo(cx - 9, h);
  g.lineTo(cx - 1.5, 26);
  g.lineTo(cx + 1.5, 26);
  g.lineTo(cx + 9, h);
  g.fill();
  const bottom = h * (1 - o.bare);
  // From the ground up, so that every whorl hangs over the one below.
  for (let y = bottom; y > 26; y -= o.step * (0.55 + 0.45 * (y / h))) {
    const t = (y - 20) / (bottom - 20);
    const half = w * o.width * t ** 0.82 + 5;
    const gap = r() < o.ragged ? 0.55 : 1;
    const boughs = 5 + Math.round(5 * t);
    for (let i = 0; i < boughs; i++) {
      const front = i / boughs;
      // Branches that point towards the viewer look shorter and lighter.
      const reach = half * gap * (0.35 + 0.65 * r()) * (1 - 0.35 * front * r());
      bough(g, r, cx, y + 10 * (r() - 0.5), reach, i % 2 === 0 ? 1 : -1, o.hue, o.light * (0.62 + 0.5 * front) * (1.12 - 0.22 * t));
    }
  }
  g.strokeStyle = `hsl(${o.hue} 26% ${o.light}%)`;
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(cx, 40);
  g.lineTo(cx, 10);
  g.stroke();
}

/** A tuft of leaves, lit from above: dark underneath, bright on the crown. */
function tuft(g: Pen, r: Random, x: number, y: number, size: number, hue: number, sat: number, light: number, leaf: number): void {
  const leaves = Math.round((size * size) / (leaf * leaf) * 1.25);
  for (let i = 0; i < leaves; i++) {
    const a = r() * Math.PI * 2;
    const d = Math.sqrt(r());
    const dx = Math.cos(a) * d;
    // Later leaves lie higher, so the light side covers the shade.
    const dy = MathUtils.lerp(Math.sin(a) * d, 0.7 - 1.7 * (i / leaves), 0.35);
    const lum = light * (0.5 + 0.62 * MathUtils.clamp(0.5 - dy * 0.55, 0, 1)) * (0.72 + 0.56 * r());
    g.fillStyle = `hsl(${hue + 18 * (r() - 0.5)} ${sat + 10 * (r() - 0.5)}% ${lum}%)`;
    g.beginPath();
    g.ellipse(x + dx * size, y + dy * size * 0.72, leaf * (0.5 + 0.7 * r()), leaf * (0.32 + 0.4 * r()), r() * 3.14, 0, 6.3);
    g.fill();
  }
}

interface Broadleaf {
  readonly hue: number;
  readonly sat: number;
  readonly light: number;
  readonly bark: string;
  readonly rx: number;
  readonly ry: number;
  readonly tufts: number;
  readonly leaf: number;
}

function drawBroadleaf(g: Pen, r: Random, cx: number, base: number, size: number, o: Broadleaf): void {
  const cy = base - size * 0.63;
  g.strokeStyle = o.bark;
  g.lineCap = 'round';
  const branch = (x: number, y: number, a: number, len: number, w: number): void => {
    const x1 = x + Math.sin(a) * len;
    const y1 = y - Math.cos(a) * len;
    g.lineWidth = w;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + Math.sin(a) * len * 0.3, y - len * 0.6, x1, y1);
    g.stroke();
    if (w < 2.4) return;
    for (let i = 0; i < 3; i++) branch(x1, y1, a + (i - 1) * 0.55 + (r() - 0.5) * 0.4, len * 0.7, w * 0.6);
  };
  branch(cx, base, (r() - 0.5) * 0.1, size * 0.28, size * 0.034);
  const crown = Array.from({ length: o.tufts }, () => {
    const a = r() * Math.PI * 2;
    // Lobes around the edge, with sky between them.
    const d = (0.2 + 0.8 * Math.sqrt(r())) * (1 + 0.16 * Math.sin(a * 3 + o.hue) + 0.12 * Math.sin(a * 7 + o.light));
    const x = Math.cos(a) * d;
    const y = Math.sin(a) * d;
    return { x, y, s: 0.09 + 0.09 * r() };
  }).sort((a, b) => b.y - a.y);
  for (const c of crown) {
    // Shade deepens towards the underside of the whole crown.
    const shade = 0.62 + 0.42 * MathUtils.clamp(0.5 - c.y * 0.6, 0, 1);
    tuft(g, r, cx + c.x * size * o.rx, cy + c.y * size * o.ry, size * c.s, o.hue, o.sat, o.light * shade, o.leaf);
  }
}

/** Four conifers side by side: a full spruce, a slim one, an old ragged one and a tall fir with a bare foot. */
export function pineCards(anisotropy: number): Texture {
  const w = 512;
  const h = 1024;
  const [canvas, g] = AssetManager.canvas(w * PINE_CELLS[0], h);
  g.lineCap = 'round';
  const kinds: Spruce[] = [
    { width: 0.42, step: 17, hue: 128, light: 25, bare: 0.05, ragged: 0.08 },
    { width: 0.29, step: 15, hue: 140, light: 23, bare: 0.04, ragged: 0.12 },
    { width: 0.38, step: 25, hue: 112, light: 27, bare: 0.15, ragged: 0.35 },
    { width: 0.34, step: 20, hue: 102, light: 28, bare: 0.24, ragged: 0.18 },
  ];
  kinds.forEach((kind, i) => {
    g.save();
    g.beginPath();
    g.rect(i * w + 6, 0, w - 12, h);
    g.clip();
    drawSpruce(g, mulberry(5 + i * 13), (i + 0.5) * w, w, h, kind);
    g.restore();
  });
  return cardTexture(canvas, g, anisotropy);
}

/** Four broadleaf trees: beech, a pale birch, a wide oak and a young ash. */
export function broadleafCards(anisotropy: number): Texture {
  const size = 512;
  const [canvas, g] = AssetManager.canvas(size * 2, size * 2);
  const kinds: Broadleaf[] = [
    { hue: 98, sat: 30, light: 31, bark: '#5a5048', rx: 0.33, ry: 0.27, tufts: 74, leaf: 6 },
    { hue: 86, sat: 30, light: 36, bark: '#a9a59b', rx: 0.24, ry: 0.29, tufts: 46, leaf: 5 },
    { hue: 104, sat: 26, light: 28, bark: '#4b4036', rx: 0.36, ry: 0.25, tufts: 80, leaf: 6 },
    { hue: 92, sat: 32, light: 33, bark: '#6b6357', rx: 0.28, ry: 0.28, tufts: 56, leaf: 5.5 },
  ];
  kinds.forEach((kind, i) => {
    const x = (i % 2) * size;
    const y = Math.floor(i / 2) * size;
    g.save();
    g.beginPath();
    g.rect(x + 5, y + 5, size - 10, size - 5);
    g.clip();
    drawBroadleaf(g, mulberry(9 + i * 7), x + size / 2, y + size, size, kind);
    g.restore();
  });
  return cardTexture(canvas, g, anisotropy);
}
