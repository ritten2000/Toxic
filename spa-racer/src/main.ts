import { Color, DirectionalLight, FogExp2, HemisphereLight, MathUtils, Matrix4, Quaternion, Vector3, type PerspectiveCamera } from 'three';
import { Articulation } from './cars/Articulation.ts';
import { CarBuilder, type CarRig } from './cars/CarBuilder.ts';
import { AUDIO_GAIN, AudioEngine } from './audio/AudioEngine.ts';
import { RivalCar } from './audio/RivalCar.ts';
import { unlockAudio } from './audio/Unlock.ts';
import { SoundButton } from './ui/SoundButton.ts';
import type { Sentence } from './audio/RadioTake.ts';
import { OpponentCars } from './race/OpponentCars.ts';
import { PitBox, type TyreChoice } from './race/PitBox.ts';
import { Field, LEVELS, type Opponent } from './race/Opponents.ts';
import { PitPilot } from './race/PitPilot.ts';
import { cleanName } from './race/Ghost.ts';
import { DragStrip } from './track/DragStrip.ts';
import { nextFriend, paceReader, readFriends, type Friend } from './career/Friends.ts';
import { Account, type BoardLine, type OnlineLaps, type Snapshot } from './online/Account.ts';
import { openChoiceSheet, openPlayerSheet, type PlayerPage } from './ui/PlayerSheet.ts';
import { LapLog, type LoggedLap } from './race/LapLog.ts';
import { Replay } from './race/Replay.ts';
import { Career, KINDS, SERIES, STARS, type CarClass, describeEvent, describeGoal, describeTable, friendEvent, money } from './career/Career.ts';
import type { MissionKind, MissionView } from './career/Missions.ts';
import { Engineer, type Line, type Verdict } from './race/Engineer.ts';
import { DistanceLog, formatDistance } from './race/DistanceLog.ts';
import { ENDURANCE_MINUTES, FORMATS, KNOCKOUT_CARS, KNOCKOUT_STEPS, OPPONENTS, RACE_DEFAULTS, RACE_LAPS, RaceWeekend, clock, recordKind, type Entry, type Phase, type RaceSettings } from './race/RaceWeekend.ts';
import { Records } from './race/Records.ts';
import { RaceBoard } from './ui/RaceBoard.ts';
import { teamWear } from './garage/Portrait.ts';
import type { BoardText } from './garage/Whiteboard.ts';
import { Workshop } from './garage/Workshop.ts';
import type { ToolId } from './garage/Parts.ts';
import { nextEvent, openCareerSheet } from './ui/CareerSheet.ts';
import { openBestLaps, openDriveSheet } from './ui/LapSheets.ts';
import { FilmBar, type FilmView } from './ui/FilmBar.ts';
import { describeRecord, openGridSheet, openPauseSheet, openResultsSheet } from './ui/RaceSheets.ts';
import type { Sheet } from './ui/Sheet.ts';
import { openInstallSheet } from './ui/InstallSheet.ts';
import { Phone } from './core/Phone.ts';
import { boot } from './core/Boot.ts';
import { Updates } from './core/Updates.ts';
import { openMapSheet } from './ui/MapSheet.ts';
import { bestCompound, COMPOUNDS, lineWetness, roadGrip, type CompoundId } from './physics/Tyres.ts';
import { GhostCar } from './race/GhostCar.ts';
import { GhostRace, ghostName, type LapResult } from './race/GhostRace.ts';
import { openShareSheet } from './ui/ShareSheet.ts';
import type { Ghost } from './race/Ghost.ts';
import { LIVERIES, LIVERY_IDS, isLiveryId, type LiveryId } from './cars/Liveries.ts';
import { isAidLevel, readBrakeLevel, type AidLevel, type BrakeLevel } from './controls/DriverAids.ts';
import { InputManager, type SteerMode } from './controls/InputManager.ts';
import { AssetManager } from './core/AssetManager.ts';
import { Engine, FIXED_DT } from './core/Engine.ts';
import { detectQuality, isQualityName, QUALITY_PRESETS, type QualityName } from './core/QualityPresets.ts';
import { LapTiming, formatTime } from './physics/LapTiming.ts';
import { Surface, TrackSurface } from './physics/TrackSurface.ts';
import { FULL_TUNE, VehiclePhysics, type CarTune, type DriverInput } from './physics/VehiclePhysics.ts';
import { CarReflectionProbe } from './shaders/CarReflectionProbe.ts';
import { PlanarReflection } from './shaders/AsphaltPBR.ts';
import { CloudMessage } from './shaders/CloudMessage.ts';
import { VolumetricSky } from './shaders/VolumetricSky.ts';
import { EnvironmentInstancer } from './track/EnvironmentInstancer.ts';
import { buildCornerGuide, type CornerTip } from './track/CornerGuide.ts';
import { PitTeam } from './track/PitTeam.ts';
import { SpaSpline, pitBox } from './track/SpaSpline.ts';
import { TrackBuilder } from './track/TrackBuilder.ts';
import { DebugDrawer } from './ui/DebugDrawer.ts';
import { HUD, type MapMode } from './ui/HUD.ts';
import { isRaceNumber, isSponsor, openGarage, type GarageMode, type GarageStep, type Loadout, type Sponsors } from './ui/Garage.ts';
import './ui/style.css';
import { ParticleSystem } from './vfx/ParticleSystem.ts';
import { CAR_FOOTPRINT } from './cars/CarShadow.ts';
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
const RADIO_KEY = 'spa-racer.radio.v1';
/** Tasks that are spoken as well as written. */
const TASK_VOICE: Readonly<Partial<Record<MissionKind, Sentence>>> = { tow: 'taskTow', warm: 'taskWarm', patience: 'taskPatience' };
interface Prefs {
  quality: QualityName;
  livery: LiveryId;
  /** Race number, 1 to 99. */
  number: number;
  /** The player code has been offered at the start of the career. */
  offeredCode: boolean;
  sponsors: Sponsors;
  steer: SteerMode;
  sensitivity: number;
  steeringHelp: AidLevel;
  brakeHelp: BrakeLevel;
  assists: boolean;
  /** Unset until the player chooses; the quality preset decides until then. */
  dynamicReflections?: boolean;
  counter: boolean;
  /** Blur at the edges of the picture at speed. */
  speedBlur: boolean;
  /** The race engineer speaks up. */
  engineer: boolean;
  map: MapMode;
  /** Name on the car, in the lap book and in shared ghosts; empty unless typed by the player. */
  driver: string;
  vibration: boolean;
  sound: boolean;
  volume: number;
  /** The tune in the garage and the menus. */
  music: boolean;
  race: RaceSettings;
}

/** Where the camera stands in the garage for each step: turned from the side, metres above the road, and closeness. */
const GARAGE_VIEWS: Readonly<Record<GarageStep, { readonly turn: number; readonly height: number; readonly zoom: number }>> = {
  driver: { turn: -0.78, height: 1.25, zoom: 1.12 },
  sponsors: { turn: 0, height: 0.95, zoom: 1 },
  setup: { turn: 0.72, height: 1.2, zoom: 0.98 },
  session: { turn: -1.1, height: 0.8, zoom: 0.9 },
};
/** The kinds of weather with a list for everyone. A drying line is never twice the same. */
const ONLINE_WEATHER: Partial<Record<WeatherId, keyof OnlineLaps>> = { dry: 'dry', drizzle: 'rain', heavy: 'storm' };
/** Name of the opponent who drives the player's own best lap. */
const OWN_LAP = 'My best lap';
/** Seconds of explanation at the pedals. */
const PEDAL_LESSON = 8;
/** What the clouds say in turn: on the start straight, on the Kemmel straight, and on the way to Blanchimont. */
const CHEERS = [
  { s: 20, texts: ['GO GO GO', 'COME ON', 'FULL GAS'], last: 'LAST LAP', gone: [5000, 6250] },
  { s: 1350, texts: ['ALLEZ', 'FLY', 'SUPER'] },
  { s: 5800, texts: ['PUSH', 'YOU CAN'] },
] as const;
/** Nose to tail, metres: the distances shown are between the cars, not between their middles. */
const CAR_LENGTH = 5.3;
/** Cameras of the film, each for this many seconds. */
const SHOT = 9;
/** The film camera beside the road: metres ahead of the car at first, how fast the car gains on it, and its height. */
const DOLLY = { ahead: 40, gain: 7.5, height: 3.4 } as const;
const DIRECTOR = ['trackside', 'heli', 'chase', 'trackside', 'front', 'heli', 'trackside', 'tcam'] as const;

const GRID_S = -14;
const GRID_LAT = 2.5;
/** The camera round over the grid: seconds to begin with, for every car, and for your own car at the end. */
const TOUR = { base: 1.6, car: 0.5, own: 3.6, fov: 50 } as const;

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
  private guide: readonly CornerTip[] = buildCornerGuide(this.spline, this.input.autopilot.profile);
  private readonly tailLights = new TailLights(LIVERY_IDS.length + 1);
  private readonly contact = new ContactShadow(LIVERY_IDS.length + 1, CAR_FOOTPRINT);
  private readonly skids = new SkidMarks();
  /** Two strips on every car and the fifteen lamps of the start lights that can be on. */
  private readonly glow = new Glow((LIVERY_IDS.length + 1) * 2 + 15);
  private readonly assets: AssetManager;
  private readonly sky: VolumetricSky;
  private readonly cloudMessage: CloudMessage;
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
  private readonly distances = new DistanceLog();
  private readonly board: RaceBoard;
  private readonly pit = new PitBox();
  private readonly crew: PitPilot;
  private readonly pitTeam: PitTeam;
  private readonly boxMatrix = new Matrix4();
  /** Progress of the stop at the last frame, for the sound of the guns. */
  private stopBefore = 0;
  private stopAway = false;
  private oldTyres: CompoundId = 'medium';
  /** 0 behind the car, 1 beside it to watch the crew. */
  private pitView = 0;
  private served = false;
  /** Red lights in the previous step, for the tones. */
  private litBefore = 0;
  private readonly laps = new LapLog();
  /** Laps of the drive that is going on. */
  private readonly drive: LoggedLap[] = [];
  private mode: GarageMode | 'career' = 'free';
  private readonly career = new Career();
  private friends: readonly Friend[] = [];
  /** The list as it came in for the title screen. */
  private listed: readonly BoardLine[] | null = null;
  private paceOf: ReturnType<typeof paceReader> | null = null;
  private readonly account = new Account(() => this.snapshot(), (other) => this.adopt(other));
  private readonly missionView: { -readonly [K in keyof MissionView]: MissionView[K] } = { time: 0, position: 0, slipstream: 0, front: 0, drsOpen: false, ahead: null, gap: 0 };
  /** Laps of friends that were already told about. */
  private readonly told = new WeakMap<Entry, number>();
  private readonly replay: Replay;
  /** The film on show; null while driving. */
  private film: { readonly bar: FilmBar; time: number; rate: number; playing: boolean; cut: boolean; view: FilmView } | null = null;
  /** Seconds that the camera takes to show the grid before this start, and the place it looks at. */
  private tourLength = 0;
  private dragStrip: DragStrip | null = null;
  private readonly tourFocus = new Vector3();
  private readonly tourFrame = SpaSpline.createFrame();
  private view: CameraId | 'heli' | 'front' = 'chase';
  private readonly audio = new AudioEngine();
  private readonly rivalCar = new RivalCar();
  private readonly speaker: SoundButton;
  private opponents: OpponentCars | null = null;
  /** Lap finished in this step; handled after the timing is done with it. */
  private readonly finished = { time: 0, valid: false, sectors: [0, 0, 0] as [number, number, number] };
  private pauseSheet: Sheet | null = null;
  private resultsSheet: Sheet | null = null;
  private resultsDelay = 0;
  private interrupted: HTMLElement | null = null;
  /** The autopilot took over at the flag and must hand the car back later. */
  private cooldown = false;
  private slowTimer = 0;
  /** Seconds the pedals still show how they work, when the drive begins without start lights. */
  private lesson = 0;
  private resultNote = '';
  /** Opinion of the team boss on the last result. */
  private verdict: Verdict | null = null;
  private verdictHeard = false;
  /** What the boss has not seen yet: a race of the career, and a new car. */
  private readonly news = { raced: false, opened: false };
  private welcome: ReturnType<typeof setTimeout> | undefined;
  private dangerCount = 0;
  private solvedWear = 1;
  private readonly engineer = new Engineer();
  /** Best lap of this drive, seconds; hardest hit, nearest cars and unused DRS for the engineer. */
  private readonly seen = { best: 0, hit: 0, behind: NaN, chaser: '', ahead: NaN, target: '', drsIdle: 0 };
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
  private handoverCount = 0;
  private pressBefore = 0;
  /** Drop of the camera behind the car in a dip, metres, and its speed. */
  private sink = 0;
  private sinkRate = 0;
  private readonly calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0.25 : 1;
  /** Extra height of the chase camera where the road ahead climbs or drops out of sight. */
  private climb = 0;
  private readonly aheadFrame = SpaSpline.createFrame();
  /** The car is on show: nothing moves and the camera stands beside it, turned by this angle. */
  private garage = false;
  private garageTurn = 0;
  /** The hall with the turning table; built when it is first entered. */
  private workshop: Workshop | null = null;
  private pictures: Readonly<Record<ToolId, string>> | null = null;
  private garageStep: GarageStep = 'driver';
  /** Eased towards the view of the step. */
  private readonly garageView = { turn: 0, height: 1, zoom: 1 };
  private orbitAngle = 0.7;
  /** The film cameras follow these calm versions of the car's heading and of the edge of the road. */
  private calmYaw = 0;
  private dollyLat = 0;
  private dollyS = 0;
  private dollySide = 1;
  private dollyStart = 0;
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

  private readonly phone = new Phone();
  private readonly updates = new Updates();
  private gearBefore = 1;

  constructor(app: HTMLElement) {
    this.app = app;
    const query = new URLSearchParams(location.search);
    this.prefs = Game.loadPrefs(query);
    try {
      this.engineer.recall(JSON.parse(localStorage.getItem(RADIO_KEY) ?? 'null'));
    } catch {
      // Nothing to remember.
    }
    this.phone.vibration = this.prefs.vibration;
    const preset = QUALITY_PRESETS[this.prefs.quality];

    this.engine = new Engine(app, preset, {
      fixedUpdate: (dt) => this.fixedUpdate(dt),
      frameUpdate: (dt, alpha) => this.frameUpdate(dt, alpha),
      render: (dt) => this.render(dt),
      resize: (w, h, dpr) => {
        this.post.resize(w, h, dpr);
        this.reflection.setSize(w * dpr, h * dpr);
      },
      running: (on) => {
        this.audio.setRunning(on);
        void this.phone.awake(on && !this.attract);
      },
      contextLost: () => this.showInterrupted(),
      contextRestored: () => this.rebuildGraphics(),
    });
    this.crew = new PitPilot(this.spline, this.input.autopilot);
    this.pitTeam = new PitTeam(this.spline);
    this.replay = new Replay(this.spline);
    const { renderer, scene, camera } = this.engine;
    this.assets = new AssetManager(renderer);
    this.sky = new VolumetricSky(renderer, preset.cloudOctaves);
    this.track = new TrackBuilder(this.spline, this.surface, this.assets.textures, this.guide);
    this.scenery = new EnvironmentInstancer(this.spline, this.surface, this.assets.textures);
    this.reflection = new PlanarReflection(this.track.asphaltUniforms);
    this.probe = new CarReflectionProbe(renderer);
    this.post = new PostProcessing(renderer, scene, camera);
    scene.fog = this.fog;
    this.cloudMessage = new CloudMessage(CHEERS.map((c) => ({ ...c, heading: this.spline.sample(c.s, SpaSpline.createFrame()).heading })), this.sky.uniforms);
    scene.add(this.sky.mesh, this.cloudMessage.group, this.track.group, this.scenery.group, this.particles.group, this.tailLights.mesh, this.glow.mesh, this.contact.mesh, this.skids.mesh, this.hemi, this.sun, this.sun.target);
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
      this.finished.sectors = [...this.timing.sectors];
    };
    this.weekend = new RaceWeekend(this.spline, {
      message: (text, tone, seconds) => this.hud.announce(text, seconds, tone),
      place: (s, lat, speed) => this.place(s, lat, speed),
      phase: (phase) => this.enterPhase(phase),
      standings: () => this.showGrid(),
    });
    this.board = new RaceBoard(this.hud.root);
    this.board.onGrid = () => {
      if (this.weekend.touring) this.weekend.tour(0);
      else this.showGrid();
    };
    this.audio.setMuted(!this.prefs.sound);
    this.audio.setVolume(this.prefs.volume);
    this.audio.setMusic(this.prefs.music);
    this.audio.garage(true);
    this.hud.onShare = () => this.share(this.lapToShare);
    this.hud.onReflections = () => this.setDynamicReflections(!this.dynamicReflections);
    app.classList.add('attract');
    // Tilt needs a user gesture for permission, so a session always begins on the slider.
    this.input.steerMode = 'touch';
    this.input.gyro.sensitivity = this.prefs.sensitivity;
    this.hud.setMap(this.prefs.map);
    this.input.aids.steering = this.prefs.steeringHelp;
    this.input.aids.braking = this.prefs.brakeHelp;
    this.car.assists = this.prefs.assists;
    if (window.matchMedia('(pointer: coarse)').matches || query.has('touch')) document.body.classList.add('is-touch');

    this.drawer = new DebugDrawer(app, {
      quality: this.prefs.quality, cameras: CAMERAS, steer: 'touch', sensitivity: this.prefs.sensitivity,
      steeringHelp: this.prefs.steeringHelp, brakeHelp: this.prefs.brakeHelp, assists: this.prefs.assists,
      dynamicReflections: this.dynamicReflections, counter: this.prefs.counter, speedBlur: this.prefs.speedBlur, engineer: this.prefs.engineer, map: this.prefs.map, vibration: this.phone.canVibrate ? this.prefs.vibration : null, sound: this.prefs.sound, volume: this.prefs.volume,
    }, {
      weather: (id, instant) => {
        if (this.weekend.active && !this.weekend.free) {
          this.drawer.setWeather(this.weather.auto ? 'auto' : this.weather.state);
          this.hud.announce('The weather is fixed for this race weekend', 4, 'info');
          return;
        }
        this.weather.auto = id === 'auto';
        if (id === 'auto') return;
        if (instant) this.weather.snap(id);
        else this.weather.set(id);
      },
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
      engineer: (on) => {
        this.prefs.engineer = on;
        if (!on) this.hud.radioSays(null);
        this.savePrefs();
      },
      speedBlur: (on) => {
        this.prefs.speedBlur = on;
        this.savePrefs();
      },
      counter: (on) => {
        this.prefs.counter = on;
        this.hud.root.classList.toggle('no-perf', !on);
        this.savePrefs();
      },
      map: (mode) => {
        this.prefs.map = mode;
        this.hud.setMap(mode);
        this.savePrefs();
      },
      vibration: (on) => {
        this.prefs.vibration = this.phone.vibration = on;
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
        this.prepare();
      },
      bestLaps: () => {
        this.drawer.toggle();
        this.showBestLaps();
      },
      sound: (on) => this.setSound(on, this.prefs.volume),
      volume: (v) => this.setSound(this.prefs.sound, v),
      dynamicResolution: (on) => {
        this.engine.dynamicResolution = on;
        this.engine.setPreset(QUALITY_PRESETS[this.prefs.quality]);
      },
    });

    this.input.onAction((action) => {
      if (this.attract || this.garage || this.film) return;
      if (action === 'camera') this.setCamera(CAMERAS[(CAMERAS.findIndex((c) => c.id === this.cameraId) + 1) % CAMERAS.length]!.id);
      else if (action === 'reset') this.resetToTrack();
      else if (action === 'panel') this.drawer.toggle();
      else if (action === 'map') this.openMap();
      else if (action === 'pit') this.callPit();
      else if (action === 'finish') this.openDrive();
      else if (!this.engine.paused) this.openPause();
    });
    // While the loop stands still, a changed setting is only visible after an extra frame.
    for (const type of ['input', 'change', 'click', 'keydown'] as const) window.addEventListener(type, () => this.engine.invalidate());
    // Browsers suspend sound after a phone call or without a gesture; the next touch brings it back.
    this.speaker = new SoundButton(app, this.audio, this.prefs.sound, (on) => this.setSound(on, this.prefs.volume));
    unlockAudio(this.audio, () => !this.engine.paused);

    const weather = query.get('weather');
    if (weather && weather in WEATHER) this.weather.snap(weather as WeatherId);
    this.applyQuality();
  }

  async start(): Promise<void> {
    const [glb, sceneryGlb] = await Promise.all([this.assets.loadModel('f1_car_base.glb'), this.assets.loadModel('spa_track.glb')]);
    this.rig = CarBuilder.build(glb, this.assets.textures.brushedNormal);
    this.rig.livery.setSponsors(this.prefs.sponsors.main, this.prefs.sponsors.second);
    this.rig.livery.setDriver(this.prefs.number, this.prefs.driver);
    this.rig.livery.apply(LIVERIES[this.prefs.livery]);
    this.claimGarage();
    this.board.driver = this.prefs.driver;
    this.cloudMessage.setName(this.prefs.driver);
    this.ghostCar = new GhostCar(this.spline, this.rig.root);
    this.articulation = new Articulation(this.rig);
    this.opponents = new OpponentCars(this.spline, this.rig.root);
    this.opponents.detail = QUALITY_PRESETS[this.prefs.quality].rivalDetail;
    this.dragStrip = new DragStrip(this.spline);
    this.engine.scene.add(this.dragStrip.group, this.rig.root, this.ghostCar.root, this.opponents.group, this.pitTeam.group);
    await this.race.load();
    await this.openLink();
    window.addEventListener('hashchange', () => void this.openLink());
    this.career.onSave = () => this.account.changed();
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) void this.account.push();
    });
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
      this.placeOnGrid();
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
      this.startSession('ghost');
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
    if (!this.solo) return;
    this.hud.announce(result.message, 8, result.good ? 'good' : 'info');
    if (!result.share) return;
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
        this.showDriver();
        this.savePrefs();
        this.engine.hold('sheet', false);
      },
    });
  }

  private updateGhost(): void {
    if (!this.ghostCar) return;
    const pose = this.attract || this.garage || this.film || !this.solo ? null : this.race.position();
    this.ghostCar.root.visible = pose !== null;
    if (pose) {
      this.ghostCar.setLivery(this.race.opponent()!.livery);
      this.ghostCar.place(pose, this.engine.camera.position);
    }
    this.hud.setRival(this.ghostCar.root.position.x, this.ghostCar.root.position.z, pose !== null);
  }

  private showStart(): void {
    // The title screen is the one place where nothing is lost by loading a newer version.
    this.updates.release = () => this.engine.release();
    this.updates.onReady = () => {
      if (document.querySelector('.start') && !document.querySelector('.sheet')) this.updates.load(false);
    };
    if (this.updates.ready) this.updates.load(false);
    const touch = document.body.classList.contains('is-touch');
    const overlay = document.createElement('div');
    overlay.className = 'start';
    overlay.innerHTML = `
      <h1><img src="${import.meta.env.BASE_URL}brand/logo.webp" alt="Spa Brace, by 47GAMES" width="900" height="991"></h1>
      <p>Seven kilometres of the Ardennes, 100 metres of climb, and weather that changes the grip under you.</p>
      <div class="actions"></div>
      ${touch ? '<p class="keys">Hold the phone in landscape. Press a pedal for full power, slide your thumb down for less and up for DRS.</p>'
        : '<p class="keys"><kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> or arrows to drive, <kbd>Space</kbd> DRS, <kbd>C</kbd> camera, <kbd>R</kbd> back to track, <kbd>P</kbd> pause, <kbd>H</kbd> settings</p>'}`;
    const g = this.race.linked;
    const intro = overlay.querySelector('p')!;
    // On a phone there is only room for it when a friend's lap waits.
    intro.classList.toggle('spare', !g && !this.linkFailed);
    if (g) intro.textContent = `${g.name || 'A friend'} drove ${formatTime(g.time)} here (${WEATHER[g.weather].label.toLowerCase()}). Race the ghost: it starts when you cross the line, and every lap is a new attempt.`;
    else if (this.linkFailed) intro.textContent = 'This ghost link is damaged or incomplete. Ask your friend to send it again, or just drive.';
    const actions = overlay.querySelector('.actions')!;
    const button = (label: string, primary: boolean, run: () => void): void => {
      const b = document.createElement('button');
      b.textContent = label;
      if (primary) b.className = 'primary';
      b.addEventListener('click', run);
      actions.appendChild(b);
      if (primary) b.focus();
    };
    // Motion access must be asked for inside a tap; the one that leaves the garage does it.
    let steer: SteerMode = touch && this.input.gyro.status !== 'unsupported' ? this.prefs.steer : 'touch';
    const mode = (label: string, primary: boolean, id: GarageMode): void => button(label, primary, () => {
      overlay.remove();
      this.openLoadout(id, () => void this.setSteer(steer));
    });
    if (g) mode('Race the ghost', true, 'ghost');
    const career = (): void => {
      overlay.remove();
      this.career.choose(nextEvent(this.career));
      this.openCareer(() => void this.setSteer(steer));
    };
    button('Career', !g, () => {
      if (this.account.code || this.prefs.offeredCode) {
        career();
        return;
      }
      // Offered once; after that the title screen and the career keep the way open.
      this.prefs.offeredCode = true;
      this.savePrefs();
      this.openPlayer('new', career);
    });
    mode('Race', false, 'race');
    mode('Free drive', false, 'free');
    button('Barikart', false, () => {
      // The indoor track is a page of its own; a phone cannot hold both at once.
      this.engine.release();
      setTimeout(() => location.assign(`${import.meta.env.BASE_URL}kart.html`), 400);
    });
    const friends = document.createElement('button');
    friends.textContent = 'Race friends';
    let next: BoardLine | null = null;
    friends.addEventListener('click', () => {
      overlay.remove();
      const all = this.meet(this.listed);
      const friend = all.find((f) => f.name === next?.name) ?? all[0];
      if (friend) this.career.choose(friendEvent([friend]));
      this.openCareer(() => void this.setSteer(steer), 'Friends');
    });
    actions.appendChild(friends);
    const showNext = (): void => {
      const { name, laps } = this.snapshot();
      next = nextFriend(this.listed ?? [], name, laps.dry, this.career.state.beaten);
      if (next) friends.textContent = `Race ${next.name}, ${formatTime(next.time)}`;
    };
    showNext();
    void this.account.board('dry').then((lines) => {
      this.listed = lines;
      if (overlay.isConnected) showNext();
    }).catch(() => undefined);
    button('Best laps', false, () => this.showBestLaps());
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
    if (touch) {
      const offer = document.createElement('button');
      offer.className = 'install';
      offer.textContent = 'Play it as an app';
      offer.addEventListener('click', () => {
        if (this.phone.installBy === 'hand') openInstallSheet(this.app);
        else this.phone.install();
        offer.hidden = !this.phone.installBy;
      });
      // Chrome makes its offer a while after loading.
      this.phone.onOffer = () => (offer.hidden = !this.phone.installBy);
      this.phone.onOffer();
      actions.appendChild(offer);
    }
    this.app.appendChild(overlay);
    this.showPlayer(overlay);
  }

  /** Drives the car into the workshop, and shows that instead of the track. */
  private enterWorkshop({ size, style }: Pick<CarClass, 'size' | 'style'>): Workshop {
    const { renderer } = this.engine;
    const shop = (this.workshop ??= new Workshop(renderer));
    this.articulation!.update(0, this.car, 1, false);
    this.rig!.figure.board(false);
    this.probe.setEnabled(false);
    shop.dress(teamWear(LIVERIES[this.prefs.livery]));
    shop.enter(this.rig!.root, this.rig!.rainLight);
    this.rig!.style.set(style);
    this.rig!.root.scale.setScalar(size);
    this.post.show(shop.scene, shop.camera);
    this.post.updateVisor(1, 0, 0, 0);
    return shop;
  }

  /** Chipped paint, bent wings and torn tyres, each 0..1. */
  private showWear(body: number, tyres: number): void {
    const rig = this.rig!;
    rig.livery.wear(body);
    rig.wings.set(body);
    // The first laps already leave their marks.
    rig.tyreUsed.value = Math.pow(tyres, 0.6);
  }

  private leaveWorkshop(): void {
    if (!this.workshop?.open) return;
    this.workshop.leave();
    this.rig!.figure.board(true);
    this.probe.setEnabled(true);
    this.post.show(this.engine.scene, this.engine.camera);
    this.chaseReady = false;
  }

  /** The events, the workshop and the backup of the career. */
  private openCareer(steering: () => void = () => undefined, tab?: 'Player' | 'Friends' | 'Garage'): void {
    this.toTitle();
    this.mode = 'career';
    const { career } = this;
    const shop = this.enterWorkshop(career.look);
    this.pictures ??= shop.pictures(this.engine.renderer);
    let first = true;
    this.greet();
    openCareerSheet(this.app, {
      career,
      pictures: this.pictures,
      wear: teamWear(LIVERIES[this.prefs.livery]),
      view: (tool, room, talk) => {
        shop.talk(talk ?? null);
        shop.write(this.planOf(talk !== undefined));
        const own = !career.event.friends;
        this.showWear(own ? 1 - career.bodywork : 0, own ? career.tyres : 0);
        this.rig!.style.set(career.look.style);
        this.rig!.root.scale.setScalar(career.look.size);
        shop.look(tool);
        shop.fit(room, first);
        first = false;
      },
      turn: (x) => shop.swipe(x),
      fitted: (body = 1) => {
        shop.celebrate();
        this.audio.wheelGuns();
        const voice = this.engineer.mended(body);
        if (voice) this.sayNear(voice);
      },
      start: () => {
        this.toGarage('career');
        this.claimGarage();
        this.begin();
        steering();
        this.startSession('career');
      },
      say: (task) => {
        clearTimeout(this.welcome);
        const voice = TASK_VOICE[task];
        if (voice) this.sayNear(voice);
      },
      music: { on: () => this.prefs.music, set: (on) => this.setMusic(on) },
      setup: () => this.openLoadout('free', steering, () => this.openCareer(steering, 'Garage')),
      close: () => this.showMenu(),
      code: this.account.code,
      player: (page) => this.openPlayer(page, () => this.openCareer(steering, 'Player')),
      friends: { known: this.friends, fresh: this.readFriends() },
      invite: () => this.invite(),
    }, tab ?? (career.event.friends ? 'Friends' : undefined));
  }

  /** What stands on the whiteboard: the stars of the event, and once it is briefed the extra task. */
  private planOf(briefed: boolean): BoardText {
    const { career } = this;
    const { event, mission } = career;
    const [friend] = event.friends ?? [];
    const lines = event.friends
      ? [{ text: event.kind === 'duel' ? `Beat ${friend!.name}: ${formatTime(friend!.time)}` : `Beat all ${event.friends.length} friends`, done: friend !== undefined && event.kind === 'duel' && career.hasBeaten(friend) }]
      : STARS.map((star) => ({ text: describeGoal(event, star), done: career.starsFor(event) >= star }));
    if (briefed && mission) return { title: 'Extra task', lines: [{ text: mission.text, done: false }, ...lines.filter((l) => !l.done).slice(0, 1)] };
    return { title: event.friends && event.kind !== 'duel' ? 'Friends' : KINDS[event.kind], lines };
  }

  /** Somebody next to the car says something. */
  private sayNear(voice: Sentence): void {
    if (this.prefs.engineer && this.prefs.sound) this.audio.say(voice, 'near');
  }

  /** The boss is in the garage too, and sometimes has something to say; the recordings may still be on their way. */
  private greet(tries = 16): void {
    clearTimeout(this.welcome);
    this.welcome = setTimeout(() => {
      if (!this.workshop?.open || !this.prefs.engineer || !this.prefs.sound) return;
      if (!this.audio.canSpeak) {
        if (tries > 0) this.greet(tries - 1);
        return;
      }
      const { career, news } = this;
      const voice = this.engineer.visit({ ...news, body: career.bodywork, cup: career.event.rounds !== undefined, rain: career.settings().weather !== 'dry', cars: SERIES.filter((s) => career.isOpen(s)).length, morning: new Date().getHours() < 11 });
      news.raced = news.opened = false;
      if (voice) this.sayNear(voice);
      this.rememberRadio();
    }, 900);
  }

  /** The drivers on the list for everyone, and the player's own best lap. Without a connection the last ones known. */
  private async readFriends(): Promise<readonly Friend[]> {
    const lines = await this.account.board('dry').catch(() => null);
    return this.meet(lines);
  }

  private meet(lines: readonly BoardLine[] | null): readonly Friend[] {
    const { name, laps } = this.snapshot();
    if (!lines && this.friends.length > 0) return this.friends;
    this.paceOf ??= paceReader(this.spline);
    this.friends = readFriends([...(lines ?? []).filter((l) => l.name !== name), ...(laps.dry ? [{ name: OWN_LAP, time: laps.dry }] : [])], name, this.paceOf);
    return this.friends;
  }

  /** Returns what to tell the player; nothing after the phone's own sharing. */
  private async invite(): Promise<string> {
    const url = location.origin + location.pathname;
    try {
      if (typeof navigator.share === 'function') {
        await navigator.share({ title: 'Spa Brace', text: 'Race against me in Spa Brace', url });
        return '';
      }
      await navigator.clipboard.writeText(url);
      return 'The address of the game is copied. Paste it in a message.';
    } catch (error) {
      return error instanceof DOMException && error.name === 'AbortError' ? '' : `Send this address: ${url}`;
    }
  }

  /** Back to a car at rest on the grid, whatever was going on. */
  private toGarage(mode: GarageMode | 'career'): void {
    this.leaveWorkshop();
    this.closeResults();
    if (this.weekend.active) this.leaveRace();
    this.mode = mode;
    this.setCar(FULL_TUNE);
    this.input.autopilotOn = this.cooldown = false;
    this.drawer.setAutopilot(false);
    this.placeOnGrid();
    Object.assign(this.car.prevPose, this.car.pose);
  }

  /** Changes what is driven: its strength and size, and the advice for the corners that goes with it. */
  private setCar(tune: Readonly<CarTune>, { size, style }: Pick<CarClass, 'size' | 'style'> = { size: 1, style: 'master' }): void {
    Object.assign(this.car.tune, tune);
    this.rig?.style.set(style);
    this.rig?.root.scale.setScalar(size);
    this.opponents?.dress(style);
    this.solvedGrip = this.solvedWear = 0;
    this.input.autopilot.solve(tune.grip, tune.downforce);
    this.guide = buildCornerGuide(this.spline, this.input.autopilot.profile, tune);
  }

  /** What stands before a drive of this kind: the career, or the steps in the garage. */
  private prepare(): void {
    if (this.mode === 'career') this.openCareer();
    else this.openLoadout(this.mode);
  }

  private get setupLabel(): string {
    return this.mode === 'career' ? 'Career' : 'Car and setup';
  }

  /** The race to drive: an event of the career, or the player's own choice. */
  private get raceSettings(): RaceSettings {
    return this.mode === 'career' ? this.career.settings() : this.prefs.race;
  }

  /** The steps before a drive, with the car on the grid. Ends the race or drive that was going on. */
  private openLoadout(mode: GarageMode, steering: () => void = () => undefined, back: (() => void) | null = null): void {
    this.toGarage(mode);
    const ghost = this.race.linked;
    if (mode === 'ghost' && ghost) this.matchWeather(ghost);
    else this.showWeather();
    this.garage = true;
    this.garageStep = 'driver';
    this.garageTurn = 0;
    Object.assign(this.garageView, GARAGE_VIEWS.driver);
    this.particles.group.visible = false;
    this.hud.root.hidden = true;
    this.app.classList.add('attract');
    this.audio.garage(true);
    this.audio.setRunning(true);
    const leave = (run: () => void) => (): void => {
      this.garage = false;
      this.leaveWorkshop();
      this.particles.group.visible = true;
      this.chaseReady = false;
      run();
    };
    const { prefs } = this;
    openGarage(this.app, {
      mode, records: this.records, distances: this.distances, decals: this.rig!.livery.decals,
      loadout: {
        driver: prefs.driver, number: prefs.number, livery: prefs.livery, sponsors: prefs.sponsors, steeringHelp: prefs.steeringHelp,
        brakeHelp: prefs.brakeHelp, assists: prefs.assists, tyres: this.pit.choice, race: prefs.race, map: prefs.map,
      },
      change: (l) => this.applyLoadout(l),
      step: (step) => {
        this.garageStep = step;
        this.garageTurn = 0;
        // Name, colours and logos in the workshop; the rest outside, where the weather can be seen.
        if (step === 'driver' || step === 'sponsors') {
          const indoors = this.workshop?.open ?? false;
          const shop = this.enterWorkshop({ size: 1, style: 'master' });
          shop.write({ title: 'To do', lines: [{ text: 'New tyres', done: true }, { text: 'Fill her up', done: true }, { text: 'Win', done: false }] });
          shop.look(null);
          shop.fit(window.innerWidth > window.innerHeight ? [0.1, 0.9, 0.04, 0.68] : [0, 1, 0.1, 0.6], !indoors);
        } else {
          this.leaveWorkshop();
          this.engine.camera.updateProjectionMatrix();
        }
      },
      turn: (x) => {
        if (this.workshop?.open) this.workshop.swipe(x);
        else this.garageTurn = MathUtils.clamp(this.garageTurn - x * 3, -1.6, 1.6);
      },
      done: leave(() => {
        this.begin();
        steering();
        this.startSession(mode);
      }),
      back: leave(back ?? (() => this.showMenu())),
    });
  }

  private applyLoadout(l: Loadout): void {
    const { prefs } = this;
    const livery = this.rig?.livery;
    if (l.livery !== prefs.livery) {
      livery?.apply(LIVERIES[l.livery]);
      this.workshop?.dress(teamWear(LIVERIES[l.livery]));
    }
    if (l.sponsors !== prefs.sponsors) livery?.setSponsors(l.sponsors.main, l.sponsors.second);
    const renamed = l.driver !== prefs.driver || l.number !== prefs.number;
    const weather = l.race.weather !== prefs.race.weather;
    prefs.livery = l.livery;
    prefs.sponsors = l.sponsors;
    prefs.driver = l.driver;
    prefs.number = l.number;
    prefs.race = l.race;
    if (l.map !== prefs.map) {
      prefs.map = l.map;
      this.hud.setMap(l.map);
      this.drawer.setMap(l.map);
    }
    prefs.steeringHelp = this.input.aids.steering = l.steeringHelp;
    prefs.brakeHelp = this.input.aids.braking = l.brakeHelp;
    prefs.assists = this.car.assists = l.assists;
    this.drawer.setHelp(l.steeringHelp, l.brakeHelp, l.assists);
    if (renamed) this.showDriver();
    this.claimGarage();
    if (weather) this.showWeather();
    if (l.tyres !== this.pit.choice || weather) this.setTyres(l.tyres);
    this.savePrefs();
  }

  /** The garage in the colours of the car is the player's, with the name over the door. */
  private claimGarage(): void {
    const { livery, number, driver } = this.prefs;
    this.crew.team = LIVERY_IDS.indexOf(livery);
    this.pitTeam.setOwner(livery, number, driver);
  }

  private showDriver(): void {
    this.rig?.livery.setDriver(this.prefs.number, this.prefs.driver);
    this.board.driver = this.prefs.driver;
    this.cloudMessage.setName(this.prefs.driver);
  }

  /** The weather chosen for the drive. Changeable weather starts dry and only moves once the race is on, so qualifying is fair. */
  private showWeather(): void {
    const { weather } = this.raceSettings;
    const first: WeatherId = weather === 'changeable' ? 'dry' : weather;
    this.weather.auto = false;
    this.weather.snap(first);
    this.drawer.setWeather(first);
  }

  /** The title screen, with the car going round by itself behind it. */
  private showMenu(): void {
    this.toTitle();
    this.showStart();
  }

  private toTitle(): void {
    this.leaveWorkshop();
    this.closeResults();
    if (this.weekend.active) this.leaveRace();
    this.mode = 'free';
    this.setCar(FULL_TUNE);
    this.attract = true;
    this.app.classList.add('attract');
    this.hud.root.hidden = true;
    this.audio.garage(true);
    this.audio.setRunning(true);
    void this.phone.awake(false);
    this.placeOnGrid();
    this.input.autopilotOn = true;
    this.cameraId = 'trackside';
  }

  /** What goes online of this player. */
  private snapshot(): Snapshot & { readonly laps: OnlineLaps } {
    const { livery, number } = this.prefs;
    const name = cleanName(this.prefs.driver) || 'Driver';
    const laps: OnlineLaps = {};
    for (const [weather, kind] of Object.entries(ONLINE_WEATHER)) {
      // Others may have driven on this device under their own name.
      const best = this.laps.best(weather as WeatherId).find((l) => l.driver === name);
      if (best) laps[kind] = best.time;
    }
    return { name, save: { career: this.career.state, livery, number }, laps };
  }

  /** The career comes from another device. */
  private adopt({ name, save }: Snapshot): void {
    const { career, livery, number } = save as Partial<Record<'career' | 'livery' | 'number', unknown>>;
    const state = Career.check(career);
    if (state) this.career.adopt(state);
    this.prefs.driver = name;
    if (isRaceNumber(number)) this.prefs.number = number;
    if (isLiveryId(livery) && livery !== this.prefs.livery) {
      this.prefs.livery = livery;
      this.rig?.livery.apply(LIVERIES[livery]);
      this.claimGarage();
    }
    this.showDriver();
    this.savePrefs();
  }

  private describeSave(save: object): string {
    const state = Career.check((save as { career?: unknown }).career);
    return state ? Career.describe(state) : 'nothing yet';
  }

  private openPlayer(page: PlayerPage, closed: () => void): void {
    openPlayerSheet(this.app, page, {
      account: this.account, name: this.prefs.driver, here: this.career.begun ? Career.describe(this.career.state) : '',
      describe: (save) => this.describeSave(save),
      named: (name) => {
        this.prefs.driver = name;
        this.showDriver();
        this.savePrefs();
      },
      closed,
    });
  }

  /** The player code on the title screen, or the way to get one. */
  private showPlayer(overlay: HTMLElement): void {
    const row = document.createElement('div');
    row.className = 'player-line';
    const { account } = this;
    const draw = (): void => {
      row.replaceChildren();
      const button = (label: string, page: PlayerPage): void => {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = label;
        b.addEventListener('click', () => this.openPlayer(page, () => undefined));
        row.appendChild(b);
      };
      if (account.code) {
        row.append('Your player code');
        button(account.code, 'mine');
        if (!account.noted) row.append('Save it!');
        else if (account.state === 'offline') row.append('No connection: goes online later');
      } else {
        button('New player', 'new');
        button('I have a code', 'enter');
      }
      if (account.conflict && overlay.isConnected && !document.querySelector('.sheet')) {
        openChoiceSheet(this.app, Career.describe(this.career.state), this.describeSave(account.conflict.save), (mine) => account.choose(mine));
      }
    };
    account.onChange = () => {
      if (overlay.isConnected) draw();
    };
    draw();
    overlay.querySelector('.actions')!.after(row);
    void account.pull(() => overlay.isConnected);
  }

  private showBestLaps(): void {
    if (!this.pauseSheet && document.querySelector('.sheet')) return;
    this.engine.hold('sheet', true);
    openBestLaps(this.app, this.laps, this.distances, this.weather.state, this.spline.length, {
      read: (weather) => {
        const kind = ONLINE_WEATHER[weather];
        return kind ? this.account.board(kind) : null;
      },
      me: this.account.code ? this.snapshot().name : '',
    }, () => this.engine.hold('sheet', false));
  }

  /** Driving against the clock: laps here can become a ghost. */
  private get solo(): boolean {
    return !this.weekend.active || (this.weekend.free && !this.weekend.traffic);
  }

  private begin(): void {
    this.attract = false;
    this.app.classList.remove('attract');
    this.input.autopilotOn = false;
    this.hud.root.hidden = false;
    this.setCamera('chase');
    this.audio.garage(false);
    this.audio.setRunning(true);
    void this.phone.awake(true);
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
    this.crew.cancel();
    this.served = false;
    this.car.freshTyres(this.pit.choice !== 'auto' ? this.pit.choice
      : this.weekend.active && !this.weekend.free ? this.pit.pick(this.surface.condition, this.weekend.phase === 'qualifying' ? 1 : this.weekend.laps) : this.freeTyres());
    if (this.cooldown) {
      this.cooldown = this.input.autopilotOn = false;
      this.drawer.setAutopilot(false);
    }
    this.timing.restart(this.car.projection.s);
    this.skids.lift();
    // Smoke of the drive before this one has blown away.
    this.particles.advance(30);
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
    this.speaker.show(on);
    const box = this.pauseSheet?.form.querySelector<HTMLInputElement>('input[name="Sound"]');
    if (box) box.checked = on;
    this.savePrefs();
  }

  private setMusic(on: boolean): void {
    this.prefs.music = on;
    this.audio.setMusic(on);
    this.savePrefs();
  }

  /** Starts driving: a race weekend, a free drive with the same start, or a ghost race from a flying car on the grid. */
  private startSession(mode: GarageMode | 'career'): void {
    if (document.body.classList.contains('is-touch')) void this.phone.fill();
    this.closeResults();
    this.mode = mode;
    this.lesson = PEDAL_LESSON;
    this.engineer.reset();
    this.verdict = null;
    this.rememberRadio();
    this.hud.radioSays(null);
    this.seen.best = this.seen.hit = 0;
    this.drive.length = 0;
    this.hud.clearField();
    if (mode === 'ghost') {
      if (this.weekend.active) this.leaveRace();
      this.replay.begin(0);
      this.placeOnGrid();
      return;
    }
    this.showWeather();
    if (mode === 'career') {
      const { career } = this;
      career.choose(career.event);
      career.enter(this.prefs.livery);
      career.begin();
      this.setCar(career.pace, career.look);
    }
    this.cloudMessage.begin();
    this.board.named = mode === 'career' && this.career.event.friends !== undefined;
    this.weekend.start({ ...this.raceSettings, free: mode === 'free' }, this.prefs.livery, LIVERY_IDS, this.surface.condition);
    if (mode !== 'career') return;
    const { event, series, round } = this.career;
    this.career.nameRival(this.weekend.order.flatMap((e) => (e.car ? [e.livery] : [])));
    if (event.targets || event.friends) this.hud.announce(describeEvent(event), 8, 'info');
    if (event.rounds) this.hud.announce(`${series.name} Cup, race ${round + 1} of ${event.rounds.length}`, 5, 'info');
  }

  private enterPhase(phase: Phase): void {
    this.board.refresh();
    if (phase === 'grid') {
      this.replay.begin(this.weekend.field.all.length);
      const cars = this.weekend.order.length;
      const drag = this.weekend.format === 'drag';
      if (this.dragStrip) this.dragStrip.group.visible = drag;
      this.tourLength = cars < 2 || (drag && this.weekend.runNumber > 1) ? 0 : drag ? TOUR.own : TOUR.base + TOUR.car * cars + TOUR.own;
      this.weekend.tour(this.tourLength);
      if (this.weekend.settings.weather === 'changeable') {
        this.weather.auto = true;
        this.drawer.setWeather('auto');
      }
    }
    if (phase === 'idle' && this.dragStrip) this.dragStrip.group.visible = false;
    if (phase === 'finished') {
      const { player, settings, assisted } = this.weekend;
      this.crew.cancel();
      this.resultsDelay = 5;
      if (player) this.sayEngineer(this.engineer.finished(player.position, this.weekend.order.length, this.prefs.driver, player.grid - player.position));
      this.verdictHeard = false;
      this.verdict = player && this.engineer.verdict(player.position, this.weekend.order.length);
      this.rememberRadio();
      this.resultNote = !player ? '' : this.mode === 'career' ? this.payOut(player, assisted) : assisted ? 'Driven with the autopilot, so it does not count for your records.' : this.keepResult(settings, player);
      // The autopilot brings the car round while the others finish.
      if (!this.input.autopilotOn) {
        this.input.autopilotOn = this.cooldown = true;
        this.drawer.setAutopilot(true);
      }
    }
  }

  /** Says what a friend just drove, when it is somebody close to you in the race. */
  private followFriends(): void {
    const { weekend, career } = this;
    const me = weekend.player;
    if (!me || (weekend.phase !== 'racing' && weekend.phase !== 'finished')) return;
    for (const e of weekend.order) {
      if (!e.car || e.laps <= (this.told.get(e) ?? 0)) continue;
      this.told.set(e, e.laps);
      const friend = career.event.friends?.find((f) => f.name === e.name);
      // The first lap starts from a standstill, and says little.
      if (friend && e.laps > 1 && weekend.phase === 'racing' && Math.abs(e.position - me.position) === 1) this.hud.announce(`${e.name} ${formatTime(e.lastLap)}${e.lastLap > friend.time ? `, best ${formatTime(friend.time)}` : ''}`, 3.5, 'info');
    }
  }

  /** Watches what the boss asked for, and tells the driver when it is done. */
  private followMission(dt: number): void {
    const { career, car, weekend, missionView: v } = this;
    const { mission } = career;
    const me = weekend.player;
    if (!mission || mission.done || !me || weekend.assisted) return;
    const ahead = weekend.order[me.position - 2];
    v.time = weekend.time;
    v.position = me.position;
    v.slipstream = car.slipstream;
    v.front = Math.min(car.wheels[0].tyreTemp, car.wheels[1].tyreTemp);
    v.drsOpen = car.drsOpen;
    v.ahead = ahead && !ahead.racer.pitting ? ahead.livery : null;
    v.gap = ahead ? ahead.racer.total - me.racer.total : Infinity;
    if (!mission.step(dt, v)) return;
    this.hud.announce(`Mission done: ${money(career.missionPrize)} at the finish`, 4, 'good');
    this.sayEngineer(this.engineer.pleased());
  }

  /** What the line on the screen says about it. */
  private get missionLine(): string {
    const { weekend } = this;
    const mission = this.mode === 'career' ? this.career.mission : null;
    if (!mission || mission.done || weekend.assisted || (weekend.phase !== 'grid' && weekend.phase !== 'racing')) return '';
    return weekend.touring ? mission.text : mission.progress;
  }

  /** Ends an event of the career and says what it brought. */
  private payOut(player: Entry, assisted: boolean): string {
    const { career } = this;
    if (assisted) {
      career.save();
      return `Driven with the autopilot, so there is no prize${career.event.rounds ? ' and this race of the cup is still to come' : ''}.`;
    }
    const { medal, star, prize, bonus, opened, table, decided, mission } = career.finish(
      player.position, this.weekend.order.map((e) => (e === player ? null : e.livery)),
      player.bestLap > 0 && this.weekend.order.every((e) => e === player || e.bestLap === 0 || e.bestLap > player.bestLap),
      this.weekend.order[1]?.wins,
    );
    this.news.raced = true;
    if (opened) this.news.opened = true;
    const friend = career.event.kind === 'duel' ? career.event.friends?.[0]?.name : undefined;
    const theirs = this.weekend.order.find((e) => e.car)?.bestLap ?? 0;
    // Asks the browser not to clear this when space runs short; not every browser has it.
    void (navigator.storage as StorageManager | undefined)?.persist().catch(() => false);
    return [
      table ? `${career.series.name} Cup, ${decided ? 'final table' : `after race ${career.round} of ${career.event.rounds!.length}`}: ${describeTable(table)} points.` : '',
      `${table && !decided ? '' : friend ? `${medal > 0 ? `You beat ${friend}!` : `${friend} was faster this time.`} ${player.bestLap > 0 && theirs > 0 ? `Your best lap ${formatTime(player.bestLap)}, theirs ${formatTime(theirs)}. ` : ''}` : star > 0 ? `${'★'.repeat(star)}${'☆'.repeat(3 - star)} ${star === 3 ? 'All three stars' : 'A new star'}! ` : career.event.friends ? '' : 'No new star this time. '}${career.event.targets ? `${career.measured}. ` : ''}You earn ${money(prize)}${bonus > 0 ? ` and ${money(bonus)} for clean driving` : ''}.`,
      career.event.friends || (table && !decided) || career.starsFor(career.event) === 3 ? '' : `For the next star: ${describeGoal(career.event, career.nextStar(career.event)).replace(/^[A-Z]/, (c) => c.toLowerCase())}.`,
      mission === null ? '' : mission > 0 ? `Extra task done: ${money(mission)} more.` : 'The extra task was not done.',
      opened ? `The ${opened} series is open, with a faster car!` : '',
      Math.min(...Object.values(career.car.condition)) < 0.7 ? 'Your car needs a repair.' : '',
    ].filter(Boolean).join(' ');
  }

  /** Writes a result into the records and says what it means. */
  private keepResult(settings: RaceSettings, player: Entry): string {
    if (this.weekend.format === 'endurance') {
      const { minutes, weather } = settings;
      const before = this.distances.best(minutes)[0];
      const place = this.distances.add({ metres: player.metres, minutes, weather, opponents: this.weekend.field.all.length, stops: this.weekend.stops, driver: this.prefs.driver, date: Date.now() });
      if (!before) return `${formatDistance(player.metres)}: your first record for ${minutes} minutes.`;
      return place === 1 ? `New record for ${minutes} minutes: ${formatDistance(player.metres - before.metres)} further than before.`
        : `Your record for ${minutes} minutes is ${formatDistance(before.metres)}, ${formatDistance(before.metres - player.metres)} further.`;
    }
    if (this.weekend.field.all.length === 0) return '';
    return `${describeRecord(this.records.add(settings.weather, recordKind(settings), player.position))}.`;
  }

  /** Between qualifying and the race: the order, your row, and the button that starts it. */
  private showGrid(): void {
    if (document.querySelector('.sheet')) return;
    this.engine.hold('sheet', true);
    const go = (run: () => void) => (): void => {
      this.engine.hold('sheet', false);
      run();
    };
    openGridSheet(this.app, {
      slots: this.weekend.grid(), driver: this.prefs.driver,
      race: go(() => this.weekend.toGrid(this.surface.condition)),
      more: this.weekend.time > 0 ? go(() => undefined) : null,
    });
  }

  private showResults(): void {
    if (this.resultsSheet || document.querySelector('.sheet')) return;
    if (this.prefs.engineer && this.verdict && !this.verdictHeard) this.audio.say(this.verdict.voice, false);
    this.verdictHeard = true;
    this.resultsSheet = openResultsSheet(this.app, {
      note: this.resultNote,
      boss: this.prefs.engineer ? this.verdict : null,
      column: { race: 'Time', knockout: 'Result', endurance: 'Distance', drag: 'Runs won' }[this.weekend.format],
      fastest: this.weekend.format === 'drag' ? 'Best run' : 'Best lap', stops: this.weekend.format !== 'drag',
      driver: this.prefs.driver,
      film: this.replay.length > 3,
      againLabel: this.mode === 'career' && this.career.event.rounds ? (this.career.round > 0 ? 'Next race' : 'New cup') : 'Race again',
      setupLabel: this.setupLabel,
      results: () => this.weekend.results(),
      watch: () => {
        this.resultsSheet = null;
        this.watchFilm(() => this.showResults());
      },
      again: () => {
        this.resultsSheet = null;
        this.startSession(this.mode);
      },
      setup: () => {
        this.resultsSheet = null;
        this.prepare();
      },
      menu: () => {
        this.resultsSheet = null;
        this.showMenu();
      },
    });
  }

  /** The Finish button of a free drive: laps, film and what to do next. */
  private openDrive(): void {
    if (document.querySelector('.sheet') || (this.weekend.active && !this.weekend.free)) return;
    this.engine.hold('user', true);
    const go = (run: () => void) => (): void => {
      this.engine.hold('user', false);
      run();
    };
    openDriveSheet(this.app, {
      laps: this.drive, film: this.replay.length,
      resume: go(() => undefined),
      watch: go(() => this.watchFilm(() => this.openDrive())),
      again: go(() => this.startSession(this.mode)),
      setup: go(() => this.prepare()),
      menu: go(() => this.showMenu()),
    });
  }

  /** Shows the recorded drive with the real cars; the game waits meanwhile and goes on where it was. */
  private watchFilm(done: () => void): void {
    const { replay, car, weekend } = this;
    replay.keep(car, weekend.field, weekend.lights);
    this.hud.root.hidden = true;
    this.app.classList.add('attract');
    const film = { time: 0, rate: 1, playing: true, cut: true, view: 'auto' as FilmView };
    const bar = new FilmBar(this.app, replay.length, {
      play: (on) => {
        if (on && film.time >= replay.length - 0.05) {
          film.time = 0;
          film.cut = true;
        }
        film.playing = on;
        this.audio.setRunning(on);
      },
      seek: (time) => {
        film.time = time;
        film.cut = true;
      },
      rate: (rate) => (film.rate = rate),
      view: (view) => {
        film.view = view;
        this.chaseReady = false;
      },
      close: () => {
        bar.close();
        this.film = null;
        replay.restore(car, weekend.field);
        this.hud.root.hidden = false;
        this.app.classList.remove('attract');
        this.audio.setRunning(true);
        this.chaseReady = false;
        this.skids.lift();
        done();
      },
    });
    this.film = Object.assign(film, { bar });
    this.chaseReady = false;
  }

  private playFilm(dt: number): void {
    const film = this.film!;
    const step = film.playing ? dt * film.rate : 0;
    film.time = Math.min(film.time + step, this.replay.length);
    this.replay.show(film.time, this.car, this.weekend.field, film.cut);
    if (film.cut) this.chaseReady = false;
    film.cut = false;
    this.track.startLights.set(this.replay.lights, false);
    this.soundLights(this.replay.lights, step > 0);
    this.particles.advance(step);
    if (step > 0) {
      this.particles.emit(step, this.car);
      this.emitSpray(step);
    }
    if (film.playing && film.time >= this.replay.length) film.bar.toggle(false);
    film.bar.update(film.time);
  }

  private soundLights(lit: number, go: boolean): void {
    if (lit > this.litBefore) this.audio.signal(false);
    else if (lit === 0 && this.litBefore === 5 && go) this.audio.signal(true);
    this.litBefore = lit;
  }

  /** Asks for a pit stop at the end of the lap, or takes it back. */
  private callPit(): void {
    if (this.weekend.phase === 'qualifying' || this.weekend.phase === 'finished' || this.weekend.locked) return;
    this.crew.toggle();
    if (this.crew.state === 'called') {
      this.sayEngineer(this.engineer.boxing());
      this.hud.announce('The car drives itself at the pit entry', 4, 'info');
    } else if (this.crew.state === 'off') this.hud.announce('Pit stop cancelled', 2, 'info');
  }

  private closeResults(): void {
    this.resultsDelay = 0;
    this.resultsSheet?.close();
    this.resultsSheet = null;
  }

  private leaveRace(): void {
    this.closeResults();
    if (this.mode === 'career') this.career.save();
    this.weekend.quit();
    this.car.slipstream = 0;
    this.weather.auto = false;
    this.drawer.setWeather(this.weather.state);
    this.hud.clearField();
    this.hud.lapText = this.hud.advice = '';
  }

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

  /** Stops the render loop completely and offers the choices that matter then. */
  private openPause(): void {
    if (this.pauseSheet || document.querySelector('.sheet')) return;
    this.engine.hold('user', true);
    const resume = (): void => {
      this.pauseSheet = null;
      this.engine.hold('user', false);
    };
    this.pauseSheet = openPauseSheet(this.app, {
      kind: this.weekend.active && !this.weekend.free ? 'race' : 'free', setupLabel: this.setupLabel, tyres: this.pit.choice, sound: this.prefs.sound, volume: this.prefs.volume, music: this.prefs.music,
      resume,
      finish: () => {
        resume();
        this.openDrive();
      },
      restart: () => {
        resume();
        this.startSession(this.mode);
      },
      setup: () => {
        resume();
        this.prepare();
      },
      menu: () => {
        resume();
        this.showMenu();
      },
      update: this.updates.ready ? () => this.updates.load(true) : null,
      bestLaps: () => this.showBestLaps(),
      map: () => this.openMap(),
      setTyres: (id) => this.setTyres(id),
      setSound: (on) => this.setSound(on, this.prefs.volume),
      setVolume: (v) => this.setSound(this.prefs.sound, v),
      setMusic: (on) => this.setMusic(on),
    });
  }

  private showInterrupted(): void {
    // A failed start has its own message with a button, which must not be covered.
    if (this.interrupted || this.app.querySelector('.interrupted')) return;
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
      reload.addEventListener('click', () => {
        this.engine.release();
        location.reload();
      });
      cover.appendChild(reload);
    }, 4000);
  }

  /** Three.js uploads geometry, textures and shaders again by itself; pictures drawn on the GPU are made anew here. */
  private rebuildGraphics(): void {
    const { renderer, scene } = this.engine;
    this.sky.rebuild(renderer);
    this.probe.rebuild(renderer);
    this.workshop?.rebuild(renderer);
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
      if (!(await this.input.gyro.speaks(3500)) && this.input.steerMode === 'tilt') this.hud.announce('No tilt signal: close the game completely and open it again');
    }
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
    if (this.garage || this.workshop?.open) return;
    if (this.film) {
      this.playFilm(dt);
      return;
    }
    this.weather.update(dt);
    const grip = roadGrip(lineWetness(this.surface.condition.wetness, this.surface.condition.dryLine));
    const { car, weekend } = this;
    if (this.input.autopilotOn || this.input.aids.active) {
      const tyres = Math.min(1, car.tyreGrip + 0.03) * car.tune.grip;
      if (Math.abs(grip - this.solvedGrip) > 0.03 || Math.abs(tyres - this.solvedWear) > 0.02) {
        this.solvedGrip = grip;
        this.solvedWear = tyres;
        this.input.autopilot.solve(grip * tyres, car.tune.downforce);
      }
    }
    this.input.aids.keepLane = weekend.raceOn;
    this.track.startLights.set(weekend.lights, !weekend.raceOn);
    this.track.pitExit.set(weekend.lights === 0);
    this.soundLights(weekend.lights, weekend.phase === 'racing');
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
    this.drivePit(input);
    if (weekend.locked || this.pit.remaining > 0) this.standStill(dt, input.throttle);
    else car.step(dt, input);
    if (!this.attract) {
      const helped = this.input.autopilotOn || this.crew.driving;
      this.timing.setCategory(`${this.mode === 'career' && !this.career.event.friends ? `${this.career.series.name}-` : ''}${helped ? 'auto' : weekend.traffic ? 'race' : 'solo'}-${this.weather.state}`);
      this.timing.update(dt, car);
      // Race laps have traffic and a tow, so they never become a ghost.
      this.race.update(car, { weather: this.weather.state, livery: this.prefs.livery, autopilot: helped || weekend.traffic || this.mode === 'career' });
      if (this.finished.time > 0) {
        const { time, valid } = this.finished;
        this.finished.time = 0;
        this.logLap(time, valid);
        weekend.qualified(time, valid);
        if (valid && !this.input.autopilotOn && weekend.phase === 'racing') {
          if (this.seen.best > 0 && time < this.seen.best) this.sayEngineer(this.engineer.bestLap(this.prefs.driver, formatTime(time), this.seen.best - time));
          if (this.seen.best === 0 || time < this.seen.best) this.seen.best = time;
        }
        if (this.mode === 'career' && !weekend.assisted) this.career.lap(time, valid);
      }
      if (this.input.autopilotOn && weekend.phase === 'racing') weekend.assisted = true;
      if (this.mode === 'career' && weekend.phase === 'racing' && this.career.step(dt, car, this.timing.offTrack)) {
        Object.assign(car.tune, this.career.pace);
        this.solvedGrip = 0;
      }
      weekend.update(dt, car, this.surface.condition);
      if (this.board.named) this.followFriends();
      if (this.mode === 'career' && weekend.phase === 'racing') this.followMission(dt);
      this.updatePit(dt);
      if (weekend.phase !== 'qualifying' && !weekend.touring && (weekend.phase !== 'finished' || this.resultsDelay > 0)) this.replay.record(car, weekend.field, weekend.lights);
    }
    if (car.impact.strength > 0.8) {
      this.seen.hit = Math.max(this.seen.hit, car.impact.strength);
      this.audio.impact(car.impact.strength);
      this.phone.bump(car.impact.strength);
    }
    this.feelRoad();
    this.particles.advance(dt);
    this.particles.emit(dt, car);
    if (!this.attract) this.skids.lay(car);
    this.emitSpray(dt);
    this.emitSmoke(dt);
  }

  /** Extra weight in a dip, negative over a crest, in g. */
  private get press(): number {
    return (this.car.u * this.car.u * this.car.frame.vertCurvature) / 9.81;
  }

  /** What the hands feel through the wheel: gear changes and kerbs. */
  private feelRoad(): void {
    const { car } = this;
    if (this.attract) return;
    if (car.gear !== this.gearBefore) this.phone.tick('gear');
    this.gearBefore = car.gear;
    if (car.speed > 8 && car.wheels.some((w) => w.surface.id === Surface.Kerb)) this.phone.tick('kerb');
    // The tyres are at their limit under braking: the moment to ease off a little.
    if (car.speed > 8 && car.brake > 0.5 && Math.min(car.wheels[0].slipRatio, car.wheels[1].slipRatio) < -0.1) this.phone.tick('limit');
    const press = this.press;
    if (press > 0.55 && this.pressBefore <= 0.55) this.phone.tick('dip');
    this.pressBefore = press;
  }

  /** Lets the pit crew's autopilot take over between the request and the way back to the track. */
  private drivePit(input: DriverInput): void {
    const { crew, car, weekend } = this;
    if (this.attract || crew.state === 'off' && !this.input.autopilotOn) return;
    // The autopilot asks for its own stops.
    if (this.input.autopilotOn && crew.state === 'off' && weekend.phase === 'racing' && weekend.lapsLeft >= 1
      && (car.tyreWear > 0.7 || (weekend.stopDue && weekend.lapsLeft <= weekend.laps / 2))) crew.toggle();
    const before = crew.state;
    crew.update(car, this.served);
    if (crew.state !== 'in') this.served = false;
    if (crew.driving) crew.drive(car, weekend.field.cars, input);
    if (crew.state === before) return;
    if (this.input.autopilotOn) return;
    if (crew.state === 'in' || before === 'out') this.audio.signal(true);
    if (before === 'out') this.hud.announce('You drive', 2.5, 'good');
  }

  /** Shows who has the wheel, and counts down the last three seconds before that changes. */
  private showHandover(): void {
    const { crew, hud } = this;
    if (this.input.autopilotOn || crew.state === 'off') {
      this.handoverCount = 0;
      hud.setHandover('', '', false);
      return;
    }
    const left = Math.ceil(crew.countdown(this.car));
    const count = left <= 3 && this.pit.remaining <= 0 ? left : 0;
    if (count > 0 && count !== this.handoverCount) this.audio.signal(false);
    this.handoverCount = count;
    if (!crew.driving) hud.setHandover(count > 0 ? `Autopilot in ${count}` : '', count > 0 ? 'Keep driving until zero' : '', false);
    else if (count > 0) hud.setHandover(`You drive in ${count}`, 'Hands on the wheel', true);
    else hud.setHandover('Autopilot', this.pit.remaining > 0 ? `New tyres: ${this.pit.remaining.toFixed(1)} s` : crew.state === 'in' ? 'Hands off, driving to your garage' : 'Hands off, back to the track', true);
  }

  /** Writes a completed lap into the lap book. Laps by the autopilot stay out. */
  private logLap(time: number, valid: boolean): void {
    if (this.input.autopilotOn) return;
    const { traffic } = this.weekend;
    const lap: LoggedLap = {
      time, valid, sectors: this.finished.sectors, weather: this.weather.state, tyres: this.car.compound, race: traffic, driver: this.prefs.driver, date: Date.now(),
    };
    this.drive.push(lap);
    // The cars of the career are slower: their laps stay out of the list. Friends race in the full car.
    if (this.mode === 'career' && !this.career.event.friends) return;
    const place = this.laps.add(lap);
    if (place === 1) this.account.changed();
    // Without traffic the ghost race already reports on the lap.
    if (place > 0 && traffic) this.hud.announce(place === 1 ? `${formatTime(time)}: your best lap in this weather` : `${formatTime(time)}: number ${place} of your best laps`, 5, 'good');
  }

  /** The people of the teams: ours while we are on the way in or out, and those of rivals who stop nearby. */
  private updateCrews(dt: number, eye: Vector3): void {
    const { pitTeam, crew, car, rig } = this;
    const { root, wheels, tyreBand } = rig!;
    const team = LIVERY_IDS.indexOf(this.prefs.livery);
    pitTeam.begin(dt);
    const stop = this.film ? 0 : this.pit.progress;
    const near = Math.abs(crew.toBox(car.projection.s)) < 150;
    const standing = this.pit.remaining > 0;
    if (!this.film && !this.garage && (standing || (near && (crew.driving || car.inPitLane)))) {
      // A car that stopped somewhere else in the lane gets its crew there.
      if (standing && this.stopBefore === 0) this.stopAway = Math.abs(crew.toBox(car.projection.s)) > 2;
      if (!standing && stop === 0) this.stopAway = false;
      root.updateMatrix();
      if (standing || !this.stopAway) pitTeam.add(standing && this.stopAway ? root.matrix : pitTeam.boxPose(team, this.boxMatrix), this.prefs.livery, stop,
        COMPOUNDS[stop >= 1 ? this.oldTyres : car.compound].band, COMPOUNDS[this.pit.pick(this.surface.condition, this.weekend.lapsLeft + 1)].band);
    }
    if (standing) this.oldTyres = car.compound;
    for (const wheel of wheels) wheel.visible = !(standing && PitTeam.bare(stop));
    if (standing) {
      root.position.y += PitTeam.lift(stop);
      if (PitTeam.fitted(stop)) tyreBand.color.set(COMPOUNDS[this.pit.pick(this.surface.condition, this.weekend.lapsLeft + 1)].band);
      for (const moment of [0.1, 0.62]) if (this.stopBefore < moment && stop >= moment) this.audio.wheelGuns();
    }
    this.stopBefore = stop;
    for (const rival of this.film || this.garage ? [] : this.weekend.field.cars) {
      if (!rival.pitting || pitTeam.full) continue;
      const box = LIVERY_IDS.indexOf(rival.livery);
      if (Math.abs(this.spline.delta(rival.s, pitBox(box))) > 60) continue;
      const pose = pitTeam.boxPose(box, this.boxMatrix);
      if (this.v1.setFromMatrixPosition(pose).distanceTo(eye) > 110) continue;
      const band = COMPOUNDS[rival.compound].band;
      pitTeam.add(pose, rival.livery, Field.stopProgress(rival), band, band);
    }
    pitTeam.end();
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
    if (this.pit.update(dt, car, this.surface.condition, weekend.lapsLeft + 1, !this.crew.driving || Math.abs(this.crew.toBox(car.projection.s)) < 1.5)) {
      this.served = true;
      if (weekend.phase === 'racing') weekend.stops++;
      this.hud.announce(`${COMPOUNDS[car.compound].label} tyres fitted: go`, 2.5, 'good');
    }
    // Outside a race the automatic choice simply follows the weather.
    if (this.pit.choice === 'auto' && this.solo && car.compound !== this.freeTyres()) car.freshTyres(this.freeTyres());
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
    if (this.workshop?.open) {
      this.workshop.update(dt, window.innerWidth / window.innerHeight);
      engine.renderer.toneMappingExposure = 1.05;
      return;
    }
    const { film } = this;
    const viewBefore = this.view;
    const shown = film ? (film.playing ? dt * film.rate : 0) : dt;
    this.view = film ? (film.view === 'auto' ? DIRECTOR[Math.floor(film.time / SHOT) % DIRECTOR.length]! : film.view) : this.cameraId;
    if (film && this.view !== viewBefore) this.chaseReady = false;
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
    this.rig.display.update(dt, car);
    this.articulation.update(this.garage ? 0 : shown, car, alpha, weather.wetTyres);
    this.rig.driver.visible = this.garage || this.view !== 'cockpit' || this.weekend.touring;

    // The slider only gives way once the sensor really delivers data.
    document.body.classList.toggle('tilt', this.input.steerMode === 'tilt' && this.input.gyro.status === 'active');

    this.updateCamera(dt);
    const touring = this.weekend.touring && !this.attract && !this.garage && !this.film;
    if (touring) this.tourGrid(alpha);
    this.hud.root.classList.toggle('touring', touring);
    this.updateGhost();
    this.tailLights.begin();
    this.updateCrews(dt, engine.camera.position);
    this.contact.begin();
    this.skids.flush();
    this.glow.begin();
    this.rig.root.updateMatrix();
    this.contact.add(this.rig.root.matrix);
    this.tailLights.add(this.rig.root.matrix, this.rig.rainLight.value);
    if (this.car.drsOpen) this.glow.drs(this.rig.root.matrix, this.rig.style.id);
    this.opponents?.update(shown, alpha, this.weekend.field, engine.camera.position, weather.wetTyres, this.tailLights, this.glow, this.contact);
    this.contact.end(this.surface.condition.wetness);
    this.track.startLights.glow(this.glow, engine.camera.position);
    this.track.pitExit.update(this.glow, engine.camera.position);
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
    this.showWear(this.mode === 'career' && !this.career.event.friends ? 1 - this.career.bodywork : 0, car.tyreWear);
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

    const onboard = this.view === 'cockpit' || this.view === 'tcam';
    const speed = MathUtils.clamp(car.speed / 85, 0, 1);
    this.post.updateVisor(dt, weather.rain * (onboard ? 1 : 0.22), onboard ? speed : 0, this.prefs.speedBlur ? this.rush : 0);
    if (!this.attract && !this.garage && !film) this.updateRaceInfo(dt, alpha);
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

  /** Metres to the nearest car ahead, floating over it, and to one close behind. */
  private showRivals(alpha: number): void {
    const { weekend, hud, car, engine } = this;
    let ahead: Opponent | null = null;
    let behind: Opponent | null = null;
    let front = 250;
    let back = 100;
    if (weekend.raceOn && this.pit.remaining <= 0 && !car.inPitLane) {
      for (const rival of weekend.field.cars) {
        if (rival.pitting) continue;
        const ds = this.spline.delta(car.projection.s, rival.s);
        if (ds > 0 && ds < front) {
          front = ds;
          ahead = rival;
        } else if (ds <= 0 && -ds < back) {
          back = -ds;
          behind = rival;
        }
      }
    }
    let metres = NaN;
    if (ahead && this.opponents) {
      this.opponents.locate(ahead, alpha, this.v1).y += 1.35;
      this.v1.project(engine.camera);
      if (this.v1.z < 1 && Math.abs(this.v1.x) < 0.97 && Math.abs(this.v1.y) < 0.9) metres = Math.max(0, front - CAR_LENGTH);
    }
    hud.setAhead(metres, this.v1.x, this.v1.y, ahead?.name ?? '');
    this.seen.behind = behind ? Math.max(0, back - CAR_LENGTH) : NaN;
    this.seen.chaser = behind?.name ?? '';
    this.seen.ahead = ahead ? Math.max(0, front - CAR_LENGTH) : NaN;
    this.seen.target = ahead?.name ?? '';
    hud.setBehind(this.seen.behind, this.seen.chaser);
  }

  private updateRaceInfo(dt: number, alpha: number): void {
    const { weekend, hud, car } = this;
    this.showRivals(alpha);
    this.lesson = weekend.locked ? 0 : Math.max(0, this.lesson - dt);
    hud.teachPedals(weekend.locked || this.lesson > 0);
    this.board.update(dt, weekend);
    this.cloudMessage.update(dt, car.projection.s, car.pose.yaw, weekend.format === 'race' && weekend.lapsLeft === 1);
    this.showHandover();
    hud.runTime = weekend.active && weekend.format === 'drag' ? weekend.player?.finish || weekend.time : NaN;
    hud.update(dt, car, this.timing, !this.solo ? null : this.race.gap(car.projection.s));
    if (this.resultsDelay > 0 && (this.resultsDelay -= dt) <= 0) this.showResults();
    this.slowTimer -= dt;
    if (this.slowTimer > 0) return;
    const elapsed = 0.2 - this.slowTimer;
    this.slowTimer = 0.2;
    hud.missionText = this.missionLine;
    const race = weekend.active && !weekend.free;
    const { crew } = this;
    const useful = weekend.phase !== 'grid' && weekend.phase !== 'qualifying' && weekend.phase !== 'finished' && (crew.state !== 'off' || !race || weekend.lapsLeft >= 1);
    hud.setCalls(useful && !crew.driving ? (crew.state === 'called' ? 'called' : 'off') : null, crew.distance(car.projection.s), !race);
    const me = weekend.player;
    if (!me) {
      hud.lapText = hud.advice = '';
      hud.setPlace(0, 0, false);
      return;
    }
    const rivals = weekend.field.all.length > 0;
    hud.setPlace(rivals && (weekend.phase !== 'qualifying' || me.bestLap > 0) ? me.position : 0, weekend.format === 'knockout' && me.out === 0 ? weekend.remaining : weekend.order.length, weekend.inDanger);
    if (weekend.phase === 'qualifying') {
      const t = Math.ceil(weekend.time);
      hud.lapText = t > 0 ? `Qualifying ${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}` : 'Last lap';
      hud.advice = '';
      return;
    }
    hud.lapText = race ? `Lap ${Math.min(weekend.laps, me.laps + 1)}/${weekend.laps}` : `Lap ${me.laps + 1}`;
    const { countdown } = weekend;
    if (weekend.format === 'knockout') hud.lapText = weekend.remaining > 1 ? `Next out ${clock(countdown)}` : '';
    if (weekend.format === 'endurance') hud.lapText = `${(Math.max(0, me.metres || me.racer.total) / 1000).toFixed(2)} km, ${clock(countdown)}`;
    if (weekend.format === 'drag') hud.lapText = `Run ${Math.min(weekend.runNumber, 3)}: ${me.wins}-${weekend.order.find((e) => e.car)?.wins ?? 0}`;
    this.warnLast(countdown);
    const call = weekend.phase !== 'racing' || crew.state !== 'off' ? '' : PitBox.advice(car, this.surface.condition, weekend.lapsLeft);
    this.updateEngineer(elapsed, call, me.position);
    hud.advice = weekend.inDanger && countdown < 20 ? `You are last: out in ${Math.ceil(countdown)} s` : call || (weekend.phase === 'racing' && crew.state === 'off' && weekend.stopDue && weekend.lapsLeft < weekend.laps - 2 ? '1 pit stop to make' : '');
    const { all, cars } = weekend.field;
    all.forEach((rival, i) => {
      this.opponents?.locate(rival, 1, this.v1);
      hud.setField(i, all.length, this.v1.x, this.v1.z, LIVERIES[rival.livery].coats.body.color, cars.includes(rival));
    });
  }

  /** So that the next race does not repeat this one. */
  private rememberRadio(): void {
    try {
      localStorage.setItem(RADIO_KEY, JSON.stringify(this.engineer.memory));
    } catch {
      // Private browsing: they remember until the page closes.
    }
  }

  private sayEngineer(line: Line | null): void {
    if (!line || !this.prefs.engineer) return;
    // They only show their face while they can be heard; what matters is on the screen as well.
    if (this.audio.say(line.voice, line.loud) && this.prefs.sound) this.hud.radioSays(line);
  }

  private updateEngineer(dt: number, call: string, position: number): void {
    const { weekend, seen } = this;
    seen.drsIdle = this.car.drsAvailable && !this.car.drsOpen && this.car.throttle > 0.5 && !this.input.autopilotOn ? seen.drsIdle + dt : 0;
    this.sayEngineer(this.engineer.update(dt, {
      phase: weekend.phase === 'racing' ? 'racing' : weekend.phase === 'grid' ? 'grid' : 'other',
      driver: this.prefs.driver, call, position, cars: weekend.format === 'knockout' ? weekend.remaining : weekend.order.length,
      lapsLeft: weekend.format === 'race' && !weekend.free && weekend.laps > 1 ? weekend.lapsLeft : NaN,
      time: weekend.time, behind: seen.behind, chaser: seen.chaser, ahead: seen.ahead, target: seen.target, drsIdle: seen.drsIdle, drsOpen: this.car.drsOpen && !this.input.autopilotOn, weather: this.weather.state, hit: seen.hit, danger: weekend.inDanger ? weekend.countdown : Infinity,
    }));
    seen.hit = 0;
  }

  /** Three beeps for the driver who is about to be knocked out. */
  private warnLast(countdown: number): void {
    const count = this.weekend.inDanger && countdown <= 3 ? Math.ceil(countdown) : 0;
    if (count > 0 && count !== this.dangerCount) this.audio.signal(false);
    this.dangerCount = count;
  }

  private updateSound(dt: number): void {
    if (this.attract || this.garage || dt === 0 || (this.film && !this.film.playing)) return;
    const { car, weather, weekend } = this;
    const x = this.audio.scene;
    x.rpm = car.rpm;
    x.gear = car.gear;
    x.load = car.throttle;
    // Ignition is cut in turn to hold the revs on the grid and the speed in the pit lane.
    const held = this.film ? this.replay.lights > 0 : weekend.locked || this.pit.remaining > 0;
    x.limiter = car.throttle > 0.5 && (held ? car.rpm > 9800 : car.inPitLane && car.speed > 79 / 3.6);
    x.speed = car.speed;
    x.slip = x.kerb = x.loose = 0;
    for (const w of car.wheels) {
      x.slip = Math.max(x.slip, Math.abs(w.slipAngle) / 0.3, Math.abs(w.slipRatio) * 3.5);
      if (w.surface.id === Surface.Kerb) x.kerb += 0.25;
      else if (w.surface.id === Surface.Grass || w.surface.id === Surface.Gravel) x.loose += 0.25;
    }
    x.wet = this.surface.condition.wetness;
    x.rain = weather.shower;
    x.gust = weather.gust;
    x.rivalDistance = Infinity;
    if (weekend.raceOn) {
      const { s, lat } = car.projection;
      const rival = this.rivalCar.follow(dt, weekend.field.cars, (r) => Math.hypot(this.spline.delta(s, r.s), r.lat - lat), weekend.field.tune.gears);
      if (rival) {
        const ds = this.spline.delta(s, rival.s);
        const side = rival.lat - lat;
        x.rivalDistance = Math.hypot(ds, side);
        x.rivalSpeed = rival.v;
        x.rivalRpm = this.rivalCar.rpm;
        x.rivalId = rival.index;
        // Side by side nobody comes closer, so the pitch slides through a pass.
        x.rivalClosing = (ds / Math.max(4, x.rivalDistance)) * (car.speed - rival.v);
        x.rivalSide = side / Math.max(3, x.rivalDistance);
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
    const centre = ahead.add(this.weekend.touring && !this.film ? this.tourFocus : this.carPosition);
    const right = this.v2.set(0, 1, 0).cross(d).normalize();
    const up = this.v3.crossVectors(d, right);
    const x = centre.dot(right);
    const y = centre.dot(up);
    centre.addScaledVector(right, Math.round(x / texel) * texel - x).addScaledVector(up, Math.round(y / texel) * texel - y);
    this.sun.target.position.copy(centre);
    this.sun.position.copy(centre).addScaledVector(d, 130);
    this.sun.target.updateMatrixWorld();
  }

  /** Before the start: over the grid from the first car to the last, then round your own car to the place of the usual camera. */
  private tourGrid(alpha: number): void {
    const cam: PerspectiveCamera = this.engine.camera;
    const { spline, carPosition: p, renderYaw: yaw, tourFocus: focus } = this;
    const time = this.tourLength - this.weekend.tourLeft + alpha * FIXED_DT;
    const over = this.tourLength - TOUR.own;
    const from = this.v1.copy(cam.position);
    const usual = this.quat.copy(cam.quaternion);
    const { fov } = cam;
    let home = 0;
    cam.up.set(0, 1, 0);
    if (time < over) {
      const k = time / over;
      const go = MathUtils.lerp(k, MathUtils.smoothstep(k, 0, 1), 0.6);
      const s = MathUtils.lerp(-5, -8 * this.weekend.order.length, go);
      const lat = Math.sin(go * Math.PI * 2) * 0.9;
      const f = spline.sample(spline.wrap(s), this.tourFrame);
      cam.position.set(f.x - f.tz * lat, spline.heightAt(f, lat) + MathUtils.lerp(2.3, 3.1, go), f.z + f.tx * lat);
      const g = spline.sample(spline.wrap(s - 8.5), this.tourFrame);
      focus.set(g.x, g.y + 0.3, g.z);
    } else {
      const k = MathUtils.clamp((time - over) / TOUR.own, 0, 1);
      const turn = MathUtils.lerp(0.7, Math.PI, MathUtils.smootherstep(k, 0, 1));
      const angle = yaw + (this.car.projection.lat > 0 ? turn : -turn);
      const away = MathUtils.lerp(4.6, 5.6, k);
      cam.position.set(p.x + Math.sin(angle) * away, p.y + MathUtils.lerp(0.9, 1.7, k), p.z + Math.cos(angle) * away);
      focus.set(p.x, p.y + 0.55, p.z);
      home = MathUtils.smootherstep(k, 0.45, 1);
    }
    cam.lookAt(focus);
    cam.position.lerp(from, home);
    cam.quaternion.slerp(usual, home);
    cam.fov = MathUtils.lerp(TOUR.fov, fov, home);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
  }

  private updateCamera(dt: number): void {
    const cam: PerspectiveCamera = this.engine.camera;
    const { car, carPosition: p, renderYaw: yaw } = this;
    const speed = car.speed;
    let fov: number;
    const riding = !this.garage && (this.view === 'chase' || this.view === 'tcam' || this.view === 'cockpit');
    this.rush = riding ? MathUtils.smoothstep(speed, 14, 96) : 0;
    const ease = 1 - Math.exp(-dt * 5);
    this.surge += (MathUtils.clamp(car.gLong, -4, 2) - this.surge) * ease;
    this.lean += (MathUtils.clamp(car.gLat, -4, 4) - this.lean) * ease;
    cam.up.set(0, 1, 0);
    if (this.garage) {
      const goal = GARAGE_VIEWS[this.garageStep];
      const g = this.garageView;
      const settle = 1 - Math.exp(-dt * 3.2);
      g.turn += (goal.turn + this.garageTurn - g.turn) * settle;
      g.height += (goal.height - g.height) * settle;
      g.zoom += (goal.zoom - g.zoom) * settle;
      // The whole car fits the width of the screen, and sits above the controls.
      const wide = MathUtils.clamp(cam.aspect, 0.4, 2.2);
      const width = Math.min(wide, 1.75);
      // Upright screens need more distance rather than a fish-eye.
      const away = Math.max(7.2, 5.9 / width);
      fov = (2 * Math.atan(3.25 / away / width / g.zoom) * 180) / Math.PI;
      const angle = yaw + Math.PI / 2 + g.turn;
      cam.position.set(p.x + Math.sin(angle) * away, p.y + g.height, p.z + Math.cos(angle) * away);
      const tall = away * Math.tan((fov * Math.PI) / 360);
      this.v1.set(p.x + Math.sin(yaw) * 0.25, p.y + 0.5 - tall * 0.36, p.z + Math.cos(yaw) * 0.25);
      cam.lookAt(this.v1);
    } else if (this.view === 'heli') {
      // Beside and above the car, swinging slowly round it.
      this.orbitAngle += dt * 0.09;
      // The helicopter turns with the road, not with every movement of the wheel.
      if (!this.chaseReady) this.calmYaw = yaw;
      this.chaseReady = true;
      this.calmYaw += Math.atan2(Math.sin(yaw - this.calmYaw), Math.cos(yaw - this.calmYaw)) * (1 - Math.exp(-dt * 0.7));
      const angle = this.calmYaw + this.orbitAngle;
      cam.position.set(p.x + Math.sin(angle) * 24, p.y + 17, p.z + Math.cos(angle) * 24);
      this.v1.set(p.x + Math.sin(yaw) * 2, p.y + 0.4, p.z + Math.cos(yaw) * 2);
      cam.lookAt(this.v1);
      fov = 34;
    } else if (this.view === 'front') {
      // From the nose, looking back at the driver at work.
      const body = this.rig!.body;
      body.updateWorldMatrix(true, false);
      cam.position.set(0.62, 0.98, 1.3).applyMatrix4(body.matrixWorld);
      this.v1.set(0, 0.68, 0).applyMatrix4(body.matrixWorld);
      cam.up.set(0, 1, 0).applyQuaternion(body.getWorldQuaternion(this.quat));
      cam.lookAt(this.v1);
      fov = 46;
    } else if (this.view === 'chase') {
      if (!this.chaseReady) this.chaseYaw = yaw;
      // Trail the direction of travel slightly, so slides are visible.
      const slip = speed > 6 ? Math.atan2(car.w, Math.max(car.u, 1)) : 0;
      let diff = yaw - slip * 0.5 - this.chaseYaw;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      this.chaseYaw += diff * (1 - Math.exp(-dt * 7.5));
      // The car pulls away from the camera under power and comes closer under braking.
      const back = 5.6 + 1.3 * this.pitView - 0.3 * this.rush + 0.2 * this.surge * this.calm;
      // While the crew works the camera swings round to the side, over the lane, to watch them.
      const watching = this.pit.remaining > 0.25 && !this.film ? 1 : 0;
      this.pitView += (watching - this.pitView) * (1 - Math.exp(-dt * (watching ? 4.5 : 3.2)));
      if (this.pitView < 0.002) this.pitView = 0;
      const swing = this.chaseYaw - 1.05 * this.pitView;
      const sin = Math.sin(swing);
      const cos = Math.cos(swing);
      const f = car.frame;
      // Keep the camera on this side of the barriers.
      this.v1.set(p.x - sin * back, 0, p.z - cos * back);
      const lat = (this.v1.x - f.x) * -f.tz + (this.v1.z - f.z) * f.tx;
      const over = Math.max(lat - f.extentR + 0.9, 0) - Math.max(-f.extentL + 0.9 - lat, 0);
      this.v1.x += f.tz * over;
      this.v1.z -= f.tx * over;
      const roadY = p.y - (car.pose.gradX * sin + car.pose.gradZ * cos) * back;
      // Closer to the ground at speed: the road rushes by faster.
      this.v1.y = roadY + 1.78 - 0.4 * this.rush + this.climb + 0.9 * this.pitView;
      this.updateClimb(dt);
      if (!this.chaseReady) this.chasePosition.copy(this.v1);
      this.chasePosition.x = this.v1.x;
      this.chasePosition.z = this.v1.z;
      this.chasePosition.y += (this.v1.y - this.chasePosition.y) * (1 - Math.exp(-dt * 16));
      this.chaseReady = true;
      // The camera hangs on a spring too: it sinks in a dip, floats over a crest and nods with the car.
      const step = Math.min(dt, 0.05);
      this.sinkRate += (90 * (0.13 * MathUtils.clamp(this.press, -1.2, 1.6) - this.sink) - 8 * this.sinkRate) * step;
      this.sink += this.sinkRate * step;
      const ride = this.articulation!.ride;
      cam.position.copy(this.chasePosition);
      cam.position.y += (0.5 * ride.heave - this.sink) * this.calm;
      const look = 4.5 * (1 - this.pitView);
      this.v2.set(p.x + sin * look, p.y + 1.02 - 0.45 * this.pitView + 0.55 * this.climb + (car.pose.gradX * sin + car.pose.gradZ * cos) * look, p.z + cos * look);
      cam.lookAt(this.v2);
      fov = 52 + 26 * this.rush + 1.3 * this.surge * this.calm;
    } else if (this.view === 'tcam' || this.view === 'cockpit') {
      const cockpit = this.view === 'cockpit';
      const body = this.rig!.body;
      body.updateWorldMatrix(true, false);
      cam.position.set(0, cockpit ? 0.79 : 1.16, cockpit ? 0.03 : -0.5).applyMatrix4(body.matrixWorld);
      this.v1.set(0, cockpit ? 0.66 : 0.72, cockpit ? 6 : 7).applyMatrix4(body.matrixWorld);
      cam.up.set(0, 1, 0).applyQuaternion(body.getWorldQuaternion(this.quat));
      cam.lookAt(this.v1);
      fov = (cockpit ? 65 : 59) + 15 * this.rush + this.surge * this.calm;
    } else if (this.view === 'trackside' && this.film) {
      fov = this.glideAlong(dt, cam);
    } else if (this.view === 'trackside') {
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
    if (riding && !this.film) this.shakeCamera(dt, cam, speed);
    if (Math.abs(cam.fov - fov) > 0.01) {
      cam.fov = fov;
      cam.updateProjectionMatrix();
    }
    cam.updateMatrixWorld();
  }

  /** A camera on rails beside the road: it runs ahead of the car, lets it come past and falls behind. Returns its field of view. */
  private glideAlong(dt: number, cam: PerspectiveCamera): number {
    const { time, rate, playing } = this.film!;
    const f = this.aheadFrame;
    const run = time - this.dollyStart;
    const fresh = !this.chaseReady || run < 0 || run > 1.35 * SHOT;
    if (fresh) {
      this.dollyStart = time;
      this.dollySide = -this.dollySide;
      this.chaseReady = true;
    }
    const goal = this.car.projection.s + DOLLY.ahead - DOLLY.gain * (time - this.dollyStart);
    // It rolls at the speed of the car and only drifts towards its place, so nothing jerks.
    if (fresh) this.dollyS = goal;
    else this.dollyS += (this.car.u - DOLLY.gain) * (playing ? dt * rate : 0);
    this.dollyS += this.spline.delta(this.dollyS, goal) * (1 - Math.exp(-dt * 1.5));
    this.spline.sample(this.dollyS, f);
    const side = this.dollySide;
    const lat = side * Math.min(f.halfWidth + 0.6, (side > 0 ? f.extentR : f.extentL) - 1.4);
    this.dollyLat = fresh ? lat : this.dollyLat + (lat - this.dollyLat) * (1 - Math.exp(-dt * 1.2));
    cam.position.set(f.x - f.tz * this.dollyLat, this.spline.heightAt(f, this.dollyLat) + DOLLY.height, f.z + f.tx * this.dollyLat);
    this.v1.copy(this.carPosition);
    this.v1.y += 0.5;
    cam.lookAt(this.v1);
    return MathUtils.clamp((2 * Math.atan(4.6 / cam.position.distanceTo(this.carPosition)) * 180) / Math.PI, 14, 48);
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
    // The head nods when the brakes bite, and is pressed back by every new gear and at the start.
    const jolt = MathUtils.clamp(this.car.gLong - this.surge, -4.5, 2);
    cam.rotateX(0.0055 * jolt * this.calm + size * (Math.sin(t * 61) + 0.7 * Math.sin(t * 97.3 + 1.3)));
    cam.rotateY(size * 0.6 * (Math.sin(t * 53.7 + 0.4) + 0.6 * Math.sin(t * 83.1)));
    cam.rotateZ(size * 0.8 * Math.sin(t * 47.9 + 2.1) - 0.0075 * this.lean * this.calm);
  }

  private render(dt: number): void {
    const { renderer, scene, camera } = this.engine;
    if (this.workshop?.open) {
      this.workshop.reflect(renderer);
      this.post.render(dt);
      return;
    }
    if (this.rig) this.probe.update(renderer, scene, this.carPosition, scene.environmentIntensity, [this.rig.root, this.particles.group, ...(this.ghostCar ? [this.ghostCar.root] : [])]);
    this.reflection.render(renderer, scene, camera, this.carPosition, this.roadNormal, this.track.road);
    this.post.render(dt);
  }

  private static loadPrefs(query: URLSearchParams): Prefs {
    // Tilt and thumbs are less exact than keys, so touch devices start with help.
    const touch = window.matchMedia('(pointer: coarse)').matches;
    const prefs: Prefs = { offeredCode: false, quality: detectQuality(), livery: 'nordicSlate', number: 0, sponsors: { main: 0, second: 6 }, steer: 'tilt', sensitivity: 1,
      steeringHelp: touch ? 'low' : 'off', brakeHelp: touch ? 'strong' : 'off', assists: true, counter: true, speedBlur: true, engineer: true, map: 'whole', driver: '', vibration: true, sound: true, volume: AUDIO_GAIN.master, music: true,
      race: RACE_DEFAULTS };
    try {
      const saved = JSON.parse(localStorage.getItem(PREFS_KEY) ?? '{}') as Partial<Prefs>;
      if (saved.quality && saved.quality in QUALITY_PRESETS) prefs.quality = saved.quality;
      const livery: unknown = saved.livery;
      if (isLiveryId(livery)) prefs.livery = livery;
      // Older saves hold an index into the ten earlier schemes; 0 was also the untouched default.
      else if (typeof livery === 'number' && livery > 0) prefs.livery = LIVERY_IDS[livery + 3] ?? prefs.livery;
      if (isRaceNumber(saved.number)) prefs.number = saved.number;
      const sponsors = saved.sponsors;
      if (sponsors && isSponsor(sponsors.main) && isSponsor(sponsors.second)) prefs.sponsors = { main: sponsors.main, second: sponsors.second };
      if (saved.steer === 'touch') prefs.steer = 'touch';
      if (typeof saved.dynamicReflections === 'boolean') prefs.dynamicReflections = saved.dynamicReflections;
      if (typeof saved.driver === 'string') prefs.driver = saved.driver;
      if (saved.vibration === false) prefs.vibration = false;
      if (saved.sound === false) prefs.sound = false;
      if (saved.music === false) prefs.music = false;
      if (typeof saved.volume === 'number') prefs.volume = MathUtils.clamp(saved.volume, 0, 1);
      const race = saved.race;
      if (race && RACE_LAPS.some((n) => n === race.laps) && race.level in LEVELS && (race.weather in WEATHER || race.weather === 'changeable')) {
        // Saves from before the choice of opponents get three.
        prefs.race = {
          free: false, opponents: OPPONENTS.some((n) => n === race.opponents) ? race.opponents : 3, laps: race.laps, level: race.level, weather: race.weather, qualifying: race.qualifying,
          format: FORMATS.some((f) => f.id === race.format) ? race.format : RACE_DEFAULTS.format,
          knockoutCars: KNOCKOUT_CARS.includes(race.knockoutCars) ? race.knockoutCars : RACE_DEFAULTS.knockoutCars,
          knockoutStep: KNOCKOUT_STEPS.includes(race.knockoutStep) ? race.knockoutStep : RACE_DEFAULTS.knockoutStep,
          minutes: ENDURANCE_MINUTES.includes(race.minutes) ? race.minutes : RACE_DEFAULTS.minutes,
        };
      }
      if (saved.offeredCode === true) prefs.offeredCode = true;
      if (saved.engineer === false) prefs.engineer = false;
      if (saved.counter === false) prefs.counter = false;
      if (saved.speedBlur === false) prefs.speedBlur = false;
      if (saved.map === 'near') prefs.map = 'near';
      if (isAidLevel(saved.steeringHelp)) prefs.steeringHelp = saved.steeringHelp;
      prefs.brakeHelp = readBrakeLevel(saved.brakeHelp) ?? prefs.brakeHelp;
      if (saved.assists === false) prefs.assists = false;
      if (typeof saved.sensitivity === 'number') prefs.sensitivity = MathUtils.clamp(saved.sensitivity, 0.4, 2.2);
    } catch {
      // Unreadable preferences: defaults are fine.
    }
    const q = query.get('quality');
    if (isQualityName(q)) prefs.quality = q;
    const l = query.get('livery');
    prefs.livery = isLiveryId(l) ? l : LIVERY_IDS[Number(l) - 1] ?? prefs.livery;
    prefs.number ||= LIVERIES[prefs.livery].number;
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
await boot(app, () => new Game(app).start());
