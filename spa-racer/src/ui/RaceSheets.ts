import { LIVERIES } from '../cars/Liveries.ts';
import { formatTime } from '../physics/LapTiming.ts';
import { COMPOUND_IDS, COMPOUNDS } from '../physics/Tyres.ts';
import { LEVELS, type Level } from '../race/Opponents.ts';
import type { TyreChoice } from '../race/PitBox.ts';
import { QUALIFYING_TIME, RACE_LAPS, type RaceLaps, type RaceSettings, type ResultLine } from '../race/RaceWeekend.ts';
import type { RaceRecord, RaceWeather, Records } from '../race/Records.ts';
import { WEATHER, type WeatherId } from '../weather/WeatherSystem.ts';
import { Sheet } from './Sheet.ts';

const RACE_WEATHER: readonly { readonly id: RaceWeather; readonly label: string }[] = [
  ...(Object.keys(WEATHER) as WeatherId[]).map((id) => ({ id, label: WEATHER[id].label })),
  { id: 'changeable', label: 'Changeable' },
];

export const TYRE_CHOICES: readonly { readonly id: TyreChoice; readonly label: string }[] = [
  { id: 'auto', label: 'Automatic' }, ...COMPOUND_IDS.map((id) => ({ id, label: COMPOUNDS[id].label })),
];

export function describeRecord(r: RaceRecord): string {
  return `${r.starts} race${r.starts === 1 ? '' : 's'}, ${r.wins} won, ${r.podiums} on the podium, best P${r.best}`;
}

/** Choices before a race weekend. */
export function openSetupSheet(parent: HTMLElement, last: RaceSettings, records: Records, start: (s: RaceSettings) => void, back: () => void): void {
  const sheet = new Sheet(parent, 'Race weekend');
  let settings = last;
  sheet.choice('Laps', RACE_LAPS.map((n) => ({ id: String(n), label: String(n) })), String(last.laps), (id) => change({ laps: Number(id) as RaceLaps }));
  sheet.choice('Opponents', (Object.keys(LEVELS) as Level[]).map((id) => ({ id, label: LEVELS[id].label })), last.level, (level) => change({ level }));
  sheet.choice('Weather', RACE_WEATHER, last.weather, (weather) => change({ weather }));
  sheet.checkbox(`Qualifying (${QUALIFYING_TIME / 60} minutes) decides the grid`, last.qualifying, (qualifying) => change({ qualifying }));
  const note = sheet.text('p', '');
  const leave = (): void => {
    sheet.close();
    back();
  };
  sheet.onDismiss = leave;
  sheet.buttons({
    label: 'Start', primary: true, run: () => {
      sheet.close();
      start(settings);
    },
  }, { label: 'Back', run: leave });
  change({});

  function change(part: Partial<RaceSettings>): void {
    settings = { ...settings, ...part };
    const r = records.get(settings.weather, settings.laps);
    note.textContent = settings.qualifying ? '' : 'Without qualifying you start last. ';
    note.textContent += r ? `Your record: ${describeRecord(r)}.` : 'You have not raced this distance in this weather yet.';
  }
}

export interface PauseActions {
  readonly racing: boolean;
  readonly tyres: TyreChoice;
  readonly sound: boolean;
  readonly volume: number;
  resume(): void;
  restart(): void;
  weekend(): void;
  car(): void;
  quit(): void;
  map(): void;
  setTyres(id: TyreChoice): void;
  setSound(on: boolean): void;
  setVolume(v: number): void;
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
    { label: act.racing ? 'Restart weekend' : 'Back to the grid', run: leave(act.restart) },
    act.racing ? { label: 'Leave the race', run: leave(act.quit) } : { label: 'Race weekend', run: leave(act.weekend) },
    { label: 'Circuit map', run: act.map },
    ...(act.racing ? [] : [{ label: 'Car', run: leave(act.car) }]),
  );
  sheet.choice(act.racing ? 'Tyres at the next stop' : 'Tyres', TYRE_CHOICES, act.tyres, act.setTyres);
  sheet.checkbox('Sound', act.sound, act.setSound);
  sheet.range('Volume', act.volume, act.setVolume);
  return sheet;
}

export interface ResultsRequest {
  readonly record: RaceRecord | null;
  /** Read again every second, because cars are still coming in. */
  results(): ResultLine[];
  again(): void;
  leave(): void;
}

export function openResultsSheet(parent: HTMLElement, request: ResultsRequest): Sheet {
  const mine = request.results().find((r) => r.player);
  const sheet = new Sheet(parent, mine ? (mine.position === 1 ? 'You won' : `You finished P${mine.position}`) : 'Result');
  sheet.text('p', request.record ? `${describeRecord(request.record)}.` : 'Driven with the autopilot, so it does not count for your records.');
  const table = document.createElement('table');
  table.innerHTML = '<thead><tr><th scope="col">Pos</th><th scope="col">Car</th><th scope="col">Time</th><th scope="col">Best lap</th><th scope="col">Stops</th></tr></thead><tbody></tbody>';
  const body = table.querySelector('tbody')!;
  const fill = (): void => {
    body.replaceChildren(...request.results().map((r) => {
      const row = document.createElement('tr');
      if (r.player) row.className = 'me';
      const change = r.grid - r.position;
      const cells = [`${r.position}`, `${LIVERIES[r.livery].name}${r.player ? ' (you)' : ''}`, r.time, formatTime(r.bestLap), `${r.stops}`];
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
    { label: 'Race again', primary: true, run: () => {
      sheet.close();
      request.again();
    } },
    { label: 'Free drive', run: () => {
      sheet.close();
      request.leave();
    } },
  );
  return sheet;
}
