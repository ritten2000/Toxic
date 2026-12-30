import { HalfFloatType, Vector2, WebGLRenderTarget, type PerspectiveCamera, type Scene, type WebGLRenderer } from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import type { QualityPreset } from '../core/QualityPresets.ts';
import { VisorRainShader } from '../shaders/VisorRain.ts';

/** Scene radiance stays below this, so only sparks, hot discs, LEDs and sun glints bloom. */
export const BLOOM_THRESHOLD = 1.35;

/** HDR chain: scene -> bloom -> visor rain -> ACES + sRGB. The Mobile preset renders directly. */
export class PostProcessing {
  readonly bloom: UnrealBloomPass;
  private readonly renderer: WebGLRenderer;
  private scene: Scene;
  private camera: PerspectiveCamera;
  private pass: RenderPass | null = null;
  private readonly visor: ShaderPass;
  private composer: EffectComposer | null = null;
  private samples = -1;
  private enabled = false;
  private wipe = 0;

  constructor(renderer: WebGLRenderer, scene: Scene, camera: PerspectiveCamera) {
    this.renderer = renderer;
    this.scene = scene;
    this.camera = camera;
    this.bloom = new UnrealBloomPass(new Vector2(256, 256), 0.4, 0.5, BLOOM_THRESHOLD);
    // Luminance alone hardly sees red: a lit red or green lamp counts by how far it stands out from blue.
    const pick = this.bloom.materialHighPassFilter;
    pick.fragmentShader = pick.fragmentShader.replace('float v = luminance( texel.xyz );',
      'float v = max( luminance( texel.xyz ), max( texel.r, texel.g ) - texel.b );');
    this.visor = new ShaderPass(VisorRainShader);
    this.visor.enabled = false;
  }

  /** What is drawn from now on. */
  show(scene: Scene, camera: PerspectiveCamera): void {
    this.scene = scene;
    this.camera = camera;
    if (this.pass) Object.assign(this.pass, { scene, camera });
  }

  apply(preset: QualityPreset): void {
    this.enabled = preset.postProcessing;
    this.bloom.enabled = preset.bloom;
    if (!this.enabled || (this.composer && this.samples === preset.msaaSamples)) return;
    this.composer?.dispose();
    this.samples = preset.msaaSamples;
    const size = this.renderer.getDrawingBufferSize(new Vector2());
    const target = new WebGLRenderTarget(size.x, size.y, { type: HalfFloatType, samples: preset.msaaSamples });
    this.composer = new EffectComposer(this.renderer, target);
    this.composer.addPass((this.pass = new RenderPass(this.scene, this.camera)));
    this.composer.addPass(this.bloom);
    this.composer.addPass(this.visor);
    this.composer.addPass(new OutputPass());
  }

  resize(width: number, height: number, dpr: number): void {
    if (!this.composer) return;
    this.composer.setPixelRatio(dpr);
    this.composer.setSize(width, height);
    this.visor.uniforms.uAspect!.value = width / height;
  }

  /** `amount` is water reaching the lens, `speed` 0..1 drives the drops and `rush` 0..1 the motion blur. */
  updateVisor(dt: number, amount: number, speed: number, rush: number): void {
    const u = this.visor.uniforms;
    u.uTime!.value += dt;
    u.uAmount!.value += (amount - u.uAmount!.value) * (1 - Math.exp(-dt * 1.5));
    u.uSpeed!.value = speed;
    u.uRush!.value = rush;
    this.visor.enabled = u.uAmount!.value > 0.01 || rush > 0.02;
    this.wipe = (this.wipe + dt) % 7;
    u.uWipe!.value = this.wipe < 1.6 ? this.wipe * 1.2 : 2;
  }

  render(dt: number): void {
    if (this.enabled && this.composer) this.composer.render(dt);
    else this.renderer.render(this.scene, this.camera);
  }
}
