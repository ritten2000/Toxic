import { Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace } from 'three';
import { Picture } from '../core/Picture.ts';

const [W, H] = [384, 216];
const FONT = '"Helvetica Neue", Arial, sans-serif';

export interface ScreenRow {
  readonly name: string;
  readonly number: number;
  readonly colour: string;
  readonly me: boolean;
}

/** The screen above the line: lamps before the start, the order during the race. Drawn again only when it changes. */
export class KartScreen {
  readonly mesh: Mesh;
  private readonly g: CanvasRenderingContext2D;
  private readonly picture: Picture;
  private shown = '';

  constructor(width: number) {
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    this.g = canvas.getContext('2d', { willReadFrequently: true })!;
    this.picture = new Picture(canvas, SRGBColorSpace, 4);
    const material = new MeshBasicMaterial({ map: this.picture });
    material.color.setScalar(1.25);
    this.mesh = new Mesh(new PlaneGeometry(width, (width * H) / W), material);
    this.mesh.name = 'KartScreen';
  }

  /** `on` red lamps out of three, or all green. */
  lamps(on: number, go: boolean): void {
    if (!this.fresh(`lamps ${go ? 'go' : on}`)) return;
    const { g } = this;
    for (let i = 0; i < 3; i++) {
      g.fillStyle = go ? '#27d860' : i < on ? '#ff2a1c' : '#2a1214';
      g.beginPath();
      g.arc(W / 2 + (i - 1) * 112, 84, 46, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = go ? '#7fd0ff' : '#aeb7c2';
    g.textAlign = 'center';
    g.font = `800 ${go ? 54 : 34}px ${FONT}`;
    g.fillText(go ? 'GO!' : 'SPA BARIKART', W / 2, 178);
    this.picture.refresh();
  }

  /** The order, first at the top. */
  order(title: string, rows: readonly ScreenRow[]): void {
    if (!this.fresh(title + rows.map((r) => r.number + r.name).join())) return;
    const { g } = this;
    g.textAlign = 'left';
    g.fillStyle = '#7fd0ff';
    g.font = `700 24px ${FONT}`;
    g.fillText(title, 16, 22);
    rows.forEach((row, i) => {
      const y = 55 + i * 28;
      if (row.me) {
        g.fillStyle = '#c79a3b';
        g.fillRect(8, y - 14, W - 16, 27);
      }
      g.fillStyle = row.colour;
      g.fillRect(46, y - 10, 9, 19);
      g.fillStyle = row.me ? '#101317' : '#f2f4f6';
      g.font = `700 23px ${FONT}`;
      g.fillText(String(i + 1), 18, y);
      g.fillText(row.name, 68, y, 220);
      g.textAlign = 'right';
      g.fillText(String(row.number), W - 18, y);
      g.textAlign = 'left';
    });
    this.picture.refresh();
  }

  private fresh(key: string): boolean {
    if (key === this.shown) return false;
    this.shown = key;
    this.g.fillStyle = '#05080c';
    this.g.fillRect(0, 0, W, H);
    this.g.textBaseline = 'middle';
    return true;
  }
}
