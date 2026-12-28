export const FILM_VIEWS = [
  { id: 'auto', label: 'Director' }, { id: 'trackside', label: 'Trackside' }, { id: 'heli', label: 'Helicopter' }, { id: 'front', label: 'Driver' },
  { id: 'tcam', label: 'Airbox' }, { id: 'chase', label: 'Chase' },
] as const;
export type FilmView = (typeof FILM_VIEWS)[number]['id'];
const RATES = [1, 0.25, 0.5, 2, 4] as const;

export interface FilmActions {
  play(on: boolean): void;
  seek(time: number): void;
  rate(rate: number): void;
  view(view: FilmView): void;
  close(): void;
}

/** Controls under the replay: play, position, speed and camera. */
export class FilmBar {
  private readonly root = document.createElement('div');
  private readonly play = document.createElement('button');
  private readonly slider = document.createElement('input');
  private readonly clock = document.createElement('span');
  private readonly length: number;
  private readonly act: FilmActions;
  private playing = true;
  private shown = '';

  constructor(parent: HTMLElement, length: number, act: FilmActions) {
    this.length = length;
    this.act = act;
    this.root.className = 'film';
    this.root.setAttribute('role', 'group');
    this.root.setAttribute('aria-label', 'Film');
    this.play.type = 'button';
    this.play.className = 'play';
    this.play.addEventListener('click', () => this.toggle(!this.playing));
    this.slider.type = 'range';
    this.slider.min = '0';
    this.slider.max = String(length);
    this.slider.step = '0.1';
    this.slider.setAttribute('aria-label', 'Position');
    this.slider.addEventListener('input', () => act.seek(Number(this.slider.value)));
    let rate = 0;
    const speed = this.button('1×', () => {
      rate = (rate + 1) % RATES.length;
      act.rate(RATES[rate]!);
      speed.textContent = `${RATES[rate]!}×`;
    });
    speed.setAttribute('aria-label', 'Speed');
    let view = 0;
    const camera = this.button(FILM_VIEWS[0].label, () => {
      view = (view + 1) % FILM_VIEWS.length;
      act.view(FILM_VIEWS[view]!.id);
      camera.textContent = FILM_VIEWS[view]!.label;
    });
    camera.setAttribute('aria-label', 'Camera');
    this.root.append(this.play, this.slider, this.clock, speed, camera, this.button('Close', act.close));
    this.root.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.code === 'Escape') act.close();
    });
    parent.appendChild(this.root);
    this.toggle(true);
    this.play.focus({ preventScroll: true });
  }

  private button(text: string, run: () => void): HTMLButtonElement {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = text;
    b.addEventListener('click', run);
    return b;
  }

  /** Shows play or pause and passes it on. */
  toggle(on: boolean): void {
    this.playing = on;
    this.play.innerHTML = `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${on ? 'M8 5v14M16 5v14' : 'M8 5l11 7-11 7Z'}"/></svg>`;
    this.play.setAttribute('aria-label', on ? 'Pause' : 'Play');
    this.act.play(on);
  }

  update(time: number): void {
    const text = `${clock(time)} / ${clock(this.length)}`;
    if (text === this.shown) return;
    this.shown = text;
    this.clock.textContent = text;
    this.slider.value = String(time);
  }

  close(): void {
    this.root.remove();
  }
}

function clock(t: number): string {
  return `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
}
