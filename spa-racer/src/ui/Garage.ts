import { LIVERIES, LIVERY_IDS, type LiveryId } from '../cars/Liveries.ts';
import { BRAND_COUNT, BRAND_NAMES, sponsorBoards } from '../track/SponsorBoards.ts';

/** Sponsors on the car as cells of the board atlas; -1 leaves the place empty. */
export interface Sponsors {
  /** Sidepods and rear wing. */
  readonly main: number;
  /** Engine cover. */
  readonly second: number;
}

export function isSponsor(value: unknown): value is number {
  return Number.isInteger(value) && Number(value) >= -1 && Number(value) < BRAND_COUNT;
}

export interface GarageRequest {
  readonly livery: LiveryId;
  readonly sponsors: Sponsors;
  /** Label of the button that goes on. */
  readonly next: string;
  setLivery(id: LiveryId): void;
  setSponsors(s: Sponsors): void;
  /** Turns the view; `x` is the distance dragged as a share of the width of the screen. */
  turn(x: number): void;
  done(): void;
  back(): void;
}

function button(label: string, text: string, run: () => void): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = text;
  if (label) b.setAttribute('aria-label', label);
  b.addEventListener('click', run);
  return b;
}

/** Controls below the car while it stands in profile: colours, two sponsors, and on to the track. */
export function openGarage(parent: HTMLElement, request: GarageRequest): void {
  const root = document.createElement('div');
  root.className = 'garage';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-label', 'Your car');
  let { livery, sponsors } = request;
  const redraws: (() => void)[] = [];

  const colours = document.createElement('div');
  colours.className = 'swatches';
  colours.setAttribute('role', 'group');
  colours.setAttribute('aria-label', 'Livery');
  const name = document.createElement('p');
  name.setAttribute('aria-live', 'polite');
  const swatches = LIVERY_IDS.map((id) => {
    const { coats } = LIVERIES[id];
    const b = button(LIVERIES[id].name, '', () => {
      livery = id;
      request.setLivery(id);
      mark();
    });
    const chip = document.createElement('span');
    chip.style.background = `linear-gradient(115deg, ${coats.body.color} 52%, ${coats.secondary.color} 52% 80%, ${coats.accent.color} 80%)`;
    b.appendChild(chip);
    colours.appendChild(b);
    return { b, id };
  });
  const mark = (): void => {
    name.textContent = LIVERIES[livery].name;
    for (const s of swatches) s.b.setAttribute('aria-pressed', String(s.id === livery));
  };

  const row = document.createElement('div');
  row.className = 'choices';
  const stepper = (label: string, key: keyof Sponsors): void => {
    const box = document.createElement('div');
    box.className = 'stepper';
    box.setAttribute('role', 'group');
    box.setAttribute('aria-label', label);
    const caption = document.createElement('span');
    caption.textContent = label;
    const picture = document.createElement('canvas');
    picture.width = 320;
    picture.height = 80;
    picture.setAttribute('role', 'img');
    const draw = (): void => {
      const g = picture.getContext('2d')!;
      const cell = sponsors[key];
      g.clearRect(0, 0, 320, 80);
      picture.setAttribute('aria-label', cell < 0 ? 'No sponsor' : BRAND_NAMES[cell]!);
      if (cell >= 0) {
        sponsorBoards().draw(g, cell, 320, 80);
        return;
      }
      g.fillStyle = '#f2efe6';
      g.font = '600 32px sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('No sponsor', 160, 42);
    };
    const step = (by: number): void => {
      const places = BRAND_COUNT + 1;
      sponsors = { ...sponsors, [key]: ((sponsors[key] + 1 + by + places) % places) - 1 };
      request.setSponsors(sponsors);
      draw();
    };
    box.append(caption, button(`Previous: ${label}`, '‹', () => step(-1)), picture, button(`Next: ${label}`, '›', () => step(1)));
    row.appendChild(box);
    redraws.push(draw);
    draw();
  };
  stepper('Main sponsor', 'main');
  stepper('Second sponsor', 'second');

  // Some designs are pictures that arrive after the start.
  let version = sponsorBoards().texture.version;
  const timer = setInterval(() => {
    const now = sponsorBoards().texture.version;
    if (now !== version) redraws.forEach((draw) => draw());
    version = now;
  }, 300);
  const leave = (run: () => void) => (): void => {
    clearInterval(timer);
    root.remove();
    run();
  };
  const go = button('', request.next, leave(request.done));
  go.className = 'primary';
  const actions = document.createElement('div');
  actions.className = 'actions';
  actions.append(button('', 'Back', leave(request.back)), go);
  row.appendChild(actions);

  let from: number | null = null;
  root.addEventListener('pointerdown', (e) => {
    if (e.target !== root) return;
    from = e.clientX;
    root.setPointerCapture(e.pointerId);
  });
  root.addEventListener('pointermove', (e) => {
    if (from === null) return;
    request.turn((e.clientX - from) / window.innerWidth);
    from = e.clientX;
  });
  for (const type of ['pointerup', 'pointercancel'] as const) root.addEventListener(type, () => (from = null));
  root.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.code === 'Escape') leave(request.back)();
  });

  mark();
  root.append(name, colours, row);
  parent.appendChild(root);
  go.focus({ preventScroll: true });
}
