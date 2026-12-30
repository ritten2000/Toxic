import { BOSS_MOODS, type Verdict } from '../race/Engineer.ts';
import { LIVERIES } from '../cars/Liveries.ts';
import { formatTime } from '../physics/LapTiming.ts';
import { COMPOUND_IDS, COMPOUNDS } from '../physics/Tyres.ts';
import type { TyreChoice } from '../race/PitBox.ts';
import type { GridSlot, ResultLine } from '../race/RaceWeekend.ts';
import type { RaceRecord, RaceWeather } from '../race/Records.ts';
import { WEATHER, type WeatherId } from '../weather/WeatherSystem.ts';
import { Sheet } from './Sheet.ts';

export const RACE_WEATHER: readonly { readonly id: RaceWeather; readonly label: string }[] = [
  ...(Object.keys(WEATHER) as WeatherId[]).map((id) => ({ id, label: WEATHER[id].label })),
  { id: 'changeable', label: 'Changeable' },
];

export const TYRE_CHOICES: readonly { readonly id: TyreChoice; readonly label: string }[] = [
  { id: 'auto', label: 'Automatic' }, ...COMPOUND_IDS.map((id) => ({ id, label: COMPOUNDS[id].label })),
];

export function describeRecord(r: RaceRecord): string {
  return `${r.starts} race${r.starts === 1 ? '' : 's'}, ${r.wins} won, ${r.podiums} on the podium, best P${r.best}`;
}

export interface PauseActions {
  /** A race with a result, a free drive, or just being on track. */
  readonly kind: 'race' | 'free' | 'none';
  readonly setupLabel: string;
  readonly tyres: TyreChoice;
  readonly sound: boolean;
  readonly volume: number;
  readonly music: boolean;
  resume(): void;
  restart(): void;
  finish(): void;
  setup(): void;
  menu(): void;
  /** Loads the new version, or null while this is the newest. */
  readonly update: (() => void) | null;
  map(): void;
  bestLaps(): void;
  setTyres(id: TyreChoice): void;
  setSound(on: boolean): void;
  setVolume(v: number): void;
  setMusic(on: boolean): void;
}

export function openPauseSheet(parent: HTMLElement, act: PauseActions): Sheet {
  const sheet = new Sheet(parent, 'Paused');
  const leave = (run: () => void) => (): void => {
    sheet.close();
    run();
  };
  sheet.onDismiss = leave(act.resume);
  sheet.buttons(
    { label: 'Resume', primary: true, run: leave(act.resume) },
    ...(act.kind === 'free' ? [{ label: 'Finish', run: leave(act.finish) }] : []),
    { label: act.kind === 'race' ? 'Restart the race' : 'New start', run: leave(act.restart) },
    { label: act.setupLabel, run: leave(act.setup) },
    { label: 'Circuit map', run: act.map },
    { label: 'Best laps', run: act.bestLaps },
    { label: act.kind === 'race' ? 'Leave the race' : 'Menu', run: leave(act.menu) },
    ...(act.update ? [{ label: 'Load the new version', run: act.update }] : []),
  );
  sheet.choice(act.kind === 'race' ? 'Tyres at the next stop' : 'Tyres', TYRE_CHOICES, act.tyres, act.setTyres);
  sheet.checkbox('Sound', act.sound, act.setSound);
  sheet.checkbox('Music in the garage', act.music, act.setMusic);
  sheet.range('Volume', act.volume, act.setVolume);
  return sheet;
}

export interface ResultsRequest {
  /** What the team boss thinks of it. */
  readonly boss: Verdict | null;
  /** What this result means for your records. */
  readonly note: string;
  /** Heading of the column with times, distances or knockouts. */
  readonly column: string;
  /** Read again every second, because cars are still coming in. */
  results(): ResultLine[];
  /** Name behind your own line. */
  readonly driver: string;
  readonly film: boolean;
  /** Name of the button for `setup`. */
  readonly setupLabel: string;
  watch(): void;
  /** What the first button starts. */
  /** Heading of the fastest time, and whether pit stops matter. */
  readonly fastest: string;
  readonly stops: boolean;
  readonly againLabel: string;
  again(): void;
  setup(): void;
  menu(): void;
}

export function openResultsSheet(parent: HTMLElement, request: ResultsRequest): Sheet {
  const mine = request.results().find((r) => r.player);
  const sheet = new Sheet(parent, mine ? (request.results().length === 1 ? 'Finished' : mine.position === 1 ? 'You won' : `You finished P${mine.position}`) : 'Result');
  if (request.boss) {
    const says = document.createElement('p');
    says.className = 'boss-says';
    const face = document.createElement('i');
    face.style.background = `${BOSS_MOODS.indexOf(request.boss.mood) * 25}% 0 / 500% 100% no-repeat url(${import.meta.env.BASE_URL}brand/boss.webp)`;
    const words = document.createElement('span');
    words.textContent = request.boss.text;
    says.append(face, words);
    sheet.form.appendChild(says);
  }
  if (request.note) sheet.text('p', request.note);
  const leave = (run: () => void) => (): void => {
    sheet.close();
    run();
  };
  const table = document.createElement('table');
  table.innerHTML = `<thead><tr><th scope="col">Pos</th><th scope="col">Driver</th><th scope="col">${request.column}</th><th scope="col">${request.fastest}</th>${request.stops ? '<th scope="col">Stops</th>' : ''}</tr></thead><tbody></tbody>`;
  const body = table.querySelector('tbody')!;
  const fill = (): void => {
    body.replaceChildren(...request.results().map((r) => {
      const row = document.createElement('tr');
      if (r.player) row.className = 'me';
      const change = r.grid - r.position;
      const cells = [`${r.position}`, r.player ? request.driver || 'You' : r.name, r.penalty > 0 ? `${r.time} (${r.penalty} s penalty)` : r.time, formatTime(r.bestLap), ...(request.stops ? [`${r.stops}`] : [])];
      row.append(...cells.map((c) => {
        const cell = document.createElement('td');
        cell.textContent = c;
        return cell;
      }));
      row.title = `Started P${r.grid}${change === 0 ? '' : change > 0 ? `, gained ${change}` : `, lost ${-change}`}`;
      return row;
    }));
  };
  fill();
  const timer = setInterval(() => {
    if (sheet.root.isConnected) fill();
    else clearInterval(timer);
  }, 1000);
  sheet.form.appendChild(table);
  sheet.form.classList.add('wide');
  sheet.buttons(
    { label: request.againLabel, primary: true, run: leave(request.again) },
    ...(request.film ? [{ label: 'Watch the film', run: leave(request.watch) }] : []),
    { label: request.setupLabel, run: leave(request.setup) },
    { label: 'Menu', run: leave(request.menu) },
  );
  // With many cars the list is longer than a phone: begin at your own place.
  body.querySelector('.me')?.scrollIntoView({ block: 'center' });
  return sheet;
}

export interface GridRequest {
  readonly slots: readonly GridSlot[];
  readonly driver: string;
  race(): void;
  /** Back on track while there is time left; null when qualifying is over. */
  readonly more: (() => void) | null;
}

/** The order after qualifying, drawn as the grid it leads to: two by two, with your own row marked. */
export function openGridSheet(parent: HTMLElement, request: GridRequest): void {
  const sheet = new Sheet(parent, 'Starting grid');
  sheet.form.classList.add('wide');
  const me = request.slots.find((s) => s.player);
  if (me) sheet.text('p', `You start ${me.position === 1 ? 'on pole' : `P${me.position}`}, on row ${me.row} of ${Math.ceil(request.slots.length / 2)}.`);
  const list = document.createElement('ol');
  list.className = 'grid-rows';
  let row: HTMLLIElement | null = null;
  for (const slot of request.slots) {
    if (slot.position % 2 === 1) {
      row = list.appendChild(document.createElement('li'));
      const label = document.createElement('small');
      label.textContent = `Row ${slot.row}`;
      row.appendChild(label);
    }
    const place = document.createElement('div');
    if (slot.player) place.className = 'me';
    const [position, chip, name, time] = ['b', 'i', 'span', 'span'].map((tag) => place.appendChild(document.createElement(tag))) as [HTMLElement, HTMLElement, HTMLElement, HTMLElement];
    position.textContent = String(slot.position);
    chip.style.background = LIVERIES[slot.livery].coats.body.color;
    name.textContent = slot.player ? request.driver || 'You' : slot.name;
    time.textContent = slot.time;
    row!.appendChild(place);
  }
  sheet.form.appendChild(list);
  const leave = (run: () => void) => (): void => {
    sheet.close();
    run();
  };
  const { more } = request;
  sheet.onDismiss = more ? leave(more) : null;
  sheet.buttons({ label: 'To the race', primary: true, run: leave(request.race) }, ...(more ? [{ label: 'Keep qualifying', run: leave(more) }] : []));
}
