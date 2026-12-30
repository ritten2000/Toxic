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
  /** Set by the game; shows the grid, from where the race starts. */
  onGrid: () => void = () => undefined;
  /** Name shown for your own car. */
  driver = '';
  private readonly board = document.createElement('div');
  private readonly rows: Row[] = [];
  private readonly lights = document.createElement('div');
  private readonly gridButton = document.createElement('button');
  /** Friends are known by their name instead of by three letters. */
  named = false;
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
    this.gridButton.textContent = 'End qualifying';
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
    this.lights.hidden = !grid || race.touring;
    if (grid && this.shown !== race.lights) {
      this.shown = race.lights;
      [...this.lights.children].forEach((light, i) => light.classList.toggle('on', i < race.lights));
    }
    this.timer -= dt;
    if (this.timer > 0) return;
    this.timer = 0.25;
    this.board.classList.toggle('named', this.named);
    this.board.hidden = !race.active || race.order.length < 2;
    this.gridButton.hidden = race.phase !== 'qualifying' && !race.touring;
    set(this.gridButton, race.touring ? 'Skip' : 'End qualifying');
    const me = race.player;
    if (!me) return;
    // The leader, then the cars around you.
    const n = race.order.length;
    const first = Math.max(1, Math.min(me.position - 3, n - ROWS + 1));
    this.rows.forEach((row, i) => {
      const e = race.order[i === 0 ? 0 : first + i - 1];
      row.root.hidden = !e;
      if (!e) return;
      row.root.classList.toggle('me', e === me);
      row.root.classList.toggle('cut', i === 0 && first > 1);
      set(row.position, String(e.position));
      set(row.name, code(e.car === null ? this.driver || 'you' : e.name, this.named ? 9 : 3));
      row.chip.style.background = LIVERIES[e.livery].coats.body.color;
      set(row.gap, this.gap(race, e, me));
    });
  }

  private gap(race: RaceWeekend, e: Entry, me: Entry): string {
    if (race.phase === 'qualifying') return Number.isFinite(e.qualifying) ? formatTime(e.qualifying) : 'no time';
    if (race.phase === 'grid') return '';
    if (e.out > 0) return 'out';
    if (e.racer.pitting) return 'pit';
    if (e === me) return e.finish > 0 ? 'finished' : '';
    const seconds = race.gap(e, me);
    return `${seconds >= 0 ? '−' : '+'}${Math.abs(seconds).toFixed(1)}`;
  }
}

/** Some letters for a car, from the name of the driver or the livery. */
function code(name: string, letters: number): string {
  return letters > 3 ? name.slice(0, letters).trim() : name.replace(/\s/g, '').slice(0, letters).toUpperCase();
}

function set(node: HTMLElement, text: string): void {
  if (node.textContent !== text) node.textContent = text;
}
