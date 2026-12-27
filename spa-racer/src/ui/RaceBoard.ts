import { LIVERIES } from '../cars/Liveries.ts';
import { formatTime } from '../physics/LapTiming.ts';
import type { Entry, RaceWeekend } from '../race/RaceWeekend.ts';

const ROWS = 5;

interface Row {
  readonly root: HTMLElement;
  readonly position: HTMLElement;
  readonly chip: HTMLElement;
  readonly name: HTMLElement;
  readonly gap: HTMLElement;
}

/** Frameless race information: the cars around you, the start lights and the button that ends qualifying. */
export class RaceBoard {
  /** Set by the game; ends qualifying. */
  onGrid: () => void = () => undefined;
  private readonly board = document.createElement('div');
  private readonly rows: Row[] = [];
  private readonly lights = document.createElement('div');
  private readonly gridButton = document.createElement('button');
  private timer = 0;
  private shown = -1;

  constructor(parent: HTMLElement) {
    this.board.className = 'board';
    this.board.hidden = true;
    for (let i = 0; i < ROWS; i++) {
      const root = document.createElement('div');
      const [position, chip, name, gap] = ['b', 'i', 'span', 'span'].map((tag) => root.appendChild(document.createElement(tag))) as [HTMLElement, HTMLElement, HTMLElement, HTMLElement];
      gap.className = 'gap';
      this.board.appendChild(root);
      this.rows.push({ root, position, chip, name, gap });
    }
    this.lights.className = 'lights';
    this.lights.setAttribute('role', 'img');
    this.lights.setAttribute('aria-label', 'Start lights');
    this.lights.hidden = true;
    for (let i = 0; i < 5; i++) this.lights.appendChild(document.createElement('i'));
    this.gridButton.className = 'to-grid';
    this.gridButton.textContent = 'To the grid';
    this.gridButton.hidden = true;
    this.gridButton.addEventListener('click', () => this.onGrid());
    parent.append(this.board, this.lights, this.gridButton);
  }

  /** Shows the next state at once instead of at the next tick. */
  refresh(): void {
    this.timer = 0;
  }

  update(dt: number, race: RaceWeekend): void {
    const grid = race.phase === 'grid';
    this.lights.hidden = !grid;
    if (grid && this.shown !== race.lights) {
      this.shown = race.lights;
      [...this.lights.children].forEach((light, i) => light.classList.toggle('on', i < race.lights));
    }
    this.timer -= dt;
    if (this.timer > 0) return;
    this.timer = 0.25;
    this.board.hidden = !race.active;
    this.gridButton.hidden = race.phase !== 'qualifying';
    const me = race.player;
    if (!me) return;
    // The leader, then the cars around you.
    const n = race.order.length;
    const first = Math.min(Math.max(1, me.position - 3), n - ROWS + 1);
    this.rows.forEach((row, i) => {
      const e = race.order[i === 0 ? 0 : first + i - 1]!;
      row.root.classList.toggle('me', e === me);
      row.root.classList.toggle('cut', i === 0 && first > 1);
      set(row.position, String(e.position));
      set(row.name, code(e));
      row.chip.style.background = LIVERIES[e.livery].coats.body.color;
      set(row.gap, this.gap(race, e, me));
    });
  }

  private gap(race: RaceWeekend, e: Entry, me: Entry): string {
    if (race.phase === 'qualifying') return Number.isFinite(e.qualifying) ? formatTime(e.qualifying) : 'no time';
    if (race.phase === 'grid') return '';
    if (e.racer.pitting) return 'pit';
    if (e === me) return e.finish > 0 ? 'finished' : '';
    const seconds = race.gap(e, me);
    return `${seconds >= 0 ? '−' : '+'}${Math.abs(seconds).toFixed(1)}`;
  }
}

/** Three letters for a car, from its livery name. */
function code(e: Entry): string {
  return e.car === null ? 'YOU' : LIVERIES[e.livery].name.replace(/\s/g, '').slice(0, 3).toUpperCase();
}

function set(node: HTMLElement, text: string): void {
  if (node.textContent !== text) node.textContent = text;
}
