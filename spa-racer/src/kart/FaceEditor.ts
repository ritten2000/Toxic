import { comic, FACE, FEATURES, LOOKS, loadPicture, newFace, type Look } from './Face.ts';

/** Longest side at which a photo is kept while it is being placed. */
const PHOTO = 1400;

export interface FaceChoice {
  /** The finished comic, or null to drive with the ordinary helmet again. */
  readonly face: HTMLCanvasElement | null;
}

/** Takes a photo, lets the player put it behind an oval, and shows the comic next to it at once. */
export class FaceEditor {
  onDone: (choice: FaceChoice | null) => void = () => undefined;
  private readonly root = document.createElement('div');
  private readonly stage = document.createElement('canvas');
  private readonly result = newFace();
  private readonly input = document.createElement('input');
  private readonly zoom = document.createElement('input');
  private readonly note = document.createElement('p');
  private readonly work: HTMLElement;
  private readonly use: HTMLButtonElement;
  private readonly pick: HTMLButtonElement;
  private photo: HTMLCanvasElement | null = null;
  private look: Look = 'comic';
  /** Middle of the picture in the photo, how many photo pixels go into the width of the face, and its turn. */
  private x = 0;
  private y = 0;
  private span = 1;
  private turn = 0;
  private readonly fingers = new Map<number, [number, number]>();
  private timer = 0;

  constructor(parent: HTMLElement, wearing: boolean) {
    const { root, stage, input, zoom, note } = this;
    const el = <K extends keyof HTMLElementTagNameMap>(tag: K, className: string, into: HTMLElement, text = ''): HTMLElementTagNameMap[K] => {
      const node = document.createElement(tag);
      node.className = className;
      node.textContent = text;
      into.appendChild(node);
      return node;
    };
    const button = (label: string, into: HTMLElement, run: () => void, primary = false): HTMLButtonElement => {
      const b = el('button', primary ? 'primary' : '', into, label);
      b.type = 'button';
      b.addEventListener('click', run);
      return b;
    };
    root.className = 'sheet face-editor';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-label', 'Your face');
    const box = el('form', '', root);
    box.addEventListener('submit', (event) => event.preventDefault());
    const head = el('div', 'face-head', box);
    el('h2', '', head, 'Your face in the kart');
    note.textContent = 'Take a selfie from the front, in good light. The photo stays on this device.';
    head.appendChild(note);
    this.work = el('div', 'face-work', box);
    this.work.hidden = true;
    stage.width = FACE.width;
    stage.height = FACE.height;
    stage.className = 'face-stage';
    stage.setAttribute('aria-label', 'Drag your face into the oval');
    this.work.append(stage, this.result);
    this.result.className = 'face-result';
    const side = el('div', 'face-side', this.work);
    const looks = el('div', 'row', side);
    const all = LOOKS.map(([id, label]) => {
      const b = button(label, looks, () => {
        this.look = id;
        all.forEach((other) => other.setAttribute('aria-pressed', String(other === b)));
        this.redraw(0);
      });
      b.setAttribute('aria-pressed', String(id === this.look));
      return b;
    });
    const size = el('label', '', side);
    el('span', '', size, 'Size');
    Object.assign(zoom, { type: 'range', min: '0', max: '1', step: '0.005' });
    size.appendChild(zoom);
    zoom.addEventListener('input', () => {
      this.span = this.spanAt(1 - Number(zoom.value));
      this.redraw();
    });
    // Without `capture` a phone offers both the camera and the photos already taken.
    Object.assign(input, { type: 'file', accept: 'image/*', hidden: true });
    input.addEventListener('change', () => void this.open());
    root.appendChild(input);
    const row = el('div', 'row face-buttons', box);
    this.use = button('Use this face', row, () => {
      this.draw();
      this.close({ face: this.result });
    }, true);
    this.use.hidden = true;
    this.pick = button('Take a selfie', row, () => {
      input.value = '';
      input.click();
    }, true);
    if (wearing) button('Remove my face', row, () => this.close({ face: null }));
    button('Cancel', row, () => this.close(null));
    this.drag();
    parent.appendChild(root);
  }

  private close(choice: FaceChoice | null): void {
    clearTimeout(this.timer);
    this.root.remove();
    // Nothing of the photo stays behind.
    if (this.photo) this.photo.width = this.photo.height = 0;
    this.photo = null;
    this.onDone(choice);
  }

  private async open(): Promise<void> {
    const file = this.input.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    try {
      const image = await loadPicture(url);
      const scale = Math.min(1, PHOTO / Math.max(image.naturalWidth, image.naturalHeight));
      const photo = document.createElement('canvas');
      photo.width = Math.round(image.naturalWidth * scale);
      photo.height = Math.round(image.naturalHeight * scale);
      photo.getContext('2d')!.drawImage(image, 0, 0, photo.width, photo.height);
      this.photo = photo;
      this.x = photo.width / 2;
      this.y = photo.height * (photo.height > photo.width ? 0.46 : 0.5);
      this.turn = 0;
      this.span = Math.min(photo.width, photo.height) * 0.56;
      this.zoom.value = String(1 - this.shareOf(this.span));
      this.work.hidden = this.use.hidden = false;
      this.pick.textContent = 'Other photo';
      this.pick.classList.remove('primary');
      this.root.classList.add('placing');
      this.note.textContent = 'Drag and pinch until your eyes and mouth are on the lines.';
      this.redraw(0);
    } catch {
      this.note.textContent = 'This picture cannot be opened. Try another one.';
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  /** From a tight crop to the whole photo, evenly to the eye. */
  private limits(): readonly [number, number] {
    const small = Math.min(this.photo!.width, this.photo!.height);
    return [small * 0.09, small * 1.25];
  }

  private spanAt(share: number): number {
    const [low, high] = this.limits();
    return low * (high / low) ** share;
  }

  private shareOf(span: number): number {
    const [low, high] = this.limits();
    return Math.log(span / low) / Math.log(high / low);
  }

  private drag(): void {
    const { stage, fingers } = this;
    const at = (event: PointerEvent): [number, number] => {
      const r = stage.getBoundingClientRect();
      return [((event.clientX - r.left) / r.width) * FACE.width, ((event.clientY - r.top) / r.height) * FACE.height];
    };
    const lift = (event: PointerEvent): void => void fingers.delete(event.pointerId);
    stage.addEventListener('pointerdown', (event) => {
      stage.setPointerCapture(event.pointerId);
      fingers.set(event.pointerId, at(event));
    });
    stage.addEventListener('pointermove', (event) => {
      const old = fingers.get(event.pointerId);
      if (!old || !this.photo) return;
      const now = at(event);
      const other = [...fingers].find(([id]) => id !== event.pointerId)?.[1];
      // The middle of the fingers carries the photo along.
      const share = other ? 0.5 : 1;
      this.shift((now[0] - old[0]) * share, (now[1] - old[1]) * share);
      if (other) {
        const before = [old[0] - other[0], old[1] - other[1]] as const;
        const after = [now[0] - other[0], now[1] - other[1]] as const;
        const [low, high] = this.limits();
        this.span = Math.min(high, Math.max(low, (this.span * Math.hypot(...before)) / Math.max(1, Math.hypot(...after))));
        const angle = Math.atan2(after[1], after[0]) - Math.atan2(before[1], before[0]);
        this.turn += Math.atan2(Math.sin(angle), Math.cos(angle));
        this.zoom.value = String(1 - this.shareOf(this.span));
      }
      fingers.set(event.pointerId, now);
      this.redraw();
    });
    stage.addEventListener('pointerup', lift);
    stage.addEventListener('pointercancel', lift);
    stage.addEventListener('wheel', (event) => {
      if (!this.photo) return;
      event.preventDefault();
      const [low, high] = this.limits();
      this.span = Math.min(high, Math.max(low, this.span * Math.exp(event.deltaY * 0.0015)));
      this.zoom.value = String(1 - this.shareOf(this.span));
      this.redraw();
    }, { passive: false });
  }

  private shift(dx: number, dy: number): void {
    const photo = this.photo!;
    const k = this.span / FACE.width;
    const [sin, cos] = [Math.sin(this.turn), Math.cos(this.turn)];
    this.x = Math.min(photo.width, Math.max(0, this.x - (dx * cos + dy * sin) * k));
    this.y = Math.min(photo.height, Math.max(0, this.y - (dy * cos - dx * sin) * k));
  }

  private place(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
    const g = canvas.getContext('2d', { willReadFrequently: true })!;
    const k = FACE.width / this.span;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = '#8a7466';
    g.fillRect(0, 0, FACE.width, FACE.height);
    g.imageSmoothingQuality = 'high';
    g.translate(FACE.width / 2, FACE.height / 2);
    g.rotate(this.turn);
    g.scale(k, k);
    g.drawImage(this.photo!, -this.x, -this.y);
    g.setTransform(1, 0, 0, 1, 0, 0);
    return g;
  }

  /** The guide follows the finger; the comic comes when it rests for a moment. */
  private redraw(wait = 90): void {
    if (!this.photo) return;
    const { width: w, height: h } = FACE;
    const g = this.place(this.stage);
    g.fillStyle = 'rgb(11 13 16 / 0.62)';
    g.beginPath();
    g.rect(0, 0, w, h);
    g.ellipse(w / 2, h / 2, w * 0.44, h * 0.455, 0, 0, Math.PI * 2, true);
    g.fill();
    g.strokeStyle = '#f5c427';
    g.lineWidth = 2.5;
    g.beginPath();
    g.ellipse(w / 2, h / 2, w * 0.44, h * 0.455, 0, 0, Math.PI * 2);
    g.stroke();
    g.setLineDash([7, 7]);
    g.beginPath();
    for (const s of [-1, 1]) {
      const x = w * (0.5 + s * FEATURES.eye);
      g.moveTo(x + 34, h * FEATURES.eyes);
      g.ellipse(x, h * FEATURES.eyes, 34, 20, 0, 0, Math.PI * 2);
    }
    g.moveTo(w * 0.33, h * FEATURES.mouth);
    g.lineTo(w * 0.67, h * FEATURES.mouth);
    g.stroke();
    g.setLineDash([]);
    clearTimeout(this.timer);
    this.timer = window.setTimeout(() => this.draw(), wait);
  }

  private draw(): void {
    clearTimeout(this.timer);
    if (!this.photo) return;
    this.place(this.result);
    comic(this.result, this.look);
  }
}
