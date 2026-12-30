import type { TyreChoice } from '../race/PitBox.ts';
import { MAP_MODES, type MapMode } from './HUD.ts';
import { TYRE_CHOICES } from './RaceSheets.ts';
import { icon } from './icons.ts';
import { AID_LEVELS, BRAKE_LEVELS, type AidLevel, type BrakeLevel } from '../controls/DriverAids.ts';
import type { SteerMode } from '../controls/InputManager.ts';
import type { RivalId } from '../race/GhostRace.ts';
import { QUALITY_PRESETS, type QualityName } from '../core/QualityPresets.ts';
import { WEATHER, type WeatherId } from '../weather/WeatherSystem.ts';

export interface DrawerActions {
  weather(id: WeatherId | 'auto', instant: boolean): void;
  camera(id: string): void;
  quality(id: QualityName): void;
  reflections(on: boolean): void;
  dynamicReflections(on: boolean): void;
  counter(on: boolean): void;
  speedBlur(on: boolean): void;
  engineer(on: boolean): void;
  map(mode: MapMode): void;
  vibration(on: boolean): void;
  rival(id: RivalId): void;
  shareLap(): void;
  viewDistance(scale: number): void;
  steer(mode: SteerMode): void;
  sensitivity(value: number): void;
  calibrate(): void;
  assists(on: boolean): void;
  steeringHelp(level: AidLevel): void;
  brakeHelp(level: BrakeLevel): void;
  autopilot(on: boolean): void;
  tyres(id: TyreChoice): void;
  weekend(): void;
  bestLaps(): void;
  sound(on: boolean): void;
  volume(v: number): void;
  dynamicResolution(on: boolean): void;
}

export interface DrawerState {
  quality: QualityName;
  cameras: readonly { id: string; label: string }[];
  steer: SteerMode;
  sensitivity: number;
  steeringHelp: AidLevel;
  brakeHelp: BrakeLevel;
  assists: boolean;
  dynamicReflections: boolean;
  counter: boolean;
  speedBlur: boolean;
  engineer: boolean;
  map: MapMode;
  /** Null on devices that cannot vibrate. */
  vibration: boolean | null;
  sound: boolean;
  volume: number;
}

/** Collapsible settings panel. */
export class DebugDrawer {
  private readonly panel: HTMLElement;
  private readonly toggleButton: HTMLButtonElement;
  private readonly stats: HTMLElement;
  private readonly lap: HTMLElement;
  private readonly weatherSelect: HTMLSelectElement;
  private readonly rivalSelect: HTMLSelectElement;
  private readonly cameraSelect: HTMLSelectElement;
  private readonly tyreSelect: HTMLSelectElement;
  private readonly steeringSelect: HTMLSelectElement;
  private readonly brakeSelect: HTMLSelectElement;
  private readonly mapSelect: HTMLSelectElement;
  private readonly assistsBox: HTMLInputElement;
  private readonly autopilotBox: HTMLInputElement;
  private readonly soundBox: HTMLInputElement;
  private readonly volumeRange: HTMLInputElement;
  private readonly reflectionBox: HTMLInputElement;
  private readonly probeSelect: HTMLSelectElement;
  private readonly distance: HTMLInputElement;
  private readonly gyroNote: HTMLElement;

  constructor(parent: HTMLElement, state: DrawerState, act: DrawerActions) {
    this.toggleButton = document.createElement('button');
    this.toggleButton.className = 'drawer-toggle';
    this.toggleButton.innerHTML = `${icon('sliders')}${icon('close')}<span>Settings</span>`;
    this.toggleButton.setAttribute('aria-expanded', 'false');
    this.toggleButton.setAttribute('aria-controls', 'drawer');
    this.toggleButton.addEventListener('click', () => this.toggle());
    this.panel = document.createElement('section');
    this.panel.className = 'drawer';
    this.panel.id = 'drawer';
    this.panel.setAttribute('aria-label', 'Settings');
    this.panel.inert = true;
    parent.append(this.toggleButton, this.panel);

    this.heading('Lap');
    this.lap = this.note('');

    this.heading('Race');
    this.button('Car and setup', act.weekend);
    this.button('Best laps', act.bestLaps);
    this.heading('Ghost race');
    this.rivalSelect = this.select('Race against', [{ id: 'off', label: 'Nobody' }, { id: 'own', label: 'My best lap' }], 'off', (id) => act.rival(id as RivalId));
    this.button('Share my best lap', act.shareLap);

    this.heading('Conditions');
    let instant = true;
    this.weatherSelect = this.select('Weather', [...Object.entries(WEATHER).map(([id, w]) => ({ id, label: w.label })), { id: 'auto', label: 'Automatic cycle' }], 'dry', (id) =>
      act.weather(id as WeatherId | 'auto', instant));
    this.checkbox('Change instantly', true, (on) => (instant = on));

    this.heading('Car');
    this.tyreSelect = this.select('Tyres (in a race: at the next stop)', TYRE_CHOICES, 'auto', (id) => act.tyres(id as TyreChoice));
    this.heading('Driving help');
    this.steeringSelect = this.select('Steering help', AID_LEVELS, state.steeringHelp, (id) => act.steeringHelp(id as AidLevel));
    this.brakeSelect = this.select('Brake help', BRAKE_LEVELS, state.brakeHelp, (id) => act.brakeHelp(id as BrakeLevel));
    this.assistsBox = this.checkbox('Traction control, ABS and stability', state.assists, act.assists);
    this.autopilotBox = this.checkbox('Autopilot demo', false, act.autopilot);

    this.heading('Sound');
    this.soundBox = this.checkbox('Sound', state.sound, act.sound);
    this.volumeRange = this.range('Volume', 0, 1, 0.05, state.volume, act.volume);

    this.heading('View');
    this.cameraSelect = this.select('Camera', state.cameras, state.cameras[0]!.id, act.camera);

    this.heading('Steering');
    this.select('Touch device steering', [{ id: 'touch', label: 'On-screen slider' }, { id: 'tilt', label: 'Tilt the device' }], state.steer, (id) => act.steer(id as SteerMode));
    this.range('Tilt sensitivity', 0.4, 2.2, 0.05, state.sensitivity, act.sensitivity);
    this.button('Set current angle as centre', act.calibrate);
    if (state.vibration !== null) this.checkbox('Vibrate on kerbs, gears and bumps', state.vibration, act.vibration);
    this.gyroNote = this.note('');

    this.heading('Graphics');
    this.select('Preset', Object.entries(QUALITY_PRESETS).map(([id, p]) => ({ id, label: p.label })), state.quality, (id) => {
      act.quality(id as QualityName);
      const p = QUALITY_PRESETS[id as QualityName];
      this.reflectionBox.checked = p.planarReflections;
      this.distance.value = String(p.viewDistance);
    });
    this.distance = this.range('View distance', 0.4, 2, 0.05, QUALITY_PRESETS[state.quality].viewDistance, act.viewDistance);
    this.probeSelect = this.select('Reflections on the car', [{ id: 'static', label: 'Static Reflections' }, { id: 'dynamic', label: 'Dynamic Reflections' }],
      state.dynamicReflections ? 'dynamic' : 'static', (id) => act.dynamicReflections(id === 'dynamic'));
    this.reflectionBox = this.checkbox('Planar reflections when wet', QUALITY_PRESETS[state.quality].planarReflections, act.reflections);
    this.checkbox('Dynamic resolution', true, act.dynamicResolution);
    this.mapSelect = this.select('Map on screen', MAP_MODES, state.map, (id) => act.map(id as MapMode));
    this.checkbox('Engineer and team boss on the radio', state.engineer, act.engineer);
    this.note('Voice of the team boss: elevenlabs.io');
    this.checkbox('Blur at the edges at speed', state.speedBlur, act.speedBlur);
    this.checkbox('Performance counter on screen', state.counter, act.counter);
    this.stats = this.note('');
    this.stats.classList.add('stats');
  }

  get open(): boolean {
    return this.panel.classList.contains('open');
  }

  toggle(): void {
    const open = this.panel.classList.toggle('open');
    this.panel.inert = !open;
    this.toggleButton.setAttribute('aria-expanded', String(open));
    this.toggleButton.querySelector('span')!.textContent = open ? 'Close' : 'Settings';
  }

  /** `friend` names the ghost from a link and adds it to the choices. */
  setRival(id: RivalId, friend: string | null): void {
    if (friend !== null) {
      let option = [...this.rivalSelect.options].find((o) => o.value === 'link');
      if (!option) this.rivalSelect.add((option = new Option('', 'link')));
      option.textContent = friend;
    }
    this.rivalSelect.value = id;
  }

  setMap(mode: MapMode): void {
    this.mapSelect.value = mode;
  }

  setHelp(steering: AidLevel, braking: BrakeLevel, assists: boolean): void {
    this.steeringSelect.value = steering;
    this.brakeSelect.value = braking;
    this.assistsBox.checked = assists;
  }

  setTyres(id: TyreChoice): void {
    this.tyreSelect.value = id;
  }

  setAutopilot(on: boolean): void {
    this.autopilotBox.checked = on;
  }

  setSound(on: boolean, volume: number): void {
    this.soundBox.checked = on;
    this.volumeRange.value = String(volume);
  }

  setWeather(id: WeatherId | 'auto'): void {
    this.weatherSelect.value = id;
  }

  setCamera(id: string): void {
    this.cameraSelect.value = id;
  }

  setDynamicReflections(on: boolean): void {
    this.probeSelect.value = on ? 'dynamic' : 'static';
  }

  setLap(text: string): void {
    this.lap.textContent = text;
  }

  setStats(text: string): void {
    this.stats.textContent = text;
  }

  setGyroNote(text: string): void {
    this.gyroNote.textContent = text;
  }

  private heading(text: string): void {
    const h = document.createElement('h2');
    h.textContent = text;
    this.panel.appendChild(h);
  }

  private note(text: string): HTMLElement {
    const p = document.createElement('p');
    p.textContent = text;
    this.panel.appendChild(p);
    return p;
  }

  private field(label: string, control: HTMLElement, inline = false): void {
    const l = document.createElement('label');
    if (inline) l.className = 'inline';
    const s = document.createElement('span');
    s.textContent = label;
    if (inline) l.append(control, s);
    else l.append(s, control);
    this.panel.appendChild(l);
  }

  private select(label: string, options: readonly { id: string; label: string }[], value: string, fn: (id: string) => void): HTMLSelectElement {
    const s = document.createElement('select');
    for (const o of options) s.add(new Option(o.label, o.id));
    s.value = value;
    s.addEventListener('change', () => {
      fn(s.value);
      s.blur();
    });
    this.field(label, s);
    return s;
  }

  private checkbox(label: string, value: boolean, fn: (on: boolean) => void): HTMLInputElement {
    const c = document.createElement('input');
    c.type = 'checkbox';
    c.checked = value;
    c.addEventListener('change', () => {
      fn(c.checked);
      c.blur();
    });
    this.field(label, c, true);
    return c;
  }

  private range(label: string, min: number, max: number, step: number, value: number, fn: (v: number) => void): HTMLInputElement {
    const r = document.createElement('input');
    r.type = 'range';
    r.min = String(min);
    r.max = String(max);
    r.step = String(step);
    r.value = String(value);
    r.addEventListener('input', () => fn(Number(r.value)));
    r.addEventListener('change', () => r.blur());
    this.field(label, r);
    return r;
  }

  private button(label: string, fn: () => void): void {
    const b = document.createElement('button');
    b.textContent = label;
    b.addEventListener('click', () => {
      fn();
      b.blur();
    });
    this.panel.appendChild(b);
  }
}
