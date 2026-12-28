import { Color, DirectionalLight, FogExp2, HemisphereLight, MathUtils, Matrix4, Quaternion, Vector3, type PerspectiveCamera } from 'three';
import { Articulation } from './cars/Articulation.ts';
import { CarBuilder, type CarRig } from './cars/CarBuilder.ts';
import { AUDIO_GAIN, AudioEngine } from './audio/AudioEngine.ts';
import { OpponentCars } from './race/OpponentCars.ts';
import { PitBox, type TyreChoice } from './race/PitBox.ts';
import { LEVELS } from './race/Opponents.ts';
import { RACE_LAPS, RaceWeekend, type Phase, type RaceSettings } from './race/RaceWeekend.ts';
import { Records, type RaceRecord } from './race/Records.ts';
import { RaceBoard } from './ui/RaceBoard.ts';
import { openPauseSheet, openResultsSheet, openSetupSheet } from './ui/RaceSheets.ts';
import type { Sheet } from './ui/Sheet.ts';
import { openMapSheet } from './ui/MapSheet.ts';
import { bestCompound, COMPOUNDS } from './physics/Tyres.ts';
import { GhostCar } from './race/GhostCar.ts';
import { GhostRace, ghostName, type LapResult } from './race/GhostRace.ts';
import { openShareSheet } from './ui/ShareSheet.ts';
import type { Ghost } from './race/Ghost.ts';
import { LIVERIES, LIVERY_IDS, isLiveryId, type LiveryId } from './cars/Liveries.ts';
import { isAidLevel, type AidLevel } from './controls/DriverAids.ts';
import { InputManager, type SteerMode } from './controls/InputManager.ts';
import { AssetManager } from './core/AssetManager.ts';
import { Engine } from './core/Engine.ts';
import { detectQuality, isQualityName, QUALITY_PRESETS, type QualityName } from './core/QualityPresets.ts';
import { LapTiming, formatTime } from './physics/LapTiming.ts';
import { Surface, TrackSurface } from './physics/TrackSurface.ts';
import { VehiclePhysics } from './physics/VehiclePhysics.ts';
import { CarReflectionProbe } from './shaders/CarReflectionProbe.ts';
import { PlanarReflection } from './shaders/AsphaltPBR.ts';
import { VolumetricSky } from './shaders/VolumetricSky.ts';
import { EnvironmentInstancer } from './track/EnvironmentInstancer.ts';
import { buildCornerGuide, type CornerTip } from './track/CornerGuide.ts';
import { SpaSpline } from './track/SpaSpline.ts';
import { TrackBuilder } from './track/TrackBuilder.ts';
import { DebugDrawer } from './ui/DebugDrawer.ts';
import { HUD } from './ui/HUD.ts';
import { isSponsor, openGarage, type Sponsors } from './ui/Garage.ts';
import './ui/style.css';
import { ParticleSystem } from './vfx/ParticleSystem.ts';
import { ContactShadow } from './vfx/ContactShadow.ts';
import { Glow } from './vfx/Glow.ts';
import { SkidMarks } from './vfx/SkidMarks.ts';
import { TailLights } from './vfx/TailLights.ts';
import { PostProcessing } from './vfx/PostProcessing.ts';
import { WEATHER, WeatherSystem, type WeatherId } from './weather/WeatherSystem.ts';

const CAMERAS = [
  { id: 'chase', label: 'Chase' },
  { id: 'tcam', label: 'Over the airbox' },
  { id: 'cockpit', label: 'Cockpit' },
  { id: 'trackside', label: 'Trackside TV' },
  { id: 'orbit', label: 'Orbit' },
] as const;
type CameraId = (typeof CAMERAS)[number]['id'];

const PREFS_KEY = 'spa-racer.prefs.v1';
interface Prefs {
  quality: QualityName;
  livery: LiveryId;
  sponsors: Sponsors;
  steer: SteerMode;
  sensitivity: number;
  steeringHelp: AidLevel;
  brakeHelp: AidLevel;
  assists: boolean;
  /** Unset until the player chooses; the quality preset decides until then. */
  dynamicReflections?: boolean;
  counter: boolean;
  /** Name put into shared ghosts; empty unless typed by the player. */
  driver: string;
  sound: boolean;
  volume: number;
  race: RaceSettings;
}

const GRID_S = -14;
const GRID_LAT = 2.5;

/** Composition root: owns every subsystem and the camera rig. */
class Game {
  private readonly app: HTMLElement;
  private readonly engine: Engine;
  private readonly spline = new SpaSpline();
  private readonly surface = new TrackSurface(this.spline);
  private readonly car = new VehiclePhysics(this.spline, this.surface);
  private readonly timing = new LapTiming(this.spline);
  private readonly weather = new WeatherSystem(this.surface.condition);
  private readonly input = new InputManager(this.spline);
  private readonly guide: readonly CornerTip[] = buildCornerGuide(this.spline, this.input.autopilot.profile);
  private readonly tailLights = new TailLights(LIVERY_IDS.length + 1);
  private readonly contact = new ContactShadow(LIVERY_IDS.length + 1);
  private readonly skids = new SkidMarks();
  /** Two strips on every car and the fifteen lamps of the start lights that can be on. */
  private readonly glow = new Glow((LIVERY_IDS.length + 1) * 2 + 15);
  private readonly assets: AssetManager;
  private readonly sky: VolumetricSky;
  private readonly track: TrackBuilder;
  private readonly scenery: EnvironmentInstancer;
  private readonly reflection: PlanarReflection;
  private readonly particles = new ParticleSystem();
  private readonly post: PostProcessing;
  private readonly sun = new DirectionalLight(0xfff0da, 3);
  private readonly hemi = new HemisphereLight(0xa9c4e6, 0x4a4a33, 0.5);
  private readonly fog = new FogExp2(0x8fabc9, 0.0003);
  private readonly hud: HUD;
  private readonly drawer: DebugDrawer;
  private readonly probe: CarReflectionProbe;
  private readonly race: GhostRace;
  private readonly weekend: RaceWeekend;
  private readonly records = new Records();
  private readonly board: RaceBoard;
  private readonly pit = new PitBox();
  private readonly audio = new AudioEngine();
  private opponents: OpponentCars | null = null;
  /** Lap finished in this step; handled after the timing is done with it. */
  private readonly finished = { time: 0, valid: false };
  private pauseSheet: Sheet | null = null;
  private resultsSheet: Sheet | null = null;
  private resultsDelay = 0;
  private interrupted: HTMLElement | null = null;
  /** The autopilot took over at the flag and must hand the car back later. */
  private cooldown = false;
  private slowTimer = 0;
  private lastRecord: RaceRecord | null = null;
  private solvedWear = 1;
  private ghostCar: GhostCar | null = null;
  private lapToShare: Ghost | null = null;
  private rig: CarRig | null = null;
  private articulation: Articulation | null = null;
  private readonly prefs: Prefs;

  private cameraId: CameraId = 'chase';
  private readonly carPosition = new Vector3();
  private readonly roadNormal = new Vector3(0, 1, 0);
  private readonly cameraVelocity = new Vector3();
  private readonly lastCamera = new Vector3();
  private readonly chasePosition = new Vector3();
  private chaseReady = false;
  private chaseYaw = 0;
  /** Sense of speed, 0..1, for the cameras that ride along; drives field of view, blur and vibration. */
  private rush = 0;
  /** Longitudinal and lateral g as felt by the camera, eased. */
  private surge = 0;
  private lean = 0;
  private shakeTime = 0;
  private readonly calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0.25 : 1;
  /** Extra height of the chase camera where the road ahead climbs or drops out of sight. */
  private climb = 0;
  private readonly aheadFrame = SpaSpline.createFrame();
  /** The car is on show: nothing moves and the camera stands beside it, turned by this angle. */
  private garage = false;
  private garageTurn = 0;
  private orbitAngle = 0.7;
  private renderYaw = 0;
  private attract = true;
  private statsTimer = 0;
  private linkFailed = false;
  private solvedGrip = 1;

  private readonly v1 = new Vector3();
  private readonly v2 = new Vector3();
  private readonly v3 = new Vector3();
  private readonly basis = new Matrix4();
  private readonly quat = new Quaternion();
  private readonly particleLight = new Color();
  private readonly sprayFrame = SpaSpline.createFrame();

  constructor(app: HTMLElement) {
    this.app = app;
    const query = new URLSearchParams(location.search);
    this.prefs = Game.loadPrefs(query);
    const preset = QUALITY_PRESETS[this.prefs.quality];

    this.engine = new Engine(app, preset, {
      fixedUpdate: (dt) => this.fixedUpdate(dt),
      frameUpdate: (dt, alpha) => this.frameUpdate(dt, alpha),
      render: (dt) => this.render(dt),
      resize: (w, h, dpr) => {
        this.post.resize(w, h, dpr);
        this.reflection.setSize(w * dpr, h * dpr);
      },
      running: (on) => this.audio.setRunning(on),
      contextLost: () => this.showInterrupted(),
      contextRestored: () => this.rebuildGraphics(),
    });
    const { renderer, scene, camera } = this.engine;
    this.assets = new AssetManager(renderer);
    this.sky = new VolumetricSky(renderer, preset.cloudOctaves);
    this.track = new TrackBuilder(this.spline, this.surface, this.assets.textures, this.guide);
    this.scenery = new EnvironmentInstancer(this.spline, this.surface, this.assets.textures);
    this.reflection = new PlanarReflection(this.track.asphaltUniforms);
    this.probe = new CarReflectionProbe(renderer);
    this.post = new PostProcessing(renderer, scene, camera);
    scene.fog = this.fog;
    scene.add(this.sky.mesh, this.track.group, this.scenery.group, this.particles.group, this.tailLights.mesh, this.glow.mesh, this.contact.mesh, this.skids.mesh, this.hemi, this.sun, this.sun.target);
    this.sun.castShadow = true;
    this.sun.shadow.bias = -0.00025;
    this.sun.shadow.normalBias = 0.025;

    this.hud = new HUD(app, this.spline, this.input);
    this.hud.root.hidden = true;
    this.hud.root.classList.toggle('no-perf', !this.prefs.counter);
    this.race = new GhostRace(this.spline, this.timing, this.car, (result) => this.showResult(result));
    const ghostFinish = this.timing.onLapFinish;
    this.timing.onLapFinish = (time, valid) => {
      ghostFinish(time, valid);
      this.finished.time = time;
      this.finished.valid = valid && !this.input.autopilotOn;
    };
    this.weekend = new RaceWeekend(this.spline, {
      message: (text, tone, seconds) => this.hud.announce(text, seconds, tone),
      place: (s, lat, speed) => this.place(s, lat, speed),
      phase: (phase) => this.enterPhase(phase),
    });
    this.board = new RaceBoard(this.hud.root);
    this.board.onGrid = () => this.weekend.toGrid(this.surface.condition);
    this.audio.setMuted(!this.prefs.sound);
    this.audio.setVolume(this.prefs.volume);
    this.hud.onShare = () => this.share(this.lapToShare);
    this.hud.onLivery = (id) => this.setLivery(id);
    this.hud.onReflections = () => this.setDynamicReflections(!this.dynamicReflections);
    app.classList.add('attract');
    // Tilt needs a user gesture for permission, so a session always begins on the slider.
    this.input.steerMode = 'touch';
    this.input.gyro.sensitivity = this.prefs.sensitivity;
    this.input.aids.steering = this.prefs.steeringHelp;
    this.input.aids.braking = this.prefs.brakeHelp;
    this.car.assists = this.prefs.assists;
    if (window.matchMedia('(pointer: coarse)').matches || query.has('touch')) document.body.classList.add('is-touch');

    this.drawer = new DebugDrawer(app, {
      livery: this.prefs.livery, quality: this.prefs.quality, cameras: CAMERAS, steer: 'touch', sensitivity: this.prefs.sensitivity,
      steeringHelp: this.prefs.steeringHelp, brakeHelp: this.prefs.brakeHelp, assists: this.prefs.assists,
      dynamicReflections: this.dynamicReflections, counter: this.prefs.counter, sound: this.prefs.sound, volume: this.prefs.volume,
    }, {
      weather: (id, instant) => {
        if (this.weekend.active) {
          this.drawer.setWeather(this.weather.auto ? 'auto' : this.weather.state);
          this.hud.announce('The weather is fixed for this race weekend', 4, 'info');
          return;
        }
        this.weather.auto = id === 'auto';
        if (id === 'auto') return;
        if (instant) this.weather.snap(id);
        else this.weather.set(id);
      },
      livery: (id) => this.setLivery(id),
      camera: (id) => this.setCamera(id as CameraId),
      quality: (id) => {
        this.prefs.quality = id;
        this.applyQuality();
        this.savePrefs();
      },
      reflections: (on) => (this.reflection.enabled = on),
      dynamicReflections: (on) => this.setDynamicReflections(on),
      rival: (id) => {
        this.race.rival = id;
        if (id === 'own' && !this.race.best(this.weather.state)) this.hud.announce('Drive a clean lap first: it becomes your ghost', 6, 'info');
        if (id === 'link' && this.race.linked) this.matchWeather(this.race.linked);
      },
      shareLap: () => {
        const best = this.race.best(this.weather.state);
        this.drawer.toggle();
        if (best) this.share(best);
        else this.hud.announce('Drive a clean lap in this weather first', 6, 'info');
      },
      counter: (on) => {
        this.prefs.counter = on;
        this.hud.root.classList.toggle('no-perf', !on);
        this.savePrefs();
      },
      viewDistance: (scale) => (this.scenery.viewDistance = scale),
      steer: (mode) => void this.setSteer(mode),
      sensitivity: (v) => {
        this.prefs.sensitivity = this.input.gyro.sensitivity = v;
        this.savePrefs();
      },
      calibrate: () => this.input.gyro.calibrate(),
      assists: (on) => {
        this.prefs.assists = this.car.assists = on;
        this.savePrefs();
      },
      steeringHelp: (level) => {
        this.prefs.steeringHelp = this.input.aids.steering = level;
        this.savePrefs();
      },
      brakeHelp: (level) => {
        this.prefs.brakeHelp = this.input.aids.braking = level;
        this.savePrefs();
      },
      autopilot: (on) => {
        this.input.autopilotOn = on;
        this.cooldown = false;
      },
      tyres: (id) => this.setTyres(id),
      weekend: () => {
        this.drawer.toggle();
        this.chooseRace();
      },
      sound: (on) => this.setSound(on, this.prefs.volume),
      volume: (v) => this.setSound(this.prefs.sound, v),
      dynamicResolution: (on) => {
        this.engine.dynamicResolution = on;
        this.engine.setPreset(QUALITY_PRESETS[this.prefs.quality]);
      },
    });

    this.input.onAction((action) => {
      if (this.attract || this.garage) return;
      if (action === 'camera') this.setCamera(CAMERAS[(CAMERAS.findIndex((c) => c.id === this.cameraId) + 1) % CAMERAS.length]!.id);
      else if (action === 'reset') this.resetToTrack();
      else if (action === 'panel') this.drawer.toggle();
      else if (action === 'map') this.openMap();
      else if (!this.engine.paused) this.openPause();
    });
    // While the loop stands still, a changed setting is only visible after an extra frame.
    for (const type of ['input', 'change', 'click', 'keydown'] as const) window.addEventListener(type, () => this.engine.invalidate());
    // Browsers suspend sound after a phone call or without a gesture; the next touch brings it back.
    window.addEventListener('pointerdown', () => {
      if (!this.attract && !this.engine.paused && this.audio.output?.context.state !== 'running') this.audio.start();
    });

    const weather = query.get('weather');
    if (weather && weather in WEATHER) this.weather.snap(weather as WeatherId);
    this.applyQuality();
  }

  async start(): Promise<void> {
    const [glb, sceneryGlb] = await Promise.all([this.assets.loadModel('f1_car_base.glb'), this.assets.loadModel('spa_track.glb')]);
    this.rig = CarBuilder.build(glb, this.assets.textures.brushedNormal);
    this.rig.livery.apply(LIVERIES[this.prefs.livery]);
    this.rig.livery.sponsors.set(this.prefs.sponsors.main, this.prefs.sponsors.second);
    this.hud.setLivery(this.prefs.livery);
    this.ghostCar = new GhostCar(this.spline, this.rig.root);
    this.articulation = new Articulation(this.rig);
    this.opponents = new OpponentCars(this.spline, this.rig.root);
    this.opponents.detail = QUALITY_PRESETS[this.prefs.quality].rivalDetail;
    this.engine.scene.add(this.rig.root, this.ghostCar.root, this.opponents.group);
    await this.race.load();
    await this.openLink();
    window.addEventListener('hashchange', () => void this.openLink());
    this.probe.attach(this.rig.root, [this.rig.livery.carbon, this.rig.livery.paint]);
    // Hand-modelled props travel in nodes named SCENERY_*; the REF_* ribbon is for the DCC only.
    if (sceneryGlb) {
      sceneryGlb.updateMatrixWorld(true);
      for (const o of [...sceneryGlb.children]) if (o.name.startsWith('SCENERY_')) this.engine.scene.add(o);
    }

    const query = new URLSearchParams(location.search);
    this.placeOnGrid();
    this.engine.resize();
    this.frameUpdate(1 / 60, 1);
    // Compile every program now, rain and sparks included, so the first lap has no hitches.
    await this.engine.renderer.compileAsync(this.engine.scene, this.engine.camera);
    this.particles.prewarm(() => this.render(0));
    if (query.has('autostart')) {
      this.begin();
      const s = Number(query.get('s') ?? NaN);
      if (Number.isFinite(s)) {
        this.car.reset(s, this.spline.sample(s, SpaSpline.createFrame()).racingLine, Number(query.get('v') ?? 0) / 3.6);
        this.timing.restart(s);
        this.chaseReady = false;
      }
      this.input.autopilotOn = query.has('autopilot');
      const cam = query.get('camera');
      if (CAMERAS.some((c) => c.id === cam)) this.setCamera(cam as CameraId);
    } else {
      this.showStart();
      this.input.autopilotOn = true;
      this.cameraId = 'trackside';
    }
    this.engine.start();
  }

  /** Loads the ghost from the address, if there is one. */
  private async openLink(): Promise<void> {
    try {
      if (!await this.race.readLink(location.hash)) return;
    } catch (error) {
      console.warn('[Ghost] The link could not be read.', error);
      this.linkFailed = true;
      this.hud.announce('This ghost link is damaged or incomplete', 10);
      return;
    }
    const g = this.race.linked!;
    this.drawer.setRival('link', `${ghostName(g)}, ${formatTime(g.time)}`);
    this.matchWeather(g);
    if (!this.attract) {
      if (this.weekend.active) this.leaveRace();
      this.placeOnGrid();
      this.hud.announce(`Beat ${ghostName(g)}: ${formatTime(g.time)}`, 8, 'info');
    }
  }

  /** A ghost race is only fair in the weather the ghost was driven in. */
  private matchWeather(g: Ghost): void {
    this.weather.auto = false;
    if (this.weather.state !== g.weather) this.weather.snap(g.weather);
    this.drawer.setWeather(g.weather);
  }

  private showResult(result: LapResult): void {
    if (!this.weekend.active) this.hud.announce(result.message, 8, result.good ? 'good' : 'info');
    if (!result.share || this.weekend.active) return;
    this.lapToShare = result.share;
    this.hud.offerShare();
  }

  /** Pauses the game while the sheet is open. */
  private share(lap: Ghost | null): void {
    if (!lap || document.querySelector('.sheet')) return;
    this.engine.hold('sheet', true);
    openShareSheet(this.app, {
      lap,
      name: this.prefs.driver,
      link: (name) => this.race.link(lap, name),
      closed: (name) => {
        this.prefs.driver = name;
        this.savePrefs();
        this.engine.hold('sheet', false);
      },
    });
  }

  private updateGhost(): void {
    if (!this.ghostCar) return;
    const pose = this.attract || this.weekend.active ? null : this.race.position();
    this.ghostCar.root.visible = pose !== null;
    if (pose) {
      this.ghostCar.setLivery(this.race.opponent()!.livery);
      this.ghostCar.place(pose, this.engine.camera.position);
    }
    this.hud.setRival(this.ghostCar.root.position.x, this.ghostCar.root.position.z, pose !== null);
  }

  private showStart(): void {
    const touch = document.body.classList.contains('is-touch');
    const overlay = document.createElement('div');
    overlay.className = 'start';
    overlay.innerHTML = `
      <h1>Spa Racer</h1>
      <p>Seven kilometres of the Ardennes, 100 metres of climb, and weather that changes the grip under you.</p>
      <div class="actions"></div>
      ${touch ? '<p class="keys">Hold the phone in landscape. DRS works on the two long straights when it is dry.</p>'
        : '<p class="keys"><kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> or arrows to drive, <kbd>Space</kbd> DRS, <kbd>C</kbd> camera, <kbd>R</kbd> back to track, <kbd>P</kbd> pause, <kbd>H</kbd> settings</p>'}`;
    const g = this.race.linked;
    const intro = overlay.querySelector('p')!;
    if (g) intro.textContent = `${g.name || 'A friend'} drove ${formatTime(g.time)} here (${WEATHER[g.weather].label.toLowerCase()}). Race the ghost: it starts when you cross the line, and every lap is a new attempt.`;
    else if (this.linkFailed) intro.textContent = 'This ghost link is damaged or incomplete. Ask your friend to send it again, or just drive.';
    const actions = overlay.querySelector('.actions')!;
    const button = (label: string, primary: boolean, next: string, run: () => void): void => {
      const b = document.createElement('button');
      b.textContent = label;
      if (primary) b.className = 'primary';
      b.addEventListener('click', () => {
        overlay.remove();
        this.showCar(next, () => {
          this.begin();
          run();
        }, () => {
          this.input.autopilotOn = true;
          this.showStart();
        });
      });
      actions.appendChild(b);
      if (primary) b.focus();
    };
    // Motion access must be asked for inside a tap; the one that leaves the garage does it.
    let steer: SteerMode = touch && this.input.gyro.status !== 'unsupported' ? this.prefs.steer : 'touch';
    const go = (): void => void this.setSteer(steer);
    const race = (): void => {
      go();
      this.openSetup();
    };
    if (g) {
      button('Race the ghost', true, 'Drive', go);
      button('Race weekend', false, 'Continue', race);
    } else {
      button('Race weekend', true, 'Continue', race);
      button('Free drive', false, 'Drive', go);
    }
    if (touch && this.input.gyro.status !== 'unsupported') {
      const row = document.createElement('div');
      row.className = 'steering';
      row.setAttribute('role', 'group');
      row.setAttribute('aria-label', 'Steering');
      row.append('Steer with');
      const options = ([['tilt', 'Tilt'], ['touch', 'Slider']] as const).map(([mode, label]) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = label;
        b.addEventListener('click', () => {
          steer = mode;
          mark();
        });
        row.appendChild(b);
        return { b, mode };
      });
      const mark = (): void => options.forEach((o) => o.b.setAttribute('aria-pressed', String(o.mode === steer)));
      mark();
      actions.after(row);
    }
    this.app.appendChild(overlay);
  }

  /** Puts the car on the grid in profile, to pick its colours and sponsors before driving. */
  private showCar(next: string, done: () => void, back: () => void): void {
    this.placeOnGrid();
    Object.assign(this.car.prevPose, this.car.pose);
    this.garage = true;
    this.garageTurn = 0;
    this.particles.group.visible = false;
    this.hud.root.hidden = true;
    this.app.classList.add('attract');
    const leave = (run: () => void) => (): void => {
      this.garage = false;
      this.particles.group.visible = true;
      this.hud.root.hidden = this.attract;
      this.app.classList.toggle('attract', this.attract);
      this.chaseReady = false;
      run();
    };
    openGarage(this.app, {
      livery: this.prefs.livery, sponsors: this.prefs.sponsors, next,
      setLivery: (id) => this.setLivery(id),
      setSponsors: (s) => {
        this.prefs.sponsors = s;
        this.rig?.livery.sponsors.set(s.main, s.second);
        this.savePrefs();
      },
      turn: (x) => (this.garageTurn = MathUtils.clamp(this.garageTurn - x * 3, -1.25, 1.25)),
      done: leave(done),
      back: leave(back),
    });
  }

  /** A new race weekend starts with the car; during one its colours are fixed. */
  private chooseRace(): void {
    if (this.weekend.active) this.openSetup();
    else this.showCar('Continue', () => this.openSetup(), () => undefined);
  }

  private begin(): void {
    this.attract = false;
    this.app.classList.remove('attract');
    this.input.autopilotOn = false;
    this.hud.root.hidden = false;
    this.setCamera('chase');
    this.placeOnGrid();
    // Sound may only start inside a tap or key press; without one the first touch does it.
    if (navigator.userActivation.hasBeenActive) this.audio.start();
  }

  private placeOnGrid(): void {
    this.place(this.spline.wrap(GRID_S), GRID_LAT, 0);
  }

  /** Puts the car on track with fresh tyres. NaN as `lat` means the racing line. */
  private place(s: number, lat: number, speed: number): void {
    this.car.reset(s, Number.isNaN(lat) ? this.spline.sample(s, SpaSpline.createFrame()).racingLine : lat, speed);
    this.car.slipstream = 0;
    this.pit.remaining = 0;
    this.car.freshTyres(this.pit.choice !== 'auto' ? this.pit.choice
      : this.weekend.active ? this.pit.pick(this.surface.condition, this.weekend.phase === 'qualifying' ? 1 : this.weekend.settings.laps) : this.freeTyres());
    if (this.cooldown) {
      this.cooldown = this.input.autopilotOn = false;
      this.drawer.setAutopilot(false);
    }
    this.timing.restart(this.car.projection.s);
    this.skids.lift();
    this.chaseReady = false;
    this.input.gyro.settling = speed === 0;
  }

  /** Tyres of the automatic choice outside a race: the all-round slick, or wets. */
  private freeTyres(): 'medium' | 'wet' {
    return bestCompound(this.surface.condition.wetness, this.surface.condition.dryLine) === 'wet' ? 'wet' : 'medium';
  }

  private setTyres(id: TyreChoice): void {
    this.pit.choice = id;
    this.drawer.setTyres(id);
    if (!this.weekend.raceOn) this.car.freshTyres(id === 'auto' ? this.freeTyres() : id);
  }

  private setSound(on: boolean, volume: number): void {
    this.prefs.sound = on;
    this.prefs.volume = volume;
    this.audio.setMuted(!on);
    this.audio.setVolume(volume);
    this.drawer.setSound(on, volume);
    this.savePrefs();
  }

  private openSetup(): void {
    if (document.querySelector('.sheet')) return;
    this.engine.hold('sheet', true);
    openSetupSheet(this.app, this.prefs.race, this.records, (settings) => {
      this.prefs.race = settings;
      this.savePrefs();
      this.engine.hold('sheet', false);
      this.startWeekend();
    }, () => this.engine.hold('sheet', false));
  }

  private startWeekend(): void {
    const settings = this.prefs.race;
    this.closeResults();
    // Changeable weather starts dry and only moves once the race is on, so qualifying is fair.
    const first: WeatherId = settings.weather === 'changeable' ? 'dry' : settings.weather;
    this.weather.auto = false;
    this.weather.snap(first);
    this.drawer.setWeather(first);
    this.hud.clearField();
    this.weekend.start(settings, this.prefs.livery, LIVERY_IDS, this.surface.condition);
  }

  private enterPhase(phase: Phase): void {
    this.board.refresh();
    if (phase === 'grid' && this.weekend.settings.weather === 'changeable') {
      this.weather.auto = true;
      this.drawer.setWeather('auto');
    }
    if (phase === 'finished') {
      const { player, settings, assisted } = this.weekend;
      const record = assisted || !player ? null : this.records.add(settings.weather, settings.laps, player.position);
      this.resultsDelay = 5;
      this.lastRecord = record;
      // The autopilot brings the car round while the others finish.
      if (!this.input.autopilotOn) {
        this.input.autopilotOn = this.cooldown = true;
        this.drawer.setAutopilot(true);
      }
    }
  }

  private showResults(): void {
    if (this.resultsSheet || document.querySelector('.sheet')) return;
    this.resultsSheet = openResultsSheet(this.app, {
      record: this.lastRecord,
      results: () => this.weekend.results(),
      again: () => {
        this.resultsSheet = null;
        this.openSetup();
      },
      leave: () => {
        this.resultsSheet = null;
        this.leaveRace();
        this.placeOnGrid();
      },
    });
  }

  private closeResults(): void {
    this.resultsDelay = 0;
    this.resultsSheet?.close();
    this.resultsSheet = null;
  }

  private leaveRace(): void {
    this.closeResults();
    this.weekend.quit();
    this.car.slipstream = 0;
    this.weather.auto = false;
    this.drawer.setWeather(this.weather.state);
    this.hud.clearField();
    this.hud.lapText = this.hud.advice = '';
  }

  /** Stops the render loop completely and offers the choices that matter then. */
  /** The plan holds the game; opened from the pause menu it lies on top of it. */
  private openMap(): void {
    if (document.querySelector('.sheet .track')) return;
    if (!this.pauseSheet && document.querySelector('.sheet')) return;
    this.engine.hold('sheet', true);
    openMapSheet(this.app, this.spline, this.guide, this.car.projection.s, () => {
      this.engine.hold('sheet', false);
      this.pauseSheet?.form.querySelector<HTMLButtonElement>('.primary')?.focus({ preventScroll: true });
    });
  }

  private openPause(): void {
    if (this.pauseSheet || document.querySelector('.sheet')) return;
    this.engine.hold('user', true);
    const resume = (): void => {
      this.pauseSheet = null;
      this.engine.hold('user', false);
    };
    this.pauseSheet = openPauseSheet(this.app, {
      racing: this.weekend.active, tyres: this.pit.choice, sound: this.prefs.sound, volume: this.prefs.volume,
      resume,
      restart: () => {
        if (this.weekend.active) this.startWeekend();
        else this.placeOnGrid();
        resume();
      },
      weekend: () => {
        this.chooseRace();
        resume();
      },
      car: () => {
        this.showCar('Drive', () => undefined, () => undefined);
        resume();
      },
      quit: () => {
        this.leaveRace();
        this.placeOnGrid();
        resume();
      },
      map: () => this.openMap(),
      setTyres: (id) => this.setTyres(id),
      setSound: (on) => this.setSound(on, this.prefs.volume),
      setVolume: (v) => this.setSound(this.prefs.sound, v),
    });
  }

  private showInterrupted(): void {
    if (this.interrupted) return;
    const cover = document.createElement('div');
    cover.className = 'interrupted';
    cover.setAttribute('role', 'alert');
    const text = document.createElement('p');
    text.textContent = 'The graphics were interrupted. Your race is on hold.';
    cover.appendChild(text);
    this.app.appendChild(cover);
    this.interrupted = cover;
    // Most browsers hand the context back within a second; otherwise only a reload helps.
    setTimeout(() => {
      if (this.interrupted !== cover) return;
      const reload = document.createElement('button');
      reload.textContent = 'Reload the game';
      reload.addEventListener('click', () => location.reload());
      cover.appendChild(reload);
    }, 4000);
  }

  /** Three.js uploads geometry, textures and shaders again by itself; pictures drawn on the GPU are made anew here. */
  private rebuildGraphics(): void {
    const { renderer, scene } = this.engine;
    this.sky.rebuild(renderer);
    this.probe.rebuild(renderer);
    this.sun.shadow.map = null;
    scene.environment = null;
    this.interrupted?.remove();
    this.interrupted = null;
  }

  /** Puts the car back on the racing line where it left the road. */
  private resetToTrack(): void {
    if (this.weekend.locked) return;
    const s = this.car.projection.s;
    this.car.reset(s, this.car.inPitLane ? 0 : this.car.frame.racingLine);
    this.timing.lapValid = false;
    this.skids.lift();
    this.chaseReady = false;
  }

  private setCamera(id: CameraId): void {
    this.cameraId = id;
    this.chaseReady = false;
    this.drawer.setCamera(id);
  }

  private async setSteer(mode: SteerMode): Promise<void> {
    this.prefs.steer = this.input.steerMode = mode;
    this.savePrefs();
    if (mode === 'touch') {
      this.input.gyro.disable();
      this.drawer.setGyroNote('');
      return;
    }
    const status = await this.input.gyro.enable();
    if (status === 'denied' || status === 'unsupported') {
      this.input.steerMode = 'touch';
      this.drawer.setGyroNote(status === 'denied'
        ? 'Motion access was refused, so the on-screen slider stays active. Allow motion access for this site to use tilt.'
        : 'This device has no motion sensor. Use the on-screen slider.');
      this.hud.announce(status === 'denied' ? 'Tilt blocked: allow motion access' : 'No motion sensor: use the slider');
    } else {
      this.drawer.setGyroNote('Hold the device as you want to drive, then set the centre.');
    }
  }

  /** Repaints the existing materials; safe to call while driving. */
  private setLivery(id: LiveryId): void {
    if (this.weekend.active) {
      this.drawer.setLivery(this.prefs.livery);
      this.hud.announce('Change the livery after the race', 3, 'info');
      return;
    }
    this.prefs.livery = id;
    this.rig?.livery.apply(LIVERIES[id]);
    this.hud.setLivery(id);
    this.drawer.setLivery(id);
    this.savePrefs();
  }

  private get dynamicReflections(): boolean {
    return this.prefs.dynamicReflections ?? QUALITY_PRESETS[this.prefs.quality].dynamicReflections;
  }

  private setDynamicReflections(on: boolean): void {
    this.prefs.dynamicReflections = on;
    this.applyReflections();
    this.savePrefs();
  }

  private applyReflections(): void {
    const p = QUALITY_PRESETS[this.prefs.quality];
    const on = this.dynamicReflections;
    this.probe.configure(on ? p.probeSize : 0, p.probeInterval);
    this.hud.setDynamicReflections(on);
    this.drawer.setDynamicReflections(on);
  }

  private applyQuality(): void {
    const p = QUALITY_PRESETS[this.prefs.quality];
    this.post.apply(p);
    this.sky.setQuality(p.cloudOctaves, p.envMapSize);
    this.scenery.applyQuality(p);
    if (this.opponents) this.opponents.detail = p.rivalDetail;
    this.particles.setQuality(p.particleScale, p.rainDrops, p.smokeSteps);
    this.reflection.enabled = p.planarReflections;
    this.applyReflections();
    const shadow = this.sun.shadow;
    if (shadow.mapSize.x !== p.shadowMapSize) {
      shadow.mapSize.set(p.shadowMapSize, p.shadowMapSize);
      shadow.map?.dispose();
      shadow.map = null;
    }
    const c = shadow.camera;
    c.left = c.bottom = -p.shadowRadius;
    c.right = c.top = p.shadowRadius;
    c.near = 1;
    c.far = 260;
    c.updateProjectionMatrix();
    this.engine.setPreset(p);
  }

  private fixedUpdate(dt: number): void {
    if (this.garage) return;
    this.weather.update(dt);
    const grip = 1 - 0.36 * this.surface.condition.wetness * (1 - 0.8 * this.surface.condition.dryLine);
    const { car, weekend } = this;
    if (this.input.autopilotOn || this.input.aids.active) {
      const tyres = Math.min(1, car.tyreGrip + 0.03);
      if (Math.abs(grip - this.solvedGrip) > 0.03 || Math.abs(tyres - this.solvedWear) > 0.02) {
        this.solvedGrip = grip;
        this.solvedWear = tyres;
        this.input.autopilot.solve(grip * tyres);
      }
    }
    this.input.aids.keepLane = weekend.raceOn;
    this.track.startLights.set(weekend.lights, !weekend.raceOn);
    if (this.input.autopilotOn) {
      const guide = this.input.autopilot.guide;
      if (weekend.raceOn && weekend.player) weekend.field.guide(weekend.player.racer, guide);
      else {
        guide.offset = 0;
        guide.limit = Infinity;
      }
    }
    if (car.speed > 2) this.input.gyro.settling = false;
    const input = this.input.update(dt, car);
    if (weekend.locked || this.pit.remaining > 0) this.standStill(dt, input.throttle);
    else car.step(dt, input);
    if (!this.attract) {
      this.timing.setCategory(`${this.input.autopilotOn ? 'auto' : weekend.raceOn ? 'race' : 'solo'}-${this.weather.state}`);
      this.timing.update(dt, car);
      // Race laps have traffic and a tow, so they never become a ghost.
      this.race.update(car, { weather: this.weather.state, livery: this.prefs.livery, autopilot: this.input.autopilotOn || weekend.raceOn });
      if (this.finished.time > 0) {
        const { time, valid } = this.finished;
        this.finished.time = 0;
        weekend.qualified(time, valid, this.surface.condition);
      }
      if (this.input.autopilotOn && weekend.phase === 'racing') weekend.assisted = true;
      weekend.update(dt, car, this.surface.condition);
      this.updatePit(dt);
    }
    if (car.impact.strength > 0.8) this.audio.impact(car.impact.strength);
    this.particles.advance(dt);
    this.particles.emit(dt, car);
    if (!this.attract) this.skids.lay(car);
    this.emitSpray(dt);
    this.emitSmoke(dt);
  }

  /** Clutch in: the car does not move, but the engine still follows the throttle. */
  private standStill(dt: number, throttle: number): void {
    const { car } = this;
    Object.assign(car.prevPose, car.pose);
    car.u = car.w = car.yawRate = car.impact.strength = 0;
    car.throttle = throttle;
    car.rpm += (4200 + throttle * 6200 - car.rpm) * (1 - Math.exp(-dt * 7));
  }

  private updatePit(dt: number): void {
    const { car, weekend } = this;
    const waiting = this.pit.remaining > 0;
    if (this.pit.update(dt, car, this.surface.condition, weekend.lapsLeft + 1)) {
      if (weekend.phase === 'racing') weekend.stops++;
      this.hud.announce(`${COMPOUNDS[car.compound].label} tyres fitted: go`, 2.5, 'good');
    } else if (!waiting && this.pit.remaining > 0) this.hud.announce('Changing tyres', this.pit.remaining, 'info');
    // Outside a race the automatic choice simply follows the weather.
    if (this.pit.choice === 'auto' && !weekend.active && car.compound !== this.freeTyres()) car.freshTyres(this.freeTyres());
  }

  /** Water thrown up by the opponents closest to the camera. */
  private emitSpray(dt: number): void {
    const { wetness, dryLine } = this.surface.condition;
    const film = wetness * (1 - 0.8 * dryLine);
    if (film < 0.05 || !this.weekend.raceOn) return;
    for (const rival of this.weekend.field.cars) {
      const ds = this.spline.delta(this.car.projection.s, rival.s);
      if (ds < -25 || ds > 130 || rival.v < 12) continue;
      this.opponents?.locate(rival, 1, this.v1);
      const f = this.spline.sample(rival.s, this.sprayFrame);
      this.particles.spray(dt, this.v1.x - f.tx * 1.9, this.v1.y, this.v1.z - f.tz * 1.9, f.tx * rival.v, f.tz * rival.v, film);
    }
  }

  /** Wheelspin of the field off the line, and the fans' smoke at the grandstand ahead. */
  private emitSmoke(dt: number): void {
    if (this.weekend.raceOn) {
      for (const rival of this.weekend.field.cars) {
        if (rival.v < 1 || rival.v > 24 || Math.abs(this.spline.delta(this.car.projection.s, rival.s)) > 90) continue;
        this.opponents?.locate(rival, 1, this.v1);
        const f = this.spline.sample(rival.s, this.sprayFrame);
        this.particles.launch(dt, this.v1.x - f.tx * 1.8, this.v1.y, this.v1.z - f.tz * 1.8, f.tx * rival.v, f.tz * rival.v, this.surface.condition.wetness);
      }
    }
    const { x, z } = this.car.pose;
    let lit = 0;
    for (const spot of this.scenery.flares) {
      if (lit === 1 || (spot.at.x - x) ** 2 + (spot.at.z - z) ** 2 > 240 ** 2) continue;
      lit++;
      this.particles.flare(dt, spot.at.x, spot.at.y, spot.at.z, spot.colour.r, spot.colour.g, spot.colour.b);
    }
  }

  private frameUpdate(dt: number, alpha: number): void {
    const { car, weather, engine } = this;
    if (!this.rig || !this.articulation) return;
    const a = car.prevPose;
    const b = car.pose;
    this.carPosition.set(MathUtils.lerp(a.x, b.x, alpha), MathUtils.lerp(a.y, b.y, alpha), MathUtils.lerp(a.z, b.z, alpha));
    this.renderYaw = MathUtils.lerp(a.yaw, b.yaw, alpha);
    this.roadNormal.set(-MathUtils.lerp(a.gradX, b.gradX, alpha), 1, -MathUtils.lerp(a.gradZ, b.gradZ, alpha)).normalize();

    // Align the car with the road surface, then apply heading.
    const forward = this.v1.set(Math.sin(this.renderYaw), 0, Math.cos(this.renderYaw));
    const left = this.v2.crossVectors(this.roadNormal, forward).normalize();
    forward.crossVectors(left, this.roadNormal);
    this.basis.makeBasis(left, this.roadNormal, forward);
    this.rig.root.quaternion.setFromRotationMatrix(this.basis);
    this.rig.root.position.copy(this.carPosition);
    this.articulation.update(this.garage ? 0 : dt, car, alpha, weather.wetTyres);
    this.rig.driver.visible = this.garage || this.cameraId !== 'cockpit';

    // The slider only gives way once the sensor really delivers data.
    document.body.classList.toggle('tilt', this.input.steerMode === 'tilt' && this.input.gyro.status === 'active');

    this.updateCamera(dt);
    this.updateGhost();
    this.tailLights.begin();
    this.contact.begin();
    this.skids.flush();
    this.glow.begin();
    this.rig.root.updateMatrix();
    this.contact.add(this.rig.root.matrix);
    this.tailLights.add(this.rig.root.matrix, this.rig.rainLight.value);
    if (this.car.drsOpen) this.glow.drs(this.rig.root.matrix);
    this.opponents?.update(dt, alpha, this.weekend.field, engine.camera.position, weather.wetTyres, this.tailLights, this.glow, this.contact);
    this.contact.end(this.surface.condition.wetness);
    this.track.startLights.glow(this.glow, engine.camera.position);
    this.glow.end();
    this.track.ledScreen.update(dt);
    this.tailLights.end(weather.rain, this.surface.condition.wetness);
    this.updateLighting(dt);

    const c = this.surface.condition;
    const u = this.track.asphaltUniforms;
    u.uWetness.value = c.wetness;
    u.uPuddles.value = c.puddles;
    u.uDryLine.value = c.dryLine;
    u.uRain.value = weather.rain;
    u.uTime.value = (u.uTime.value + dt) % 1000;
    u.uRush.value = this.rush * 0.85;
    this.track.setWetness(c.wetness);
    this.scenery.setWetness(c.wetness);
    this.scenery.setGloom(weather.storm);
    this.scenery.animate(dt, this.carPosition.x, this.carPosition.z, car.speed, weather.gust);
    engine.camera.updateMatrixWorld();
    this.scenery.update(engine.camera);
    const sin = Math.sin(this.renderYaw);
    const cos = Math.cos(this.renderYaw);
    u.uCar.value.set(this.carPosition.x, this.carPosition.z, sin, cos);
    // Car axes: u forward, w to the right.
    this.scenery.cones.update(dt, this.carPosition.x, this.carPosition.z, sin * car.u - cos * car.w, cos * car.u + sin * car.w, this.renderYaw);

    if (dt > 0) this.cameraVelocity.copy(engine.camera.position).sub(this.lastCamera).divideScalar(dt);
    this.lastCamera.copy(engine.camera.position);
    if (this.cameraVelocity.lengthSq() > 160 * 160) this.cameraVelocity.set(0, 0, 0);
    this.particleLight.copy(this.sky.horizon).multiplyScalar(1.08);
    this.particles.update(dt, weather.shower, weather.gust, this.particleLight, this.sun, this.cameraVelocity.x, this.cameraVelocity.z);

    const onboard = this.cameraId === 'cockpit' || this.cameraId === 'tcam';
    const speed = MathUtils.clamp(car.speed / 85, 0, 1);
    this.post.updateVisor(dt, weather.rain * (onboard ? 1 : 0.22), onboard ? speed : 0, this.rush);
    if (!this.attract && !this.garage) this.updateRaceInfo(dt);
    this.updateSound(dt);

    this.statsTimer -= dt;
    if ((this.drawer.open || this.prefs.counter) && this.statsTimer <= 0) {
      this.statsTimer = 0.5;
      const r = engine.renderer.info.render;
      const n = this.scenery.counts;
      const v = this.scenery.visibleInstances(engine.camera, this.track.instanced);
      this.hud.setCounter(engine.fps, r.calls, v.drawn);
      if (!this.drawer.open) return;
      this.drawer.setLap(
        `Last ${formatTime(this.timing.lastLap)}, best ${formatTime(this.timing.bestLap)}\n`
        + `Sectors ${this.timing.sectors.map((t) => (t > 0 ? t.toFixed(3) : 'none')).join(', ')}\n`
        + `Tyres ${car.wheels.map((w) => `${Math.round(w.tyreTemp)}°`).join(', ')} (FL, FR, RL, RR)`);
      this.drawer.setStats(
        `${engine.fps.toFixed(0)} fps, ${engine.cpuMs.toFixed(1)} ms CPU, ${(engine.renderer.getPixelRatio()).toFixed(2)}x resolution\n`
        + `${r.calls} draw calls, ${(r.triangles / 1000).toFixed(0)}k triangles, all passes\n`
        + `${v.drawn.toLocaleString('en')} of ${v.total.toLocaleString('en')} instances in ${v.batches} batches\n`
        + `Car mesh: ${this.rig.source}\n`
        + `${(n.pines ?? 0) + (n.beeches ?? 0)} trees, ${n.bushes} bushes, ${n.armco} barrier panels, ${n.tyreStacks} tyre stacks, ${n.spectators} spectators, ${n.lightMasts} light masts, ${n.cones} cones`);
    }
  }

  private updateRaceInfo(dt: number): void {
    const { weekend, hud, car } = this;
    this.board.update(dt, weekend);
    hud.update(dt, car, this.timing, weekend.active ? null : this.race.gap(car.projection.s));
    if (this.resultsDelay > 0 && (this.resultsDelay -= dt) <= 0) this.showResults();
    this.slowTimer -= dt;
    if (this.slowTimer > 0) return;
    this.slowTimer = 0.2;
    const me = weekend.player;
    if (!me) {
      hud.lapText = hud.advice = '';
      return;
    }
    if (weekend.phase === 'qualifying') {
      const t = Math.ceil(weekend.time);
      hud.lapText = t > 0 ? `Qualifying ${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}` : 'Last lap';
      hud.advice = '';
      return;
    }
    hud.lapText = `P${me.position}, lap ${Math.min(weekend.settings.laps, me.laps + 1)}/${weekend.settings.laps}`;
    hud.advice = weekend.phase === 'racing' ? PitBox.advice(car, this.surface.condition, weekend.lapsLeft) : '';
    const { cars } = weekend.field;
    cars.forEach((rival, i) => {
      this.opponents?.locate(rival, 1, this.v1);
      hud.setField(i, cars.length, this.v1.x, this.v1.z, LIVERIES[rival.livery].coats.body.color);
    });
  }

  private updateSound(dt: number): void {
    if (this.attract || this.garage || dt === 0) return;
    const { car, weather, weekend } = this;
    const x = this.audio.scene;
    x.rpm = car.rpm;
    x.gear = car.gear;
    x.load = car.throttle;
    // Ignition is cut in turn to hold the revs on the grid and the speed in the pit lane.
    const held = weekend.locked || this.pit.remaining > 0;
    x.limiter = car.throttle > 0.5 && (held ? car.rpm > 9800 : car.inPitLane && car.speed > 79 / 3.6);
    x.speed = car.speed;
    x.slip = x.kerb = x.loose = 0;
    for (const w of car.wheels) {
      x.slip = Math.max(x.slip, Math.abs(w.slipAngle) / 0.3, Math.abs(w.slipRatio) * 2);
      if (w.surface.id === Surface.Kerb) x.kerb += 0.25;
      else if (w.surface.id === Surface.Grass || w.surface.id === Surface.Gravel) x.loose += 0.25;
    }
    x.wet = this.surface.condition.wetness;
    x.rain = weather.shower;
    x.gust = weather.gust;
    x.rivalDistance = Infinity;
    if (weekend.raceOn) {
      for (const rival of weekend.field.cars) {
        const ds = this.spline.delta(car.projection.s, rival.s);
        const side = rival.lat - car.projection.lat;
        const d = Math.hypot(ds, side);
        if (d >= x.rivalDistance) continue;
        x.rivalDistance = d;
        x.rivalSpeed = rival.v;
        x.rivalClosing = (ds > 0 ? 1 : -1) * (car.speed - rival.v);
        x.rivalSide = side / Math.max(3, d);
      }
    }
    this.audio.update(dt);
  }

  private updateLighting(dt: number): void {
    const { weather, sky, engine } = this;
    if (sky.update(dt, weather)) engine.scene.environment = sky.environment;
    const grey = MathUtils.clamp(weather.storm * 0.8 + Math.max(0, weather.cover - 0.4) * 0.6, 0, 1);
    this.sun.intensity = MathUtils.lerp(3.5, 0.22, grey);
    this.hemi.intensity = MathUtils.lerp(0.42, 0.3, grey);
    this.hemi.color.copy(sky.horizon);
    engine.renderer.toneMappingExposure = MathUtils.lerp(1.24, 1, grey);
    engine.scene.environmentIntensity = MathUtils.lerp(0.8, 1, grey);
    this.fog.color.copy(sky.horizon);
    this.fog.density = weather.fogAt(this.carPosition.x, this.carPosition.z);

    // Shadow frustum follows the car, snapped to whole texels so edges do not crawl.
    const shadow = this.sun.shadow;
    const texel = (shadow.camera.right * 2) / shadow.mapSize.x;
    const d = sky.sunDirection;
    const ahead = this.v1.set(Math.sin(this.renderYaw), 0, Math.cos(this.renderYaw)).multiplyScalar(shadow.camera.right * 0.35);
    const centre = ahead.add(this.carPosition);
    const right = this.v2.set(0, 1, 0).cross(d).normalize();
    const up = this.v3.crossVectors(d, right);
    const x = centre.dot(right);
    const y = centre.dot(up);
    centre.addScaledVector(right, Math.round(x / texel) * texel - x).addScaledVector(up, Math.round(y / texel) * texel - y);
    this.sun.target.position.copy(centre);
    this.sun.position.copy(centre).addScaledVector(d, 130);
    this.sun.target.updateMatrixWorld();
  }

  private updateCamera(dt: number): void {
    const cam: PerspectiveCamera = this.engine.camera;
    const { car, carPosition: p, renderYaw: yaw } = this;
    const speed = car.speed;
    let fov: number;
    const riding = !this.garage && (this.cameraId === 'chase' || this.cameraId === 'tcam' || this.cameraId === 'cockpit');
    this.rush = riding ? MathUtils.smoothstep(speed, 14, 96) : 0;
    const ease = 1 - Math.exp(-dt * 5);
    this.surge += (MathUtils.clamp(car.gLong, -4, 2) - this.surge) * ease;
    this.lean += (MathUtils.clamp(car.gLat, -4, 4) - this.lean) * ease;
    cam.up.set(0, 1, 0);
    if (this.garage) {
      // The whole car fits the width of the screen, and sits above the controls.
      const wide = MathUtils.clamp(cam.aspect, 0.4, 2.2);
      const width = Math.min(wide, 1.75);
      // Upright screens need more distance rather than a fish-eye.
      const away = Math.max(7.2, 5.9 / width);
      fov = (2 * Math.atan(3.25 / away / width) * 180) / Math.PI;
      const angle = yaw + Math.PI / 2 + this.garageTurn;
      const sin = Math.sin(angle);
      const cos = Math.cos(angle);
      cam.position.set(p.x + sin * away, p.y + 0.95, p.z + cos * away);
      const tall = away * Math.tan((fov * Math.PI) / 360);
      this.v1.set(p.x + Math.sin(yaw) * 0.25, p.y + 0.5 - tall * 0.32, p.z + Math.cos(yaw) * 0.25);
      cam.lookAt(this.v1);
    } else if (this.cameraId === 'chase') {
      if (!this.chaseReady) this.chaseYaw = yaw;
      // Trail the direction of travel slightly, so slides are visible.
      const slip = speed > 6 ? Math.atan2(car.w, Math.max(car.u, 1)) : 0;
      let diff = yaw - slip * 0.5 - this.chaseYaw;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      this.chaseYaw += diff * (1 - Math.exp(-dt * 7.5));
      // The car pulls away from the camera under power and comes closer under braking.
      const back = 5.6 - 0.3 * this.rush + 0.2 * this.surge * this.calm;
      const sin = Math.sin(this.chaseYaw);
      const cos = Math.cos(this.chaseYaw);
      const f = car.frame;
      // Keep the camera on this side of the barriers.
      this.v1.set(p.x - sin * back, 0, p.z - cos * back);
      const lat = (this.v1.x - f.x) * -f.tz + (this.v1.z - f.z) * f.tx;
      const over = Math.max(lat - f.extentR + 0.9, 0) - Math.max(-f.extentL + 0.9 - lat, 0);
      this.v1.x += f.tz * over;
      this.v1.z -= f.tx * over;
      const roadY = p.y - (car.pose.gradX * sin + car.pose.gradZ * cos) * back;
      // Closer to the ground at speed: the road rushes by faster.
      this.v1.y = roadY + 1.78 - 0.4 * this.rush + this.climb;
      this.updateClimb(dt);
      if (!this.chaseReady) this.chasePosition.copy(this.v1);
      this.chasePosition.x = this.v1.x;
      this.chasePosition.z = this.v1.z;
      this.chasePosition.y += (this.v1.y - this.chasePosition.y) * (1 - Math.exp(-dt * 16));
      this.chaseReady = true;
      cam.position.copy(this.chasePosition);
      this.v2.set(p.x + sin * 4.5, p.y + 1.02 + 0.55 * this.climb + (car.pose.gradX * sin + car.pose.gradZ * cos) * 4.5, p.z + cos * 4.5);
      cam.lookAt(this.v2);
      fov = 52 + 26 * this.rush + 1.3 * this.surge * this.calm;
    } else if (this.cameraId === 'tcam' || this.cameraId === 'cockpit') {
      const cockpit = this.cameraId === 'cockpit';
      const body = this.rig!.body;
      body.updateWorldMatrix(true, false);
      cam.position.set(0, cockpit ? 0.79 : 1.16, cockpit ? 0.03 : -0.5).applyMatrix4(body.matrixWorld);
      this.v1.set(0, cockpit ? 0.66 : 0.72, cockpit ? 6 : 7).applyMatrix4(body.matrixWorld);
      cam.up.set(0, 1, 0).applyQuaternion(body.getWorldQuaternion(this.quat));
      cam.lookAt(this.v1);
      fov = (cockpit ? 65 : 59) + 15 * this.rush + this.surge * this.calm;
    } else if (this.cameraId === 'trackside') {
      const spacing = 210;
      const f = SpaSpline.createFrame();
      const s = (Math.floor(car.projection.s / spacing) + 0.62) * spacing;
      this.spline.sample(s, f);
      const side = f.curvature > 0 ? -1 : 1;
      const lat = side * ((side > 0 ? f.extentR : f.extentL) - 1.4);
      cam.position.set(f.x - f.tz * lat, this.spline.heightAt(f, lat) + 3.1, f.z + f.tx * lat);
      this.v1.copy(p);
      this.v1.y += 0.5;
      cam.lookAt(this.v1);
      fov = MathUtils.clamp((2 * Math.atan(5.2 / cam.position.distanceTo(p)) * 180) / Math.PI, 9, 58);
    } else {
      this.orbitAngle += dt * 0.22;
      const f = car.frame;
      cam.position.set(p.x + Math.sin(yaw + this.orbitAngle) * 5.4, p.y + 1.7, p.z + Math.cos(yaw + this.orbitAngle) * 5.4);
      const ground = this.spline.heightAt(f, (cam.position.x - f.x) * -f.tz + (cam.position.z - f.z) * f.tx);
      cam.position.y = Math.max(cam.position.y, ground + 0.6);
      this.v1.copy(p);
      this.v1.y += 0.45;
      cam.lookAt(this.v1);
      fov = 46;
    }
    if (riding) this.shakeCamera(dt, cam, speed);
    if (Math.abs(cam.fov - fov) > 0.01) {
      cam.fov = fov;
      cam.updateProjectionMatrix();
    }
    cam.updateMatrixWorld();
  }

  /** Raises the view where the road rises, and most of all where it disappears over a crest. */
  private updateClimb(dt: number): void {
    const f = this.aheadFrame;
    const { s } = this.car.projection;
    const here = this.spline.sample(s, f).y;
    const near = (this.spline.sample(s + 18, f).y - here) / 18;
    let steepest = near;
    let hidden = 0;
    for (let d = 40; d <= 130; d += 30) {
      const slope = (this.spline.sample(s + d, f).y - here) / d;
      // The road falls away behind an earlier stretch that stands higher in view.
      hidden = Math.max(hidden, steepest - slope);
      steepest = Math.max(steepest, slope);
    }
    const target = 1.1 * MathUtils.smoothstep(steepest, 0.025, 0.14) + 1.3 * MathUtils.smoothstep(hidden, 0.012, 0.09);
    if (!this.chaseReady) this.climb = target;
    this.climb += (target - this.climb) * (1 - Math.exp(-dt * 1.8));
  }

  /** A fine vibration that grows with speed, thumps on kerbs and grass, and a slight lean into the corner. */
  private shakeCamera(dt: number, cam: PerspectiveCamera, speed: number): void {
    this.shakeTime = (this.shakeTime + dt) % 1000;
    const t = this.shakeTime;
    const { kerb, loose } = this.audio.scene;
    const size = (0.0018 * this.rush * this.rush + 0.005 * Math.min(1, kerb + loose) * Math.min(1, speed / 40)) * this.calm;
    // Sines that never line up feel random, yet stay smooth from frame to frame.
    cam.rotateX(size * (Math.sin(t * 61) + 0.7 * Math.sin(t * 97.3 + 1.3)));
    cam.rotateY(size * 0.6 * (Math.sin(t * 53.7 + 0.4) + 0.6 * Math.sin(t * 83.1)));
    cam.rotateZ(size * 0.8 * Math.sin(t * 47.9 + 2.1) - 0.0075 * this.lean * this.calm);
  }

  private render(dt: number): void {
    const { renderer, scene, camera } = this.engine;
    if (this.rig) this.probe.update(renderer, scene, this.carPosition, scene.environmentIntensity, [this.rig.root, this.particles.group, ...(this.ghostCar ? [this.ghostCar.root] : [])]);
    this.reflection.render(renderer, scene, camera, this.carPosition, this.roadNormal, this.track.road);
    this.post.render(dt);
  }

  private static loadPrefs(query: URLSearchParams): Prefs {
    // Tilt and thumbs are less exact than keys, so touch devices start with help.
    const touch = window.matchMedia('(pointer: coarse)').matches;
    const prefs: Prefs = { quality: detectQuality(), livery: 'nordicSlate', sponsors: { main: 0, second: 6 }, steer: 'tilt', sensitivity: 1,
      steeringHelp: touch ? 'low' : 'off', brakeHelp: touch ? 'high' : 'off', assists: true, counter: true, driver: '', sound: true, volume: AUDIO_GAIN.master, race: { laps: 5, qualifying: true, weather: 'dry', level: 'relaxed' } };
    try {
      const saved = JSON.parse(localStorage.getItem(PREFS_KEY) ?? '{}') as Partial<Prefs>;
      if (saved.quality && saved.quality in QUALITY_PRESETS) prefs.quality = saved.quality;
      const livery: unknown = saved.livery;
      if (isLiveryId(livery)) prefs.livery = livery;
      const sponsors = saved.sponsors;
      if (sponsors && isSponsor(sponsors.main) && isSponsor(sponsors.second)) prefs.sponsors = { main: sponsors.main, second: sponsors.second };
      // Older saves hold an index into the ten earlier schemes; 0 was also the untouched default.
      else if (typeof livery === 'number' && livery > 0) prefs.livery = LIVERY_IDS[livery + 3] ?? prefs.livery;
      if (saved.steer === 'touch') prefs.steer = 'touch';
      if (typeof saved.dynamicReflections === 'boolean') prefs.dynamicReflections = saved.dynamicReflections;
      if (typeof saved.driver === 'string') prefs.driver = saved.driver;
      if (saved.sound === false) prefs.sound = false;
      if (typeof saved.volume === 'number') prefs.volume = MathUtils.clamp(saved.volume, 0, 1);
      const race = saved.race;
      if (race && RACE_LAPS.includes(race.laps) && race.level in LEVELS && (race.weather in WEATHER || race.weather === 'changeable')) {
        prefs.race = { laps: race.laps, level: race.level, weather: race.weather, qualifying: race.qualifying };
      }
      if (saved.counter === false) prefs.counter = false;
      if (isAidLevel(saved.steeringHelp)) prefs.steeringHelp = saved.steeringHelp;
      if (isAidLevel(saved.brakeHelp)) prefs.brakeHelp = saved.brakeHelp;
      if (saved.assists === false) prefs.assists = false;
      if (typeof saved.sensitivity === 'number') prefs.sensitivity = MathUtils.clamp(saved.sensitivity, 0.4, 2.2);
    } catch {
      // Unreadable preferences: defaults are fine.
    }
    const q = query.get('quality');
    if (isQualityName(q)) prefs.quality = q;
    const l = query.get('livery');
    prefs.livery = isLiveryId(l) ? l : LIVERY_IDS[Number(l) - 1] ?? prefs.livery;
    return prefs;
  }

  private savePrefs(): void {
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(this.prefs));
    } catch {
      // Storage unavailable: settings last for this session only.
    }
  }
}

const app = document.getElementById('app')!;
try {
  await new Game(app).start();
} catch (error) {
  console.error(error);
  const p = document.createElement('p');
  p.style.cssText = 'padding:32px;font-size:18px;max-width:60ch;line-height:1.5';
  p.textContent = `The game could not start: ${error instanceof Error ? error.message : String(error)}. It needs WebGL 2; check that hardware acceleration is on in your browser.`;
  app.replaceChildren(p);
}
