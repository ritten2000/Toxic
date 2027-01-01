import { DataTexture, RedFormat, SRGBColorSpace } from 'three';
import { ownMipmaps, Picture } from '../core/Picture.ts';

/**
 * The drawings of the comic book, made here with a pen of our own. They are printed in three values: ink is black, paper is
 * white, and GREY stands for what the printer fills: with dots inside the book, with a colour on its cover.
 */
const INK = '#000000';
const PAPER = '#ffffff';
const GREY = '#b0b0b0';

type Pen = CanvasRenderingContext2D;
type Dots = readonly (readonly [number, number])[];

/** Pictures in the large sheet, and figures in the other one. */
export const PANELS = { cols: 4, rows: 4, wide: 640, high: 432 } as const;
export const PANEL = { driver: 0, title: 1, cow: 2, baker: 3, belfry: 4, crash: 5, fries: 6, eyes: 7, rain: 8, end: 9, tram: 10, race: 11, night: 12, skid: 13, jump: 14, splash: 15 } as const;
export const FIGURES = { cols: 4, rows: 3, size: 480 } as const;
export const FIGURE = { cow: 0, baker: 1, fries: 2, rain: 3, fan: 4, pigeon: 5, faster: 6, mind: 7, cat: 8, waffle: 9, arrow: 10, star: 11 } as const;
export const WORDS = { cols: 2, rows: 6, wide: 512, high: 256 } as const;
export const WORD = { vroem: 0, krak: 1, piep: 2, boing: 3, vrooar: 4, kapow: 5, skrie: 6, boem: 7, plets: 8, zoef: 9, ratsj: 10, hopla: 11 } as const;

/** Runs a smooth line through points. */
function curve(g: Pen, dots: Dots, closed = true): void {
  const n = dots.length;
  const at = (i: number): readonly [number, number] => (closed ? dots[(i + n) % n]! : dots[Math.min(n - 1, Math.max(0, i))]!);
  g.beginPath();
  g.moveTo(...at(0));
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    g.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]);
  }
  if (closed) g.closePath();
}

function corners(g: Pen, dots: Dots): void {
  g.beginPath();
  dots.forEach(([x, y], i) => (i === 0 ? g.moveTo(x, y) : g.lineTo(x, y)));
  g.closePath();
}

/** Fills what was just drawn and goes round it with the pen. */
function out(g: Pen, fill: string | null, wide = 9): void {
  if (fill) {
    g.fillStyle = fill;
    g.fill();
  }
  if (wide <= 0) return;
  g.strokeStyle = INK;
  g.lineWidth = wide;
  g.lineJoin = g.lineCap = 'round';
  g.stroke();
}

const blob = (g: Pen, dots: Dots, fill: string | null, wide = 9): void => {
  curve(g, dots);
  out(g, fill, wide);
};
const stroke = (g: Pen, dots: Dots, wide = 7): void => {
  curve(g, dots, false);
  out(g, null, wide);
};
const round = (g: Pen, x: number, y: number, rx: number, ry: number, fill: string | null, wide = 9, turn = 0): void => {
  g.beginPath();
  g.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2);
  out(g, fill, wide);
};
const block = (g: Pen, x: number, y: number, w: number, h: number, fill: string | null, wide = 9): void => {
  g.beginPath();
  g.rect(x, y, w, h);
  out(g, fill, wide);
};

/** Fat letters with a dark side, each a little askew. */
function shout(g: Pen, text: string, x: number, y: number, size: number, fill = PAPER, lean = -0.06, deep = 0.09): void {
  g.save();
  g.translate(x, y);
  g.rotate(lean);
  g.font = `italic 900 ${size}px "Arial Black", "Helvetica Neue", Impact, sans-serif`;
  g.textBaseline = 'middle';
  g.textAlign = 'left';
  g.lineJoin = 'round';
  const widths = [...text].map((c) => g.measureText(c).width * 0.94);
  let at = -widths.reduce((a, b) => a + b, 0) / 2;
  const places = widths.map((w, i) => {
    const here = at;
    at += w;
    return [here, (i % 2 ? 1 : -1) * size * 0.045, (i % 3 - 1) * 0.05] as const;
  });
  for (const pass of [0, 1, 2]) [...text].forEach((c, i) => {
    const [dx, dy, turn] = places[i]!;
    g.save();
    g.translate(dx, dy);
    g.rotate(turn);
    if (pass === 0) {
      g.strokeStyle = g.fillStyle = INK;
      g.lineWidth = size * 0.17;
      for (let k = 1; k <= 5; k++) g.strokeText(c, (size * deep * k) / 5, (size * deep * k) / 5);
    } else if (pass === 1) {
      g.strokeStyle = INK;
      g.lineWidth = size * 0.17;
      g.strokeText(c, 0, 0);
    } else {
      g.fillStyle = fill;
      g.fillText(c, 0, 0);
    }
    g.restore();
  });
  g.restore();
}

/** A star with uneven points, for what goes bang. */
function bang(g: Pen, x: number, y: number, rx: number, ry: number, points: number, fill: string, wide = 9, seed = 1): void {
  const dots: [number, number][] = [];
  for (let i = 0; i < points * 2; i++) {
    const a = (i / (points * 2)) * Math.PI * 2;
    const r = i % 2 === 0 ? 0.86 + 0.2 * Math.abs(Math.sin(i * 2.7 + seed)) : 0.62 + 0.08 * Math.sin(i * 1.9 + seed);
    dots.push([x + Math.cos(a) * rx * r, y + Math.sin(a) * ry * r]);
  }
  corners(g, dots);
  out(g, fill, wide);
}

/** Lines that run to one point, thick at the rim. */
function rays(g: Pen, x: number, y: number, near: number, many: number, w: number, h: number, seed = 1): void {
  g.fillStyle = INK;
  for (let i = 0; i < many; i++) {
    const a = (i / many) * Math.PI * 2 + 0.05 * Math.sin(i * 7.3 + seed);
    const from = near * (1 + 0.5 * Math.abs(Math.sin(i * 3.1 + seed)));
    const half = 0.006 + 0.016 * Math.abs(Math.sin(i * 1.7 + seed));
    const far = w + h;
    g.beginPath();
    g.moveTo(x + Math.cos(a) * from, y + Math.sin(a) * from * 0.8);
    g.lineTo(x + Math.cos(a - half) * far, y + Math.sin(a - half) * far);
    g.lineTo(x + Math.cos(a + half) * far, y + Math.sin(a + half) * far);
    g.fill();
  }
}

/** A balloon with what somebody says in it. */
function says(g: Pen, text: string, x: number, y: number, w: number, h: number, tail: readonly [number, number], size: number): void {
  g.beginPath();
  const a = Math.atan2(tail[1] - y, tail[0] - x);
  g.ellipse(x, y, w / 2, h / 2, 0, a + 0.16, a - 0.16 + Math.PI * 2);
  g.lineTo(...tail);
  g.closePath();
  out(g, PAPER, 9);
  g.fillStyle = INK;
  g.font = `900 ${size}px "Arial Black", "Helvetica Neue", Arial, sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, x, y + size * 0.05, w * 0.84);
}

function bowler(g: Pen, x: number, y: number, r: number, lean = 0): void {
  g.save();
  g.translate(x, y);
  g.rotate(lean);
  curve(g, [[-r * 0.72, 0], [-r * 0.7, -r * 0.62], [-r * 0.3, -r * 1.02], [r * 0.3, -r * 1.02], [r * 0.7, -r * 0.62], [r * 0.72, 0]]);
  out(g, INK, 4);
  round(g, 0, 0, r * 1.1, r * 0.2, INK, 4);
  g.strokeStyle = PAPER;
  g.lineWidth = r * 0.07;
  g.beginPath();
  g.arc(-r * 0.05, -r * 0.35, r * 0.48, Math.PI * 1.05, Math.PI * 1.45);
  g.stroke();
  g.fillStyle = GREY;
  g.fillRect(-r * 0.68, -r * 0.26, r * 1.36, r * 0.15);
  g.restore();
}

// Every figure stands in a square of 480, with its feet at 470.

function cow(g: Pen): void {
  // Legs, tail and body, seen from the side with the head turned to us.
  for (const [x, far] of [[330, true], [205, true], [375, false], [245, false]] as const) {
    corners(g, [[x - 20, 320], [x + 20, 320], [x + 15, 466], [x - 17, 466]]);
    out(g, far ? GREY : PAPER);
    corners(g, [[x - 17, 440], [x + 15, 440], [x + 18, 468], [x - 20, 468]]);
    out(g, INK, 5);
  }
  stroke(g, [[420, 225], [455, 260], [448, 330], [462, 385]], 10);
  round(g, 462, 396, 11, 22, INK, 4, 0.2);
  blob(g, [[195, 215], [270, 188], [360, 186], [425, 212], [436, 290], [405, 342], [300, 356], [215, 338], [180, 280]], PAPER);
  g.save();
  curve(g, [[195, 215], [270, 188], [360, 186], [425, 212], [436, 290], [405, 342], [300, 356], [215, 338], [180, 280]]);
  g.clip();
  blob(g, [[290, 180], [350, 176], [372, 220], [338, 262], [296, 246], [272, 212]], INK, 0);
  blob(g, [[390, 268], [450, 250], [450, 340], [396, 330]], INK, 0);
  blob(g, [[226, 300], [268, 292], [284, 330], [250, 366], [212, 350]], INK, 0);
  g.restore();
  blob(g, [[318, 345], [352, 350], [372, 340], [362, 372], [332, 376]], GREY, 7);
  // Ears, horns and head.
  blob(g, [[92, 196], [44, 172], [22, 196], [52, 222], [96, 222]], PAPER, 8);
  blob(g, [[208, 196], [256, 172], [280, 198], [248, 224], [204, 222]], PAPER, 8);
  blob(g, [[150, 132], [206, 156], [216, 220], [200, 290], [190, 340], [150, 356], [110, 340], [100, 290], [84, 220], [96, 156]], PAPER);
  blob(g, [[110, 160], [90, 212], [104, 262], [134, 242], [140, 190], [130, 158]], INK, 0);
  blob(g, [[150, 292], [206, 300], [218, 340], [190, 372], [150, 380], [110, 372], [82, 340], [94, 300]], GREY);
  for (const s of [-1, 1]) {
    round(g, 150 + s * 28, 334, 9, 13, INK, 0);
    round(g, 150 + s * 34, 226, 21, 27, PAPER, 7);
    round(g, 150 + s * 28, 232, 9, 13, INK, 0);
    stroke(g, [[150 + s * 62, 196], [150 + s * 36, 186], [150 + s * 12, 200]], 8);
  }
  stroke(g, [[126, 360], [150, 368], [178, 358]], 5);
  bowler(g, 152, 148, 66, -0.1);
  // A flower to chew on.
  stroke(g, [[196, 352], [232, 372], [262, 366]], 6);
  for (let k = 0; k < 6; k++) round(g, 276 + Math.cos(k * 1.047) * 15, 362 + Math.sin(k * 1.047) * 15, 10, 10, PAPER, 5);
  round(g, 276, 362, 8, 8, INK, 0);
}

function waffle(g: Pen, x: number, y: number, w: number, h: number, lean: number): void {
  g.save();
  g.translate(x, y);
  g.rotate(lean);
  g.beginPath();
  g.roundRect(-w / 2, -h / 2, w, h, 16);
  out(g, GREY, 9);
  for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) {
    g.beginPath();
    g.roundRect(-w / 2 + 14 + i * ((w - 22) / 3), -h / 2 + 14 + k * ((h - 22) / 4), (w - 22) / 3 - 8, (h - 22) / 4 - 8, 5);
    out(g, PAPER, 5);
  }
  g.restore();
}

function baker(g: Pen): void {
  for (const s of [-1, 1]) {
    corners(g, [[240 + s * 62, 400], [240 + s * 12, 400], [240 + s * 14, 456], [240 + s * 60, 456]]);
    out(g, INK, 5);
    blob(g, [[240 + s * 8, 452], [240 + s * 70, 446], [240 + s * 94, 466], [240 + s * 50, 474], [240 + s * 8, 472]], INK, 5);
  }
  // The arm that holds the waffle up, and the one on his hip.
  blob(g, [[330, 262], [392, 236], [404, 168], [432, 172], [434, 262], [368, 312], [330, 318]], PAPER);
  blob(g, [[148, 262], [84, 306], [92, 348], [150, 378], [164, 352], [126, 330], [166, 300]], PAPER);
  blob(g, [[240, 226], [320, 244], [356, 322], [342, 400], [240, 426], [138, 400], [124, 322], [160, 244]], PAPER);
  blob(g, [[240, 268], [302, 276], [322, 330], [312, 404], [240, 424], [168, 404], [158, 330], [178, 276]], GREY, 7);
  stroke(g, [[178, 340], [240, 352], [302, 340]], 5);
  for (const y of [252, 292]) round(g, 240, y, 6, 6, INK, 0);
  // Head, hat, moustache.
  blob(g, [[240, 76], [306, 100], [318, 164], [290, 224], [240, 240], [190, 224], [162, 164], [174, 100]], PAPER);
  round(g, 160, 164, 15, 21, PAPER, 8);
  round(g, 320, 164, 15, 21, PAPER, 8);
  corners(g, [[170, 104], [310, 104], [304, 64], [176, 64]]);
  out(g, PAPER);
  blob(g, [[176, 70], [134, 40], [166, 4], [212, 20], [240, 2], [276, 20], [320, 8], [346, 44], [304, 70]], PAPER);
  for (const s of [-1, 1]) {
    round(g, 240 + s * 28, 142, 8, 13, INK, 0);
    stroke(g, [[240 + s * 48, 116], [240 + s * 30, 106], [240 + s * 14, 114]], 8);
    round(g, 240 + s * 54, 176, 13, 9, GREY, 0);
    blob(g, [[240, 190], [240 + s * 34, 176], [240 + s * 66, 192], [240 + s * 94, 168], [240 + s * 84, 212], [240 + s * 40, 218]], INK, 4);
  }
  round(g, 240, 170, 20, 16, PAPER, 8);
  waffle(g, 414, 104, 96, 124, 0.16);
  blob(g, [[392, 158], [424, 150], [446, 168], [436, 196], [402, 194]], PAPER, 8);
}

/** Chips in a paper cone that run for it, mayonnaise and all. */
function fries(g: Pen): void {
  blob(g, [[262, 372], [330, 400], [384, 386], [396, 404], [330, 432], [246, 408]], PAPER, 8);
  blob(g, [[378, 372], [424, 356], [438, 376], [412, 414], [388, 412]], INK, 5);
  blob(g, [[196, 376], [146, 412], [92, 400], [82, 424], [150, 448], [220, 412]], PAPER, 8);
  blob(g, [[96, 392], [56, 402], [44, 438], [66, 452], [100, 432]], INK, 5);
  for (const [x, top, lean] of [[158, 96, -0.22], [196, 52, -0.1], [236, 78, 0], [272, 36, 0.06], [308, 84, 0.16], [338, 112, 0.26], [216, 104, -0.04], [290, 110, 0.1]] as const) {
    g.save();
    g.translate(x, 230);
    g.rotate(lean);
    corners(g, [[-17, top - 230], [17, top - 236], [17, 0], [-17, 0]]);
    out(g, GREY, 8);
    stroke(g, [[6, top - 220], [6, -30]], 4);
    g.restore();
  }
  blob(g, [[140, 196], [172, 158], [216, 172], [244, 140], [286, 166], [330, 160], [356, 200], [330, 238], [300, 222], [262, 250], [212, 230], [168, 244]], PAPER);
  corners(g, [[126, 206], [366, 206], [286, 420], [212, 420]]);
  out(g, PAPER);
  for (const k of [0, 1, 2]) {
    corners(g, [[156 + k * 76, 210], [188 + k * 76, 210], [226 + k * 26, 416], [214 + k * 26, 416]]);
    out(g, INK, 0);
  }
  blob(g, [[246, 236], [318, 246], [326, 300], [296, 344], [246, 352], [198, 344], [166, 300], [174, 246]], PAPER, 7);
  for (const s of [-1, 1]) {
    round(g, 246 + s * 32, 280, 21, 27, PAPER, 7);
    round(g, 254 + s * 32, 284, 9, 13, INK, 0);
    stroke(g, [[246 + s * 58, 250], [246 + s * 34, 240], [246 + s * 14, 254]], 8);
  }
  blob(g, [[214, 316], [246, 312], [280, 316], [266, 340], [228, 340]], INK, 5);
  // Arms that pump.
  stroke(g, [[150, 280], [96, 292], [74, 250]], 22);
  stroke(g, [[150, 280], [96, 292], [74, 250]], 9);
  stroke(g, [[340, 276], [396, 300], [430, 266]], 22);
  for (const [x, y] of [[72, 236], [436, 254]] as const) round(g, x, y, 22, 20, PAPER, 8);
  for (const y of [300, 336, 372]) stroke(g, [[8, y], [34, y + 2]], 7);
}

/** A man with an umbrella, from behind, of whom one never sees the face. */
function rainman(g: Pen): void {
  for (const s of [-1, 1]) {
    corners(g, [[240 + s * 6, 392], [240 + s * 48, 392], [240 + s * 42, 452], [240 + s * 8, 452]]);
    out(g, INK, 5);
    blob(g, [[240 + s * 6, 450], [240 + s * 46, 446], [240 + s * 60, 468], [240 + s * 6, 472]], INK, 5);
  }
  blob(g, [[240, 196], [292, 206], [322, 246], [330, 340], [322, 410], [240, 418], [158, 410], [150, 340], [158, 246], [188, 206]], GREY);
  stroke(g, [[240, 300], [240, 412]], 7);
  for (const s of [-1, 1]) {
    stroke(g, [[240 + s * 56, 250], [240 + s * 62, 330], [240 + s * 54, 372]], 7);
    round(g, 240 + s * 26, 284, 6, 6, INK, 0);
  }
  corners(g, [[190, 200], [240, 222], [290, 200], [270, 184], [210, 184]]);
  out(g, INK, 5);
  round(g, 240, 156, 38, 42, PAPER, 8);
  blob(g, [[204, 146], [276, 146], [272, 180], [240, 188], [208, 180]], INK, 0);
  bowler(g, 240, 138, 50);
  // The umbrella, far too small for the shower.
  stroke(g, [[330, 340], [330, 60]], 9);
  curve(g, [[120, 92], [170, 30], [290, 4], [410, 34], [462, 100]], false);
  g.quadraticCurveTo(430, 78, 394, 100);
  g.quadraticCurveTo(362, 74, 326, 98);
  g.quadraticCurveTo(286, 72, 252, 96);
  g.quadraticCurveTo(212, 70, 176, 94);
  g.quadraticCurveTo(146, 74, 120, 92);
  out(g, INK, 8);
  g.strokeStyle = PAPER;
  g.lineWidth = 5;
  for (const [x, c] of [[252, 262], [326, 306], [394, 352], [176, 222]] as const) {
    g.beginPath();
    g.moveTo(292, 14);
    g.quadraticCurveTo(c, 40, x, 84);
    g.stroke();
  }
  blob(g, [[314, 332], [348, 330], [350, 360], [316, 364]], PAPER, 8);
}

/** Somebody who came to cheer, with a scarf and a flag. */
function fan(g: Pen): void {
  for (const s of [-1, 1]) {
    corners(g, [[222 + s * 8, 340], [222 + s * 56, 340], [222 + s * 60, 450], [222 + s * 18, 450]]);
    out(g, INK, 5);
    blob(g, [[222 + s * 12, 448], [222 + s * 62, 444], [222 + s * 86, 466], [222 + s * 12, 470]], PAPER, 8);
  }
  blob(g, [[290, 224], [338, 190], [352, 120], [384, 124], [382, 206], [330, 262], [292, 276]], GREY);
  blob(g, [[152, 226], [96, 196], [76, 128], [46, 138], [58, 214], [116, 268], [156, 276]], GREY);
  blob(g, [[222, 206], [296, 218], [318, 300], [308, 356], [222, 366], [136, 356], [126, 300], [148, 218]], GREY);
  stroke(g, [[222, 244], [222, 360]], 6);
  blob(g, [[222, 74], [280, 96], [292, 156], [268, 206], [222, 220], [176, 206], [152, 156], [164, 96]], PAPER);
  // A mouth wide open, and hair that flies.
  blob(g, [[222, 156], [262, 150], [258, 190], [222, 208], [186, 190], [182, 150]], INK, 6);
  blob(g, [[200, 190], [222, 182], [246, 190], [222, 202]], GREY, 0);
  for (const s of [-1, 1]) {
    stroke(g, [[222 + s * 44, 128], [222 + s * 28, 114], [222 + s * 12, 128]], 8);
    round(g, 222 + s * 50, 158, 11, 8, GREY, 0);
  }
  blob(g, [[150, 120], [130, 76], [168, 88], [176, 40], [212, 68], [240, 28], [258, 70], [300, 50], [290, 92], [320, 110], [290, 128], [262, 96], [222, 88], [180, 98]], INK, 5);
  blob(g, [[160, 206], [222, 224], [286, 204], [296, 232], [222, 254], [150, 234]], PAPER, 8);
  for (const x of [180, 216, 252]) {
    corners(g, [[x, 218], [x + 16, 218], [x + 14, 248], [x - 2, 248]]);
    out(g, INK, 0);
  }
  round(g, 62, 122, 24, 23, PAPER, 8);
  // The flag.
  stroke(g, [[368, 176], [368, 8]], 10);
  for (const [k, tone] of [INK, PAPER, GREY].entries()) {
    const wave = (t: number): number => 18 + 9 * Math.sin(t * 5);
    corners(g, [[372 + k * 34, wave(k / 3)], [372 + (k + 1) * 34, wave((k + 1) / 3)], [372 + (k + 1) * 34, wave((k + 1) / 3) + 82], [372 + k * 34, wave(k / 3) + 82]]);
    out(g, tone, 7);
  }
  round(g, 368, 122, 24, 23, PAPER, 8);
}

function pigeon(g: Pen): void {
  for (const x of [216, 262]) {
    stroke(g, [[x, 396], [x - 4, 452]], 11);
    for (const d of [-26, 0, 24]) stroke(g, [[x - 4, 450], [x - 4 + d, 468]], 9);
  }
  corners(g, [[330, 300], [466, 356], [452, 392], [320, 372]]);
  out(g, GREY);
  blob(g, [[170, 200], [250, 216], [338, 288], [356, 352], [280, 408], [190, 400], [132, 332], [128, 256]], PAPER);
  blob(g, [[220, 268], [300, 280], [380, 356], [312, 372], [240, 352], [204, 308]], GREY);
  for (const k of [0, 1, 2]) stroke(g, [[252 + k * 30, 296 + k * 12], [276 + k * 28, 326 + k * 10], [262 + k * 32, 352 + k * 4]], 5);
  blob(g, [[158, 96], [206, 110], [222, 158], [214, 236], [170, 256], [124, 236], [112, 158], [118, 112]], GREY);
  stroke(g, [[122, 212], [166, 230], [214, 208]], 6);
  corners(g, [[118, 148], [58, 168], [118, 184]]);
  out(g, PAPER, 8);
  round(g, 152, 150, 24, 24, PAPER, 8);
  round(g, 145, 152, 10, 12, INK, 0);
  // Goggles are for somebody else: he wears a racing cap.
  blob(g, [[112, 118], [126, 76], [172, 62], [216, 86], [220, 122], [166, 112]], INK, 5);
  blob(g, [[118, 120], [70, 112], [52, 124], [84, 134], [122, 130]], INK, 5);
}

/** A cat on its way over the roofs, black but for its eyes. */
function cat(g: Pen): void {
  stroke(g, [[372, 330], [440, 290], [432, 200], [462, 150]], 34);
  for (const x of [150, 206, 316, 364]) blob(g, [[x - 18, 340], [x + 20, 340], [x + 16, 452], [x + 2, 470], [x - 30, 468], [x - 18, 448]], INK, 4);
  blob(g, [[130, 250], [220, 222], [330, 232], [392, 290], [384, 366], [300, 388], [190, 384], [130, 340]], INK, 4);
  blob(g, [[150, 110], [226, 130], [248, 200], [214, 268], [140, 282], [70, 262], [42, 196], [72, 130]], INK, 4);
  for (const s of [-1, 1]) {
    corners(g, [[146 + s * 92, 156], [146 + s * 82, 58], [146 + s * 26, 122]]);
    out(g, INK, 6);
    blob(g, [[146 + s * 20, 196], [146 + s * 44, 164], [146 + s * 78, 180], [146 + s * 66, 214], [146 + s * 36, 220]], GREY, 0);
    round(g, 146 + s * 46, 194, 8, 19, INK, 0);
    g.strokeStyle = PAPER;
    g.lineWidth = 5;
    for (const k of [-1, 0, 1]) {
      g.beginPath();
      g.moveTo(146 + s * 30, 238 + k * 8);
      g.lineTo(146 + s * 112, 232 + k * 20);
      g.stroke();
    }
  }
  corners(g, [[134, 222], [158, 222], [146, 236]]);
  out(g, PAPER, 0);
}

/** A waffle with legs, sugar on its head, that will not be eaten. */
function runner(g: Pen): void {
  blob(g, [[262, 372], [330, 392], [392, 372], [404, 392], [334, 424], [248, 404]], PAPER, 8);
  blob(g, [[386, 356], [432, 342], [446, 364], [420, 402], [396, 400]], INK, 5);
  blob(g, [[196, 376], [140, 408], [84, 394], [74, 418], [144, 446], [220, 410]], PAPER, 8);
  blob(g, [[88, 386], [48, 396], [36, 432], [58, 446], [92, 426]], INK, 5);
  waffle(g, 240, 214, 262, 348, 0.1);
  blob(g, [[140, 60], [196, 22], [262, 34], [330, 42], [372, 84], [340, 108], [300, 92], [262, 118], [214, 90], [172, 104]], PAPER);
  blob(g, [[246, 166], [326, 180], [334, 240], [300, 288], [236, 292], [176, 272], [156, 218], [180, 176]], PAPER, 8);
  for (const s of [-1, 1]) {
    round(g, 246 + s * 36, 212, 23, 29, PAPER, 7);
    round(g, 256 + s * 36, 216, 10, 14, INK, 0);
  }
  blob(g, [[202, 254], [246, 250], [290, 256], [270, 282], [222, 280]], INK, 5);
  for (const dots of [[[120, 236], [70, 262], [44, 222]], [[366, 250], [420, 262], [440, 214]]] as const) {
    stroke(g, dots, 22);
    round(g, dots[2][0], dots[2][1] - 12, 22, 20, PAPER, 8);
  }
  for (const y of [300, 336, 372]) stroke(g, [[4, y], [32, y + 2]], 7);
}

/** An arrow on a post, for whoever comes too fast. */
function arrow(g: Pen): void {
  block(g, 222, 250, 36, 222, INK, 4);
  corners(g, [[30, 110], [270, 110], [270, 34], [454, 190], [270, 346], [270, 270], [30, 270]]);
  out(g, GREY, 18);
  stroke(g, [[62, 138], [298, 138], [298, 98]], 7);
}

/** What stands over a blow. */
function star(g: Pen): void {
  bang(g, 240, 240, 236, 232, 15, GREY, 13, 2);
  bang(g, 240, 240, 150, 146, 13, PAPER, 9, 5);
}

const balloon = (text: string, size: number): ((g: Pen) => void) => (g) => {
  says(g, text, 240, 200, 440, 250, [150, 452], size);
};

// ------------------------------------------------------------------------------------------------------------- panels

/** A kart that comes straight at whoever looks. */
function kart(g: Pen, x: number, y: number, k: number, lean: number): void {
  g.save();
  g.translate(x, y);
  g.rotate(lean);
  g.scale(k, k);
  for (const s of [-1, 1]) {
    g.beginPath();
    g.roundRect(s * 176 - 34, -20, 68, 104, 20);
    out(g, INK, 8);
    for (const d of [0, 26, 52]) {
      g.strokeStyle = PAPER;
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(s * 176 - 22, d);
      g.lineTo(s * 176 + 22, d + 8);
      g.stroke();
    }
    stroke(g, [[s * 142, 28], [s * 70, 20]], 15);
    blob(g, [[s * 60, -70], [s * 138, -60], [s * 142, 8], [s * 70, 30]], GREY);
  }
  // The driver: shoulders, gloves, helmet.
  blob(g, [[-92, -40], [-80, -118], [0, -142], [80, -118], [92, -40], [0, -10]], PAPER);
  blob(g, [[0, -262], [62, -246], [84, -190], [70, -128], [0, -110], [-70, -128], [-84, -190], [-62, -246]], GREY);
  corners(g, [[-70, -196], [70, -196], [62, -144], [-62, -144]]);
  out(g, INK, 8);
  g.strokeStyle = PAPER;
  g.lineWidth = 7;
  g.beginPath();
  g.moveTo(-48, -182);
  g.lineTo(-16, -182);
  g.moveTo(4, -182);
  g.lineTo(18, -182);
  g.stroke();
  corners(g, [[-14, -260], [14, -260], [10, -200], [-10, -200]]);
  out(g, PAPER, 5);
  blob(g, [[-78, -34], [0, -62], [78, -34], [0, -22]], null, 15);
  for (const s of [-1, 1]) round(g, s * 74, -36, 22, 20, PAPER, 8);
  // Nose with its number.
  blob(g, [[-64, -26], [64, -26], [96, 64], [0, 86], [-96, 64]], PAPER);
  g.fillStyle = INK;
  g.font = '900 74px "Arial Black", "Helvetica Neue", sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('47', 0, 24);
  g.beginPath();
  g.roundRect(-140, 62, 280, 30, 14);
  out(g, INK, 6);
  g.restore();
}

/** Gables of a street, from left to right. */
function street(g: Pen, y: number, w: number, from: number, tall: number): void {
  let x = from;
  for (let i = 0; x < w; i++) {
    const wide = 72 + 26 * Math.abs(Math.sin(i * 2.3));
    const high = tall * (0.8 + 0.35 * Math.abs(Math.sin(i * 1.7 + 1)));
    const top: [number, number][] = [[x, y]];
    const steps = 4;
    for (let s = 0; s <= steps; s++) {
      const a = x + (wide / 2) * (s / (steps + 0.6));
      const h = y - high - (high * 0.34 * s) / steps;
      if (s > 0) top.push([a, h + (high * 0.34) / steps]);
      top.push([a, h]);
    }
    const mirrored = top.slice(1).map(([a, h]): [number, number] => [2 * x + wide - a, h]).reverse();
    corners(g, [...top, ...mirrored, [x + wide, y]]);
    out(g, i % 2 ? GREY : PAPER, 7);
    for (let r = 0; r * 48 < high - 40; r++) for (const c of [0.28, 0.72]) block(g, x + wide * c - 10, y - high + 12 + r * 48, 20, 28, INK, 3);
    x += wide;
  }
}

const SCENES: readonly ((g: Pen, w: number, h: number) => void)[] = [
  (g, w, h) => {
    rays(g, w * 0.5, h * 0.42, 130, 64, w, h);
    kart(g, w * 0.42, h * 0.76, 1.14, -0.07);
    shout(g, 'VROEM!', w * 0.66, 76, 104, PAPER, -0.08);
  },
  (g, w, h) => {
    g.fillStyle = GREY;
    g.fillRect(0, 0, w, h);
    bang(g, w / 2, h / 2, w * 0.56, h * 0.6, 17, PAPER, 11, 3);
    shout(g, 'SPA', w * 0.34, h * 0.3, 136, GREY, -0.07);
    shout(g, 'BRACE', w * 0.53, h * 0.62, 150, GREY, -0.07);
    g.save();
    g.translate(w * 0.5, h * 0.9);
    g.rotate(-0.05);
    block(g, -214, -27, 428, 54, INK, 0);
    g.fillStyle = PAPER;
    g.font = '900 34px "Arial Black", "Helvetica Neue", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('STRIP OP WIELEN', 0, 2, 400);
    g.restore();
  },
  (g, w, h) => {
    blob(g, [[-20, h * 0.7], [w * 0.3, h * 0.6], [w * 0.7, h * 0.66], [w + 30, h * 0.58], [w + 30, h + 30], [-20, h + 30]], GREY);
    for (let k = 0; k < 9; k++) stroke(g, [[30 + k * 74, h - 20 - (k % 3) * 24], [38 + k * 74, h - 44 - (k % 3) * 24]], 6);
    g.save();
    g.translate(18, h - 408);
    g.scale(0.84, 0.84);
    cow(g);
    g.restore();
    says(g, 'MEUH?', w * 0.78, h * 0.25, 220, 128, [w * 0.45, h * 0.36], 50);
  },
  (g, w, h) => {
    for (let x = 0; x < w; x += 72) block(g, x, -10, 36, h * 0.24, x % 144 === 0 ? INK : GREY, 0);
    stroke(g, [[0, h * 0.24], [w, h * 0.24]], 9);
    g.save();
    g.translate(w * 0.36, h - 412);
    g.scale(0.88, 0.88);
    baker(g);
    g.restore();
    block(g, -10, h * 0.84, w + 20, h * 0.2, PAPER);
    for (let k = 0; k < 4; k++) waffle(g, 54 + k * 96, h * 0.8, 74, 52, 0);
    says(g, 'GOEIEMORGEN!', w * 0.25, h * 0.46, 274, 104, [w * 0.55, h * 0.48], 30);
  },
  (g, w, h) => {
    g.fillStyle = GREY;
    g.fillRect(0, 0, w, h);
    round(g, w * 0.78, h * 0.3, 74, 74, PAPER, 9);
    // The belfry, seen from the street.
    corners(g, [[226, h], [404, h], [396, 196], [234, 196]]);
    out(g, PAPER);
    corners(g, [[246, 200], [384, 200], [374, 92], [256, 92]]);
    out(g, PAPER);
    for (const x of [246, 314, 384]) {
    corners(g, [[x - 13, 92], [x + 13, 92], [x, 30]]);
    out(g, INK, 5);
  }
    round(g, 315, 264, 42, 42, PAPER, 9);
    stroke(g, [[315, 264], [315, 234]], 8);
    stroke(g, [[315, 264], [336, 274]], 8);
    for (const x of [272, 315, 358]) {
      g.beginPath();
      g.roundRect(x - 13, 114, 26, 66, [13, 13, 0, 0]);
      out(g, INK, 4);
    }
    street(g, h + 8, 236, -28, 118);
    street(g, h + 8, w + 40, 396, 132);
    shout(g, 'BIM BAM!', w * 0.25, 74, 62, PAPER, -0.12);
  },
  (g, w, h) => {
    rays(g, w / 2, h / 2, 220, 46, w, h, 4);
    bang(g, w / 2, h / 2, w * 0.49, h * 0.54, 15, GREY, 10, 2);
    bang(g, w / 2, h / 2, w * 0.38, h * 0.38, 13, PAPER, 8, 5);
    shout(g, 'KRAK!', w / 2, h / 2, 148, PAPER, -0.1);
    for (const [x, y, a] of [[70, 84, 0.5], [574, 92, -0.6], [88, 360, 1.1], [560, 352, 0.2]] as const) {
      g.save();
      g.translate(x, y);
      g.rotate(a);
      block(g, -22, -11, 44, 22, PAPER, 7);
      g.restore();
    }
  },
  (g, w, h) => {
    for (let k = 0; k < 7; k++) stroke(g, [[0, 70 + k * 52], [90 + 50 * Math.abs(Math.sin(k * 2.1)), 70 + k * 52]], 8);
    blob(g, [[-20, h * 0.88], [w * 0.5, h * 0.84], [w + 20, h * 0.88], [w + 20, h + 20], [-20, h + 20]], GREY);
    g.save();
    g.translate(w * 0.13, h - 424);
    g.scale(0.88, 0.88);
    fries(g);
    g.restore();
    says(g, 'AU, HEET!', w * 0.8, h * 0.25, 220, 112, [w * 0.58, h * 0.44], 36);
  },
  (g, w, h) => {
    // Two eyes behind a visor, and a drop of sweat.
    g.fillStyle = GREY;
    g.fillRect(0, 0, w, h);
    blob(g, [[30, 96], [w / 2, 54], [w - 30, 96], [w - 22, 306], [w / 2, 350], [22, 306]], PAPER, 16);
    for (const s of [-1, 1]) {
      const x = w / 2 + s * 130;
      blob(g, [[x - 88, 208], [x - 44, 160], [x + 30, 156], [x + 86, 204], [x + 34, 252], [x - 40, 254]], PAPER, 11);
      round(g, x + 8, 206, 41, 43, INK, 0);
      round(g, x + 22, 192, 12, 12, PAPER, 0);
      blob(g, [[x + s * 96, 104], [x, 128], [x - s * 84, 156], [x - s * 78, 134], [x, 100]], INK, 6);
      for (const d of [0, 1, 2]) stroke(g, [[x - 52 + d * 42, 272 + d * 3], [x - 36 + d * 42, 290 + d * 3]], 5);
    }
    blob(g, [[576, 120], [604, 176], [586, 206], [556, 196], [552, 166]], PAPER, 8);
    g.fillStyle = INK;
    g.fillRect(0, h - 62, w, 62);
    g.fillStyle = PAPER;
    g.font = '900 35px "Arial Black", "Helvetica Neue", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('NOG ÉÉN BOCHT...', w / 2, h - 30);
  },
  (g, w, h) => {
    street(g, h * 0.86, w + 60, -36, 196);
    block(g, -10, h * 0.86, w + 20, h * 0.2, GREY);
    g.save();
    g.translate(w * 0.17, h - 420);
    g.scale(0.87, 0.87);
    rainman(g);
    g.restore();
    g.strokeStyle = INK;
    g.lineWidth = 4;
    for (let k = 0; k < 90; k++) {
      const x = (k * 137.5) % (w + 80);
      const y = (k * 71.3) % (h - 30);
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x - 12, y + 36);
      g.stroke();
    }
    says(g, 'ALWEER.', w * 0.82, h * 0.22, 196, 100, [w * 0.6, h * 0.34], 38);
  },
  (g, w, h) => {
    rays(g, w / 2, h * 0.5, 190, 70, w, h, 8);
    bang(g, w / 2, h * 0.5, w * 0.46, h * 0.47, 19, PAPER, 11, 6);
    shout(g, 'EINDE', w / 2, h * 0.42, 142, GREY, -0.05);
    g.fillStyle = INK;
    g.font = '900 38px "Arial Black", "Helvetica Neue", sans-serif';
    g.textAlign = 'center';
    g.fillText('of toch niet?', w / 2, h * 0.71);
  },
  (g, w, h) => {
    street(g, h * 0.78, w + 60, -60, 210);
    // The tram to the coast.
    g.beginPath();
    g.roundRect(56, 122, 520, 216, 30);
    out(g, PAPER, 11);
    block(g, 60, 262, 512, 46, GREY, 7);
    for (let k = 0; k < 5; k++) {
      g.beginPath();
      g.roundRect(84 + k * 96, 158, 76, 82, 10);
      out(g, INK, 6);
      round(g, 122 + k * 96, 214, 17, 21, PAPER, 4);
    }
    for (const x of [150, 220, 410, 480]) round(g, x, 344, 25, 25, INK, 7);
    for (const x of [150, 220, 410, 480]) round(g, x, 344, 8, 8, PAPER, 0);
    stroke(g, [[290, 120], [330, 64], [380, 38]], 9);
    stroke(g, [[0, 36], [w, 40]], 6);
    stroke(g, [[0, 372], [w, 372]], 8);
    round(g, 556, 290, 13, 13, PAPER, 7);
    shout(g, 'TRING!', w * 0.76, 86, 70, PAPER, 0.09);
  },
  (g, w, h) => {
    blob(g, [[-20, h * 0.34], [w * 0.4, h * 0.3], [w + 20, h * 0.4], [w + 20, h + 20], [-20, h + 20]], GREY, 9);
    for (let k = 0; k < 10; k++) stroke(g, [[w * 0.5 - 20 + k * 2, h * 0.36], [w * (k / 9) * 1.5 - w * 0.25, h + 10]], 4);
    kart(g, w * 0.8, h * 0.46, 0.4, 0.06);
    kart(g, w * 0.58, h * 0.58, 0.62, -0.04);
    kart(g, w * 0.25, h * 0.84, 1, -0.1);
    shout(g, 'TUUUT', w * 0.3, 62, 76, PAPER, -0.05);
  },
  (g, w, h) => {
    // The moon over the roofs.
    g.fillStyle = INK;
    g.fillRect(0, 0, w, h);
    round(g, w * 0.7, h * 0.34, 104, 104, PAPER, 0);
    for (const [x, y, q] of [[-38, -22, 18], [30, 26, 26], [10, -50, 11]] as const) round(g, w * 0.7 + x, h * 0.34 + y, q, q * 0.8, GREY, 0);
    g.fillStyle = PAPER;
    for (let k = 0; k < 40; k++) g.fillRect((k * 137.5) % w, (k * 53.7) % (h * 0.6), 4 + (k % 3) * 2, 4 + (k % 3) * 2);
    street(g, h + 8, w + 40, -30, 128);
    g.save();
    g.translate(w * 0.5, h * 0.3);
    g.scale(0.42, 0.42);
    cat(g);
    g.restore();
    shout(g, 'MIAUW', w * 0.24, 74, 70, PAPER, -0.08);
  },
  (g, w, h) => {
    // All askew through the bend, in its own smoke.
    rays(g, w * 0.3, h * 0.9, 240, 46, w, h, 2);
    for (const [x, y, q] of [[70, 350, 74], [150, 390, 66], [30, 270, 52], [228, 398, 50], [128, 310, 46]] as const) blob(g, Array.from({ length: 8 }, (_, k): [number, number] => [x + Math.cos(k * 0.785) * q * (k % 2 ? 0.86 : 1.06), y + Math.sin(k * 0.785) * q * (k % 2 ? 0.86 : 1.06)]), x % 4 ? GREY : PAPER, 8);
    kart(g, w * 0.66, h * 0.74, 1, -0.26);
    shout(g, 'SKRIEEE!', w * 0.5, 70, 104, PAPER, 0.05);
  },
  (g, w, h) => {
    for (let k = 0; k < 9; k++) stroke(g, [[w * 0.14 + k * 52, h], [w * 0.2 + k * 50, h * 0.66 - 24 * Math.sin(k)]], 9);
    bang(g, w * 0.54, h * 0.46, w * 0.42, h * 0.5, 16, GREY, 10, 4);
    kart(g, w * 0.54, h * 0.62, 0.92, 0.12);
    shout(g, 'HOPLA!', w * 0.27, 66, 88, PAPER, -0.1);
  },
  (g, w, h) => {
    // Right through the ink.
    bang(g, w / 2, h * 0.8, w * 0.54, h * 0.72, 21, INK, 8, 7);
    for (const [x, y, q] of [[60, 120, 20], [150, 52, 13], [560, 90, 24], [480, 40, 12], [608, 210, 15], [36, 236, 12], [330, 30, 15]] as const) round(g, x, y, q, q * 1.2, INK, 0);
    kart(g, w * 0.5, h * 0.84, 0.94, 0);
    shout(g, 'PLETS!', w * 0.5, 82, 112, PAPER, -0.05);
  },
];

/** A canvas as one value per point, with smaller copies. */
function printed(canvas: HTMLCanvasElement): DataTexture {
  const { width, height } = canvas;
  const { data } = canvas.getContext('2d')!.getImageData(0, 0, width, height);
  const ink = new Uint8Array(width * height);
  // Row 0 of a texture is at the bottom.
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) ink[(height - 1 - y) * width + x] = data[(y * width + x) * 4]!;
  const texture = new DataTexture(ink, width, height, RedFormat);
  texture.anisotropy = 8;
  ownMipmaps(texture, 1);
  return texture;
}

function board(width: number, height: number, back: string | null): [HTMLCanvasElement, Pen] {
  const canvas = document.createElement('canvas');
  Object.assign(canvas, { width, height });
  const g = canvas.getContext('2d', { willReadFrequently: true })!;
  if (back) {
    g.fillStyle = back;
    g.fillRect(0, 0, width, height);
  }
  return [canvas, g];
}

/** All panels on one sheet. */
export function panels(): DataTexture {
  const { cols, rows, wide, high } = PANELS;
  const [canvas, g] = board(cols * wide, rows * high, PAPER);
  SCENES.forEach((draw, i) => {
    g.save();
    g.beginPath();
    g.rect((i % cols) * wide, Math.floor(i / cols) * high, wide, high);
    g.clip();
    g.translate((i % cols) * wide, Math.floor(i / cols) * high);
    draw(g, wide, high);
    g.restore();
  });
  return printed(canvas);
}

/** Figures to cut out. Nothing at all is 0; what is printed runs from a third, for ink, up to 1, for paper. */
export function figures(): DataTexture {
  const { cols, rows, size } = FIGURES;
  const [canvas, g] = board(cols * size, rows * size, null);
  [cow, baker, fries, rainman, fan, pigeon, balloon('SNELLER!', 62), balloon('PAS OP!', 72), cat, runner, arrow, star].forEach((draw, i) => {
    g.save();
    g.beginPath();
    g.rect((i % cols) * size, Math.floor(i / cols) * size, size, size);
    g.clip();
    g.translate((i % cols) * size, Math.floor(i / cols) * size);
    draw(g);
    g.restore();
  });
  const all = g.getImageData(0, 0, canvas.width, canvas.height);
  const { data } = all;
  for (let i = 0; i < data.length; i += 4) {
    data[i] = Math.round((data[i + 3]! / 255) * (85 + (data[i]! * 170) / 255));
    data[i + 3] = 255;
  }
  g.putImageData(all, 0, 0);
  return printed(canvas);
}

/** What one hears in a comic, in colour. */
export function words(): Picture {
  const { cols, rows, wide, high } = WORDS;
  const [canvas, g] = board(cols * wide, rows * high, null);
  ([['VROEM!', '#ffd21f', '#e0301e', 104], ['KRAK!', '#f26a1b', '#ffe14a', 118], ['PIEEEP', '#37a7dd', '#ffffff', 92], ['BOING!', '#ef4b6c', '#ffe14a', 100],
    ['VROOAAR!', '#e0301e', '#ffd21f', 78], ['KAPOW!', '#ffd21f', '#e0301e', 92], ['SKRIEEE!', '#ffffff', '#37a7dd', 84], ['BOEM!', '#e0301e', '#ffffff', 116],
    ['PLETS!', '#37a7dd', '#ffe14a', 104], ['ZOEF!', '#58b947', '#ffffff', 112], ['RATSJ!', '#ffffff', '#e0301e', 104], ['HOPLA!', '#9a55c4', '#ffe14a', 96]] as const).forEach(([text, star, letters, size], i) => {
    g.save();
    g.translate((i % cols) * wide, Math.floor(i / cols) * high);
    bang(g, wide / 2, high / 2, wide * 0.47, high * 0.47, 15, star, 9, i * 3 + 1);
    shout(g, text, wide / 2 - 6, high / 2, size, letters, -0.07, 0.07);
    g.restore();
  });
  return new Picture(canvas, SRGBColorSpace, 4);
}
