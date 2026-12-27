import { ACESFilmicToneMapping, PCFShadowMap, PerspectiveCamera, Scene, SRGBColorSpace, WebGLRenderer } from 'three';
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
}

/** Renderer, main loop and resolution management. */
export class Engine {
  readonly renderer: WebGLRenderer;
  readonly scene = new Scene();
  readonly camera = new PerspectiveCamera(62, 1, 0.12, 6500);
  paused = false;
  fps = 60;
  /** Smoothed CPU time for one frame, ms. */
  cpuMs = 0;
  /** Current dynamic-resolution factor on top of the DPR cap. */
  dprScale = 1;
  dynamicResolution = true;

  private readonly hooks: EngineHooks;
  private readonly container: HTMLElement;
  private preset: QualityPreset;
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
    container.appendChild(this.renderer.domElement);
    window.addEventListener('resize', this.resize);
    window.addEventListener('orientationchange', this.resize);
    document.addEventListener('visibilitychange', () => {
      this.last = 0;
    });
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
  };

  start(): void {
    this.resize();
    this.renderer.setAnimationLoop(this.tick);
  }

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

    if (!this.paused) {
      this.accumulator += dt;
      let steps = 0;
      while (this.accumulator >= FIXED_DT && steps < MAX_STEPS) {
        this.hooks.fixedUpdate(FIXED_DT);
        this.accumulator -= FIXED_DT;
        steps++;
      }
      // Too slow to keep up: drop the debt instead of spiralling.
      if (steps === MAX_STEPS) this.accumulator = 0;
    }
    this.hooks.frameUpdate(this.paused ? 0 : dt, this.accumulator / FIXED_DT);
    this.renderer.info.reset();
    this.hooks.render(dt);
    this.cpuMs += (performance.now() - begin - this.cpuMs) * 0.05;
  };

  /** Half-second windows: shed resolution quickly, regain it cautiously. */
  private measure(raw: number): void {
    this.windowTime += raw;
    this.windowFrames++;
    if (this.windowTime < 0.5) return;
    this.fps = this.windowFrames / this.windowTime;
    this.windowTime = 0;
    this.windowFrames = 0;
    if (!this.dynamicResolution || this.paused || document.hidden) return;
    const before = this.dprScale;
    if (this.fps < 54) {
      this.goodWindows = 0;
      this.dprScale = Math.max(this.preset.minDprScale, this.dprScale - 0.1);
    } else if (this.fps > 58.5 && this.dprScale < 1) {
      if (++this.goodWindows >= 12) {
        this.goodWindows = 0;
        this.dprScale = Math.min(1, this.dprScale + 0.05);
      }
    }
    if (before !== this.dprScale) this.resize();
  }
}
