import { CanvasTexture, SRGBColorSpace } from 'three';
import { AssetManager } from '../core/AssetManager.ts';
import type { Livery } from './Liveries.ts';

const W = 1024;
const H = 512;

/** Helmet design on a sphere: a band over the crown, a brow above the visor, swept sides and the race number. */
export class HelmetArt {
  readonly texture: CanvasTexture;
  private readonly pen: CanvasRenderingContext2D;

  constructor() {
    const [canvas, pen] = AssetManager.canvas(W, H);
    this.pen = pen;
    this.texture = new CanvasTexture(canvas);
    this.texture.colorSpace = SRGBColorSpace;
    this.texture.anisotropy = 4;
  }

  /** The front of the helmet lies at a quarter of the width, its left side in the middle, the crown at the top. */
  draw(livery: Livery, number: number, name: string): void {
    const g = this.pen;
    const { body, secondary, accent } = livery.coats;
    const [front, left, back] = [W * 0.25, W * 0.5, W * 0.75];
    g.fillStyle = livery.helmet;
    g.fillRect(0, 0, W, H);

    // Swept fields from behind the visor to the back of the head.
    for (const [mirror, at] of [[1, front], [-1, front], [-1, front + W]] as const) {
      g.save();
      g.translate(at, 0);
      g.scale(mirror, 1);
      g.fillStyle = secondary.color === livery.helmet ? body.color : secondary.color;
      g.fill(new Path2D(`M205 300C300 270 400 300 512 226L512 512L150 512C196 440 214 370 205 300Z`));
      g.strokeStyle = accent.color;
      g.lineWidth = 11;
      g.stroke(new Path2D('M205 292C300 262 400 292 512 216'));
      g.restore();
    }

    // The band keeps its width over the crown, so it spreads out towards the pole of the map.
    const band = (width: number, colour: string, to: number): void => {
      g.fillStyle = colour;
      for (let y = 0; y < to; y++) {
        const half = (Math.asin(Math.min(1, width / Math.max(0.001, Math.sin((Math.PI * (y + 0.5)) / H)))) / (Math.PI * 2)) * W;
        for (const x of [front, back]) g.fillRect(x - half, y, half * 2, 1);
      }
    };
    band(0.36, accent.color, 330);
    band(0.27, body.color === livery.helmet ? secondary.color : body.color, 330);

    // Brow and chin around the visor.
    g.fillStyle = '#111317';
    g.fillRect(0, 158, W * 0.5, 34);
    g.fillRect(front - 150, 286, 300, 14);
    g.fillStyle = accent.color;
    g.fillRect(front - 96, 338, 192, 12);
    g.fillStyle = '#f4f2ea';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = '800 27px "Helvetica Neue", Arial, sans-serif';
    g.fillText((name || 'SPA BRACE').toUpperCase(), front, 176, 180);

    g.font = 'italic 900 104px "Helvetica Neue", Arial, sans-serif';
    g.lineJoin = 'round';
    g.lineWidth = 12;
    g.strokeStyle = livery.numberInk.outline;
    g.fillStyle = livery.numberInk.fill;
    for (const x of [0, left, W]) {
      g.strokeText(String(number), x, 236, 170);
      g.fillText(String(number), x, 236, 170);
    }
    this.texture.needsUpdate = true;
  }
}
