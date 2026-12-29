import { formatTime } from '../physics/LapTiming.ts';
import { COMPOUNDS } from '../physics/Tyres.ts';
import { formatDistance, type DistanceLog } from '../race/DistanceLog.ts';
import type { LapLog, LoggedLap } from '../race/LapLog.ts';
import { ENDURANCE_MINUTES } from '../race/RaceWeekend.ts';
import { WEATHER, type WeatherId } from '../weather/WeatherSystem.ts';
import { Sheet, choiceSet } from './Sheet.ts';

function table(head: readonly string[], rows: readonly { readonly cells: readonly string[]; readonly mark?: boolean; readonly dim?: boolean }[]): HTMLTableElement {
  const t = document.createElement('table');
  const line = (tag: 'th' | 'td', cells: readonly string[]): HTMLTableRowElement => {
    const row = document.createElement('tr');
    row.append(...cells.map((c) => {
      const cell = document.createElement(tag);
      cell.textContent = c;
      return cell;
    }));
    return row;
  };
  t.createTHead().appendChild(line('th', head));
  const body = t.createTBody();
  for (const r of rows) {
    const row = line('td', r.cells);
    if (r.mark) row.className = 'me';
    else if (r.dim) row.className = 'dim';
    body.appendChild(row);
  }
  return t;
}

const day = (date: number): string => new Date(date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

/** The list of everybody with a player code. */
export interface OnlineBoard {
  /** Null when this weather has no list. */
  read(weather: WeatherId): Promise<readonly { readonly name: string; readonly time: number }[]> | null;
  /** Your own name on it; empty without a code. */
  readonly me: string;
}

/** The best laps per kind of weather, by whoever drove them on this device, and by everyone online. */
export function openBestLaps(parent: HTMLElement, log: LapLog, distances: DistanceLog, first: WeatherId, lapLength: number, online: OnlineBoard, closed: () => void): void {
  const sheet = new Sheet(parent, 'Best laps');
  sheet.form.classList.add('wide');
  const list = document.createElement('div');
  let whose: 'mine' | 'all' = 'mine';
  let shown = first;
  const say = (text: string): void => {
    const p = document.createElement('p');
    p.textContent = text;
    list.replaceChildren(p);
  };
  const showAll = (weather: WeatherId): void => {
    const lines = online.read(weather);
    if (!lines) {
      say('The list for everyone has dry laps, drizzle and heavy rain.');
      return;
    }
    say('One moment…');
    const now = (): boolean => whose === 'all' && shown === weather;
    lines.then((best) => {
      if (!now()) return;
      if (best.length === 0) say('Nobody with a player code has a counted lap in this weather yet.');
      else list.replaceChildren(table(['', 'Driver', 'Time'], best.map((l, i) => ({ cells: [String(i + 1), l.name, formatTime(l.time)], mark: l.name === online.me }))));
      if (!online.me) list.append(Object.assign(document.createElement('p'), { textContent: 'Want to be on it? Get a player code on the title screen.' }));
    }, () => {
      if (now()) say('No connection with the list. Try again later.');
    });
  };
  const show = (weather: WeatherId): void => {
    shown = weather;
    if (whose === 'all') {
      showAll(weather);
      return;
    }
    const best = log.best(weather);
    if (best.length === 0) {
      say('No counted lap in this weather yet.');
      return;
    }
    list.replaceChildren(table(['', 'Driver', 'Time', 'Tyres', 'In', 'Date'], best.map((l, i) => ({
      cells: [String(i + 1), l.driver || 'No name', formatTime(l.time), COMPOUNDS[l.tyres].label, l.race ? 'Traffic' : 'Alone', day(l.date)], mark: i === 0,
    }))));
  };
  sheet.form.append(choiceSet('Whose', [{ id: 'mine', label: 'This device' }, { id: 'all', label: 'Everyone' }] as const, whose, (id) => {
    whose = id;
    show(shown);
  }), choiceSet('Weather', (Object.keys(WEATHER) as WeatherId[]).map((id) => ({ id, label: WEATHER[id].label })), first, show), list);
  show(first);
  const far = ENDURANCE_MINUTES.flatMap((minutes) => {
    const d = distances.best(minutes)[0];
    return d ? [{ cells: [`${minutes} min`, d.driver || 'No name', formatDistance(d.metres), d.weather === 'changeable' ? 'Changeable' : WEATHER[d.weather].label, day(d.date)] }] : [];
  });
  if (far.length > 0) {
    sheet.text('h3', 'Furthest endurance drives');
    sheet.form.appendChild(table(['Time', 'Driver', 'Distance', 'Weather', 'Date'], far));
  }
  const { laps, valid } = log.totals;
  sheet.text('p', `${laps} lap${laps === 1 ? '' : 's'} driven, ${Math.round((laps * lapLength) / 1000)} km, ${valid} counted. A lap counts when you drive all of it yourself, inside the white lines and in one kind of weather.`);
  const leave = (): void => {
    sheet.close();
    closed();
  };
  sheet.onDismiss = leave;
  sheet.buttons({ label: 'Close', primary: true, run: leave });
}

export interface DriveRequest {
  /** Laps of this drive, oldest first. */
  readonly laps: readonly LoggedLap[];
  readonly film: number;
  resume(): void;
  watch(): void;
  again(): void;
  setup(): void;
  menu(): void;
}

/** What a free drive has brought so far. */
export function openDriveSheet(parent: HTMLElement, request: DriveRequest): void {
  const sheet = new Sheet(parent, 'Your drive');
  sheet.form.classList.add('wide');
  const { laps } = request;
  const best = laps.filter((l) => l.valid).reduce((a, l) => Math.min(a, l.time), Infinity);
  if (laps.length === 0) sheet.text('p', 'No complete lap yet.');
  else {
    sheet.form.appendChild(table(['Lap', 'Time', 'Sector 1', 'Sector 2', 'Sector 3', ''], laps.map((l, i) => ({
      cells: [String(i + 1), formatTime(l.time), ...l.sectors.map((t) => t.toFixed(3)), l.time === best ? 'Best' : l.valid ? '' : 'Not counted'],
      mark: l.time === best, dim: !l.valid,
    }))));
  }
  const leave = (run: () => void) => (): void => {
    sheet.close();
    run();
  };
  sheet.onDismiss = leave(request.resume);
  sheet.buttons(
    ...(request.film > 3 ? [{ label: 'Watch the film', primary: true, run: leave(request.watch) }] : []),
    { label: 'Drive on', run: leave(request.resume) },
    { label: 'New start', run: leave(request.again) },
    { label: 'Car and setup', run: leave(request.setup) },
    { label: 'Menu', run: leave(request.menu) },
  );
}
