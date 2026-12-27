import { Color, DirectionalLight, FogExp2, HemisphereLight, MathUtils, Matrix4, Quaternion, Vector3, type PerspectiveCamera } from 'three';
import { Articulation } from './cars/Articulation.ts';
import { CarBuilder, type CarRig } from './cars/CarBuilder.ts';
import { GhostCar } from './race/GhostCar.ts';
import { GhostRace, ghostName, type LapResult } from './race/GhostRace.ts';
import { openShareSheet } from './ui/ShareSheet.ts';
import type { Ghost } from './race/Ghost.ts';
import { LIVERIES, LIVERY_IDS, isLiveryId, type LiveryId } from './cars/Liveries.ts';
import { InputManager, type SteerMode } from './controls/InputManager.ts';
import { AssetManager } from './core/AssetManager.ts';
import { Engine } from './core/Engine.ts';
import { detectQuality, isQualityName, QUALITY_PRESETS, type QualityName } from './core/QualityPresets.ts';
import { LapTiming, formatTime } from './physics/LapTiming.ts';
import { TrackSurface } from './physics/TrackSurface.ts';
import { VehiclePhysics } from './physics/VehiclePhysics.ts';
import { CarReflectionProbe } from './shaders/CarReflectionProbe.ts';
import { PlanarReflection } from './shaders/AsphaltPBR.ts';
import { VolumetricSky } from './shaders/VolumetricSky.ts';
import { EnvironmentInstancer } from './track/EnvironmentInstancer.ts';
import { SpaSpline } from './track/SpaSpline.ts';
import { TrackBuilder } from './track/TrackBuilder.ts';
import { DebugDrawer } from './ui/DebugDrawer.ts';
import { HUD } from './ui/HUD.ts';
import './ui/style.css';
import { ParticleSystem } from './vfx/ParticleSystem.ts';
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
  steer: SteerMode;
  sensitivity: number;
  /** Unset until the player chooses; the quality preset decides until then. */
  dynamicReflections?: boolean;
  counter: boolean;
  /** Name put into shared ghosts; empty unless typed by the player. */
  driver: string;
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
    });
    const { renderer, scene, camera } = this.engine;
    this.assets = new AssetManager(renderer);
    this.sky = new VolumetricSky(renderer, preset.cloudOctaves);
    this.track = new TrackBuilder(this.spline, this.surface, this.assets.textures);
    this.scenery = new EnvironmentInstancer(this.spline, this.surface, this.assets.textures);
    this.reflection = new PlanarReflection(this.track.asphaltUniforms);
    this.probe = new CarReflectionProbe(renderer);
    this.post = new PostProcessing(renderer, scene, camera);
    scene.fog = this.fog;
    scene.add(this.sky.mesh, this.track.group, this.scenery.group, this.particles.group, this.hemi, this.sun, this.sun.target);
    this.sun.castShadow = true;
    this.sun.shadow.bias = -0.00025;
    this.sun.shadow.normalBias = 0.025;

    this.hud = new HUD(app, this.spline, this.input);
    this.hud.root.hidden = true;
    this.hud.root.classList.toggle('no-perf', !this.prefs.counter);
    this.race = new GhostRace(this.spline, this.timing, this.car, (result) => this.showResult(result));
    this.hud.onShare = () => this.share(this.lapToShare);
    this.hud.onLivery = (id) => this.setLivery(id);
    this.hud.onReflections = () => this.setDynamicReflections(!this.dynamicReflections);
    app.classList.add('attract');
    // Tilt needs a user gesture for permission, so a session always begins on the slider.
    this.input.steerMode = 'touch';
    this.input.gyro.sensitivity = this.prefs.sensitivity;
    if (window.matchMedia('(pointer: coarse)').matches || query.has('touch')) document.body.classList.add('is-touch');

    this.drawer = new DebugDrawer(app, {
      livery: this.prefs.livery, quality: this.prefs.quality, cameras: CAMERAS, steer: 'touch', sensitivity: this.prefs.sensitivity,
      dynamicReflections: this.dynamicReflections, counter: this.prefs.counter,
    }, {
      weather: (id, instant) => {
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
      assists: (on) => (this.car.assists = on),
      autopilot: (on) => (this.input.autopilotOn = on),
      dynamicResolution: (on) => {
        this.engine.dynamicResolution = on;
        this.engine.setPreset(QUALITY_PRESETS[this.prefs.quality]);
      },
    });

    this.input.onAction((action) => {
      if (this.attract) return;
      if (action === 'camera') this.setCamera(CAMERAS[(CAMERAS.findIndex((c) => c.id === this.cameraId) + 1) % CAMERAS.length]!.id);
      else if (action === 'reset') this.resetToTrack();
      else if (action === 'panel') this.drawer.toggle();
      else if (action === 'pause') this.engine.paused = !this.engine.paused;
    });

    const weather = query.get('weather');
    if (weather && weather in WEATHER) this.weather.snap(weather as WeatherId);
    this.applyQuality();
  }

  async start(): Promise<void> {
    const [glb, sceneryGlb] = await Promise.all([this.assets.loadModel('f1_car_base.glb'), this.assets.loadModel('spa_track.glb')]);
    this.rig = CarBuilder.build(glb, this.assets.textures.brushedNormal);
    this.rig.livery.apply(LIVERIES[this.prefs.livery]);
    this.hud.setLivery(this.prefs.livery);
    this.ghostCar = new GhostCar(this.spline, this.rig.root);
    this.articulation = new Articulation(this.rig);
    this.engine.scene.add(this.rig.root, this.ghostCar.root);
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
    this.hud.announce(result.message, 8, result.good ? 'good' : 'info');
    if (!result.share) return;
    this.lapToShare = result.share;
    this.hud.offerShare();
  }

  /** Pauses the game while the sheet is open. */
  private share(lap: Ghost | null): void {
    if (!lap || document.querySelector('.sheet')) return;
    const wasPaused = this.engine.paused;
    this.engine.paused = true;
    openShareSheet(this.app, {
      lap,
      name: this.prefs.driver,
      link: (name) => this.race.link(lap, name),
      closed: (name) => {
        this.prefs.driver = name;
        this.savePrefs();
        this.engine.paused = wasPaused;
      },
    });
  }

  private updateGhost(): void {
    if (!this.ghostCar) return;
    const pose = this.attract ? null : this.race.position();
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
    const button = (label: string, primary: boolean, run: () => void): void => {
      const b = document.createElement('button');
      b.textContent = label;
      if (primary) b.className = 'primary';
      b.addEventListener('click', () => {
        run();
        overlay.remove();
        this.begin();
      });
      actions.appendChild(b);
      if (primary) b.focus();
    };
    if (touch && this.input.gyro.status !== 'unsupported') {
      button('Drive with tilt', true, () => void this.setSteer('tilt'));
      button('Drive with touch', false, () => void this.setSteer('touch'));
    } else {
      button('Drive', true, () => undefined);
    }
    this.app.appendChild(overlay);
  }

  private begin(): void {
    this.attract = false;
    this.app.classList.remove('attract');
    this.input.autopilotOn = false;
    this.hud.root.hidden = false;
    this.setCamera('chase');
    this.placeOnGrid();
  }

  private placeOnGrid(): void {
    this.car.reset(GRID_S, GRID_LAT);
    this.timing.restart(this.car.projection.s);
    this.chaseReady = false;
  }

  /** Puts the car back on the racing line where it left the road. */
  private resetToTrack(): void {
    const s = this.car.projection.s;
    this.car.reset(s, this.car.inPitLane ? 0 : this.car.frame.racingLine);
    this.timing.lapValid = false;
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
    this.particles.setQuality(p.particleScale, p.rainDrops);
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
    this.weather.update(dt);
    const grip = 1 - 0.36 * this.surface.condition.wetness * (1 - 0.8 * this.surface.condition.dryLine);
    if (this.input.autopilotOn && Math.abs(grip - this.solvedGrip) > 0.03) {
      this.solvedGrip = grip;
      this.input.autopilot.solve(grip);
    }
    this.car.step(dt, this.input.update(dt, this.car));
    if (!this.attract) {
      this.timing.update(dt, this.car);
      this.race.update(this.car, { weather: this.weather.state, livery: this.prefs.livery, autopilot: this.input.autopilotOn });
    }
    if (this.car.inPitLane && this.car.speed < 0.5) this.car.freshTyres();
    this.particles.advance(dt);
    this.particles.emit(dt, this.car);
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
    this.articulation.update(dt, car, alpha, weather.wetTyres);
    this.rig.driver.visible = this.cameraId !== 'cockpit';

    // The slider only gives way once the sensor really delivers data.
    document.body.classList.toggle('tilt', this.input.steerMode === 'tilt' && this.input.gyro.status === 'active');

    this.updateCamera(dt);
    this.updateGhost();
    this.updateLighting(dt);

    const c = this.surface.condition;
    const u = this.track.asphaltUniforms;
    u.uWetness.value = c.wetness;
    u.uPuddles.value = c.puddles;
    u.uDryLine.value = c.dryLine;
    u.uRain.value = weather.rain;
    u.uTime.value = (u.uTime.value + dt) % 1000;
    this.track.setWetness(c.wetness);
    this.scenery.setWetness(c.wetness);
    this.scenery.setGloom(weather.storm);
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
    this.particles.update(dt, weather.rain, this.particleLight, this.cameraVelocity.x, this.cameraVelocity.z);

    const onboard = this.cameraId === 'cockpit' || this.cameraId === 'tcam';
    const speed = MathUtils.clamp(car.speed / 85, 0, 1);
    this.post.updateVisor(dt, weather.rain * (onboard ? 1 : 0.22), onboard ? speed : 0);
    if (!this.attract) this.hud.update(dt, car, this.timing, this.race.gap(car.projection.s));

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
    this.fog.density = weather.fogDensity;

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
    cam.up.set(0, 1, 0);
    if (this.cameraId === 'chase') {
      if (!this.chaseReady) this.chaseYaw = yaw;
      // Trail the direction of travel slightly, so slides are visible.
      const slip = speed > 6 ? Math.atan2(car.w, Math.max(car.u, 1)) : 0;
      let diff = yaw - slip * 0.5 - this.chaseYaw;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      this.chaseYaw += diff * (1 - Math.exp(-dt * 7.5));
      const back = 5.6 + speed * 0.012;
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
      this.v1.y = roadY + 1.75;
      if (!this.chaseReady) this.chasePosition.copy(this.v1);
      this.chasePosition.x = this.v1.x;
      this.chasePosition.z = this.v1.z;
      this.chasePosition.y += (this.v1.y - this.chasePosition.y) * (1 - Math.exp(-dt * 16));
      this.chaseReady = true;
      cam.position.copy(this.chasePosition);
      this.v2.set(p.x + sin * 4.5, p.y + 1.02 + (car.pose.gradX * sin + car.pose.gradZ * cos) * 4.5, p.z + cos * 4.5);
      cam.lookAt(this.v2);
      fov = 56 + 17 * MathUtils.smoothstep(speed, 10, 92);
    } else if (this.cameraId === 'tcam' || this.cameraId === 'cockpit') {
      const cockpit = this.cameraId === 'cockpit';
      const body = this.rig!.body;
      body.updateWorldMatrix(true, false);
      cam.position.set(0, cockpit ? 0.79 : 1.16, cockpit ? 0.03 : -0.5).applyMatrix4(body.matrixWorld);
      this.v1.set(0, cockpit ? 0.66 : 0.72, cockpit ? 6 : 7).applyMatrix4(body.matrixWorld);
      cam.up.set(0, 1, 0).applyQuaternion(body.getWorldQuaternion(this.quat));
      cam.lookAt(this.v1);
      fov = (cockpit ? 68 : 62) + 8 * MathUtils.smoothstep(speed, 10, 92);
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
    if (Math.abs(cam.fov - fov) > 0.01) {
      cam.fov = fov;
      cam.updateProjectionMatrix();
    }
    cam.updateMatrixWorld();
  }

  private render(dt: number): void {
    const { renderer, scene, camera } = this.engine;
    if (this.rig) this.probe.update(renderer, scene, this.carPosition, scene.environmentIntensity, [this.rig.root, this.particles.group, ...(this.ghostCar ? [this.ghostCar.root] : [])]);
    this.reflection.render(renderer, scene, camera, this.carPosition, this.roadNormal, this.track.road);
    this.post.render(dt);
  }

  private static loadPrefs(query: URLSearchParams): Prefs {
    const prefs: Prefs = { quality: detectQuality(), livery: 'nordicSlate', steer: 'touch', sensitivity: 1, counter: true, driver: '' };
    try {
      const saved = JSON.parse(localStorage.getItem(PREFS_KEY) ?? '{}') as Partial<Prefs>;
      if (saved.quality && saved.quality in QUALITY_PRESETS) prefs.quality = saved.quality;
      const livery: unknown = saved.livery;
      if (isLiveryId(livery)) prefs.livery = livery;
      // Older saves hold an index into the ten earlier schemes; 0 was also the untouched default.
      else if (typeof livery === 'number' && livery > 0) prefs.livery = LIVERY_IDS[livery + 3] ?? prefs.livery;
      if (saved.steer === 'tilt') prefs.steer = 'tilt';
      if (typeof saved.dynamicReflections === 'boolean') prefs.dynamicReflections = saved.dynamicReflections;
      if (typeof saved.driver === 'string') prefs.driver = saved.driver;
      if (saved.counter === false) prefs.counter = false;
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
