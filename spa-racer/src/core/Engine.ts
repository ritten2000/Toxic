import { ACESFilmicToneMapping, PCFShadowMap, PerspectiveCamera, Scene, ShaderChunk, SRGBColorSpace, WebGLRenderer } from 'three';
import type { QualityPreset } from './QualityPresets.ts';

export const FIXED_DT = 1 / 120;
const MAX_STEPS = 12;

export interface EngineHooks {
  /** Runs at exactly 120 Hz. */
  fixedUpdate(dt: number): void;
  /** Runs once per displayed frame; alpha interpolates between the last two physics states. */
  frameUpdate(dt: number, alpha: number): void;
  render(dt: number): void;
  resize(width: number, height: number, dpr: number): void;
  /** The loop stopped or started: pause, hidden page or a lost graphics context. */
  running(on: boolean): void;
  /** The browser took the graphics memory away, for example after a long time in the background. */
  contextLost(): void;
  /** The context is back, but everything drawn into textures is gone and must be rebuilt here. */
  contextRestored(): void;
}

/** Every reason to stand still. The loop runs only while there is none. */
export type HoldReason = 'user' | 'sheet' | 'context';

// One point that is brighter than bright, a splinter seen edge-on for instance, would flood the whole picture through the bloom.
ShaderChunk.opaque_fragment = `outgoingLight = min(outgoingLight, vec3(40.0));
if (!(dot(outgoingLight, vec3(1.0)) >= 0.0)) outgoingLight = diffuseColor.rgb;
${ShaderChunk.opaque_fragment}`;

/** Renderer, main loop and resolution management. */
export class Engine {
  readonly renderer: WebGLRenderer;
  readonly scene = new Scene();
  readonly camera = new PerspectiveCamera(62, 1, 0.12, 6500);
  fps = 60;
  /** Smoothed CPU time for one frame, ms. */
  cpuMs = 0;
  /** Current dynamic-resolution factor on top of the DPR cap. */
  dprScale = 1;
  dynamicResolution = true;
  /** Good windows in a row before the picture gets sharper, and windows since it last did. */
  private patience = 12;
  private sinceUp = 99;

  private readonly hooks: EngineHooks;
  private readonly container: HTMLElement;
  private readonly holds = new Set<HoldReason>();
  private preset: QualityPreset;
  private started = false;
  private looping = false;
  private stillFrame = 0;
  private accumulator = 0;
  private last = 0;
  private windowTime = 0;
  private windowFrames = 0;
  private goodWindows = 0;

  constructor(container: HTMLElement, preset: QualityPreset, hooks: EngineHooks) {
    this.container = container;
    this.preset = preset;
    this.hooks = hooks;
    this.renderer = new WebGLRenderer({
      antialias: !preset.postProcessing,
      powerPreference: 'high-performance',
      stencil: false,
    });
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.toneMapping = ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1;
    this.renderer.shadowMap.enabled = true;
    // PCFShadowMap is the soft, hardware-filtered variant; r182+ removed the separate PCFSoftShadowMap.
    this.renderer.shadowMap.type = PCFShadowMap;
    this.renderer.info.autoReset = false;
    const canvas = this.renderer.domElement;
    container.appendChild(canvas);
    // Three.js registered its own listeners first: it keeps the context restorable and resets its GL state.
    canvas.addEventListener('webglcontextlost', this.onContextLost);
    canvas.addEventListener('webglcontextrestored', this.onContextRestored);
    window.addEventListener('resize', this.resize);
    window.addEventListener('orientationchange', this.resize);
    document.addEventListener('visibilitychange', this.sync);
  }

  /** Gives everything on the graphics chip back at once; only useful just before the page is loaded again. */
  release(): void {
    const canvas = this.renderer.domElement;
    canvas.removeEventListener('webglcontextlost', this.onContextLost);
    canvas.removeEventListener('webglcontextrestored', this.onContextRestored);
    window.removeEventListener('resize', this.resize);
    window.removeEventListener('orientationchange', this.resize);
    document.removeEventListener('visibilitychange', this.sync);
    this.started = this.looping = false;
    this.renderer.setAnimationLoop(null);
    cancelAnimationFrame(this.stillFrame);
    this.renderer.forceContextLoss();
    canvas.width = canvas.height = 1;
    canvas.remove();
  }

  get paused(): boolean {
    return this.holds.size > 0;
  }

  held(reason: HoldReason): boolean {
    return this.holds.has(reason);
  }

  /** Stops the loop for a reason, or takes that reason away. */
  hold(reason: HoldReason, on: boolean): void {
    if (on) this.holds.add(reason);
    else this.holds.delete(reason);
    this.sync();
  }

  setPreset(preset: QualityPreset): void {
    this.preset = preset;
    this.dprScale = 1;
    this.resize();
  }

  readonly resize = (): void => {
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, this.preset.maxDpr) * this.dprScale;
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.hooks.resize(w, h, dpr);
    this.invalidate();
  };

  start(): void {
    this.started = true;
    this.resize();
    this.sync();
  }

  /** Redraws the still picture once while the loop is stopped, after a resize or a changed setting. */
  invalidate(): void {
    if (!this.started || this.looping || this.stillFrame !== 0 || this.holds.has('context') || document.hidden) return;
    this.stillFrame = requestAnimationFrame(() => {
      this.stillFrame = 0;
      if (this.looping || this.holds.has('context')) return;
      this.draw(0);
    });
  }

  /** Brings the animation loop in line with the holds and the page visibility. */
  private readonly sync = (): void => {
    if (!this.started) return;
    const run = this.holds.size === 0 && !document.hidden;
    if (run === this.looping) return;
    this.looping = run;
    this.last = 0;
    this.windowTime = 0;
    this.windowFrames = 0;
    if (run && this.stillFrame !== 0) {
      cancelAnimationFrame(this.stillFrame);
      this.stillFrame = 0;
    }
    // Without a callback no frame is requested at all: no GPU work, no battery drain.
    this.renderer.setAnimationLoop(run ? this.tick : null);
    this.hooks.running(run);
    if (!run) this.invalidate();
  };

  private readonly onContextLost = (event: Event): void => {
    event.preventDefault();
    this.hold('context', true);
    this.hooks.contextLost();
  };

  private readonly onContextRestored = (): void => {
    this.hooks.contextRestored();
    this.resize();
    this.hold('context', false);
    this.invalidate();
  };

  private readonly tick = (now: number): void => {
    if (this.last === 0) {
      this.last = now;
      return;
    }
    const raw = (now - this.last) / 1000;
    this.last = now;
    const dt = Math.min(raw, 0.1);
    const begin = performance.now();
    // Resizing clears the canvas, so it must happen before this frame is drawn, never after.
    this.measure(raw);

    this.accumulator += dt;
    let steps = 0;
    // A hook may stop the loop halfway, for example when the race ends.
    while (this.accumulator >= FIXED_DT && steps < MAX_STEPS && this.looping) {
      this.hooks.fixedUpdate(FIXED_DT);
      this.accumulator -= FIXED_DT;
      steps++;
    }
    // Too slow to keep up: drop the debt instead of spiralling.
    if (steps === MAX_STEPS) this.accumulator = 0;
    this.draw(dt);
    this.cpuMs += (performance.now() - begin - this.cpuMs) * 0.05;
  };

  private draw(dt: number): void {
    this.hooks.frameUpdate(dt, Math.min(1, this.accumulator / FIXED_DT));
    this.renderer.info.reset();
    this.hooks.render(dt);
  }

  /** Half-second windows: shed resolution quickly, regain it cautiously. */
  private measure(raw: number): void {
    this.windowTime += raw;
    this.windowFrames++;
    if (this.windowTime < 0.5) return;
    this.fps = this.windowFrames / this.windowTime;
    this.windowTime = 0;
    this.windowFrames = 0;
    if (!this.dynamicResolution) return;
    const before = this.dprScale;
    this.sinceUp++;
    if (this.fps < 54) {
      // Too much right after it got sharper: every change is a hitch of its own, so it waits longer before it tries again.
      if (this.sinceUp < 8 && this.dprScale < 1) this.patience = Math.min(120, this.patience * 2);
      this.sinceUp = 99;
      this.goodWindows = 0;
      this.dprScale = Math.max(this.preset.minDprScale, this.dprScale - 0.1);
    } else if (this.fps > 58.5 && this.dprScale < 1) {
      if (++this.goodWindows >= this.patience) {
        this.goodWindows = this.sinceUp = 0;
        this.dprScale = Math.min(1, this.dprScale + 0.05);
      }
    }
    if (before !== this.dprScale) this.resize();
  }
}
