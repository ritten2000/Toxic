import { Picture } from '../core/Picture.ts';
import { Color, MeshStandardMaterial, SRGBColorSpace } from 'three';

/** Home-made brands. The number is the cell in the atlas: two columns, nine rows, each cell 4:1. */
export const BRAND = {
  daddy: 0, seoul: 1, popcorn: 2, kimchi: 3, carter: 4, stance: 5, hendrix: 6, millbrooks: 7, flavie: 8, brace: 9,
  stanceRacing: 10, stance08: 11, stanceWorks: 12, stanceSpec: 13, flavieRacing: 14, flavieWorks: 15, flavieSpec: 16,
} as const;
export const BRAND_COUNT = Object.keys(BRAND).length;
/** In the order of BRAND. */
export const BRAND_NAMES: readonly string[] = ['Daddy Control', 'Seoul Crunch', 'K-Popcorn', 'Kimchi Flavie', 'Carter & Lub', 'Stance', 'Hendrix Oil', 'Millbrooks', 'Flavie 27', 'Spa Brace',
  'Stance Racing', 'Stance 08', 'Stance Works', 'Stance Spec', 'Flavie Racing', 'Flavie Works', 'Flavie Spec'];
/** Large 16:9 designs for posters, in the same atlas: three columns, three rows, numbered from 20. */
export const POSTER = { daddy: 20, kimchi: 21, hendrix: 22, stance: 23, millbrooks: 24, flavie: 25, stanceRacing: 26, flavieRacing: 27, stanceWorks: 28 } as const;
/** Order of the rail boards in `public/boards/art.webp`, see tools/bake_boards.py; the posters follow in their own order. */
export const ART_RAILS = [BRAND.daddy, BRAND.kimchi, BRAND.stance, BRAND.flavie, BRAND.millbrooks, BRAND.hendrix,
  BRAND.stanceRacing, BRAND.stance08, BRAND.stanceWorks, BRAND.stanceSpec, BRAND.flavieRacing, BRAND.flavieWorks, BRAND.flavieSpec] as const;
export type Brand = (typeof BRAND)[keyof typeof BRAND];

const WIDTH = 2048;
const CELL_W = WIDTH / 2;
const CELL_H = 256;
const POSTER_H = 384;
/** Below the cells: one wide banner for the bridge, a row of four labels for the tyre stacks, then the posters. */
const STRIP_H = 128;
const BRIDGE_Y = CELL_H * Math.ceil(BRAND_COUNT / 2);
const LABEL_Y = BRIDGE_Y + STRIP_H;
const POSTER_Y = LABEL_Y + STRIP_H;
const HEIGHT = POSTER_Y + POSTER_H * 3;

/** The bridge banner in texture coordinates: bottom and top. */
export const BRIDGE_V = [1 - LABEL_Y / HEIGHT, 1 - BRIDGE_Y / HEIGHT] as const;
/** Width divided by height of the bridge banner. */
export const BRIDGE_ASPECT = WIDTH / STRIP_H;

/** Slightly muted, so the boards stay behind the liveries and the wet road. */
const INK = {
  navy: '#1c2838', slate: '#56616c', orange: '#b2552c', red: '#8c2f27', cream: '#d2c8ae', deep: '#6b2024', green: '#1d4032', gold: '#bd9f57',
  black: '#17191c', white: '#dcd9cf', soft: '#a8322e', medium: '#c09a34', wet: '#2f5f92', leaf: '#4d6b3c',
} as const;

const LATIN = '"Helvetica Neue", Arial, sans-serif';
const HANGUL = '"Apple SD Gothic Neo", "Noto Sans KR", "Noto Sans CJK KR", "Malgun Gothic", "WenQuanYi Zen Hei", sans-serif';

type Pen = CanvasRenderingContext2D;

function createCanvas(width: number, height: number): [HTMLCanvasElement, Pen] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const g = canvas.getContext('2d');
  if (!g) throw new Error('2D canvas is unavailable');
  return [canvas, g];
}

interface Lettering {
  size: number;
  colour: string;
  room: number;
  align?: CanvasTextAlign;
  weight?: number;
  italic?: boolean;
  font?: string;
}

/** One line of text around its vertical middle, squeezed when it would not fit `room`. */
function write(g: Pen, text: string, x: number, y: number, o: Lettering): void {
  g.font = `${o.italic ? 'italic ' : ''}${o.weight ?? 900} ${o.size}px ${o.font ?? LATIN}`;
  g.textAlign = o.align ?? 'left';
  g.textBaseline = 'middle';
  g.fillStyle = o.colour;
  g.fillText(text, x, y, o.room);
}

function blob(g: Pen, colour: string, x: number, y: number, rx: number, ry: number, turn = 0): void {
  g.fillStyle = colour;
  g.beginPath();
  g.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2);
  g.fill();
}

function shape(g: Pen, colour: string, path: string): void {
  g.fillStyle = colour;
  g.fill(new Path2D(path));
}

/** A stencilled head with glasses and a beard, 256 x 256: black on transparent, light parts in white. */
function drawStencil(g: Pen): void {
  const [ink, light] = ['#0b0c0d', '#f1efe8'];
  // Shoulders, head and ears.
  shape(g, ink, 'M18 256C22 214 62 198 96 192L160 192C194 198 234 214 238 256Z');
  blob(g, light, 128, 116, 66, 84);
  blob(g, light, 62, 124, 11, 19);
  blob(g, light, 194, 124, 11, 19);
  // Swept hair.
  shape(g, ink, 'M60 104C50 50 84 18 134 18C184 18 208 54 196 106C190 84 178 70 160 64C132 74 92 68 78 74C68 82 64 92 60 104Z');
  // Full beard with a moustache and a lighter mouth.
  shape(g, ink, 'M60 120C64 136 70 148 82 150C98 142 114 142 128 150C142 142 158 142 174 150C186 148 192 136 196 120C202 170 176 216 128 218C80 216 54 170 60 120Z');
  shape(g, light, 'M102 168C118 162 138 162 154 168C146 180 110 180 102 168Z');
  // Nose and brows.
  shape(g, ink, 'M126 112L134 112L142 138C136 144 124 144 118 140Z');
  shape(g, ink, 'M74 88C88 78 106 78 118 86L116 92C104 86 90 86 76 94Z');
  shape(g, ink, 'M182 88C168 78 150 78 138 86L140 92C152 86 166 86 180 94Z');
  // Heavy glasses, with a glint on each lens.
  g.strokeStyle = ink;
  g.lineWidth = 8;
  g.lineJoin = 'round';
  g.strokeRect(76, 96, 44, 32);
  g.strokeRect(136, 96, 44, 32);
  g.stroke(new Path2D('M120 106C126 101 130 101 136 106M76 104L58 110M180 104L198 110'));
  for (const x of [98, 158]) {
    blob(g, ink, x, 112, 7, 7);
    blob(g, light, x + 3, 109, 2.4, 2.4);
  }
}

function drawChips(g: Pen, x: number, y: number, size: number): void {
  g.save();
  g.translate(x, y);
  g.scale(size / 100, size / 100);
  // Three curved crisps, each a leaf with a darker fold.
  for (const [dx, dy, turn] of [[-26, 12, -0.5], [26, 14, 0.6], [0, -16, 0.1]] as const) {
    g.save();
    g.translate(dx, dy);
    g.rotate(turn);
    blob(g, '#8d5a22', 0, 4, 40, 27);
    blob(g, '#d3a24c', 0, 0, 40, 26);
    g.strokeStyle = '#a8732f';
    g.lineWidth = 4;
    g.stroke(new Path2D('M-30 -4C-12 12 12 12 30 -4M-22 -14C-8 -4 8 -4 22 -14'));
    g.restore();
  }
  g.restore();
}

function drawPopcorn(g: Pen, x: number, y: number, size: number): void {
  g.save();
  g.translate(x, y);
  g.scale(size / 100, size / 100);
  for (const [dx, dy, r] of [[-26, -18, 14], [-10, -30, 15], [10, -32, 15], [27, -18, 14], [0, -16, 16], [-17, -12, 12], [16, -12, 12]] as const) {
    blob(g, '#a98d4c', dx, dy + 2, r, r);
    blob(g, '#ece0b4', dx - 1, dy - 1, r - 2, r - 2);
    blob(g, '#c9aa58', dx + 3, dy + 3, 3.5, 3);
  }
  shape(g, INK.white, 'M-36 -8L36 -8L26 50L-26 50Z');
  for (const k of [-2, 0, 2]) shape(g, INK.red, `M${k * 14.4 - 7} -8L${k * 14.4 + 7} -8L${k * 10.4 + 5} 50L${k * 10.4 - 5} 50Z`);
  g.restore();
}

function drawChili(g: Pen, x: number, y: number, size: number): void {
  g.save();
  g.translate(x, y);
  g.scale(size / 100, size / 100);
  // A napa cabbage leaf behind a chili.
  shape(g, INK.leaf, 'M-40 34C-58 -6 -32 -46 4 -44C34 -42 44 -10 26 24C10 44 -22 48 -40 34Z');
  shape(g, '#c4c79c', 'M-30 34C-22 4 -10 -18 6 -34C6 -12 2 14 -8 40Z');
  shape(g, '#d0482f', 'M34 -30C48 -6 38 34 -14 46C-26 48 -30 42 -20 38C6 28 14 6 12 -20C14 -34 28 -38 34 -30Z');
  shape(g, '#e79a78', 'M28 -20C34 0 24 22 4 32C18 16 24 0 22 -18Z');
  shape(g, INK.leaf, 'M10 -24C14 -38 32 -40 37 -28C30 -30 20 -28 10 -24ZM22 -34C22 -44 30 -50 38 -50L39 -45C32 -44 29 -40 28 -33Z');
  g.restore();
}

function drawDrop(g: Pen, x: number, y: number, size: number): void {
  g.save();
  g.translate(x, y);
  g.scale(size / 100, size / 100);
  shape(g, INK.gold, 'M0 -50C16 -22 34 -4 34 16A34 34 0 0 1 -34 16C-34 -4 -16 -22 0 -50Z');
  shape(g, INK.green, 'M-20 14A20 20 0 0 0 0 36L0 28A12 12 0 0 1 -12 14Z');
  g.restore();
}

function drawCarter(g: Pen, width: number, height: number, wide: boolean): void {
  g.fillStyle = INK.green;
  g.fillRect(0, 0, width, height);
  g.fillStyle = INK.gold;
  g.fillRect(0, height * 0.045, width, height * 0.03);
  g.fillRect(0, height * 0.925, width, height * 0.03);
  if (wide) {
    write(g, 'CARTER & LUB', width / 2, height * 0.52, { size: height * 0.76, colour: INK.gold, room: 660, align: 'center' });
    write(g, 'SYNTHETIC 0W-20', 330, height * 0.52, { size: height * 0.4, colour: INK.white, room: 420, align: 'center', weight: 700 });
    write(g, 'HIGH PERFORMANCE OIL', width - 350, height * 0.52, { size: height * 0.4, colour: INK.white, room: 450, align: 'center', weight: 700 });
    for (const x of [60, width - 60]) drawDrop(g, x, height * 0.5, height * 0.62);
    return;
  }
  drawDrop(g, 120, height * 0.5, 168);
  write(g, 'CARTER & LUB', 230, height * 0.4, { size: 118, colour: INK.gold, room: 760 });
  write(g, 'SYNTHETIC 0W-20  /  HIGH PERFORMANCE OIL', 232, height * 0.75, { size: 40, colour: INK.white, room: 756, weight: 700 });
}

function drawStance(g: Pen): void {
  g.fillStyle = INK.black;
  g.fillRect(0, 0, CELL_W, CELL_H);
  g.fillStyle = INK.medium;
  for (const y of [0, CELL_H - 16]) g.fillRect(0, y, CELL_W, 16);
  write(g, 'STANCE', 40, 134, { size: 176, colour: INK.white, room: 640, italic: true });
  write(g, 'RACING', 716, 96, { size: 74, colour: INK.medium, room: 280 });
  write(g, 'TYRES', 716, 168, { size: 74, colour: INK.white, room: 280 });
}

function drawSnack(g: Pen, brand: 'seoul' | 'popcorn' | 'kimchi'): void {
  const design = {
    seoul: { ground: INK.orange, band: INK.red, name: 'SEOUL CRUNCH', hangul: '서울 크런치', name1: INK.cream, name2: '#e6c078', icon: drawChips, size: 132 },
    popcorn: { ground: INK.cream, band: '#bcae8c', name: 'K-POPCORN', hangul: '케이팝콘', name1: INK.red, name2: INK.navy, icon: drawPopcorn, size: 168 },
    kimchi: { ground: INK.deep, band: '#4e1519', name: 'KIMCHI FLAVIE', hangul: '김치 플래비', name1: INK.cream, name2: '#d98a5a', icon: drawChili, size: 164 },
  }[brand];
  g.fillStyle = design.ground;
  g.fillRect(0, 0, CELL_W, CELL_H);
  // Slanted fields behind both icons.
  shape(g, design.band, `M0 0H230L170 ${CELL_H}H0ZM${CELL_W} 0H${CELL_W - 170}L${CELL_W - 230} ${CELL_H}H${CELL_W}Z`);
  design.icon(g, 98, 130, design.size);
  design.icon(g, CELL_W - 98, 130, design.size);
  write(g, design.name, CELL_W / 2, 92, { size: 106, colour: design.name1, room: 590, align: 'center' });
  write(g, design.hangul, CELL_W / 2, 192, { size: 72, colour: design.name2, room: 540, align: 'center', weight: 700, font: HANGUL });
}

/**
 * All advertising around the circuit in one texture. The boards are painted onto surfaces that are drawn anyway: rails,
 * pit wall, grandstand banners, tyre stacks and the start bridge.
 */
class SponsorBoards {
  readonly texture: Picture;
  /** Slot of 256 x 256 for the portrait on the DADDY CONTROL board; transparent where the board should show. */
  readonly daddyPortraitCanvas: HTMLCanvasElement;
  private readonly portrait: Pen;
  private readonly pen: Pen;
  private ownPortrait = false;

  constructor() {
    const [canvas, pen] = createCanvas(WIDTH, HEIGHT);
    this.pen = pen;
    [this.daddyPortraitCanvas, this.portrait] = createCanvas(CELL_H, CELL_H);
    drawStencil(this.portrait);
    this.cell(BRAND.daddy, () => this.drawDaddy());
    this.cell(BRAND.seoul, () => drawSnack(pen, 'seoul'));
    this.cell(BRAND.popcorn, () => drawSnack(pen, 'popcorn'));
    this.cell(BRAND.kimchi, () => drawSnack(pen, 'kimchi'));
    this.cell(BRAND.carter, () => drawCarter(pen, CELL_W, CELL_H, false));
    this.cell(BRAND.stance, () => drawStance(pen));
    // Plain lettering until the artwork has arrived.
    for (const [brand, name, ground] of [[BRAND.hendrix, 'HENDRIX OIL', INK.black], [BRAND.millbrooks, 'MILLBROOKS', INK.red], [BRAND.flavie, 'FLAVIE 27', INK.navy], [BRAND.brace, 'SPA BRACE', INK.navy],
      [BRAND.stanceRacing, 'STANCE RACING', INK.navy], [BRAND.stance08, 'STANCE 08', INK.red], [BRAND.stanceWorks, 'STANCE WORKS', INK.red], [BRAND.stanceSpec, 'STANCE SPEC', INK.black],
      [BRAND.flavieRacing, 'FLAVIE RACING', INK.navy], [BRAND.flavieWorks, 'FLAVIE WORKS', INK.red], [BRAND.flavieSpec, 'FLAVIE SPEC', INK.black]] as const) {
      this.cell(brand, () => {
        pen.fillStyle = ground;
        pen.fillRect(0, 0, CELL_W, CELL_H);
        write(pen, name, CELL_W / 2, CELL_H / 2, { size: 150, colour: INK.white, room: CELL_W - 80, align: 'center', italic: true });
      });
    }
    pen.fillStyle = INK.navy;
    pen.fillRect(0, POSTER_Y, WIDTH, HEIGHT - POSTER_Y);
    pen.save();
    pen.translate(0, BRIDGE_Y);
    drawCarter(pen, WIDTH, STRIP_H, true);
    pen.restore();
    this.drawLabels();
    // By far the largest picture of the game; a phone screen never shows its finest level.
    this.texture = new Picture(canvas, SRGBColorSpace, 8, true, window.matchMedia('(pointer: coarse)').matches);
    void this.loadArt();
    void this.loadBrace();
  }

  /** Replaces the drawn boards by the finished designs. Without the file the game keeps the drawn ones. */
  private async loadArt(): Promise<void> {
    const art = new Image();
    art.src = `${import.meta.env.BASE_URL}boards/art.webp`;
    try {
      await art.decode();
    } catch {
      console.warn('boards/art.webp could not be loaded');
      return;
    }
    const g = this.pen;
    ART_RAILS.forEach((brand, i) => {
      if (brand === BRAND.daddy && this.ownPortrait) return;
      g.drawImage(art, (i % 2) * CELL_W, Math.floor(i / 2) * CELL_H, CELL_W, CELL_H, (brand % 2) * CELL_W, Math.floor(brand / 2) * CELL_H, CELL_W, CELL_H);
    });
    const posters = HEIGHT - POSTER_Y;
    g.drawImage(art, 0, CELL_H * Math.ceil(ART_RAILS.length / 2), WIDTH, posters, 0, POSTER_Y, WIDTH, posters);
    this.texture.refresh();
  }

  /** The mark of the game itself, white on navy. */
  private async loadBrace(): Promise<void> {
    const strip = new Image();
    strip.src = `${import.meta.env.BASE_URL}brand/strip.webp`;
    try {
      await strip.decode();
    } catch {
      console.warn('brand/strip.webp could not be loaded');
      return;
    }
    this.cell(BRAND.brace, () => {
      this.pen.fillStyle = '#12304d';
      this.pen.fillRect(0, 0, CELL_W, CELL_H);
      // Off-white, so the screen above the grid does not bloom.
      this.pen.globalAlpha = 0.8;
      this.pen.drawImage(strip, 0, 0, CELL_W, CELL_H);
      this.pen.globalAlpha = 1;
    });
    this.texture.refresh();
  }

  private cell(brand: Brand, draw: () => void): void {
    const g = this.pen;
    g.save();
    g.translate((brand % 2) * CELL_W, Math.floor(brand / 2) * CELL_H);
    g.beginPath();
    g.rect(0, 0, CELL_W, CELL_H);
    g.clip();
    draw();
    g.restore();
  }

  private drawDaddy(): void {
    const g = this.pen;
    g.fillStyle = INK.navy;
    g.fillRect(0, 0, CELL_W, CELL_H);
    shape(g, INK.slate, `M0 0H300L240 ${CELL_H}H0Z`);
    shape(g, INK.white, `M312 0H324L264 ${CELL_H}H252Z`);
    g.drawImage(this.daddyPortraitCanvas, 14, 8, 248, 248);
    write(g, 'DADDY CONTROL', 340, 104, { size: 118, colour: INK.white, room: 650 });
    write(g, 'CHIEF DADDY - NO EXCUSES, ONLY APEXES', 322, 192, { size: 40, colour: '#a9b4bd', room: 670, weight: 700 });
  }

  /** Four labels: the bare name and one per compound. */
  private drawLabels(): void {
    const g = this.pen;
    const w = WIDTH / 4;
    ([['RACING', INK.white], ['SOFT', INK.soft], ['MED', INK.medium], ['WET', INK.wet]] as const).forEach(([tag, colour], i) => {
      g.fillStyle = INK.black;
      g.fillRect(i * w, LABEL_Y, w, STRIP_H);
      write(g, 'STANCE', i * w + 20, LABEL_Y + 68, { size: 96, colour: INK.white, room: 300, italic: true });
      g.fillStyle = colour;
      g.fillRect(i * w + 336, LABEL_Y + 24, 156, 80);
      write(g, tag, i * w + 414, LABEL_Y + 67, { size: 58, colour: tag === 'RACING' || tag === 'MED' ? INK.black : INK.white, room: 140, align: 'center' });
    });
  }

  /** Puts a picture in the portrait slot as a two-tone stencil. Transparent parts of the picture stay transparent. */
  setPortrait(image: CanvasImageSource, width: number, height: number): void {
    const g = this.portrait;
    const size = CELL_H;
    const scale = size / Math.max(width, height);
    g.clearRect(0, 0, size, size);
    // Standing on the lower edge of the board, like the built-in head.
    g.drawImage(image, (size - width * scale) / 2, size - height * scale, width * scale, height * scale);
    const pixels = g.getImageData(0, 0, size, size);
    const d = pixels.data;
    let sum = 0;
    let weight = 0;
    const light = (i: number): number => 0.3 * d[i]! + 0.59 * d[i + 1]! + 0.11 * d[i + 2]!;
    for (let i = 0; i < d.length; i += 4) {
      sum += light(i) * d[i + 3]!;
      weight += d[i + 3]!;
    }
    // Split around the picture's own average, with a short ramp that keeps the edges smooth.
    const middle = weight > 0 ? sum / weight : 128;
    for (let i = 0; i < d.length; i += 4) {
      d[i] = d[i + 1] = d[i + 2] = Math.min(240, Math.max(12, 126 + (light(i) - middle) * 6));
    }
    g.putImageData(pixels, 0, 0);
    this.ownPortrait = true;
    this.cell(BRAND.daddy, () => this.drawDaddy());
    this.texture.refresh();
  }
}

let shared: SponsorBoards | null = null;

/** The one atlas of the game, painted on first use. */
export function sponsorBoards(): SponsorBoards {
  return (shared ??= new SponsorBoards());
}

/**
 * Replaces the portrait on every DADDY CONTROL rail board, also while driving. `source` is a loaded picture, canvas or bitmap,
 * or the address of a file on the same site, for instance `boards/daddy.png` in `public/`. A PNG with a transparent
 * background works best; it is turned into black and white here.
 */
export async function setDaddyPortrait(source: string | HTMLImageElement | HTMLCanvasElement | ImageBitmap): Promise<void> {
  let image = source;
  if (typeof image === 'string') {
    const url = image;
    image = new Image();
    image.src = url;
  }
  if (image instanceof HTMLImageElement) {
    await image.decode();
    sponsorBoards().setPortrait(image, image.naturalWidth, image.naturalHeight);
  } else sponsorBoards().setPortrait(image, image.width, image.height);
}

/** Reads one cell; `p` runs 0..1 over the board and `slope` holds its derivatives, so a jump in `p` leaves no seam. */
export const BOARD_GLSL = /* glsl */ `
  uniform sampler2D uBoards;
  vec3 boardColour(float cell, vec2 p, vec4 slope) {
    bool poster = cell > 19.5;
    float n = poster ? cell - 20.0 : cell;
    float columns = poster ? 3.0 : 2.0;
    vec2 size = vec2(1.0 / columns, poster ? ${(POSTER_H / HEIGHT).toFixed(6)} : ${(CELL_H / HEIGHT).toFixed(6)});
    float row = floor((n + 0.01) / columns);
    vec2 corner = vec2((n - row * columns) * size.x, (poster ? ${(1 - POSTER_Y / HEIGHT).toFixed(6)} : 1.0) - (row + 1.0) * size.y);
    return textureGrad(uBoards, corner + clamp(p, 0.006, 0.994) * size, slope.xy * size, slope.zw * size).rgb;
  }`;

/** Instance colour for a surface that can carry a board: its shade, and which brand it shows, if any. */
export function boardTint(shade: number, brand: Brand | null): Color {
  return new Color(shade, brand ?? -1, 0);
}

/**
 * Lets a material show boards where the geometry says `aBoard` = 1, or a board that stands up from its lower edge where
 * it says 2. The brand comes from the instance colour, see `boardTint`; instances without one collapse the board.
 */
export function withBoards<T extends MeshStandardMaterial>(material: T, height = 0): T {
  const before = material.onBeforeCompile.bind(material);
  const key = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    before(shader, renderer);
    shader.uniforms.uBoards = { value: sponsorBoards().texture };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aBoard;\nflat varying float vBoard;\nvarying vec2 vBoardUv;')
      .replace('#include <color_vertex>', /* glsl */ `#include <color_vertex>
        vBoard = -1.0;
        vBoardUv = uv;
        #ifdef USE_INSTANCING_COLOR
          vColor.rgb = vec3(instanceColor.r);
          if (aBoard > 0.5) vBoard = instanceColor.g;
        #endif`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        if (aBoard > 1.5 && vBoard > -0.5) transformed.y += uv.y * ${height.toFixed(3)};`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nflat varying float vBoard;\nvarying vec2 vBoardUv;\n${BOARD_GLSL}`)
      .replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
        vec4 boardSlope = vec4(dFdx(vBoardUv), dFdy(vBoardUv));
        bool onBoard = vBoard > -0.5;
        // Bare aluminium on the back.
        if (onBoard) diffuseColor.rgb = gl_FrontFacing ? boardColour(floor(vBoard + 0.5), vBoardUv, boardSlope) * vColor.r : vec3(0.3);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif (onBoard) roughnessFactor = 0.55;')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nif (onBoard) metalnessFactor = 0.0;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif (onBoard) normal = nonPerturbedNormal;');
  };
  material.customProgramCacheKey = () => `${key}|boards${height}`;
  return material;
}

/** Wraps a printed label around one tyre of a stack; the compound differs per stack. */
export function withTyreLabels<T extends MeshStandardMaterial>(material: T, bottom: number, top: number): T {
  const before = material.onBeforeCompile.bind(material);
  const key = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    before(shader, renderer);
    shader.uniforms.uBoards = { value: sponsorBoards().texture };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vWrap;\nflat varying float vTag;')
      .replace('#include <begin_vertex>', /* glsl */ `#include <begin_vertex>
        // Three labels around the tyre.
        vWrap = vec2(uv.x * 3.0, (position.y - ${bottom.toFixed(3)}) / ${(top - bottom).toFixed(3)});
        vTag = 0.0;
        #ifdef USE_INSTANCING
          vTag = floor(fract(sin(dot(floor(instanceMatrix[3].xz * 4.0), vec2(39.346, 11.135))) * 24634.6345) * 4.0);
        #endif`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D uBoards;\nvarying vec2 vWrap;\nflat varying float vTag;')
      .replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
        vec2 labelSize = vec2(0.25, ${(STRIP_H / HEIGHT).toFixed(6)});
        vec2 labelAt = vec2(fract(vWrap.x), clamp(vWrap.y, 0.03, 0.97));
        vec3 label = textureGrad(uBoards, (vec2(vTag, 0.0) + labelAt) * labelSize + vec2(0.0, ${(1 - POSTER_Y / HEIGHT).toFixed(6)}), dFdx(vWrap) * labelSize, dFdy(vWrap) * labelSize).rgb;
        diffuseColor.rgb = mix(diffuseColor.rgb, label, step(0.0, vWrap.y) * step(vWrap.y, 1.0));`);
  };
  material.customProgramCacheKey = () => `${key}|labels`;
  return material;
}

/** For the geometry of a SignKit: boards where the vertices name a cell, tinted glass, and plain paint for the rest. */
export function createSignMaterial(): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ roughness: 0.7, metalness: 0.05, vertexColors: true });
  material.name = 'Signs';
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uBoards = { value: sponsorBoards().texture };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aCell;\nflat varying float vCell;\nvarying vec2 vSign;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCell = aCell;\nvSign = uv;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nflat varying float vCell;\nvarying vec2 vSign;\n${BOARD_GLSL}`)
      .replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
        vec4 signSlope = vec4(dFdx(vSign), dFdy(vSign));
        float glazed = 0.0;
        if (vCell > -0.5) diffuseColor.rgb = boardColour(floor(vCell + 0.5), vSign, signSlope);
        else if (vCell < -1.5) {
          float pane = abs(fract(vSign.x) - 0.5);
          glazed = 1.0 - smoothstep(0.455, 0.475, pane);
          diffuseColor.rgb = mix(vec3(0.3), vec3(0.03, 0.04, 0.05), glazed);
        }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(vCell > -0.5 ? 0.5 : roughnessFactor, 0.08, glazed);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, 0.6, glazed);');
  };
  return material;
}
