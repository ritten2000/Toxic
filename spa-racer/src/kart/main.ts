import { thrift } from '../core/Picture.ts';
import '../ui/style.css';
import './kart.css';
import { BackSide, BoxGeometry, Color, MathUtils, Matrix4, Mesh, PointLight, Scene, ShaderMaterial, Vector3, type WebGLRenderTarget } from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { AudioEngine } from '../audio/AudioEngine.ts';
import { MineSound } from '../audio/MineSound.ts';
import { kartRevs } from '../audio/KartMotor.ts';
import { unlockAudio } from '../audio/Unlock.ts';
import { SoundButton } from '../ui/SoundButton.ts';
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
import { GhostLap, GhostRecorder } from './GhostLap.ts';
import { BLOOM, KartFilm } from './KartFilm.ts';
import { COINS, KartCoins } from './KartCoins.ts';
import { KartHarbour } from './KartHarbour.ts';
import { Roadside } from './Roadside.ts';
import { KartWarmth } from './KartChunks.ts';
import { KartControls, type KartAction } from './KartControls.ts';
import { KartDecor } from './KartDecor.ts';
import { KartDisco } from './KartDisco.ts';
import { KartFx } from './KartFx.ts';
import { FEEL, KartFeel, readFeel } from './KartFeel.ts';
import { KartGrit, type Dust } from './KartGrit.ts';
import { KartWalk } from './KartWalk.ts';
import { KartTuning } from './KartTuning.ts';
import { KartSpray } from './KartSpray.ts';
import { KartGhost } from './KartGhost.ts';
import { KartHall } from './KartHall.ts';
import { KartHud } from './KartHud.ts';
import { isFair, KartLight } from './KartLight.ts';
import { COBBLES_CREDIT, KartCobbles } from './KartCobbles.ts';
import { WORD } from './KartComicArt.ts';
import { PRIZE } from './KartGallery.ts';
import { FOUNTAIN, KartPranks } from './KartPranks.ts';
import { GAG } from './KartSlapstick.ts';
import { JOINT, KartGround } from './KartGround.ts';
import { roughness, surface } from './KartRough.ts';
import { SERVING_CREDIT } from './KartServing.ts';
import { loadSculpture } from './KartKid.ts';
import { KartMine } from './KartMine.ts';
import { KartDream } from './KartDream.ts';
import { KartFish } from './KartFish.ts';
import { KartField, type KartDriver } from './KartModel.ts';
import { KartOutside } from './KartOutside.ts';
import { PACE, type Pace } from './KartPilot.ts';
import type { Kart } from './Kart.ts';
import { askRoom, openRoom, paint, type LobbyRequest } from './KartLobby.ts';
import { KartRival, tell, TELL } from './KartRival.ts';
import { readRoomCode, Room, type Start } from '../online/Room.ts';
import { FIELD, KART_LAPS, KartRace, type KartEvent } from './KartRace.ts';
import type { ScreenRow } from './KartScreen.ts';
import { BELFRY, KartTrack } from './KartTrack.ts';
import { KartZones } from './KartZones.ts';
import { KartCharms } from './KartCharms.ts';
import { GOLDEN_GLSL } from './KartKitchen.ts';
import { KartShade } from './KartShade.ts';
import { speckle } from './Sweep.ts';

const SAVE = 'spabrace.kart.v6';
/** Goes up whenever the track changes: laps and live races are only comparable on the same one. */
const TRACK = 16;
const GHOST = `spabrace.kart.ghost.v${TRACK}`;
/** Settings and coins of the shorter tracks, whose best lap means nothing here. */
const BEFORE = ['spabrace.kart.v2', 'spabrace.kart.v3', 'spabrace.kart.v4', 'spabrace.kart.v5'] as const;
/** Of the shorter tracks and of the face from a photo: no longer of use. */
const OLD = ['spabrace.kart.v1', 'spabrace.kart.ghost.v1', 'spabrace.kart.ghost.v2', 'spabrace.kart.ghost.v3', 'spabrace.kart.ghost.v4', 'spabrace.kart.face.v1'];
/** Settings of the big game that also count here. */
const SHARED = 'spa-racer.prefs.v1';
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
  /** Backflips landed, and all coins together. */
  flips: number;
  coins: number;
  blur: boolean;
}

interface Shared {
  livery: LiveryId;
  number: number;
  /** Name of the player. */
  driver: string;
  steer: SteerMode;
  sensitivity: number;
  sound: boolean;
  /** The tune in the menu. */
  music: boolean;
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
    livery, number: typeof p.number === 'number' && p.number > 0 ? p.number : LIVERIES[livery].number, driver: typeof p.driver === 'string' ? p.driver : '',
    steer: p.steer === 'touch' ? 'touch' : 'tilt', sensitivity: typeof p.sensitivity === 'number' ? MathUtils.clamp(p.sensitivity, 0.4, 2.2) : 1,
    sound: p.sound !== false, music: p.music !== false, volume: typeof p.volume === 'number' ? MathUtils.clamp(p.volume, 0, 1) : 0.6, vibration: p.vibration !== false,
    // The hall is drawn directly, without the film stages of the big circuit.
    preset: { ...QUALITY_PRESETS[isQualityName(quality) ? quality : detectQuality()], postProcessing: false },
  };
}

function readSaved(): Saved {
  const now = read(SAVE);
  const p = Object.keys(now).length > 0 ? now : { ...read(BEFORE[0]), ...read(BEFORE[1]), ...read(BEFORE[2]), ...read(BEFORE[3]), best: null, laps: 1 };
  return {
    laps: KART_LAPS.some((n) => n === p.laps) ? (p.laps as number) : 1,
    pace: typeof p.pace === 'string' && p.pace in PACE ? (p.pace as Pace) : 'easy',
    best: typeof p.best === 'number' && p.best > 5 ? p.best : null,
    camera: p.camera === 'helmet' ? 'helmet' : 'chase',
    help: p.help !== false,
    learned: p.learned === true,
    flips: typeof p.flips === 'number' ? p.flips : 0,
    coins: typeof p.coins === 'number' ? p.coins : 0,
    blur: p.blur !== false,
  };
}

const HALL_GLSL = /* glsl */ `
  vec3 colour = mix(vec3(0.11, 0.105, 0.1), vec3(0.2, 0.21, 0.23), smoothstep(-0.3, 0.4, d.y));
  if (d.y > 0.06) {
    vec2 roof = d.xz / d.y * 11.0;
    vec2 cell = abs(fract(roof / vec2(12.2, 13.4)) - 0.5) * vec2(12.2, 13.4);
    float lamp = (1.0 - smoothstep(0.7, 1.1, cell.x)) * (1.0 - smoothstep(3.7, 4.3, cell.y));
    float far = smoothstep(0.06, 0.3, d.y);
    colour = mix(mix(vec3(0.05, 0.12, 0.3), vec3(0.3, 0.05, 0.26), 0.5 + 0.5 * d.x), mix(vec3(0.03), vec3(5.0, 5.4, 6.6), lamp), far);
  }`;

/** Light from all sides as a picture for everything that shines: `colour` for the direction `d`. */
function lightFrom(renderer: Engine['renderer'], body: string): WebGLRenderTarget {
  const scene = new Scene();
  scene.add(new Mesh(new BoxGeometry(10, 10, 10), new ShaderMaterial({
    side: BackSide,
    depthTest: false,
    vertexShader: 'varying vec3 vWay;\nvoid main() { vWay = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vWay;\nvoid main() {\nvec3 d = normalize(vWay);\n${body}\ngl_FragColor = vec4(colour, 1.0);\n}`,
  })));
  const filter = new SkyLight(renderer);
  const target = filter.fromScene(scene, 0.01);
  filter.dispose();
  return target;
}

/** A soft room with windows, lit as warm as the evening: gives bronze, brass and wet stone something to mirror. */
function roomLight(renderer: Engine['renderer']): WebGLRenderTarget {
  const room = new RoomEnvironment();
  room.traverse((o) => {
    if (o instanceof PointLight) o.color.set(0xffd2a1);
  });
  const filter = new SkyLight(renderer);
  const target = filter.fromScene(room, 0.04);
  filter.dispose();
  room.dispose();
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
  private readonly decor: KartDecor;
  private readonly fx = new KartFx();
  private readonly grit = new KartGrit();
  private readonly feel = new KartFeel();
  private readonly ground = new KartGround();
  private tuning: KartTuning | null = null;
  /** Looking round on foot, with the race standing still. */
  private walk: KartWalk | null = null;
  private miners: MineSound | null = null;
  /** The panel lets the kart drive itself; such a lap does not count as the player's best. */
  private robot = false;
  private helped = false;
  /** How hard the floor of the kart touched since the last picture, 0..1. */
  private scrape = 0;
  private readonly spray = new KartSpray();
  /** Water that the wheels throw at the lens, 0..1. */
  private splash = 0;
  /** How much of the shaking and leaning the view takes over: none when watching, less in the helmet. */
  private driven = 1;
  private readonly hud: KartHud;
  private readonly audio = new AudioEngine('kart');
  private readonly speaker: SoundButton;
  private readonly phone = new Phone();
  private readonly updates = new Updates();
  private readonly mine: KartMine;
  private readonly disco: KartDisco;
  private readonly outside: KartOutside;
  private readonly dream: KartDream;
  private readonly charms: KartCharms;
  private readonly zones: KartZones;
  private readonly fish: KartFish;
  private readonly coins: KartCoins;
  private readonly film: KartFilm;
  /** 1 while it is night outside. */
  private readonly night: { readonly value: number };
  /** Sends things to the graphics chip long before they come into view. */
  private readonly warmth: KartWarmth;
  private readonly light: KartLight;
  /** Who sits in the karts, and the same for against the computer. */
  private drivers: readonly KartDriver[];
  private rows: readonly ScreenRow[];
  private readonly usual: { readonly drivers: readonly KartDriver[]; readonly rows: readonly ScreenRow[] };
  /** Friends elsewhere who race along, and while it is going on their karts: number 1 and on. */
  private room: Room | null = null;
  private live: { readonly ids: readonly string[]; readonly names: readonly string[]; readonly rivals: readonly KartRival[]; told: number; began: number } | null = null;
  private steer: SteerMode = 'touch';
  private invited = readRoomCode(query.get('live') ?? '') ?? '';
  /** What shines reflects the lamps of the hall, and in Waffletown a low sun. */
  private lamps!: WebGLRenderTarget;
  private golden!: WebGLRenderTarget;
  private parlour: WebGLRenderTarget | null = null;
  private sheet: Sheet | null = null;
  private menu: HTMLElement | null = null;
  /** The best whole lap, from line to line. */
  private best: GhostLap | null = null;
  private readonly recorder = new GhostRecorder();
  private readonly ghost: KartGhost;
  private readonly rider = { x: 0, y: 0, z: 0, yaw: 0, along: 0 };
  private readonly myPlace = new Vector3();
  private readonly label = new Vector3();
  /** The menu is open and the karts drive by themselves. */
  private show = true;
  /** Inside the cloud of sugar; seconds until something at the fair makes a sound again; and noise to make it with. */
  /** The gates of neon that are behind us. */
  private gates = 0;
  private ringing = 0;
  private armed = false;
  private static: AudioBuffer | null = null;
  private goLamp = 0;
  private stuck = 0;
  /** The last stone that was felt. */
  private beyond = false;
  /** Inside the comic book the controls are drawn in ink. */
  private onPaper = false;
  /** The hardest bump and landing since the last picture. */
  private hit = 0;
  private drop = 0;
  private joint = 0;
  private stone = 0;
  private inPort = false;
  private bridging = 0;
  private pushed = 0;
  private round = false;
  private sweet = false;
  private showTime = 0;
  private readonly eye = new Vector3();
  private readonly aim = new Vector3();
  /** What is up for the camera: in the looping that turns along. */
  private readonly wantUp = new Vector3(0, 1, 0);
  private readonly lie = new Matrix4();
  private readonly wantEye = new Vector3();
  private readonly wantAim = new Vector3();
  private cut = true;
  /** The light jumps along with the kart. */
  private fresh = true;
  private asked = false;
  private pictures = 0;
  private tone = 0;
  private toneAt = 0;
  private readonly cameraSpot = KartTrack.createSpot();
  /** Where the kart was in the last picture, and how far it moved since. */
  private readonly before = new Vector3();
  private readonly travel = new Vector3();
  private readonly cameraPlace = { s: 0, lat: 0 };
  private shake = 0;
  private swing = 0;
  /** Whether the last picture was of the other world. */
  private dreamt = false;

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
    thrift.lean = true;
    this.engine = new Engine(app, shared.preset, {
      fixedUpdate: (dt) => this.step(dt),
      frameUpdate: (dt, alpha) => this.frame(dt, alpha),
      render: () => this.draw(),
      resize: () => undefined,
      running: (on) => {
        this.audio.setRunning(on && (!this.show || this.menu !== null));
        void this.phone.awake(on && !this.show);
      },
      contextLost: () => this.hud.say('Restoring the picture…', 5),
      // The pictures were let go once the chip had them, so they are made anew.
      contextRestored: () => window.location.reload(),
    });
    const { scene, renderer, camera } = this.engine;
    renderer.toneMappingExposure = 1.1;
    this.race = new KartRace(this.track);
    this.race.onEvent = (event) => this.happened(event);
    this.rows = this.drivers.map((d, i) => ({ name: i === 0 ? 'You' : LIVERIES[d.livery].name, number: d.number, colour: `#${new Color(LIVERIES[d.livery].coats.body.color).getHexString()}`, me: i === 0 }));
    this.usual = { drivers: this.drivers, rows: this.rows };
    this.race.remote = (kart, i, step) => {
      const rival = this.live?.rivals[i - 1];
      if (!rival) return;
      const now = Date.now();
      rival.drive(step, kart, now);
      const gone = rival.gone(now);
      if (gone && !kart.absent && !this.race.results.some((r) => r.kart === i)) this.hud.say(`${this.live!.names[i - 1]!} lost the connection`, 3);
      kart.absent = gone;
    };
    this.race.clock = () => (this.live && this.live.began > 0 ? (performance.now() - this.live.began) / 1000 : 0);
    const grain = speckle();
    this.mine = new KartMine(this.track, grain);
    void loadSculpture('miner').then((model) => model && this.mine.man(model, this.hall.time));
    const shade = new KartShade();
    const harbour = new KartHarbour(new Roadside(this.track), this.race.quay);
    const cobbles = new KartCobbles();
    this.hall = new KartHall(this.track, grain, { shine: (way, beside) => harbour.shine(way, this.mine.shine(way, beside), beside) }, shade, cobbles, this.race.quay);
    this.disco = new KartDisco(this.track, this.hall.time);
    this.outside = new KartOutside(this.track, grain);
    this.zones = new KartZones(this.track, grain, this.hall.time, shade, cobbles, this.race.pranks, harbour, this.outside.group.children.filter((o) => o.name === 'Pines'));
    this.dream = new KartDream(this.track, grain, this.hall.time);
    this.decor = new KartDecor(this.track, grain, shade, [this.zones.group, this.outside.group, this.dream.group, ...this.hall.group.children.filter((o) => o.name !== 'Road' && o.name !== 'Rails')]);
    this.charms = new KartCharms(FIELD, grain, this.hall.time);
    this.fish = new KartFish(this.track, this.hall.time);
    this.coins = new KartCoins(this.track, this.hall.time);
    this.coins.onCoin = (count) => this.coin(count);
    readFeel();
    this.film = new KartFilm(renderer, scene, camera, 4);
    this.warmth = new KartWarmth(renderer, scene, 4);
    this.film.enabled = this.saved.blur;
    this.field = new KartField(this.drivers, shared.preset.crowdDensity > 0.7);
    this.field.apart = (s) => this.dream.holds(s) !== this.dream.inside;
    this.ghost = new KartGhost(this.track);
    this.best = GhostLap.parse(this.stored(GHOST));
    scene.environmentIntensity = 0.95;
    this.light = new KartLight(scene, this.track, shared.preset.shadowMapSize, this.mine.light, harbour);
    const pieces: Mesh[] = [];
    this.hall.group.traverse((o) => o instanceof Mesh && pieces.push(o));
    this.zones.portal.road = pieces;
    this.zones.portal.lights = [{ light: this.light.sun, dim: 0.05 }, { light: this.light.soft, dim: 0.3 }];
    this.shine();
    this.night = harbour.night;
    scene.add(this.hall.group, this.mine.group, this.disco.group, this.outside.group, this.zones.group, this.decor.group, this.dream.group, this.dream.veil, this.fish.mesh, this.coins.mesh, this.field.group, this.charms.group, this.fx.group, this.spray.mesh, ...this.grit.meshes, this.ghost.mesh);
    camera.near = 0.08;
    camera.far = 420;
    this.hud = new KartHud(app, this.track, this.controls, this.drivers.map((d) => LIVERIES[d.livery].coats.body.color), (action) => this.act(action));
    this.controls.onAction = (action) => this.act(action);
    this.controls.gyro.sensitivity = shared.sensitivity;
    this.audio.setMuted(!shared.sound);
    this.audio.setVolume(shared.volume);
    this.audio.setMusic(shared.music);
    this.phone.vibration = shared.vibration;
    if (window.matchMedia('(pointer: coarse)').matches || query.has('touch')) document.body.classList.add('is-touch');
    this.speaker = new SoundButton(app, this.audio, shared.sound, (on) => this.setSound(on));
    unlockAudio(this.audio, () => (!this.show || this.menu !== null) && !this.engine.paused);
  }

  private shine(): void {
    const { renderer, scene } = this.engine;
    this.lamps = lightFrom(renderer, HALL_GLSL);
    this.golden = lightFrom(renderer, GOLDEN_GLSL);
    this.parlour?.dispose();
    this.parlour = roomLight(renderer);
    scene.environment = this.lamps.texture;
    this.light.reflect(this.lamps.texture, this.parlour.texture);
    this.zones.reflect(this.golden.texture);
  }

  start(): Promise<void> {
    try {
      for (const key of OLD) localStorage.removeItem(key);
    } catch {
      // Storage unavailable: there is nothing to clear.
    }
    this.openMenu();
    if (this.invited) this.meet();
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
    this.disband();
    this.show = true;
    this.hud.root.hidden = true;
    this.audio.garage(true);
    this.audio.setRunning(true);
    this.race.start({ laps: 0, pace: 'medium' });
    this.race.phase = 'race';
    this.hall.screen.lamps(0, false);
    this.fx.clear();
    this.grit.clear();
    this.spray.clear();
    this.zones.lace.clear();
    this.coins.restock();
    this.field.settle(this.race.karts);
    this.cut = this.fresh = true;
    this.engine.hold('sheet', false);

    const touch = document.body.classList.contains('is-touch');
    const overlay = document.createElement('div');
    overlay.className = 'start kart-start';
    this.menu = overlay;
    const title = document.createElement('h1');
    title.innerHTML = '<small>SPA</small>Barikart';
    const intro = document.createElement('p');
    intro.textContent = this.saved.best === null ? 'Through the disco, down the coal mine, out through the roof, sideways over a lake, over the BMX track, through a comic book, past Bruges and Brussels, over the roller coaster, through the shooting gallery, between the bumper cars, through Waffletown, and once round the looping.' : `Your best lap: ${formatTime(this.saved.best)}, ${this.saved.coins} coins, ${this.saved.flips} backflip${this.saved.flips === 1 ? '' : 's'}`;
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
    this.steer = touch && this.controls.gyro.status !== 'unsupported' ? this.shared.steer : 'touch';
    if (touch && this.controls.gyro.status !== 'unsupported') options.append(row('Steer with', [['tilt', 'Tilt'], ['touch', 'Slider']], this.steer, (id) => (this.steer = id as SteerMode)));
    const actions = document.createElement('div');
    actions.className = 'actions';
    const button = (label: string, className: string, run: () => void): void => {
      const b = document.createElement('button');
      b.textContent = label;
      b.className = className;
      b.addEventListener('click', run);
      actions.appendChild(b);
    };
    button('Race', 'primary', () => this.begin(this.saved.laps, this.steer));
    button('Race friends live', '', () => this.meet());
    button('Practice', '', () => this.begin(0, this.steer));
    button('Look around', '', () => this.stroll());
    button('Back to Spa Brace', 'home', () => this.leave());
    const keys = document.createElement('p');
    keys.className = 'keys';
    keys.innerHTML = touch ? 'Touch the brake in a corner to slide. Straighten up for a push.'
      : '<kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> or arrows to drive, <kbd>Space</kbd> in a corner to slide, <kbd>C</kbd> camera, <kbd>R</kbd> back to the middle, <kbd>P</kbd> pause';
    const credit = document.createElement('p');
    credit.className = 'credit';
    const link = (label: string, href: string): HTMLAnchorElement => Object.assign(document.createElement('a'), { textContent: label, href, target: '_blank', rel: 'noopener' });
    credit.append('Adapted, ', link('CC BY 4.0', SERVING_CREDIT.licence), ': ');
    for (const [i, { title, url, author }] of [SERVING_CREDIT, COBBLES_CREDIT].entries()) credit.append(i > 0 ? ', ' : '', link(title, url), ` by ${author}`);
    overlay.append(title, intro, options, actions, keys, credit);
    this.app.appendChild(overlay);
    this.updates.release = () => this.engine.release();
    this.updates.onReady = () => {
      if (this.menu) this.updates.load(false);
    };
    if (this.updates.ready) this.updates.load(false);
  }

  // ---------------------------------------------------------------------------------------------------- friends elsewhere

  /** Asks for a name and a code, or goes back into the room one is in. */
  private meet(): void {
    this.closeSheet();
    const { invited, shared } = this;
    const request: LobbyRequest = {
      app: this.app, name: shared.driver, code: invited, laps: KART_LAPS, lap: this.saved.laps,
      enter: (code, name) => {
        shared.driver = name;
        this.remember({ driver: name });
        const room = (this.room = new Room(code, { name, livery: shared.livery, number: shared.number }, TRACK));
        room.onStart = (start) => this.depart(start);
        room.onPose = (id, race, pose) => {
          if (race === room.race) this.live?.rivals[this.live.ids.indexOf(id)]?.hear(pose, Date.now());
        };
        room.onFinish = (id, { race, time, best }) => {
          const i = this.live && race === room.race ? this.live.ids.indexOf(id) : -1;
          if (i >= 0) this.race.arrive(i + 1, time, best);
        };
        this.address(room.code);
        // Nobody touches the screen while waiting.
        void this.phone.awake(true);
        return room;
      },
      tapped: () => {
        this.saved.laps = request.lap;
        this.save();
        this.audio.start();
        if (!this.controls.tilting) void this.steerWith(this.steer);
        if (document.body.classList.contains('is-touch')) void this.phone.fill();
      },
      leave: () => {
        this.quit();
        document.querySelector('.sheet')?.remove();
      },
    };
    if (this.room) openRoom(request, this.room);
    else askRoom(request);
  }

  /** The code stays in the address, so that a page that is loaded again finds its way back into the room. */
  private address(code: string): void {
    const url = new URL(location.href);
    if (code) url.searchParams.set('live', code);
    else url.searchParams.delete('live');
    history.replaceState(null, '', url);
    this.invited = code;
  }

  /** Out of the room. */
  private quit(): void {
    this.room?.leave();
    this.room = null;
    void this.phone.awake(false);
    this.address('');
  }

  /** The race with people elsewhere is over: the karts are for the computer again. */
  private disband(): void {
    if (!this.live) return;
    this.live = null;
    this.room?.back();
    this.seat(this.usual.drivers, this.usual.rows, []);
  }

  private seat(drivers: readonly KartDriver[], rows: readonly ScreenRow[], names: readonly string[]): void {
    this.drivers = drivers;
    this.rows = rows;
    this.field.redress(drivers);
    this.hud.people(rows.map((r) => r.colour), ['', ...names]);
  }

  /** Everybody who is ready starts at this moment. */
  private depart({ laps, grid }: Start): void {
    const { room } = this;
    if (!room) return;
    const others = grid.filter((id) => id !== room.id).flatMap((id) => room.members.get(id) ?? []);
    this.seat(
      this.usual.drivers.map((d, i) => {
        const m = others[i - 1];
        return m ? { livery: isLiveryId(m.livery) ? m.livery : d.livery, number: m.number } : d;
      }),
      this.usual.rows.map((r, i) => {
        const m = others[i - 1];
        return m ? { name: m.name, number: m.number, colour: paint(m.livery), me: false } : r;
      }),
      others.map((m) => m.name),
    );
    document.querySelector('.sheet')?.remove();
    const now = Date.now();
    this.live = { ids: others.map((m) => m.id), names: others.map((m) => m.name), rivals: others.map(() => new KartRival(now)), told: 0, began: 0 };
    this.audio.garage(false);
    this.menu?.remove();
    this.menu = null;
    this.restart(laps, [room.id, ...this.live.ids].map((id) => grid.indexOf(id)));
    // The phone may not have had its say yet about tilting.
    if (this.steer === 'tilt' && !this.controls.tilting && this.controls.gyro.status !== 'active') void this.steerWith('tilt');
  }

  /** Tells the others where this kart is. */
  private report(): void {
    const { live, room } = this;
    const now = performance.now();
    if (!live || !room || now - live.told < TELL) return;
    live.told = Math.max(live.told + TELL, now - TELL);
    room.pose(tell(this.race.karts[0]!, Date.now()));
  }

  /** The names of the others over their karts, as long as they are near. */
  private names(): void {
    const { live, hud, engine: { camera }, race, field } = this;
    if (!live) return;
    camera.updateMatrixWorld();
    const { clientWidth: w, clientHeight: h } = this.app;
    for (let i = 1; i < race.field; i++) {
      // Over the head, also where the road is upside down.
      const at = this.label.set(0, 1.45, 0).applyMatrix4(field.frames[i]!);
      const far = at.distanceTo(this.eye);
      at.project(camera);
      const seen = !race.karts[i]!.absent && !field.apart(race.karts[i]!.place.s) && at.z < 1 && Math.abs(at.x) < 1.1;
      hud.tag(i, ((at.x + 1) / 2) * w, ((1 - at.y) / 2) * h, seen ? MathUtils.smoothstep(far, 2.5, 4) * (1 - MathUtils.smoothstep(far, 45, 60)) : 0);
    }
  }

  /** Stops the game behind a sheet, but not when others drive on. */
  private freeze(): void {
    if (!this.live) this.engine.hold('sheet', true);
  }

  private leave(): void {
    this.engine.release();
    setTimeout(() => location.assign(`${import.meta.env.BASE_URL}index.html`), LEAVE);
  }

  private begin(laps: number, steer: SteerMode): void {
    // Sound, motion and full screen are only given inside this tap. Motion goes first: full screen uses the tap up.
    void this.steerWith(steer);
    this.audio.garage(false);
    this.audio.start();
    if (document.body.classList.contains('is-touch')) void this.phone.fill();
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
    const { gyro } = this.controls;
    let status = await gyro.enable();
    // A tap may not count for the phone, for instance when the game was still busy loading: then the next one asks again.
    for (let tries = 0; status === 'denied' && gyro.unasked && tries < 5; tries++) {
      this.controls.mode = 'touch';
      this.hud.say('Tap the screen for tilt', 6);
      await new Promise((done) => window.addEventListener('touchend', done, { once: true, capture: true }));
      if (this.show || gyro.status === 'active') return;
      status = await gyro.enable();
    }
    if (status === 'denied' || status === 'unsupported') {
      this.controls.mode = 'touch';
      if (status === 'unsupported') this.hud.say('No motion sensor here: use the slider', 5);
      else if (!this.show && !this.sheet) this.explainTilt(false);
      return;
    }
    this.controls.mode = 'tilt';
    // The sensor may still wake up later, and then it steers.
    if (!(await gyro.speaks(3500)) && !this.show && !this.sheet && this.controls.mode === 'tilt') this.explainTilt(true);
  }

  /** An iPhone remembers a no until the app is closed, and then says nothing any more: here is the way out. */
  private explainTilt(silent: boolean): void {
    this.controls.release();
    this.freeze();
    const sheet = (this.sheet = new Sheet(this.app, 'Tilt is off'));
    const slider = (): void => this.closeSheet();
    sheet.onDismiss = slider;
    sheet.text('p', silent ? 'Your phone said yes, but does not tell how you hold it. Close the game completely (swipe it away) and open it again. If that does not help, restart the phone.'
      : 'Your phone does not let the game feel how you hold it. Close the game completely (swipe it away), open it again and tap Allow when it asks for motion.');
    sheet.buttons({ label: 'Try again', primary: true, run: () => this.retryTilt() }, { label: 'Use the slider', run: slider });
  }

  /** From a button, because the phone only asks after a tap. */
  private retryTilt(): void {
    void this.steerWith('tilt');
    this.closeSheet();
  }

  /** `live` holds the places on the grid in a race against people elsewhere. */
  private restart(laps: number, live?: readonly number[]): void {
    this.closeSheet();
    this.show = false;
    this.helped = this.robot;
    this.controls.release();
    this.controls.gyro.settling = true;
    this.race.start({ laps, pace: this.saved.pace, help: this.saved.help, ...(live ? { live } : {}) });
    this.coins.reset();
    this.hud.coin(0);
    this.asked = false;
    this.field.settle(this.race.karts);
    this.fx.clear();
    this.grit.clear();
    this.spray.clear();
    this.zones.lace.clear();
    this.cut = this.fresh = true;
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
    if (action === 'menu') this.openMenu();
    else if (action === 'pause') {
      if (this.sheet) return;
      this.pause();
    } else if (this.sheet) return;
    else if (action === 'camera') {
      this.saved.camera = this.saved.camera === 'chase' ? 'helmet' : 'chase';
      this.cut = true;
      this.save();
    } else if (this.race.phase === 'race') this.putBack();
  }

  /** The big circuit reads the same choices. */
  private remember(choice: object): void {
    try {
      localStorage.setItem(SHARED, JSON.stringify({ ...read(SHARED), ...choice }));
    } catch {
      // Storage unavailable: the choice lasts for this session only.
    }
  }

  private setSound(on: boolean): void {
    this.shared.sound = on;
    this.remember({ sound: on });
    this.audio.setMuted(!on);
    this.speaker.show(on);
    const box = this.sheet?.form.querySelector<HTMLInputElement>('input[name="Sound"]');
    if (box) box.checked = on;
  }

  private pause(): void {
    if (this.race.phase === 'done') return;
    this.controls.release();
    this.freeze();
    const { live } = this;
    const sheet = (this.sheet = new Sheet(this.app, live ? 'The race goes on' : 'Pause'));
    const go = (): void => {
      this.closeSheet();
      this.controls.gyro.calibrate();
    };
    sheet.onDismiss = go;
    sheet.checkbox('Film look', this.saved.blur, (on) => {
      this.film.enabled = this.saved.blur = on;
      this.save();
    });
    if (this.phone.canVibrate) sheet.checkbox('Vibration', this.phone.vibration, (on) => (this.phone.vibration = on));
    sheet.checkbox('Sound', this.shared.sound, (on) => this.setSound(on));
    sheet.buttons(
      { label: 'Continue', primary: true, run: go },
      ...(document.body.classList.contains('is-touch') && !this.controls.tilting && this.controls.gyro.status !== 'unsupported' ? [{ label: 'Steer by tilting', run: () => this.retryTilt() }] : []),
      ...(live ? [{ label: 'Leave the race', run: () => (this.quit(), this.openMenu()) }] : [
      { label: 'Start again', run: () => this.restart(this.race.rules.laps) },
      ...(this.tuning ? [] : [{ label: 'Tune the speed', run: () => (go(), void this.tune()) }]),
      { label: 'Look around', run: () => this.stroll() },
      { label: 'Menu', run: () => this.openMenu() },
      ]),
    );
  }

  private results(): void {
    if (this.show || this.sheet) return;
    const { race } = this;
    const place = race.results.findIndex((r) => r.kart === 0) + 1;
    const sheet = (this.sheet = new Sheet(this.app, place === 1 ? 'You win!' : place <= 3 && !this.live ? `Podium: P${place}` : `P${place}`));
    const table = document.createElement('table');
    const fill = (): void => {
    table.replaceChildren();
    const first = race.results[0]!;
    race.results.forEach((r, i) => {
      const tr = table.insertRow();
      if (r.kart === 0) tr.className = 'me';
      const driver = this.drivers[r.kart]!;
      const cells = [String(i + 1), r.kart === 0 ? 'You' : this.live?.names[r.kart - 1] ?? `#${driver.number} ${LIVERIES[driver.livery].name}`, i === 0 ? formatTime(r.time) : `+${(r.time - first.time).toFixed(1)}`, formatTime(r.best)];
      for (const text of cells) tr.insertCell().textContent = text;
    });
    for (const i of this.live ? race.rank() : []) {
      if (i >= race.field || race.results.some((r) => r.kart === i)) continue;
      const tr = table.insertRow();
      for (const text of ['', this.live!.names[i - 1]!, race.karts[i]!.absent ? 'Gone' : 'Still driving', '']) tr.insertCell().textContent = text;
    }
    };
    fill();
    sheet.form.appendChild(table);
    if (this.live) {
      // Who is still driving comes in one after the other.
      const look = setInterval(() => (this.sheet === sheet ? fill() : clearInterval(look)), 1000);
    }
    sheet.text('p', `${this.coins.count} coins${this.saved.best === null ? '' : `. Your best lap ever: ${formatTime(this.saved.best)}`}`);
    sheet.buttons(
      { label: 'Race again', primary: true, run: () => {
        if (!this.live) {
          this.restart(race.rules.laps);
          return;
        }
        this.openMenu();
        this.meet();
      } },
      { label: 'Menu', run: () => (this.quit(), this.openMenu()) },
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
      if (this.live) this.live.began = performance.now();
      this.controls.gyro.settling = false;
      if (!this.saved.learned) this.hud.say(`${document.body.classList.contains('is-touch') ? 'Touch the brake' : 'Press Space'} in a corner to slide, straighten up for a push`, 7);
    } else if (event === 'last') this.hud.say('Last lap!', 3);
    else if (event === 'finish') {
      this.keepBest();
      this.controls.release();
      this.hud.say(race.position === 1 ? 'You win!' : `Finished: P${race.position}`, 3);
      const own = race.results.find((r) => r.kart === 0)!;
      if (this.live) this.room?.finished(own.time, own.best);
      const { results } = race;
      // A new start in the meantime has its own result.
      setTimeout(() => {
        if (race.phase === 'done' && race.results === results) this.results();
      }, 2600);
    } else {
      this.keepGhost();
      this.coins.restock();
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

  /** A coin: a clear note, higher for every next one in a row. */
  private coin(count: number): void {
    const now = performance.now();
    this.tone = now - this.toneAt < 900 ? Math.min(12, this.tone + 1) : 0;
    this.toneAt = now;
    this.hud.coin(count);
    this.saved.coins++;
    if (count % COINS.push === 0) {
      const me = this.race.karts[0]!;
      me.boost = Math.max(me.boost, COINS.seconds);
      this.hud.say(`${count} coins: a push!`, 1.6);
      this.save();
    }
    this.phone.tick('dip');
    const out = this.show ? null : this.audio.output;
    if (out?.context.state !== 'running') return;
    const { context, node } = out;
    const t = context.currentTime;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.16, t + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
    gain.connect(node);
    const base = 988 * 2 ** (([0, 2, 4, 7, 9][this.tone % 5]! + 12 * Math.floor(this.tone / 5)) / 12);
    [base, base * 1.335].forEach((f, i) => {
      const tone = context.createOscillator();
      tone.type = 'triangle';
      tone.frequency.value = f;
      tone.connect(gain);
      tone.start(t + i * 0.055);
      tone.stop(t + (i === 0 ? 0.06 : 0.35));
      if (i === 1) tone.onended = () => gain.disconnect();
    });
  }

  /** Tells when a backflip can be made, and pays for one that is landed. */
  private somersault(me: KartRace['karts'][number]): void {
    const can = me.flip === 0 && !me.eager && (me.canFlip || me.onRamp);
    if (can && !this.asked) {
      this.asked = true;
      if (!document.body.classList.contains('is-touch')) this.hud.say('Press Space: backflip!', 1.2);
    }
    this.hud.offer(can);
    if (!me.airborne && !me.onRamp) this.asked = false;
    if (!me.landed) return;
    me.landed = false;
    this.saved.flips++;
    this.saved.coins += COINS.flip;
    this.coins.count += COINS.flip;
    this.hud.coin(this.coins.count);
    this.save();
    this.phone.tick('gear');
    this.hud.say(`Backflip! +${COINS.flip} coins`, 2.2);
  }

  /** Leaves out what cannot be seen from here. */
  private scenery(me: KartRace['karts'][number]): void {
    const { track } = this;
    const { s } = me.place;
    const deep = track.within([track.shaft[0] + 34, track.climb[1] - 26], s);
    this.hall.look(this.engine.camera.position);
    this.hall.group.children.forEach((o) => (o.visible = !deep || o.name === 'Road' || o.name === 'Rails' || o.name === 'KartSite'));
    // Who stands in the hall, and what lies along its barriers, shows to nobody outside.
    const away = track.within([track.air[1] + 40, track.door - 60], s);
    if (away) for (const o of this.hall.group.children) if (o.name === 'People_cap' || o.name === 'Springs') o.visible = false;
    const { inside, throat, exit } = this.dream;
    if (inside) this.hall.only([throat, exit]);
    else if (this.dreamt) this.hall.only(null);
    this.dreamt = inside;
    this.disco.group.visible = this.outside.group.visible = !deep && !inside;
    this.mine.show(s);
    this.zones.group.visible = track.within([track.air[0] - 30, track.door + 25], s);
    this.zones.dark = this.light.zone === 'harbour' && this.night.value > 0.5;
    if (this.zones.group.visible) this.zones.update(this.engine.camera.position, s, this.show || this.race.phase === 'done');
    this.decor.update(s, inside, this.light.zone, this.walk !== null);
    this.fish.update(track.within([track.tunnel[0] - 45, track.tunnel[1] + 4], s), track.within([track.lake[0] - 50, track.lake[1]], s));
    if (this.disco.group.visible) this.disco.update();
    if (!inside) this.outside.update(this.engine.camera.position, this.light.fog.density, this.light.fog.color, this.hall.time.value, this.light.zone === 'sweet', this.night.value, isFair(this.light.zone) || this.light.zone === 'dusk');
  }

  private draw(): void {
    const { scene, camera } = this.engine;
    const me = this.race.karts[0]!;
    const rush = this.show || this.race.phase === 'done' ? 0.75 : 0.35 + 0.4 * MathUtils.smoothstep(me.speed, 8, 25) + (me.boost > 0 || me.airborne ? 0.25 : 0);
    const { zone } = this.light;
    // Models come in while the menu is up already.
    if (this.warmth.done && this.pictures++ % 90 === 0) this.warmth.look();
    this.warmth.step(!this.film.enabled);
    thrift.settle(this.engine.renderer);
    this.zones.portal.paint(this.engine.renderer, scene, camera, me.place.s, this.film.enabled);
    this.film.flash *= 0.94;
    this.film.render(scene, camera, Math.min(1, rush), zone === 'disco' ? 0.4 : zone === 'comic' || zone === 'ink' ? 0 : zone === 'park' ? BLOOM.strength * 0.45 : isFair(zone) ? 0.34 : BLOOM.strength, this.light.warm, this.feel.rush);
  }

  private keepBest(): boolean {
    const { best } = this.race;
    if (this.helped || !Number.isFinite(best) || (this.saved.best !== null && best >= this.saved.best)) return false;
    this.saved.best = best;
    this.save();
    return true;
  }

  private putBack(): void {
    const kart = this.race.karts[0]!;
    const { progress, place } = kart;
    // Nothing to stand on in the jump and the looping: it goes to the road behind them.
    const { air, loop, roll, flip } = this.track;
    const s = this.track.within(air, place.s) ? air[1] + 1 : this.track.within(loop, place.s) ? loop[1] + 1 : this.track.within(roll, place.s) ? roll[1] + 1 : this.track.within(flip, place.s) ? flip[1] + 1 : place.s;
    const ahead = this.track.between(place.s, s);
    kart.reset(s, this.track.sample(s, kart.spot).line * 0.5, 3);
    kart.progress = progress + ahead;
    this.field.settle(this.race.karts);
    this.cut = true;
    this.stuck = 0;
  }

  private step(dt: number): void {
    const { race, field } = this;
    field.remember(race.karts);
    if (this.walk) return;
    const me = race.karts[0]!;
    race.step(dt, this.show || this.robot ? race.drive(dt) : this.controls.update(dt, me.speed));
    if (this.show) return;
    this.report();
    if (race.phase === 'race') {
      this.coins.collect(me);
      this.somersault(me);
      this.race.pranks.gallery.trigger = this.controls.firing;
      this.controls.armed = this.race.pranks.gallery.armed;
      this.hud.arm(this.controls.armed);
    }
    if (race.phase === 'race') this.recorder.add(race.lapTime, this.riding(race.along));
    if (me.bump > 0.9) {
      this.audio.impact(me.bump);
      this.phone.bump(me.bump);
      this.shake = Math.min(1, this.shake + me.bump * 0.09);
    }
    if (me.landing > 1.3) {
      this.scrape = Math.min(1, me.landing * 0.16);
      this.audio.impact(me.landing * 0.6);
      this.phone.tick('dip');
      this.shake = Math.min(1, this.shake + me.landing * 0.07);
      this.ground.land(me.landing);
    }
    if (me.sprung) {
      me.sprung = false;
      this.phone.tick('dip');
      this.shake = Math.min(1, this.shake + 0.25);
    }
    this.hit = Math.max(this.hit, me.bump);
    this.drop = Math.max(this.drop, me.landing);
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
    // Every few stones one that sticks out.
    const under = me.airborne || me.speed < 5 ? null : surface(this.track, me.place.s);
    const ground = under === 'soft' ? null : under;
    // The bars of the bridge come quickest, the joints of the planks slowest.
    const stone = ground && Math.floor(me.progress / { setts: 2.6, timber: 3.6, grate: 1.4 }[ground]);
    if (stone !== null && stone !== this.stone) this.phone.tick('kerb');
    if (stone !== null) this.stone = stone;
    if (me.looping && !this.round) this.hud.say(this.track.within(this.track.roll, me.place.s) ? 'Barrel roll!' : this.track.within(this.track.flip, me.place.s) ? 'Upside down!' : 'Looping!', 1.6);
    this.round = me.looping;
    const sweet = this.track.within(this.track.waffles, me.place.s);
    if (sweet && !this.sweet) this.hud.say('Waffletown', 2.2);
    this.sweet = sweet;
    // Full throttle against a barrier or another kart for a while: put it back in the middle.
    this.stuck = race.phase === 'race' && me.speed < 0.8 && this.controls.state.throttle > 0.5 ? this.stuck + dt : 0;
    if (this.stuck > 2.2) this.putBack();
  }

  private frame(dt: number, alpha: number): void {
    const { race, field, hall, fx, hud } = this;
    const me = race.karts[0]!;
    const { walk } = this;
    if (walk) {
      walk.update(dt);
      if (walk.moved) {
        me.reset(walk.s, 0);
        field.settle(race.karts);
        this.cut = this.fresh = true;
      }
      walk.moved = false;
    }
    const watched = this.show || race.phase === 'done';
    const helmet = this.saved.camera === 'helmet' && !watched;
    field.update(dt, alpha, race.karts, race.field, helmet, this.eye);
    const frame = field.frames[0]!;
    fx.update(dt, me, frame, this.track.within(this.track.waffles, me.place.s) ? 'pearls' : this.track.within(this.track.town, me.place.s) ? 'chips' : 'bubbles', surface(this.track, me.place.s));
    this.feel.update(dt, me, this.cut);
    this.ground.update(dt, me, this.cut);
    this.scuff(dt, me, frame);
    this.splash = this.spray.update(dt, this.race.karts, this.field.frames, this.race.field, this.light.zone === 'harbour' ? 0.5 : 0.85);
    this.charms.update(dt, race.karts, field.frames, race.field);
    this.haunt();
    hall.update(dt);
    hall.marks.value = FEEL.marks;
    this.coins.update(dt, me.place.s);
    this.curtains(dt, me);
    this.comic(dt, me);
    this.foor(dt, me, frame);
    this.pit(dt, me);
    this.goLamp = Math.max(0, this.goLamp - dt);
    if (!this.show) {
      this.board();
      hud.update(dt, race, this.saved.best ?? Infinity);
      document.body.classList.toggle('tilt', this.controls.tilting);
      this.sound(dt);
    }
    this.wantUp.set(0, 1, 0);
    this.driven = watched ? 0 : helmet ? 0.45 : 1;
    if (walk) this.cut = false;
    else if (watched) this.showCamera(dt);
    else if (helmet) this.helmetCamera(dt);
    else this.chaseCamera(dt);
    if (walk) walk.look();
    this.feel.look(dt, me, this.engine.camera, watched);
    this.cross(dt, me.place.s);
    this.light.update(dt, me.place.s, me.course, frame, this.fresh);
    this.film.grade.update(dt, this.light.zone, this.fresh);
    this.fresh = false;
    this.scenery(me);
    this.names();
  }

  /** Through the painting at the end of Brussels: the picture is pulled wide and light for a moment, and then one is at the fair. */
  private framed(s: number): void {
    const beyond = this.track.within([this.track.portal, this.track.portal + 60], s);
    if (beyond && !this.beyond && !this.fresh) {
      this.film.flash = 1;
      this.engine.camera.fov += 13;
      this.engine.camera.updateProjectionMatrix();
      if (!this.show) {
        this.floep();
        this.phone.tick('gear');
        this.hud.say('Into the painting!', 1.8);
      }
    }
    this.beyond = beyond;
  }

  /** Through the throat of the child into the other world, and out of it again by the doughnut. */
  private cross(dt: number, s: number): void {
    const { dream, engine } = this;
    if (this.fresh) dream.snap(s);
    this.framed(s);
    const news = dream.update(dt, s, engine.camera.position);
    this.light.dream = this.zones.dream = dream.inside;
    if (news === 'none') return;
    if (news === 'gulp') {
      if (!this.show) this.floep();
      return;
    }
    // The light changes at once, and for a moment everything is pulled wide.
    this.fresh = true;
    engine.camera.fov += 34;
    engine.camera.updateProjectionMatrix();
    if (this.show) return;
    this.phone.tick('gear');
    if (dream.inside) this.hud.say('The Milky Waffle', 2.2);
  }

  /** The sound of being swallowed: a soft pull inwards, and out like a cork. */
  private floep(): void {
    const out = this.show ? null : this.audio.output;
    if (out?.context.state !== 'running') return;
    const { context, node } = out;
    const t = context.currentTime;
    for (const [from, to, start, long, loud] of [[420, 130, 0, 0.15, 0.2], [170, 980, 0.14, 0.13, 0.26]] as const) {
      const gain = context.createGain();
      gain.gain.setValueAtTime(0.0001, t + start);
      gain.gain.exponentialRampToValueAtTime(loud, t + start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + start + long);
      gain.connect(node);
      const tone = context.createOscillator();
      tone.frequency.setValueAtTime(from, t + start);
      tone.frequency.exponentialRampToValueAtTime(to, t + start + long);
      tone.connect(gain);
      tone.start(t + start);
      tone.stop(t + start + long + 0.02);
      tone.onended = () => { gain.disconnect(); };
    }
  }

  /** A ship greets whoever comes into the port, and a bell warns when the bridge ahead goes up. */
  private port(): void {
    const { track } = this;
    const { s } = this.race.karts[0]!.place;
    const inside = track.within([track.yard[0] - 8, track.yard[1]], s);
    if (inside && !this.inPort) this.chord([[92, 0, 1.5], [116, 0.05, 1.45]], 'sawtooth', 340, 0.05);
    this.inPort = inside;
    const { moving } = track.bridge;
    const ahead = track.between(s, track.bridge.from);
    if (moving === 1 && this.bridging !== 1 && ahead > 0 && ahead < 90) this.chord([0, 0.32, 0.64].flatMap((t) => [[1180, t, 0.5], [2790, t, 0.22]] as const), 'sine', 6000, 0.05);
    this.bridging = moving;
  }

  /** Notes of `[Hz, begin, length]` that swell and die away. */
  private chord(notes: readonly (readonly [number, number, number])[], type: OscillatorType, dull: number, loud: number): void {
    const out = this.show ? null : this.audio.output;
    if (out?.context.state !== 'running') return;
    const { context, node } = out;
    for (const [pitch, start, long] of notes) {
      const t = context.currentTime + start;
      const tone = new OscillatorNode(context, { type, frequency: pitch });
      const soft = new BiquadFilterNode(context, { type: 'lowpass', frequency: dull });
      const gain = new GainNode(context, { gain: 0 });
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(loud, t + Math.min(0.12, long * 0.05));
      gain.gain.exponentialRampToValueAtTime(0.0001, t + long);
      tone.connect(soft).connect(gain).connect(node);
      tone.start(t);
      tone.stop(t + long + 0.02);
      tone.onended = () => { gain.disconnect(); };
    }
  }

  /** What the screen above the line shows. */
  private board(): void {
    const { race, hall } = this;
    if (race.phase === 'grid' || this.goLamp > 0) hall.screen.lamps(race.lights, this.goLamp > 0);
    else if (race.rules.laps === 0) hall.screen.order(`Practice, lap ${race.lap}`, [this.rows[0]!]);
    else hall.screen.order(`Lap ${Math.min(race.lap, race.rules.laps)} of ${race.rules.laps}`, race.rank().map((i) => this.rows[i]!));
  }

  /** Lace over the road: whoever goes through it hears it whip, and the view trembles. */
  /** Words jump up beside the player in the comic book, the others are ink, and its last page tears. */
  private comic(dt: number, me: Kart): void {
    const { comic } = this.zones;
    comic.update(dt, this.race.karts, this.race.field, this.controls.state.throttle, this.hit, this.drop, this.show || this.walk !== null || this.saved.camera === 'helmet', this.show || this.walk !== null);
    this.hit = this.drop = 0;
    const paper = this.track.within([this.track.comic[0] + 2, this.track.comic[1] - 1.2], me.place.s);
    this.field.ink.value = paper ? 1 : 0;
    document.body.classList.toggle('on-black', paper && this.track.within(this.track.pages, me.place.s));
    if (paper !== this.onPaper) document.body.classList.toggle('on-paper', (this.onPaper = paper));
    const { toons } = comic;
    if (toons.splashed > 0 && !this.show) {
      // A wet slap, and the drops that come after it.
      this.thud(0.5 * toons.splashed);
      this.hiss(0.34, 1500, 0.2 * toons.splashed);
      this.phone.tick('dip');
    }
    toons.splashed = 0;
    this.slapstick(me);
    if (comic.torn <= 0) return;
    comic.torn = 0;
    if (this.show) return;
    this.audio.cloth(1);
    this.phone.tick('dip');
    this.shake = Math.min(1, this.shake + 0.3);
  }

  /** Boxes that burst, whole rows of them, and weights that come down. */
  private slapstick(me: Kart): void {
    const { gags: { news } } = this.race.pranks;
    const { boxes, rows, klonk, blow } = news;
    Object.assign(news, { boxes: 0, rows: 0, klonk: 0, blow: 0 });
    const { comic } = this.zones;
    if (rows > 0) comic.struck(WORD.combo, me);
    else if (boxes > 0) comic.struck(WORD.kapow, me);
    else if (klonk + blow > 0) comic.struck(WORD.klonk, me);
    if (this.show) return;
    if (boxes > 0) {
      this.coin((this.coins.count += boxes * GAG.coin + rows * GAG.all));
      this.hiss(0.14, 1300, 0.22);
      this.chord(rows > 0 ? [[523, 0, 0.2], [659, 0.06, 0.2], [784, 0.12, 0.2], [1047, 0.18, 0.5]] : [[330, 0, 0.1], [660, 0.03, 0.16]], 'square', 2600, 0.06);
      this.phone.tick('dip');
    }
    if (klonk + blow > 0) {
      // Iron on stone.
      this.chord([[587, 0, 0.7], [1571, 0, 0.5], [2490, 0, 0.3], [3811, 0, 0.15]], 'triangle', 9000, 0.12);
      this.thud(1);
      this.phone.tick('gear');
      this.shake = Math.min(1, this.shake + (blow > 0 ? 0.6 : 0.3));
    }
  }

  /** The Flemish fair: pipes that break, a prize that comes down, cars that bounce, and a street of neon. */
  private foor(dt: number, me: Kart, frame: Matrix4): void {
    const { track, race: { pranks: { gallery: { news }, scooters } } } = this;
    const { s } = me.place;
    const { gallery } = this.race.pranks;
    const { white, fluo, duck, gold, shots, won, soft } = news;
    news.white = news.fluo = news.duck = news.gold = news.shots = 0;
    const { posts, letter, jackpot, flips, joined } = scooters.news;
    Object.assign(scooters.news, { posts: 0, cars: 0, letter: -1, jackpot: false, flips: 0, joined: 0 });
    this.zones.booth.hunt(frame, !this.show && this.walk === null);
    news.won = news.soft = false;
    this.ringing -= dt;
    if (this.show) return;
    if (white + fluo > 0) {
      this.crack(white + fluo);
      this.phone.tick('dip');
      this.shake = Math.min(1, this.shake + 0.1);
      // The yellow ones are worth something.
      if (fluo > 0) this.coin((this.coins.count += fluo));
    }
    if (shots > 0) this.shot();
    if (duck + gold > 0) {
      // Tin that goes over rings; gold does so longer.
      this.chord([[gold ? 1175 : 880, 0, 0.5], [gold ? 1760 : 1318, 0.01, 0.35], [gold ? 2637 : 2217, gold ? 0.08 : 0.01, gold ? 0.7 : 0.2]], 'triangle', 9000, 0.09);
      this.phone.tick('dip');
      this.coin((this.coins.count += duck + gold * 5));
    }
    if (gallery.armed && !this.armed) this.hud.say(document.body.classList.contains('is-touch') ? 'Hold Shoot: 50 points win the bear' : 'Hold Space: 50 points win the bear', 2.6);
    else if (this.armed && !gallery.armed && gallery.fallen < 0 && gallery.points > 0) this.hud.say(`${gallery.points} points. ${PRIZE.points - gallery.points} short of the bear`, 3);
    this.hud.count(gallery.armed && !this.show, gallery.points, PRIZE.points);
    this.armed = gallery.armed;
    if (won) {
      this.hud.say('You won the bear!', 2);
      this.chord([[523, 0, 0.5], [659, 0.09, 0.5], [784, 0.18, 0.5], [1047, 0.27, 0.9]], 'square', 1900, 0.05);
    }
    if (soft) {
      this.audio.cloth(1);
      this.phone.tick('dip');
    }
    if (track.within([track.shoot[0] - 6, track.shoot[1]], s) && this.ringing <= 0) {
      // Somebody beside us is shooting as well: a dry puff, and lead on tin.
      this.ringing = 0.16 + 0.5 * Math.random();
      this.ping(0.4 + 0.6 * Math.random());
    }
    const floor = track.within([track.floor[0] - 12, track.floor[1] + 8], s);
    if (floor && this.ringing <= 0) {
      this.ringing = 0.12 + 0.4 * Math.random();
      this.hiss(0.05 + 0.06 * Math.random(), 5200, 0.05);
    }
    if (posts > 0) {
      // A bell for every mushroom, never twice the same.
      const tone = [784, 988, 1175, 1319][Math.floor(Math.random() * 4)]!;
      this.chord([[tone, 0, 0.35], [tone * 2, 0, 0.2], [tone * 1.5, 0.07, 0.4]], 'square', 3200, 0.045);
      this.thud(0.4);
      this.phone.tick('dip');
    }
    if (letter >= 0 && !jackpot) this.chord([[523 * 1.122 ** letter, 0, 0.18], [659 * 1.122 ** letter, 0.06, 0.18], [1046 * 1.122 ** letter, 0.12, 0.35]], 'square', 2600, 0.05);
    if (flips > 0) {
      this.crack(1);
      this.thud(0.8);
      this.phone.tick('gear');
      this.shake = Math.min(1, this.shake + 0.35);
    }
    if (jackpot) {
      this.chord(Array.from({ length: 12 }, (_, k): [number, number, number] => [[523, 659, 784, 1047][k % 4]! * (k > 7 ? 2 : 1), k * 0.07, 0.3]), 'square', 3600, 0.06);
      this.hud.say('Jackpot! +25 coins', 2.2);
      this.coin((this.coins.count += 25));
    }
    if (joined > 0) this.honk();
    for (const car of scooters.cars) if (car.since < dt * 0.99 && Math.hypot(...this.apart(car.ahead, car.lat, me)) < 30) this.thud(0.55);
    // Every gate goes past with a gust of air, higher the faster one goes.
    let gates = 0;
    for (const at of this.zones.dodgems.gates) if (s > at) gates++;
    if (gates > this.gates && track.within([track.floor[1], track.dash[1]], s) && !this.fresh && me.speed > 8) this.hiss(0.16, 500 + me.speed * 55, 0.16);
    this.gates = gates;
  }

  /** The coal mine: the train over the road, and everything that is to be heard down there. */
  private pit(dt: number, me: Kart): void {
    const { track, mine: { train } } = this;
    const { s } = me.place;
    train.update(dt, me, this.show || this.walk !== null);
    const hoot = train.hoot;
    train.hoot = false;
    if (this.show) return;
    // Right under it the whole road trembles.
    if (train.near < 9 && !me.airborne) this.shake = Math.max(this.shake, 0.3 * (1 - train.near / 9));
    const out = this.audio.output;
    const deep = track.within([track.disco[1] - 6, track.climb[1]], s);
    if (out?.context.state !== 'running' || (!deep && !this.miners)) return;
    if (!this.miners?.fits(out.context)) this.miners = new MineSound(out.context, out.node);
    const level = this.walk ? 0.6 : deep ? MathUtils.smoothstep(s, track.disco[1] - 6, track.shaft[0] + 34) * (1 - MathUtils.smoothstep(s, track.climb[0] + 8, track.climb[1])) : 0;
    const side = ((me.x - train.at.x) * Math.cos(me.yaw) - (me.z - train.at.z) * Math.sin(me.yaw)) / Math.max(4, train.near);
    this.miners.update(dt, level, { near: train.near, side: MathUtils.clamp(side, -1, 1), speed: train.speed, rolled: train.rolled, hoot });
  }

  /** A puff of air and the tick of the spring behind it. */
  private shot(): void {
    this.hiss(0.07, 2100, 0.16);
    this.chord([[310, 0, 0.05], [1900, 0, 0.02]], 'square', 2600, 0.05);
  }

  /** Two notes that do not fit together: a bumper car that wants to come along. */
  private honk(): void {
    for (const at of [0, 0.17]) this.chord([[392, at, 0.13], [466, at, 0.13]], 'sawtooth', 1500, 0.07);
  }

  private apart(ahead: number, lat: number, me: Kart): [number, number] {
    const [x, z] = this.race.pranks.scooters.at(ahead, lat);
    return [me.x - x, me.z - z];
  }

  /** Noise through a filter that fades: sparks, air, powder. */
  private hiss(long: number, pitch: number, loud: number): void {
    const out = this.show ? null : this.audio.output;
    if (out?.context.state !== 'running') return;
    const { context, node } = out;
    if (this.static?.sampleRate !== context.sampleRate) {
      this.static = context.createBuffer(1, context.sampleRate, context.sampleRate);
      const data = this.static.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    const t = context.currentTime;
    const noise = new AudioBufferSourceNode(context, { buffer: this.static, loop: true });
    const band = new BiquadFilterNode(context, { type: 'bandpass', frequency: pitch, Q: 0.7 });
    const gain = new GainNode(context, { gain: 0 });
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(loud, t + Math.min(0.12, long * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0001, t + long);
    noise.connect(band).connect(gain).connect(node);
    noise.start(t, Math.random() * 0.9);
    noise.stop(t + long + 0.02);
    noise.onended = () => { gain.disconnect(); };
  }

  /** A pellet on tin: two notes that do not belong together and are gone at once. */
  private ping(loud: number): void {
    const pitch = 1900 + 1700 * Math.random();
    this.hiss(0.05, 1500, 0.07 * loud);
    this.chord([[pitch, 0.05, 0.2], [pitch * 1.51, 0.05, 0.12], [pitch * 2.76, 0.05, 0.07]], 'sine', 9000, 0.03 * loud);
  }

  /** Plaster that breaks. */
  private crack(count: number): void {
    for (let i = 0; i < Math.min(3, count); i++) {
      const pitch = 1300 + 900 * Math.random();
      const wait = i * 0.03;
      this.chord([[pitch, wait, 0.09], [pitch * 1.34, wait + 0.01, 0.13], [pitch * 2.2, wait + 0.02, 0.06]], 'triangle', 7000, 0.07);
    }
    this.hiss(0.12, 3300, 0.2);
  }

  /** Rubber against rubber. */
  private thud(loud: number): void {
    this.chord([[92, 0, 0.16], [61, 0.01, 0.22]], 'sine', 400, 0.4 * loud);
    this.hiss(0.09, 420, 0.25 * loud);
  }

  private curtains(dt: number, me: Kart): void {
    const { track } = this;
    const { lace } = this.zones;
    lace.update(dt, this.race.karts, this.race.field, track.within([track.port - 30, track.portal + 45], me.place.s));
    if (lace.torn <= 0) return;
    if (!this.show) {
      this.audio.cloth(lace.torn);
      this.phone.tick('dip');
      this.shake = Math.min(1, this.shake + 0.22);
    }
    lace.torn = 0;
  }

  /** Dust, crumbs, sparks and wind: what lies on the road depends on the place. */
  private scuff(dt: number, me: Kart, frame: Matrix4): void {
    const { zone } = this.light;
    const { track } = this;
    const ground: Dust | null = zone === 'mine' ? 'coal' : zone === 'wood' || this.track.within(this.track.clay, me.place.s) ? 'earth' : zone === 'sweet' ? 'sugar' : zone === 'comic' || zone === 'ink' || me.spray > 0 || surface(track, me.place.s) !== null && surface(track, me.place.s) !== 'setts' ? null : 'plain';
    const dark = zone === 'mine' || zone === 'disco' || zone === 'harbour' ? 0.3 : zone === 'hall' || zone === 'dusk' || zone === 'arcade' ? 0.65 : 1;
    this.grit.update(dt, me, frame, ground, this.feel.kerb, this.scrape, dark);
    this.scrape = 0;
  }

  /** Out of the kart: the race stands still, and goes on where it was. From the menu one begins at the line, and comes back to the menu. */
  private stroll(): void {
    this.closeSheet();
    const fromMenu = this.menu !== null;
    this.menu?.remove();
    this.menu = null;
    const me = this.race.karts[0]!;
    const { hidden } = this.hud.root;
    const [kept, place] = [{ ...me }, { ...me.place }];
    const gone = [this.field.group, this.charms.group, this.fx.group, this.spray.mesh, ...this.grit.meshes, this.coins.mesh, this.ghost.mesh];
    const seen = gone.map((o) => o.visible);
    this.show = true;
    this.hud.root.hidden = true;
    this.audio.setRunning(false);
    gone.forEach((o) => (o.visible = false));
    this.walk = new KartWalk({ app: this.app, scene: this.engine.scene, camera: this.engine.camera, track: this.track, decor: this.decor }, fromMenu ? 0 : me.place.s, () => {
      this.walk?.close();
      this.walk = null;
      Object.assign(me, kept);
      Object.assign(me.place, place);
      this.track.sample(place.s, me.spot);
      gone.forEach((o, i) => (o.visible = seen[i]!));
      if (fromMenu) {
        this.openMenu();
        return;
      }
      this.field.settle(this.race.karts);
      this.show = false;
      this.hud.root.hidden = hidden;
      this.cut = this.fresh = true;
      this.pause();
      this.engine.invalidate();
    });
  }

  /** The panel to tune all of this while driving. */
  private async tune(): Promise<void> {
    if (this.tuning) return;
    const me = (): Kart => this.race.karts[0]!;
    this.tuning = await KartTuning.open({
      drive: this.robot,
      setDrive: (on) => {
        this.robot = on;
        this.helped ||= on;
      },
      info: () => `${(me().speed * 3.6).toFixed(0)} km/h, ${this.engine.camera.fov.toFixed(0)}°, ${this.engine.fps.toFixed(0)} fps`,
    }, () => {
      this.tuning = null;
      this.robot = false;
    });
  }

  private sound(dt: number): void {
    if (!this.show) this.port();
    const { scene } = this.audio;
    const { karts, field } = this.race;
    const me = karts[0]!;
    // One gear and a slipping clutch: the revs follow the wheels from a steady tick-over, and never jump.
    const wanted = kartRevs(me.speed) + (me.airborne ? 350 : 0) + (me.boost > 0 ? 250 : 0) + (this.race.phase === 'grid' ? 1500 * this.controls.state.throttle : 0);
    scene.rpm += (wanted - scene.rpm) * (1 - Math.exp(-dt * 9));
    scene.load = this.race.phase === 'grid' ? this.controls.state.throttle * 0.5 : me.boost > 0 ? 1 : me.throttle;
    scene.speed = me.speed;
    scene.air = FEEL.air;
    scene.hiss = FEEL.hiss;
    scene.open = FEEL.open;
    scene.pass = me.airborne || me.looping ? 0 : this.decor.passing(me.place.s);
    scene.slip = me.airborne ? 0 : me.screech * (me.sliding !== 0 ? 0.9 : 0.74);
    const { zone } = this.light;
    scene.cobbles = me.airborne ? 0 : roughness(this.track, me.place.s);
    // The shower in Brussels drums on the helmet, and leaves drops that take a while to run off.
    const shower = KartPranks.shower(this.track, me.place.s);
    scene.rain = shower;
    this.film.wet = Math.max(this.film.wet - dt * (this.film.wet > 0.3 ? 0.2 : 0.4), shower, Math.min(this.splash, this.film.wet + dt * 2.4));
    this.film.time = (this.film.time + dt) % 600;
    scene.around = zone === 'outside' || zone === 'wood' || zone === 'harbour' || zone === 'ring' || zone === 'golden' || zone === 'fair' || zone === 'sweet' || zone === 'dusk' ? 1 : 0;
    // The bells ring from the hill before the gate until Brussels.
    const { port, square } = this.track;
    const bells = Math.hypot(me.x - BELFRY.x, me.z - BELFRY.z) / 62;
    scene.bells = this.track.within([port - 95, square[1]], me.place.s) ? 1 / (1 + bells * bells) : 0;
    // Every joint in the planks knocks twice, once for each axle.
    const joint = Math.floor(me.progress / JOINT);
    if (joint !== this.joint && !this.show && !me.airborne && surface(this.track, me.place.s) === 'timber') this.audio.plank(me.speed, me.load);
    this.joint = joint;
    let near = Infinity;
    for (let i = 1; i < field; i++) {
      const k = karts[i]!;
      const d = Math.hypot(k.x - me.x, k.y - me.y, k.z - me.z);
      if (d >= near) continue;
      near = d;
      scene.rivalSpeed = k.speed;
      scene.rivalRpm = kartRevs(k.speed) * 0.97;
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
    camera.up.lerp(this.wantUp, k).normalize();
    this.shake *= Math.exp(-dt * 7);
    const t = performance.now() / 1000;
    camera.position.copy(eye);
    const shake = this.shake + this.feel.shake * this.driven;
    camera.position.y += shake * 0.07 * Math.sin(t * 71);
    const { ground } = this;
    const felt = FEEL.ground * this.driven;
    camera.position.addScaledVector(camera.up, ground.heave * felt);
    camera.lookAt(aim);
    camera.rotateX(ground.nod * felt);
    camera.rotateX(shake * 0.006 * Math.sin(t * 61 + 1));
    camera.rotateZ(shake * 0.02 * Math.sin(t * 53) - this.feel.roll * this.driven + ground.lean * felt);
    // A narrow, upright screen needs a wider look to show the same track.
    const wide = fov + 24 * MathUtils.clamp(1.2 - camera.aspect, 0, 0.8);
    if (Math.abs(camera.fov - wide) < 0.02) return;
    camera.fov += (wide - camera.fov) * (1 - Math.exp(-dt * FEEL.fovEase * (this.race.karts[0]!.boost > 0 ? 2 : 1)));
    camera.updateProjectionMatrix();
  }

  /** How much something high ahead asks to be looked up at, 0..1. */
  private wonder(s: number): number {
    const { track } = this;
    let most = 0;
    for (const at of [track.gate, track.crane, track.arch, track.port, track.belfry[0] - 62, track.belfry[0] - 34, track.belfry[0] - 8, track.belfry[0] + 14, track.pis + FOUNTAIN.past, track.arcade[0] - 8, track.arcade[0], track.sprouts[0], track.sprouts[1], track.portal]) {
      const ahead = track.between(s, at);
      most = Math.max(most, MathUtils.smoothstep(-ahead, -62, -26) * MathUtils.smoothstep(ahead, -7, 5));
    }
    return most;
  }

  private chaseCamera(dt: number): void {
    const me = this.race.karts[0]!;
    const { track, wantEye, wantAim } = this;
    const at = wantAim.setFromMatrixPosition(this.field.frames[0]!);
    // The kart hops, the view only trembles.
    at.y -= this.field.hop * 0.7;
    // It looks into the corner a little, along the road rather than along the nose.
    const { spot } = me;
    const road = Math.atan2(spot.tx, spot.tz);
    const off = Math.atan2(Math.sin(road - me.course), Math.cos(road - me.course));
    // Mostly behind the kart itself: a view that hangs on to the road makes the steering feel late.
    const want = me.course + MathUtils.clamp(off, -0.5, 0.5) * 0.2 - me.slip * 0.22;
    if (this.cut) this.swing = want;
    this.swing += Math.atan2(Math.sin(want - this.swing), Math.cos(want - this.swing)) * (1 - Math.exp(-dt * 11));
    const sin = Math.sin(this.swing);
    const cos = Math.cos(this.swing);
    // In the big jump it stays behind and below, so the whole kart is seen turning over.
    const fly = me.airborne ? MathUtils.smoothstep(me.flight, 0.12, 0.6) : 0;
    // A wide view makes the kart small, so at speed the camera comes closer; what it hangs back comes on top.
    const far = 2.8 - 0.35 * this.feel.pace + this.feel.behind + 1.7 * fly;
    const { x, y, z } = at;
    const rise = MathUtils.clamp(spot.slope, -0.65, 0.65) * (1 - fly);
    if (track.round(me.place.s, 1, 3.5)) {
      // Along the road, wherever that goes.
      const { lie } = this;
      wantEye.set(0, 1.35, 0).applyMatrix4(track.frame(me.place.s - far, me.place.lat * 0.9, 0, lie));
      this.wantUp.set(lie.elements[4], lie.elements[5], lie.elements[6]);
      wantAim.set(0, 0.7, 0).applyMatrix4(track.frame(me.place.s + 2.4, me.place.lat, 0, lie));
      this.swing = want;
      this.follow(x, y, z);
      this.point(dt, 20, Math.max(78, this.feel.fov));
      return;
    }
    // What is tall is only tall when its top is in the picture: on the way there the view sinks, widens and looks up.
    const awe = me.airborne ? 0 : this.wonder(me.place.s);
    wantEye.set(x - sin * far, y + 1.16 - 0.3 * awe - rise * (Math.abs(rise) > 0.3 ? 2.3 : 1.7) + 0.25 * fly, z - cos * far);
    // Between the barriers, also in a hairpin.
    const place = track.follow(wantEye.x, wantEye.z, Object.assign(this.cameraPlace, { s: me.place.s, lat: 0 }));
    const over = Math.abs(place.lat) - 4.1;
    if (over > 0) {
      const back = track.sample(place.s, this.cameraSpot);
      wantEye.x += back.tz * Math.sign(place.lat) * over;
      wantEye.z -= back.tx * Math.sign(place.lat) * over;
    }
    // Straight over the kart, also when a barrier has pushed the camera aside: it stays in the middle of the picture.
    const [dx, dz] = [x - wantEye.x, z - wantEye.z];
    const long = Math.max(0.5, Math.hypot(dx, dz));
    wantAim.set(x + (dx / long) * 3.2, y + 0.6 + 0.62 * awe + rise * 2.6, z + (dz / long) * 3.2);
    this.follow(x, y, z);
    this.point(dt, 14, Math.max(this.feel.fov, FEEL.fovSlow + 20 * awe));
  }

  /** Both ends travel along with the kart, so that only the change of view is smoothed and speed cannot leave it behind. */
  private follow(x: number, y: number, z: number): void {
    if (!this.cut) {
      this.eye.add(this.travel.set(x, y, z).sub(this.before));
      this.aim.add(this.travel);
    }
    this.before.set(x, y, z);
  }

  private helmetCamera(dt: number): void {
    const me = this.race.karts[0]!;
    const frame = this.field.frames[0]!;
    if (me.looping) this.wantUp.set(frame.elements[4], frame.elements[5], frame.elements[6]);
    this.wantEye.set(0, 0.86, -0.2).applyMatrix4(frame);
    // The head turns to where the kart goes.
    const look = me.slip * 0.75 - me.bend * 1.4;
    this.wantAim.set(MathUtils.clamp(look, -0.6, 0.6) * 5, 0.52, 5).applyMatrix4(frame);
    this.point(dt, 60, this.feel.fov + 2);
  }

  /** Slow turn round the kart behind the menu and after the finish. */
  private showCamera(dt: number): void {
    this.showTime += dt;
    const me = this.race.karts[0]!;
    const at = this.wantAim.setFromMatrixPosition(this.field.frames[0]!);
    const turn = me.course + 2.55 + 0.75 * Math.sin(this.showTime * 0.21);
    const { x, y, z } = at;
    this.wantEye.set(x + Math.sin(turn) * 3.6, y + 1.25 + 0.35 * Math.sin(this.showTime * 0.17), z + Math.cos(turn) * 3.6);
    this.wantAim.set(x, y + 0.45, z);
    if (this.show && this.engine.camera.aspect > 1.2) {
      // The menu is on the left, so the kart moves to the right.
      const side = 1.7;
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
