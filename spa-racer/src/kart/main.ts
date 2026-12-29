import '../ui/style.css';
import './kart.css';
import { BackSide, BoxGeometry, Color, DirectionalLight, HemisphereLight, MathUtils, Mesh, Scene, ShaderMaterial, Vector3, type WebGLRenderTarget } from 'three';
import { AudioEngine } from '../audio/AudioEngine.ts';
import { isLiveryId, LIVERIES, LIVERY_IDS, type LiveryId } from '../cars/Liveries.ts';
import type { SteerMode } from '../controls/InputManager.ts';
import { boot } from '../core/Boot.ts';
import { Engine } from '../core/Engine.ts';
import { Phone } from '../core/Phone.ts';
import { detectQuality, isQualityName, QUALITY_PRESETS, type QualityPreset } from '../core/QualityPresets.ts';
import { Updates } from '../core/Updates.ts';
import { formatTime } from '../physics/LapTiming.ts';
import { SkyLight } from '../shaders/SkyLight.ts';
import { Sheet } from '../ui/Sheet.ts';
import { FaceEditor } from './FaceEditor.ts';
import { loadPicture, savedFace, saveFace } from './Face.ts';
import { GhostLap, GhostRecorder } from './GhostLap.ts';
import { KartControls, type KartAction } from './KartControls.ts';
import { KartFx } from './KartFx.ts';
import { KartGhost } from './KartGhost.ts';
import { KartHall } from './KartHall.ts';
import { KartHud } from './KartHud.ts';
import { KartField, type KartDriver } from './KartModel.ts';
import { PACE, type Pace } from './KartPilot.ts';
import { FIELD, KART_LAPS, KartRace, type KartEvent } from './KartRace.ts';
import type { ScreenRow } from './KartScreen.ts';
import { KartTrack } from './KartTrack.ts';

const SAVE = 'spabrace.kart.v1';
const GHOST = 'spabrace.kart.ghost.v1';
/** Settings of the big game that also count here. */
const SHARED = 'spa-racer.prefs.v1';
/** With a face of their own the player is shown on the grid first, for this many seconds. */
const INTRO = 2.6;
/** A phone cannot hold two games at once: this one leaves the graphics chip before the other loads. */
const LEAVE = 400;

interface Saved {
  laps: number;
  pace: Pace;
  best: number | null;
  camera: 'chase' | 'helmet';
  /** Brakes for the corners and steers along a little. */
  help: boolean;
  /** The player has earned a push once, so the hint about sliding can stay away. */
  learned: boolean;
}

interface Shared {
  livery: LiveryId;
  number: number;
  steer: SteerMode;
  sensitivity: number;
  sound: boolean;
  volume: number;
  vibration: boolean;
  preset: QualityPreset;
}

const query = new URLSearchParams(location.search);

function read(key: string): Record<string, unknown> {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) ?? '{}');
    return typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {};
  } catch {
    // Nothing saved, or not readable: the defaults are fine.
    return {};
  }
}

function readShared(): Shared {
  const p = read(SHARED);
  const livery = isLiveryId(p.livery) ? p.livery : 'nordicSlate';
  const quality = query.get('quality') ?? (typeof p.quality === 'string' ? p.quality : null);
  return {
    livery, number: typeof p.number === 'number' && p.number > 0 ? p.number : LIVERIES[livery].number,
    steer: p.steer === 'touch' ? 'touch' : 'tilt', sensitivity: typeof p.sensitivity === 'number' ? MathUtils.clamp(p.sensitivity, 0.4, 2.2) : 1,
    sound: p.sound !== false, volume: typeof p.volume === 'number' ? MathUtils.clamp(p.volume, 0, 1) : 0.6, vibration: p.vibration !== false,
    // The hall is drawn directly, without the film stages of the big circuit.
    preset: { ...QUALITY_PRESETS[isQualityName(quality) ? quality : detectQuality()], postProcessing: false },
  };
}

function readSaved(): Saved {
  const p = read(SAVE);
  return {
    laps: KART_LAPS.some((n) => n === p.laps) ? (p.laps as number) : 5,
    pace: typeof p.pace === 'string' && p.pace in PACE ? (p.pace as Pace) : 'easy',
    best: typeof p.best === 'number' && p.best > 5 ? p.best : null,
    camera: p.camera === 'helmet' ? 'helmet' : 'chase',
    help: p.help !== false,
    learned: p.learned === true,
  };
}

/** The light in the hall, as a picture for everything that shines: dark walls and rows of lamps. */
function hallLight(renderer: Engine['renderer']): WebGLRenderTarget {
  const scene = new Scene();
  scene.add(new Mesh(new BoxGeometry(10, 10, 10), new ShaderMaterial({
    side: BackSide,
    depthTest: false,
    vertexShader: 'varying vec3 vWay;\nvoid main() { vWay = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `
      varying vec3 vWay;
      void main() {
        vec3 d = normalize(vWay);
        vec3 colour = mix(vec3(0.11, 0.105, 0.1), vec3(0.2, 0.21, 0.23), smoothstep(-0.3, 0.4, d.y));
        if (d.y > 0.06) {
          vec2 roof = d.xz / d.y * 11.0;
          vec2 cell = abs(fract(roof / vec2(12.2, 13.4)) - 0.5) * vec2(12.2, 13.4);
          float lamp = (1.0 - smoothstep(0.7, 1.1, cell.x)) * (1.0 - smoothstep(3.7, 4.3, cell.y));
          float far = smoothstep(0.06, 0.3, d.y);
          colour = mix(vec3(0.34, 0.33, 0.31), mix(vec3(0.05), vec3(7.5, 7.0, 6.1), lamp), far);
        }
        gl_FragColor = vec4(colour, 1.0);
      }`,
  })));
  const filter = new SkyLight(renderer);
  const target = filter.fromScene(scene, 0.01);
  filter.dispose();
  return target;
}

class KartGame {
  readonly race: KartRace;
  readonly engine: Engine;
  readonly controls = new KartControls();
  private readonly app: HTMLElement;
  private readonly shared = readShared();
  private readonly saved = readSaved();
  private readonly track = new KartTrack();
  private readonly hall: KartHall;
  private readonly field: KartField;
  private readonly fx = new KartFx();
  private readonly hud: KartHud;
  private readonly audio = new AudioEngine();
  private readonly phone = new Phone();
  private readonly updates = new Updates();
  private readonly sun = new DirectionalLight(0xfff1dc, 2.1);
  private readonly drivers: readonly KartDriver[];
  private readonly rows: readonly ScreenRow[];
  private light: WebGLRenderTarget;
  private sheet: Sheet | null = null;
  private menu: HTMLElement | null = null;
  /** The player's own face, as an address. */
  private face = savedFace();
  private wasIntro = false;
  /** The best whole lap, from line to line. */
  private best: GhostLap | null = null;
  private readonly recorder = new GhostRecorder();
  private readonly ghost: KartGhost;
  private readonly rider = { x: 0, y: 0, z: 0, yaw: 0, along: 0 };
  private readonly myPlace = new Vector3();
  /** The menu is open and the karts drive by themselves. */
  private show = true;
  private goLamp = 0;
  private stuck = 0;
  private pushed = 0;
  private showTime = 0;
  private readonly eye = new Vector3();
  private readonly aim = new Vector3();
  private readonly wantEye = new Vector3();
  private readonly wantAim = new Vector3();
  private cut = true;
  private shake = 0;
  private swing = 0;

  constructor(app: HTMLElement) {
    this.app = app;
    const { shared } = this;
    const others = LIVERY_IDS.filter((id) => id !== shared.livery && !['britishRacingHeritage', 'racingGreen', 'volt', 'monzaEspresso'].includes(id));
    const start = shared.number % others.length;
    this.drivers = Array.from({ length: FIELD }, (_, i) => {
      if (i === 0) return { livery: shared.livery, number: shared.number };
      const livery = others[(start + i) % others.length]!;
      return { livery, number: LIVERIES[livery].number };
    });
    this.engine = new Engine(app, shared.preset, {
      fixedUpdate: (dt) => this.step(dt),
      frameUpdate: (dt, alpha) => this.frame(dt, alpha),
      render: () => this.engine.renderer.render(this.engine.scene, this.engine.camera),
      resize: () => undefined,
      running: (on) => {
        this.audio.setRunning(on && !this.show);
        void this.phone.awake(on && !this.show);
      },
      contextLost: () => this.hud.say('Restoring the picture…', 5),
      contextRestored: () => {
        this.light.dispose();
        this.light = hallLight(this.engine.renderer);
        this.engine.scene.environment = this.light.texture;
      },
    });
    const { scene, renderer, camera } = this.engine;
    renderer.toneMappingExposure = 1.02;
    this.race = new KartRace(this.track);
    this.race.onEvent = (event) => this.happened(event);
    this.rows = this.drivers.map((d, i) => ({ name: i === 0 ? 'You' : LIVERIES[d.livery].name, number: d.number, colour: `#${new Color(LIVERIES[d.livery].coats.body.color).getHexString()}`, me: i === 0 }));
    this.hall = new KartHall(this.track);
    this.field = new KartField(this.drivers, shared.preset.crowdDensity > 0.7);
    this.ghost = new KartGhost(this.track);
    this.best = GhostLap.parse(this.stored(GHOST));
    this.light = hallLight(renderer);
    scene.environment = this.light.texture;
    scene.environmentIntensity = 0.95;
    scene.background = new Color(0x15181c);
    const { sun } = this;
    sun.castShadow = true;
    sun.shadow.mapSize.setScalar(shared.preset.shadowMapSize);
    Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 1, far: 34 });
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 0.02;
    sun.shadow.intensity = 0.72;
    scene.add(new HemisphereLight(0xe9f0f7, 0x5a5148, 0.6), sun, sun.target, this.hall.group, this.field.group, this.fx.group, this.ghost.mesh);
    camera.near = 0.08;
    camera.far = 180;
    this.hud = new KartHud(app, this.track, this.controls, this.drivers.map((d) => LIVERIES[d.livery].coats.body.color), (action) => this.act(action));
    this.controls.onAction = (action) => this.act(action);
    this.controls.gyro.sensitivity = shared.sensitivity;
    this.audio.setMuted(!shared.sound);
    this.audio.setVolume(shared.volume);
    this.phone.vibration = shared.vibration;
    if (window.matchMedia('(pointer: coarse)').matches || query.has('touch')) document.body.classList.add('is-touch');
    window.addEventListener('pointerdown', () => {
      if (!this.show && !this.engine.paused && this.audio.output?.context.state !== 'running') this.audio.start();
    });
  }

  start(): Promise<void> {
    if (this.face) void loadPicture(this.face).then((image) => this.field.wear(image), () => (this.face = null));
    this.openMenu();
    this.engine.start();
    return Promise.resolve();
  }

  private stored(key: string): string | null {
    try {
      return localStorage.getItem(key);
    } catch {
      // Storage unavailable: nothing was kept.
      return null;
    }
  }

  private save(): void {
    try {
      localStorage.setItem(SAVE, JSON.stringify(this.saved));
    } catch {
      // Storage unavailable: it lasts for this visit only.
    }
  }

  // ------------------------------------------------------------------------------------------------ menu and sheets

  private openMenu(): void {
    this.closeSheet();
    this.show = true;
    this.hud.root.hidden = true;
    this.audio.setRunning(false);
    this.race.start({ laps: 0, pace: 'medium' });
    this.race.phase = 'race';
    this.hall.screen.lamps(0, false);
    this.fx.clear();
    this.field.settle(this.race.karts);
    this.cut = true;
    this.engine.hold('sheet', false);

    const touch = document.body.classList.contains('is-touch');
    const overlay = document.createElement('div');
    overlay.className = 'start kart-start';
    this.menu = overlay;
    const title = document.createElement('h1');
    title.innerHTML = '<small>SPA</small>Barikart';
    const intro = document.createElement('p');
    intro.textContent = this.saved.best === null ? 'Indoor karting with climbs, drops and a bridge.' : `Your best lap: ${formatTime(this.saved.best)}`;
    const row = (label: string, options: readonly (readonly [string, string])[], value: string, choose: (id: string) => void): HTMLElement => {
      const box = document.createElement('div');
      box.className = 'steering';
      box.setAttribute('role', 'group');
      box.setAttribute('aria-label', label);
      box.append(label);
      const all = options.map(([id, text]) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = text;
        b.setAttribute('aria-pressed', String(id === value));
        b.addEventListener('click', () => {
          for (const other of all) other.setAttribute('aria-pressed', String(other === b));
          choose(id);
        });
        box.appendChild(b);
        return b;
      });
      return box;
    };
    const options = document.createElement('div');
    options.className = 'options';
    options.append(
      row('Laps', KART_LAPS.map((n) => [String(n), String(n)] as const), String(this.saved.laps), (id) => {
        this.saved.laps = Number(id);
        this.save();
      }),
      row('Opponents', [['easy', 'Relaxed'], ['medium', 'Quick'], ['fast', 'Sharp']], this.saved.pace, (id) => {
        this.saved.pace = id as Pace;
        this.save();
      }),
    );
    options.append(row('Driving help', [['on', 'On'], ['off', 'Off']], this.saved.help ? 'on' : 'off', (id) => {
      this.saved.help = id === 'on';
      this.save();
    }));
    let steer: SteerMode = touch && this.controls.gyro.status !== 'unsupported' ? this.shared.steer : 'touch';
    if (touch && this.controls.gyro.status !== 'unsupported') options.append(row('Steer with', [['tilt', 'Tilt'], ['touch', 'Slider']], steer, (id) => (steer = id as SteerMode)));
    const actions = document.createElement('div');
    actions.className = 'actions';
    const button = (label: string, className: string, run: () => void): void => {
      const b = document.createElement('button');
      b.textContent = label;
      b.className = className;
      b.addEventListener('click', run);
      actions.appendChild(b);
    };
    button('Race', 'primary', () => this.begin(this.saved.laps, steer));
    button('Practice', '', () => this.begin(0, steer));
    button('Your face', '', () => this.editFace());
    button('Back to Spa Brace', 'home', () => this.leave());
    const keys = document.createElement('p');
    keys.className = 'keys';
    keys.innerHTML = touch ? 'Touch the brake in a corner to slide. Straighten up for a push.'
      : '<kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> or arrows to drive, <kbd>Space</kbd> in a corner to slide, <kbd>C</kbd> camera, <kbd>R</kbd> back to the middle, <kbd>P</kbd> pause';
    overlay.append(title, intro, options, actions, keys);
    this.app.appendChild(overlay);
    this.updates.release = () => this.engine.release();
    this.updates.onReady = () => {
      if (this.menu) this.updates.load(false);
    };
    if (this.updates.ready) this.updates.load(false);
  }

  private editFace(): void {
    const { menu } = this;
    if (menu) menu.hidden = true;
    const editor = new FaceEditor(this.app, this.face !== null);
    editor.onDone = (choice) => {
      if (menu) menu.hidden = false;
      if (!choice) return;
      const { face } = choice;
      this.field.wear(face);
      const kept = saveFace(face);
      this.face = face?.toDataURL('image/jpeg', 0.88) ?? null;
      this.cut = true;
      if (!kept) this.hud.say('No room to keep your face: it lasts for this visit', 5);
    };
  }

  private leave(): void {
    this.engine.release();
    setTimeout(() => location.assign(`${import.meta.env.BASE_URL}index.html`), LEAVE);
  }

  private begin(laps: number, steer: SteerMode): void {
    // Sound, motion and full screen are only given inside this tap.
    this.audio.start();
    if (document.body.classList.contains('is-touch')) void this.phone.fill();
    void this.steerWith(steer);
    this.menu?.remove();
    this.menu = null;
    this.restart(laps);
  }

  private async steerWith(mode: SteerMode): Promise<void> {
    this.controls.mode = mode;
    if (mode === 'touch') {
      this.controls.gyro.disable();
      return;
    }
    const status = await this.controls.gyro.enable();
    if (status !== 'denied' && status !== 'unsupported') return;
    this.controls.mode = 'touch';
    this.hud.say('Tilt is not allowed here: use the slider', 5);
  }

  private restart(laps: number): void {
    this.closeSheet();
    this.show = false;
    this.controls.release();
    this.controls.gyro.settling = true;
    this.race.start({ laps, pace: this.saved.pace, help: this.saved.help, intro: this.face ? INTRO : 0 });
    this.field.settle(this.race.karts);
    this.fx.clear();
    this.cut = true;
    this.stuck = 0;
    this.goLamp = 0;
    this.hall.screen.lamps(0, false);
    this.hud.root.hidden = false;
    this.recorder.begin(false);
    this.hud.say(laps === 0 ? (this.best ? `Your ghost joins on lap 2: ${formatTime(this.best.time)}` : 'Drive a lap: your best one comes back as a ghost') : '', 4);
    this.audio.setRunning(true);
    void this.phone.awake(true);
  }

  private closeSheet(): void {
    this.sheet?.close();
    this.sheet = null;
    this.engine.hold('sheet', false);
  }

  private act(action: KartAction): void {
    if (this.show) return;
    if (action === 'pause') {
      if (this.sheet) return;
      this.pause();
    } else if (this.sheet) return;
    else if (action === 'camera') {
      this.saved.camera = this.saved.camera === 'chase' ? 'helmet' : 'chase';
      this.cut = true;
      this.save();
    } else if (this.race.phase === 'race') this.putBack();
  }

  private pause(): void {
    if (this.race.phase === 'done') return;
    this.controls.release();
    this.engine.hold('sheet', true);
    const sheet = (this.sheet = new Sheet(this.app, 'Pause'));
    const go = (): void => {
      this.closeSheet();
      this.controls.gyro.calibrate();
    };
    sheet.onDismiss = go;
    if (this.phone.canVibrate) sheet.checkbox('Vibration', this.phone.vibration, (on) => (this.phone.vibration = on));
    sheet.checkbox('Sound', this.shared.sound, (on) => {
      this.shared.sound = on;
      this.audio.setMuted(!on);
    });
    sheet.buttons(
      { label: 'Continue', primary: true, run: go },
      { label: 'Start again', run: () => this.restart(this.race.rules.laps) },
      { label: 'Menu', run: () => this.openMenu() },
    );
  }

  private results(): void {
    if (this.show || this.sheet) return;
    const { race } = this;
    const place = race.results.findIndex((r) => r.kart === 0) + 1;
    const sheet = (this.sheet = new Sheet(this.app, place === 1 ? 'You win!' : place <= 3 ? `Podium: P${place}` : `P${place}`));
    if (this.face) {
      const badge = document.createElement('img');
      badge.className = 'face-badge';
      badge.alt = '';
      badge.src = this.face;
      sheet.form.prepend(badge);
    }
    const table = document.createElement('table');
    const first = race.results[0]!;
    race.results.forEach((r, i) => {
      const tr = table.insertRow();
      if (r.kart === 0) tr.className = 'me';
      const driver = this.drivers[r.kart]!;
      const cells = [String(i + 1), r.kart === 0 ? 'You' : `#${driver.number} ${LIVERIES[driver.livery].name}`, i === 0 ? formatTime(r.time) : `+${(r.time - first.time).toFixed(1)}`, formatTime(r.best)];
      for (const text of cells) tr.insertCell().textContent = text;
    });
    sheet.form.appendChild(table);
    if (this.saved.best !== null) sheet.text('p', `Your best lap ever: ${formatTime(this.saved.best)}`);
    sheet.buttons(
      { label: 'Race again', primary: true, run: () => this.restart(race.rules.laps) },
      { label: 'Menu', run: () => this.openMenu() },
    );
  }

  // ------------------------------------------------------------------------------------------------------- the race

  private happened(event: KartEvent): void {
    if (this.show) return;
    const { race } = this;
    if (event === 'light') this.audio.signal(false);
    else if (event === 'go') {
      this.audio.signal(true);
      this.goLamp = 2;
      this.controls.gyro.settling = false;
      if (!this.saved.learned) this.hud.say(`${document.body.classList.contains('is-touch') ? 'Touch the brake' : 'Press Space'} in a corner to slide, straighten up for a push`, 7);
    } else if (event === 'last') this.hud.say('Last lap!', 3);
    else if (event === 'finish') {
      this.keepBest();
      this.controls.release();
      this.hud.say(race.position === 1 ? 'You win!' : `Finished: P${race.position}`, 3);
      const { results } = race;
      // A new start in the meantime has its own result.
      setTimeout(() => {
        if (race.phase === 'done' && race.results === results) this.results();
      }, 2600);
    } else {
      this.keepGhost();
      const record = this.keepBest();
      this.hud.say(record ? `Best lap: ${formatTime(race.lastLap)}` : formatTime(race.lastLap), 2.6);
    }
  }

  /** The lap just driven becomes the ghost when it is quicker, and the next one is written down. */
  private keepGhost(): void {
    const lap = this.recorder.end(this.race.lastLap, this.riding(this.track.length));
    this.recorder.begin(true);
    if (!lap || (this.best && lap.time >= this.best.time)) return;
    this.best = lap;
    try {
      localStorage.setItem(GHOST, String(lap));
    } catch {
      // Storage unavailable: the ghost lasts for this visit only.
    }
  }

  private riding(along: number): typeof this.rider {
    const { x, y, z, yaw } = this.race.karts[0]!;
    return Object.assign(this.rider, { x, y, z, yaw, along });
  }

  /** Shows the ghost in practice, and how far it is ahead. */
  private haunt(): void {
    const { race, best } = this;
    const on = best !== null && !this.show && race.phase === 'race' && race.rules.laps === 0 && race.lap > 1;
    this.ghost.show(on ? best : null, race.lapTime, this.myPlace.setFromMatrixPosition(this.field.frames[0]!), this.engine.camera.position);
    this.hud.chase(on && race.lapTime > 1 ? race.lapTime - best.when(race.along) : null, this.ghost.mesh.visible ? this.ghost.pose : null);
  }

  private keepBest(): boolean {
    const { best } = this.race;
    if (!Number.isFinite(best) || (this.saved.best !== null && best >= this.saved.best)) return false;
    this.saved.best = best;
    this.save();
    return true;
  }

  private putBack(): void {
    const kart = this.race.karts[0]!;
    const { progress } = kart;
    kart.reset(kart.place.s, this.track.sample(kart.place.s, kart.spot).line * 0.5, 3);
    kart.progress = progress;
    this.field.settle(this.race.karts);
    this.cut = true;
    this.stuck = 0;
  }

  private step(dt: number): void {
    const { race, field } = this;
    field.remember(race.karts);
    const me = race.karts[0]!;
    race.step(dt, this.show ? race.drive(dt) : this.controls.update(dt, me.speed));
    if (this.show) return;
    if (race.phase === 'race') this.recorder.add(race.lapTime, this.riding(race.along));
    if (me.bump > 0.9) {
      this.audio.impact(me.bump);
      this.phone.bump(me.bump);
      this.shake = Math.min(1, this.shake + me.bump * 0.09);
    }
    if (me.landing > 1.3) {
      this.audio.impact(me.landing * 0.6);
      this.phone.tick('dip');
      this.shake = Math.min(1, this.shake + me.landing * 0.07);
    }
    me.bump = me.landing = 0;
    if (me.boost > this.pushed + 0.1) {
      this.phone.tick('gear');
      if (!this.saved.learned) {
        this.saved.learned = true;
        this.save();
        this.hud.say('That is it: a push!', 2);
      }
    }
    this.pushed = me.boost;
    // Full throttle against a barrier or another kart for a while: put it back in the middle.
    this.stuck = race.phase === 'race' && me.speed < 0.8 && this.controls.state.throttle > 0.5 ? this.stuck + dt : 0;
    if (this.stuck > 2.2) this.putBack();
  }

  private frame(dt: number, alpha: number): void {
    const { race, field, hall, fx, hud } = this;
    const me = race.karts[0]!;
    // Your own face first, then the road.
    const intro = this.face !== null && !this.show && race.waiting > 1.1;
    if (intro !== this.wasIntro) this.cut = true;
    this.wasIntro = intro;
    const watched = this.show || intro || race.phase === 'done';
    const helmet = this.saved.camera === 'helmet' && !watched;
    field.watcher = watched ? this.eye : null;
    field.update(dt, alpha, race.karts, race.field, helmet, this.eye);
    const frame = field.frames[0]!;
    fx.update(dt, me, frame);
    this.haunt();
    hall.update(dt);
    this.goLamp = Math.max(0, this.goLamp - dt);
    if (!this.show) {
      this.board();
      hud.update(dt, race, this.saved.best ?? Infinity);
      document.body.classList.toggle('tilt', this.controls.tilting);
      this.sound(dt);
    }
    if (intro) this.introCamera(dt);
    else if (this.show || race.phase === 'done') this.showCamera(dt);
    else if (helmet) this.helmetCamera(dt);
    else this.chaseCamera(dt);
    const at = this.wantAim.setFromMatrixPosition(frame);
    // Whole texels of the shadow map, so its edges do not crawl.
    const grid = 30 / this.sun.shadow.mapSize.x;
    at.set(Math.round((at.x + Math.sin(me.course) * 5) / grid) * grid, Math.round(at.y / 0.5) * 0.5, Math.round((at.z + Math.cos(me.course) * 5) / grid) * grid);
    this.sun.target.position.copy(at);
    this.sun.position.set(at.x + 2.6, at.y + 16, at.z + 3.4);
  }

  /** What the screen above the line shows. */
  private board(): void {
    const { race, hall } = this;
    if (race.phase === 'grid' || this.goLamp > 0) hall.screen.lamps(race.lights, this.goLamp > 0);
    else if (race.rules.laps === 0) hall.screen.order(`Practice, lap ${race.lap}`, [this.rows[0]!]);
    else hall.screen.order(`Lap ${Math.min(race.lap, race.rules.laps)} of ${race.rules.laps}`, race.rank().map((i) => this.rows[i]!));
  }

  private sound(dt: number): void {
    const { scene } = this.audio;
    const { karts, field } = this.race;
    const me = karts[0]!;
    // One gear and a slipping clutch: the revs follow the wheels from a steady tick-over.
    const revs = (speed: number): number => 4300 + 5200 * Math.min(1.25, speed / 21);
    scene.rpm = revs(me.speed) + (me.airborne ? 900 : 0) + (me.boost > 0 ? 500 : 0) + (this.race.phase === 'grid' ? 1500 * this.controls.state.throttle : 0);
    scene.load = this.race.phase === 'grid' ? this.controls.state.throttle * 0.5 : me.boost > 0 ? 1 : me.throttle;
    scene.speed = me.speed;
    scene.slip = me.airborne ? 0 : me.sliding !== 0 ? 0.58 : MathUtils.clamp(Math.abs(me.steer) * 1.1 - 0.75, 0, 0.35) + (me.brake > 0.6 ? 0.3 : 0);
    let near = Infinity;
    for (let i = 1; i < field; i++) {
      const k = karts[i]!;
      const d = Math.hypot(k.x - me.x, k.y - me.y, k.z - me.z);
      if (d >= near) continue;
      near = d;
      scene.rivalSpeed = k.speed;
      scene.rivalRpm = revs(k.speed) * 0.97;
      scene.rivalSide = MathUtils.clamp((-(k.x - me.x) * Math.cos(me.yaw) + (k.z - me.z) * Math.sin(me.yaw)) / 6, -1, 1);
      scene.rivalClosing = ((me.x - k.x) * (Math.sin(k.course) * k.speed - Math.sin(me.course) * me.speed) + (me.z - k.z) * (Math.cos(k.course) * k.speed - Math.cos(me.course) * me.speed)) / Math.max(d, 0.5);
    }
    scene.rivalDistance = near * 1.6;
    this.audio.update(dt);
  }

  // -------------------------------------------------------------------------------------------------------- cameras

  private point(dt: number, stiff: number, fov: number): void {
    const { camera } = this.engine;
    const { eye, aim } = this;
    const k = this.cut ? 1 : 1 - Math.exp(-dt * stiff);
    this.cut = false;
    eye.lerp(this.wantEye, k);
    aim.lerp(this.wantAim, k);
    this.shake *= Math.exp(-dt * 7);
    const t = performance.now() / 1000;
    camera.position.copy(eye);
    camera.position.y += this.shake * 0.07 * Math.sin(t * 71);
    camera.lookAt(aim);
    camera.rotateZ(this.shake * 0.02 * Math.sin(t * 53));
    // A narrow, upright screen needs a wider look to show the same track.
    const wide = fov + 24 * MathUtils.clamp(1.2 - camera.aspect, 0, 0.8);
    if (Math.abs(camera.fov - wide) < 0.02) return;
    camera.fov += (wide - camera.fov) * (1 - Math.exp(-dt * 5));
    camera.updateProjectionMatrix();
  }

  private chaseCamera(dt: number): void {
    const me = this.race.karts[0]!;
    const { track, wantEye, wantAim } = this;
    const at = wantAim.setFromMatrixPosition(this.field.frames[0]!);
    // It looks into the corner a little, along the road rather than along the nose.
    const { spot } = me;
    const road = Math.atan2(spot.tx, spot.tz);
    const off = Math.atan2(Math.sin(road - me.course), Math.cos(road - me.course));
    const want = me.course + MathUtils.clamp(off, -0.5, 0.5) * 0.35 - me.slip * 0.22;
    if (this.cut) this.swing = want;
    this.swing += Math.atan2(Math.sin(want - this.swing), Math.cos(want - this.swing)) * (1 - Math.exp(-dt * 8.5));
    const sin = Math.sin(this.swing);
    const cos = Math.cos(this.swing);
    const far = 2.75 + 0.35 * Math.min(1, me.speed / 20) + (me.boost > 0 ? 0.3 : 0);
    const { x, y, z } = at;
    const rise = MathUtils.clamp(spot.slope, -0.25, 0.25);
    wantEye.set(x - sin * far, y + 1.32 - rise * 1.5, z - cos * far);
    // Between the barriers, also in a hairpin.
    const place = track.follow(wantEye.x, wantEye.z, { s: me.place.s, lat: 0 });
    const over = Math.abs(place.lat) - 3.55;
    if (over > 0) {
      const back = track.sample(place.s, KartTrack.createSpot());
      wantEye.x += back.tz * Math.sign(place.lat) * over;
      wantEye.z -= back.tx * Math.sign(place.lat) * over;
    }
    wantAim.set(x + sin * 3.2, y + 0.55 + rise * 2.6, z + cos * 3.2);
    this.point(dt, 26, 66 + 9 * Math.min(1, me.speed / 20) + (me.boost > 0 ? 6 : 0));
  }

  private helmetCamera(dt: number): void {
    const me = this.race.karts[0]!;
    const frame = this.field.frames[0]!;
    this.wantEye.set(0, 0.86, -0.2).applyMatrix4(frame);
    // The head turns to where the kart goes.
    const look = me.slip * 0.75 - me.bend * 1.4;
    this.wantAim.set(MathUtils.clamp(look, -0.6, 0.6) * 5, 0.52, 5).applyMatrix4(frame);
    this.point(dt, 60, 76 + (me.boost > 0 ? 6 : 0));
  }

  /** Close to the driver on the grid, moving a little to the side. */
  private introCamera(dt: number): void {
    const t = 1 - (this.race.waiting - 1.1) / INTRO;
    const frame = this.field.frames[0]!;
    this.wantEye.set(0.75 - 0.5 * t, 1.32, 1.95 - 0.35 * t).applyMatrix4(frame);
    this.wantAim.set(0, 0.95, -0.2).applyMatrix4(frame);
    this.point(dt, 30, 46);
  }

  /** Slow turn round the kart behind the menu and after the finish. */
  private showCamera(dt: number): void {
    this.showTime += dt;
    const me = this.race.karts[0]!;
    const at = this.wantAim.setFromMatrixPosition(this.field.frames[0]!);
    // From behind, or from the front when there is a face to see.
    const turn = me.course + (this.face ? 0.55 : 2.55) + (this.face ? 0.45 : 0.75) * Math.sin(this.showTime * 0.21);
    const { x, y, z } = at;
    this.wantEye.set(x + Math.sin(turn) * 3.6, y + 1.25 + 0.35 * Math.sin(this.showTime * 0.17), z + Math.cos(turn) * 3.6);
    this.wantAim.set(x, y + 0.45, z);
    if (this.show && this.engine.camera.aspect > 1.2) {
      // The menu is on the left, so the kart moves to the right.
      const side = this.face ? 2.3 : 1.7;
      const out = turn + Math.PI / 2;
      this.wantEye.x += Math.sin(out) * -side;
      this.wantEye.z += Math.cos(out) * -side;
      this.wantAim.x += Math.sin(out) * -side;
      this.wantAim.z += Math.cos(out) * -side;
    }
    this.point(dt, 9, 60);
  }
}

const app = document.getElementById('app')!;
await boot(app, () => new KartGame(app).start());
