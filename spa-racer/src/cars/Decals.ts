import { CanvasTexture, Color, NoColorSpace } from 'three';
import { AssetManager } from '../core/AssetManager.ts';
import { ART_RAILS, BRAND, BRAND_COUNT, BRAND_NAMES } from '../track/SponsorBoards.ts';

/** One logo is 4:1; the third row carries the driver's name. */
const CELL_W = 1024;
const CELL_H = 256;
const HEIGHT = CELL_H * 3;

/** Logos that exist as paint only, numbered on from BRAND: their name and the colour of their coloured part. */
const PAINT_ONLY: readonly (readonly [name: string, accent: string])[] = [
  ['Stance Racing', '#e0a030'], ['Stance 08', '#d8262f'], ['Stance Works', '#e8a02a'], ['Stance Spec', '#e8a02a'],
  ['Flavie Racing', '#e0a030'], ['Flavie Works', '#e8a02a'], ['Flavie Spec', '#e8a02a'],
];
/** The red of the drawings, the same for every brand. */
export const BRAND_RED = '#d8262f';
/** Everything that fits on the car, by number. */
export const SPONSOR_NAMES: readonly string[] = [...BRAND_NAMES, ...PAINT_ONLY.map(([name]) => name)];

/** Colour of the part of a logo that keeps its own; the rest takes whatever stands out against the paint. */
const ACCENTS: readonly string[] = ['#c8ccd0', '#e8a83a', '#cf3a34', '#e98a2c', '#c9a75a', '#e0a52c', '#c9a15a', '#d02531', '#d02531', '#f4c327', ...PAINT_ONLY.map(([, accent]) => accent)];

/** Marks of the brands without a cut-out: big line and small line. */
const LETTERS: Readonly<Record<number, readonly [string, string]>> = {
  [BRAND.seoul]: ['SEOUL CRUNCH', '서울 크런치'],
  [BRAND.popcorn]: ['K-POPCORN', '케이팝콘'],
  [BRAND.carter]: ['CARTER & LUB', 'HIGH PERFORMANCE OIL'],
};

/**
 * Logos as paint: lettering without a background. Red in the texture is the ink that contrasts with the livery, green the
 * brand's own colour, blue the shared red; the paint shader mixes them into the coat, so a logo runs on where the livery changes colour.
 */
export class Decals {
  readonly texture: CanvasTexture;
  /** Brand colour of the main and the second sponsor. */
  readonly accents: readonly [Color, Color] = [new Color(), new Color()];
  /** Counts up when pictures arrive, so that menus can redraw. */
  version = 0;
  private readonly pen: CanvasRenderingContext2D;
  private art: HTMLImageElement | null = null;
  private strip: HTMLImageElement | null = null;
  private main = -1;
  private second = -1;
  private name = '';

  constructor() {
    const [canvas, pen] = AssetManager.canvas(CELL_W, HEIGHT);
    this.pen = pen;
    this.texture = new CanvasTexture(canvas);
    this.texture.colorSpace = NoColorSpace;
    this.texture.anisotropy = 8;
    void this.load('boards/decals.webp').then((image) => (this.art = image)).then(() => this.redraw());
    void this.load('brand/strip.webp').then((image) => (this.strip = image)).then(() => this.redraw());
  }

  private async load(path: string): Promise<HTMLImageElement | null> {
    const image = new Image();
    image.src = `${import.meta.env.BASE_URL}${path}`;
    try {
      await image.decode();
      return image;
    } catch {
      console.warn(`${path} could not be loaded; the car gets plain lettering`);
      return null;
    }
  }

  setSponsors(main: number, second: number): void {
    this.main = main;
    this.second = second;
    this.accents[0].set(ACCENTS[main] ?? '#ffffff');
    this.accents[1].set(ACCENTS[second] ?? '#ffffff');
    this.redraw();
  }

  setName(name: string): void {
    if (name === this.name) return;
    this.name = name;
    this.redraw();
  }

  /** Whether each place carries something; the shader skips empty ones. */
  get filled(): readonly [number, number, number] {
    return [this.main >= 0 ? 1 : 0, this.second >= 0 ? 1 : 0, this.name ? 1 : 0];
  }

  private redraw(): void {
    const g = this.pen;
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = '#000';
    g.fillRect(0, 0, CELL_W, HEIGHT);
    if (this.main >= 0) this.logo(g, this.main, 0);
    if (this.second >= 0) this.logo(g, this.second, CELL_H);
    if (this.name) {
      g.fillStyle = '#f00';
      g.font = 'italic 800 170px "Avenir Next Condensed", "Arial Narrow", "Roboto Condensed", Arial, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(this.name.toUpperCase(), CELL_W / 2, CELL_H * 2.52, CELL_W - 40);
    }
    this.texture.needsUpdate = true;
    this.version++;
  }

  private logo(g: CanvasRenderingContext2D, brand: number, y: number): void {
    const row = brand < BRAND_COUNT ? (ART_RAILS as readonly number[]).indexOf(brand) : ART_RAILS.length + brand - BRAND_COUNT;
    if (row >= 0 && this.art) {
      g.drawImage(this.art, 0, row * CELL_H, CELL_W, CELL_H, 0, y, CELL_W, CELL_H);
      return;
    }
    if (brand === BRAND.brace && this.strip) {
      g.save();
      g.globalCompositeOperation = 'source-over';
      g.drawImage(this.strip, 0, y, CELL_W, CELL_H);
      // White becomes the contrasting ink.
      g.globalCompositeOperation = 'multiply';
      g.fillStyle = '#f00';
      g.fillRect(0, y, CELL_W, CELL_H);
      g.restore();
      return;
    }
    const [big, small] = LETTERS[brand] ?? [SPONSOR_NAMES[brand]!.toUpperCase(), ''];
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#f00';
    g.font = 'italic 900 150px "Helvetica Neue", Arial, sans-serif';
    g.fillText(big, CELL_W / 2, y + (small ? 96 : 132), CELL_W - 50);
    g.fillStyle = '#0f0';
    g.font = '800 66px "Helvetica Neue", "Apple SD Gothic Neo", "Noto Sans KR", "Noto Sans CJK KR", "Malgun Gothic", sans-serif';
    if (small) g.fillText(small, CELL_W / 2, y + 206, CELL_W - 200);
  }

  /** The logo as it looks on dark paint, on a transparent ground, for a menu. */
  preview(target: CanvasRenderingContext2D, brand: number, width: number, height: number): void {
    const [canvas, g] = AssetManager.canvas(CELL_W, CELL_H);
    g.fillStyle = '#000';
    g.fillRect(0, 0, CELL_W, CELL_H);
    this.logo(g, brand, 0);
    const accent = new Color(ACCENTS[brand]).convertLinearToSRGB();
    const deep = new Color(BRAND_RED).convertLinearToSRGB();
    const picture = g.getImageData(0, 0, CELL_W, CELL_H);
    const d = picture.data;
    for (let i = 0; i < d.length; i += 4) {
      const ink = d[i]! / 255;
      const own = d[i + 1]! / 255;
      const red = d[i + 2]! / 255;
      const sum = Math.max(0.001, ink + own + red);
      d[i] = 255 * ((0.95 * ink + accent.r * own + deep.r * red) / sum);
      d[i + 1] = 255 * ((0.94 * ink + accent.g * own + deep.g * red) / sum);
      d[i + 2] = 255 * ((0.9 * ink + accent.b * own + deep.b * red) / sum);
      d[i + 3] = 255 * Math.min(1, ink + own + red);
    }
    g.putImageData(picture, 0, 0);
    target.clearRect(0, 0, width, height);
    target.imageSmoothingQuality = 'high';
    target.drawImage(canvas, 0, 0, width, height);
  }
}
