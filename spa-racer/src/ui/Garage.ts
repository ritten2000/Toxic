import type { Decals } from '../cars/Decals.ts';
import { LIVERIES, LIVERY_IDS, type LiveryId } from '../cars/Liveries.ts';
import { MAP_MODES, type MapMode } from './HUD.ts';
import { AID_LEVELS, BRAKE_LEVELS, type AidLevel, type BrakeLevel } from '../controls/DriverAids.ts';
import { MAX_NAME, cleanName } from '../race/Ghost.ts';
import { LEVELS, type Level } from '../race/Opponents.ts';
import type { TyreChoice } from '../race/PitBox.ts';
import { formatDistance, type DistanceLog } from '../race/DistanceLog.ts';
import { ENDURANCE_MINUTES, FORMATS, KNOCKOUT_CARS, KNOCKOUT_GRACE, KNOCKOUT_STEPS, OPPONENTS, QUALIFYING_TIME, RACE_LAPS, STOP_FROM_LAPS, clock, recordKind, type OpponentCount, type Format, type RaceLaps, type RaceSettings } from '../race/RaceWeekend.ts';
import type { Records } from '../race/Records.ts';
import { BRAND_COUNT, BRAND_NAMES } from '../track/SponsorBoards.ts';
import { RACE_WEATHER, TYRE_CHOICES, describeRecord } from './RaceSheets.ts';
import { choiceSet } from './Sheet.ts';

/** Sponsors on the car as numbered in BRAND; -1 leaves the place empty. */
export interface Sponsors {
  /** Sidepods and rear wing. */
  readonly main: number;
  /** Engine cover. */
  readonly second: number;
}

export function isSponsor(value: unknown): value is number {
  return Number.isInteger(value) && Number(value) >= -1 && Number(value) < BRAND_COUNT;
}

export function isRaceNumber(value: unknown): value is number {
  return Number.isInteger(value) && Number(value) >= 1 && Number(value) <= 99;
}

/** Everything that is chosen before driving. */
export interface Loadout {
  readonly driver: string;
  /** 1 to 99. */
  readonly number: number;
  readonly livery: LiveryId;
  readonly sponsors: Sponsors;
  readonly steeringHelp: AidLevel;
  readonly brakeHelp: BrakeLevel;
  readonly assists: boolean;
  readonly tyres: TyreChoice;
  readonly race: RaceSettings;
  readonly map: MapMode;
}

export type GarageStep = 'driver' | 'sponsors' | 'setup' | 'session';
export type GarageMode = 'race' | 'free' | 'ghost';

export interface GarageRequest {
  readonly mode: GarageMode;
  readonly loadout: Loadout;
  readonly decals: Decals;
  readonly records: Records;
  readonly distances: DistanceLog;
  change(l: Loadout): void;
  /** A step has opened, so the camera can move to what it is about. */
  step(step: GarageStep): void;
  /** Turns the view; `x` is the distance dragged as a share of the width of the screen. */
  turn(x: number): void;
  done(): void;
  back(): void;
}

const TITLES: Readonly<Record<GarageStep, string>> = { driver: 'Driver', sponsors: 'Sponsors', setup: 'Setup', session: 'Opponents' };

function button(label: string, text: string, run: () => void): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = text;
  if (label) b.setAttribute('aria-label', label);
  b.addEventListener('click', run);
  return b;
}

function group(className: string, label: string): HTMLElement {
  const box = document.createElement('div');
  box.className = className;
  box.setAttribute('role', 'group');
  box.setAttribute('aria-label', label);
  return box;
}

function caption(text: string): HTMLElement {
  const span = document.createElement('span');
  span.textContent = text;
  return span;
}

/** Steps below the car on the grid: driver and livery, sponsors, setup, opponents, and off to the track. */
export function openGarage(parent: HTMLElement, request: GarageRequest): void {
  const root = document.createElement('div');
  root.className = 'garage';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-label', 'Before the drive');
  let loadout = request.loadout;
  const change = (part: Partial<Loadout>): void => {
    loadout = { ...loadout, ...part };
    request.change(loadout);
  };
  const race = (part: Partial<RaceSettings>): void => change({ race: { ...loadout.race, ...part } });
  // The ghost brings its own weather and drives alone.
  const steps: readonly GarageStep[] = request.mode === 'ghost' ? ['driver', 'sponsors', 'setup'] : ['driver', 'sponsors', 'setup', 'session'];
  let at = 0;
  const redraws: (() => void)[] = [];

  const head = document.createElement('p');
  head.setAttribute('aria-live', 'polite');
  const content = document.createElement('div');
  content.className = 'choices';
  const actions = document.createElement('div');
  actions.className = 'actions';

  const driverStep = (): void => {
    const name = document.createElement('label');
    name.className = 'entry';
    const input = document.createElement('input');
    input.maxLength = MAX_NAME;
    input.autocomplete = 'off';
    input.autocapitalize = 'words';
    input.spellcheck = false;
    input.placeholder = 'Your name';
    input.enterKeyHint = 'done';
    input.value = loadout.driver;
    input.addEventListener('input', () => change({ driver: cleanName(input.value) }));
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') input.blur();
    });
    name.append(caption('Name'), input);

    const number = group('entry number', 'Race number');
    const digits = document.createElement('input');
    digits.inputMode = 'numeric';
    digits.maxLength = 2;
    digits.autocomplete = 'off';
    digits.enterKeyHint = 'done';
    digits.setAttribute('aria-label', 'Race number, 1 to 99');
    const show = (): void => {
      digits.value = String(loadout.number);
    };
    const step = (by: number): void => {
      change({ number: ((loadout.number - 1 + by + 99) % 99) + 1 });
      show();
    };
    digits.addEventListener('focus', () => digits.select());
    digits.addEventListener('input', () => {
      digits.value = digits.value.replace(/\D/g, '');
      if (isRaceNumber(Number(digits.value))) change({ number: Number(digits.value) });
    });
    digits.addEventListener('blur', show);
    digits.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') digits.blur();
    });
    show();
    number.append(caption('Number'), button('Lower number', '‹', () => step(-1)), digits, button('Higher number', '›', () => step(1)));

    const colours = group('swatches', 'Livery');
    const swatches = LIVERY_IDS.map((id) => {
      const { coats } = LIVERIES[id];
      const b = button(LIVERIES[id].name, '', () => {
        change({ livery: id });
        mark();
      });
      const chip = document.createElement('span');
      chip.style.background = `linear-gradient(115deg, ${coats.body.color} 52%, ${coats.secondary.color} 52% 80%, ${coats.accent.color} 80%)`;
      b.appendChild(chip);
      colours.appendChild(b);
      return { b, id };
    });
    const mark = (): void => swatches.forEach((s) => s.b.setAttribute('aria-pressed', String(s.id === loadout.livery)));
    mark();
    content.append(name, number, colours);
  };

  const sponsorStep = (): void => {
    for (const [label, key] of [['Main sponsor', 'main'], ['Second sponsor', 'second']] as const) {
      const box = group('stepper', label);
      const picture = document.createElement('canvas');
      picture.width = 400;
      picture.height = 100;
      picture.setAttribute('role', 'img');
      const draw = (): void => {
        const g = picture.getContext('2d')!;
        const cell = loadout.sponsors[key];
        picture.setAttribute('aria-label', cell < 0 ? 'No sponsor' : BRAND_NAMES[cell]!);
        if (cell >= 0) {
          request.decals.preview(g, cell, 400, 100);
          return;
        }
        g.clearRect(0, 0, 400, 100);
        g.fillStyle = '#f2efe6';
        g.font = '600 36px sans-serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText('No sponsor', 200, 52);
      };
      const step = (by: number): void => {
        const places = BRAND_COUNT + 1;
        change({ sponsors: { ...loadout.sponsors, [key]: ((loadout.sponsors[key] + 1 + by + places) % places) - 1 } });
        draw();
      };
      box.append(caption(label), button(`Previous: ${label}`, '‹', () => step(-1)), picture, button(`Next: ${label}`, '›', () => step(1)));
      content.appendChild(box);
      redraws.push(draw);
      draw();
    }
  };

  const setupStep = (): void => {
    content.append(
      choiceSet('Steering help', AID_LEVELS, loadout.steeringHelp, (steeringHelp) => change({ steeringHelp })),
      choiceSet('Brake help', BRAKE_LEVELS, loadout.brakeHelp, (brakeHelp) => change({ brakeHelp })),
      choiceSet('Traction and ABS', [{ id: 'on', label: 'On' }, { id: 'off', label: 'Off' }], loadout.assists ? 'on' : 'off', (id) => change({ assists: id === 'on' })),
      ...(request.mode === 'ghost' ? [] : [choiceSet('Weather', RACE_WEATHER, loadout.race.weather, (weather) => race({ weather }))]),
      choiceSet('Tyres', TYRE_CHOICES, loadout.tyres, (tyres) => change({ tyres })),
    );
  };

  const sessionStep = (): void => {
    const note = document.createElement('small');
    const level = choiceSet('Their pace', (Object.keys(LEVELS) as Level[]).map((id) => ({ id, label: LEVELS[id].label })), loadout.race.level, (id) => race({ level: id }));
    const update = (): void => {
      const { laps, opponents, weather, qualifying, minutes, knockoutStep, knockoutCars } = loadout.race;
      const format = request.mode === 'race' ? loadout.race.format : 'race';
      level.hidden = opponents === 0 && format !== 'knockout';
      rivals.hidden = format === 'knockout';
      for (const [box, id] of only) box.hidden = id !== format;
      if (request.mode === 'free') {
        note.textContent = 'You start under the lights and stop when you like.';
        return;
      }
      const far = request.distances.best(minutes)[0];
      if (format === 'endurance') {
        note.textContent = `As far as you can in ${minutes} minutes. Tyres wear out, so plan your stops.${far ? ` Your record: ${formatDistance(far.metres)}.` : ''}`;
        return;
      }
      const r = request.records.get(weather, recordKind(loadout.race));
      const parts = [
        format === 'knockout' ? `The last car goes out every ${knockoutStep} s, the first after ${clock(knockoutStep + KNOCKOUT_GRACE)}. Over in ${clock(KNOCKOUT_GRACE + knockoutStep * (knockoutCars - 1))}.` : laps >= STOP_FROM_LAPS ? 'One pit stop is compulsory.' : '',
        (opponents > 0 || format === 'knockout') && !qualifying ? 'Without qualifying you start last.' : '',
        r ? `Your record: ${describeRecord(r)}.` : '',
      ];
      note.textContent = parts.filter(Boolean).join(' ');
    };
    const after = <T>(run: (v: T) => void) => (v: T): void => {
      run(v);
      update();
    };
    const rivals = choiceSet('Opponents', OPPONENTS.map((n) => ({ id: String(n), label: n === 0 ? 'None' : String(n) })), String(loadout.race.opponents), after((id) => race({ opponents: Number(id) as OpponentCount })));
    /** Choices that belong to one format. */
    const only: [HTMLElement, Format][] = [];
    const numbers = <T extends number>(label: string, format: Format, values: readonly T[], unit: string, value: T, set: (v: T) => void): void => {
      only.push([choiceSet(label, values.map((n) => ({ id: String(n), label: `${n}${unit}` })), String(value), after((id) => set(Number(id) as T))), format]);
    };
    if (request.mode === 'race') {
      const r = loadout.race;
      content.append(choiceSet('Race', FORMATS, r.format, after((format) => race({ format }))));
      numbers<RaceLaps>('Laps', 'race', RACE_LAPS, '', r.laps as RaceLaps, (laps) => race({ laps }));
      numbers('Cars', 'knockout', KNOCKOUT_CARS, '', r.knockoutCars, (knockoutCars) => race({ knockoutCars }));
      numbers('Last one out', 'knockout', KNOCKOUT_STEPS, ' s', r.knockoutStep, (knockoutStep) => race({ knockoutStep }));
      numbers('Time', 'endurance', ENDURANCE_MINUTES, ' min', r.minutes, (minutes) => race({ minutes }));
    }
    content.append(rivals, level);
    if (request.mode === 'race') {
      content.append(
        ...only.map(([box]) => box),
        choiceSet('Grid', [{ id: 'yes', label: `Qualify (${QUALIFYING_TIME / 60} min)` }, { id: 'no', label: 'Start last' }], loadout.race.qualifying ? 'yes' : 'no', after((id) => race({ qualifying: id === 'yes' }))),
      );
    }
    content.append(choiceSet('Map on screen', MAP_MODES, loadout.map, (map) => change({ map })), note);
    update();
  };

  const leave = (run: () => void) => (): void => {
    clearInterval(timer);
    root.remove();
    run();
  };
  const finish = leave(request.done);
  const open = (index: number): void => {
    at = index;
    const step = steps[at]!;
    redraws.length = 0;
    content.replaceChildren();
    ({ driver: driverStep, sponsors: sponsorStep, setup: setupStep, session: sessionStep })[step]();
    head.replaceChildren(...steps.map((s, i) => {
      const part = document.createElement(i === at ? 'b' : 'span');
      part.textContent = s === 'session' && request.mode === 'race' ? 'Race' : TITLES[s];
      return part;
    }));
    const last = at === steps.length - 1;
    const go = button('', last ? (request.mode === 'race' ? 'Start race' : 'Drive') : 'Next', last ? finish : () => open(at + 1));
    go.className = 'primary';
    actions.replaceChildren(
      button('', 'Back', at === 0 ? leave(request.back) : () => open(at - 1)),
      ...(last ? [] : [button('', 'Start now', finish)]), go);
    request.step(step);
    go.focus({ preventScroll: true });
  };

  // The cut-out logos are pictures that arrive after the start.
  let { version } = request.decals;
  const timer = setInterval(() => {
    if (request.decals.version !== version) redraws.forEach((draw) => draw());
    version = request.decals.version;
  }, 300);

  let from: number | null = null;
  root.addEventListener('pointerdown', (e) => {
    if (e.target !== root) return;
    (document.activeElement as HTMLElement | null)?.blur();
    from = e.clientX;
    root.setPointerCapture(e.pointerId);
  });
  root.addEventListener('pointermove', (e) => {
    if (from === null) return;
    request.turn((e.clientX - from) / window.innerWidth);
    from = e.clientX;
  });
  for (const type of ['pointerup', 'pointercancel'] as const) root.addEventListener(type, () => (from = null));
  root.addEventListener('keyup', (e) => e.stopPropagation());
  root.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.code === 'Escape') leave(request.back)();
  });

  const foot = document.createElement('div');
  foot.className = 'foot';
  foot.append(head, actions);
  root.append(content, foot);
  parent.appendChild(root);
  open(0);
}
