import { BoxGeometry, CylinderGeometry, Group, Mesh, MeshStandardMaterial, PlaneGeometry, SRGBColorSpace, type Material } from 'three';
import { Picture } from '../core/Picture.ts';
import { Kit } from './Parts.ts';

export interface BoardText {
  readonly title: string;
  readonly lines: readonly { readonly text: string; readonly done: boolean }[];
}

const SIZE = { wide: 1.62, high: 1.02, foot: 0.86 } as const;
const PIXELS = 1024;
const HAND = '"Marker Felt", "Chalkboard SE", "Segoe Print", "Comic Sans MS", cursive';

/** A whiteboard on wheels, on which the engineer writes what has to be done. */
export class Whiteboard {
  readonly group = new Group();
  private readonly face = new MeshStandardMaterial({ roughness: 0.3, metalness: 0 });
  private written = '';

  constructor(frame: Material) {
    const { wide, high, foot } = SIZE;
    const kit = new Kit().box([wide + 0.07, high + 0.07, 0.035], [0, foot + high / 2, 0], 0xb4b8bb, true).box([wide * 0.7, 0.025, 0.09], [0, foot - 0.05, 0.05], 0xb4b8bb, true);
    for (const side of [1, -1]) {
      const x = side * (wide / 2 + 0.06);
      kit.box([0.045, foot + high * 0.75, 0.045], [x, (foot + high * 0.75) / 2, 0], 0x8d9195, true).box([0.05, 0.04, 0.62], [x, 0.09, 0], 0x8d9195, true);
      for (const z of [0.27, -0.27]) kit.add(new CylinderGeometry(0.045, 0.045, 0.03, 12).rotateZ(Math.PI / 2).translate(x, 0.045, z), 0x17181a, 0, 0.7);
    }
    for (const [i, colour] of [0x1a1c1f, 0xb3221c, 0x1d5fae].entries()) kit.add(new BoxGeometry(0.13, 0.018, 0.018).translate(-0.3 + i * 0.17, foot - 0.028, 0.06), colour, 0, 0.5);
    const stand = new Mesh(kit.build(), frame);
    stand.castShadow = stand.receiveShadow = true;
    const face = new Mesh(new PlaneGeometry(wide, high).translate(0, foot + high / 2, 0.019), this.face);
    face.receiveShadow = true;
    this.group.name = 'Whiteboard';
    this.group.add(stand, face);
  }

  write(text: BoardText): void {
    const key = JSON.stringify(text);
    if (key === this.written) return;
    this.written = key;
    const canvas = document.createElement('canvas');
    canvas.width = PIXELS;
    canvas.height = Math.round((PIXELS * SIZE.high) / SIZE.wide);
    const g = canvas.getContext('2d')!;
    g.fillStyle = '#f4f5f3';
    g.fillRect(0, 0, canvas.width, canvas.height);
    // What was wiped off before.
    g.fillStyle = 'rgb(60 80 110 / 0.035)';
    for (let i = 0; i < 6; i++) g.fillRect(90 + ((i * 317) % 520), 90 + i * 84, 330, 34);
    g.textBaseline = 'alphabetic';
    g.fillStyle = '#b3221c';
    g.font = `700 116px ${HAND}`;
    g.fillText(text.title, 52, 128, PIXELS - 104);
    g.strokeStyle = '#b3221c';
    g.lineWidth = 7;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(54, 156);
    g.quadraticCurveTo(260, 146, Math.min(PIXELS - 60, 80 + g.measureText(text.title).width), 153);
    g.stroke();
    let y = 262;
    for (const { text: line, done } of text.lines) {
      g.font = `700 72px ${HAND}`;
      const rows = wrap(g, line, PIXELS - 170);
      if (y + (rows.length - 1) * 76 > canvas.height - 24) break;
      g.strokeStyle = '#1a1c1f';
      g.lineWidth = 6;
      g.strokeRect(56, y - 44, 46, 46);
      if (done) {
        g.strokeStyle = '#1b8f45';
        g.lineWidth = 12;
        g.beginPath();
        g.moveTo(62, y - 26);
        g.lineTo(80, y - 6);
        g.lineTo(118, y - 60);
        g.stroke();
      }
      g.fillStyle = done ? '#7d838a' : '#12305f';
      for (const row of rows) {
        g.fillText(row, 136, y);
        y += 76;
      }
      y += 26;
    }
    this.face.map?.dispose();
    this.face.map = new Picture(canvas, SRGBColorSpace, 8);
    this.face.needsUpdate = true;
  }
}

/** Splits a sentence over as many rows as it needs. */
function wrap(g: CanvasRenderingContext2D, text: string, width: number): string[] {
  const rows = [''];
  for (const word of text.split(' ')) {
    const longer = `${rows.at(-1)!} ${word}`.trim();
    if (g.measureText(longer).width <= width || rows.at(-1) === '') rows[rows.length - 1] = longer;
    else rows.push(word);
  }
  return rows;
}
