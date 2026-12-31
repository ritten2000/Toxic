import { ACESFilmicToneMapping, HalfFloatType, LinearFilter, ShaderMaterial, Vector2, WebGLRenderTarget, type PerspectiveCamera, type Scene, type WebGLRenderer } from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { FullScreenQuad, Pass } from 'three/examples/jsm/postprocessing/Pass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';

const VERTEX = 'varying vec2 vUv;\nvoid main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
/** The glow of daylight; places with neon ask for more. */
export const BLOOM = { threshold: 0.85, strength: 0.2, radius: 0.65 } as const;

/** What the lens does: a soft edge that grows with speed, water on the glass, a thin mist, warm colours and darker corners. */
class LensPass extends Pass {
  private readonly small: readonly [WebGLRenderTarget, WebGLRenderTarget];
  private readonly quad = new FullScreenQuad();
  private readonly shrink: ShaderMaterial;
  private readonly gauss: ShaderMaterial;
  readonly mix: ShaderMaterial;

  constructor() {
    super();
    const small = (): WebGLRenderTarget => new WebGLRenderTarget(4, 4, { type: HalfFloatType, depthBuffer: false, minFilter: LinearFilter, magFilter: LinearFilter });
    this.small = [small(), small()];
    const make = (uniforms: ShaderMaterial['uniforms'], fragmentShader: string): ShaderMaterial => new ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader, depthTest: false, depthWrite: false });
    this.shrink = make({ uMap: { value: null }, uStep: { value: new Vector2() } }, /* glsl */ `
      uniform sampler2D uMap;
      uniform vec2 uStep;
      varying vec2 vUv;
      void main() {
        // Very bright spots are held back, or they flicker.
        vec3 sum = vec3(0.0);
        for (int i = 0; i < 4; i++) sum += min(texture2D(uMap, vUv + uStep * (vec2(mod(float(i), 2.0), floor(float(i) / 2.0)) * 2.0 - 1.0)).rgb, vec3(6.0));
        gl_FragColor = vec4(sum * 0.25, 1.0);
      }`);
    this.gauss = make({ uMap: { value: null }, uStep: { value: new Vector2() } }, /* glsl */ `
      uniform sampler2D uMap;
      uniform vec2 uStep;
      varying vec2 vUv;
      void main() {
        vec3 c = texture2D(uMap, vUv).rgb * 0.19648;
        c += (texture2D(uMap, vUv + uStep * 1.41176).rgb + texture2D(uMap, vUv - uStep * 1.41176).rgb) * 0.29691;
        c += (texture2D(uMap, vUv + uStep * 3.29412).rgb + texture2D(uMap, vUv - uStep * 3.29412).rgb) * 0.09447;
        c += (texture2D(uMap, vUv + uStep * 5.17647).rgb + texture2D(uMap, vUv - uStep * 5.17647).rgb) * 0.01038;
        gl_FragColor = vec4(c, 1.0);
      }`);
    this.mix = make({ uSharp: { value: null }, uSoft: { value: this.small[0].texture }, uEdge: { value: 0 }, uWarm: { value: 0 }, uWet: { value: 0 }, uTime: { value: 0 }, uAspect: { value: 2 }, uFlash: { value: 0 } }, /* glsl */ `
      uniform sampler2D uSharp, uSoft;
      uniform float uEdge, uWarm, uWet, uTime, uAspect, uFlash;
      varying vec2 vUv;
      vec3 dice(vec2 p) { return fract(sin(vec3(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)), dot(p, vec2(419.2, 371.9)))) * 43758.5453); }
      /** Which way the drops of one size bend the light. */
      vec2 drops(float many, float slide) {
        vec2 p = vec2(vUv.x * uAspect, vUv.y + uTime * slide) * many;
        p.y += dice(vec2(floor(p.x), 3.0)).x * 9.0;
        vec2 cell = floor(p);
        vec3 h = dice(cell);
        // Most places stay dry, or nobody sees the road.
        float r = (0.09 + 0.25 * h.z * h.z) * smoothstep(0.0, 0.3, uWet - 0.15 - 2.6 * dice(cell + 7.0).x);
        vec2 d = (fract(p) - 0.5 - (h.xy - 0.5) * 0.4) * vec2(1.0, 0.8);
        float q = dot(d, d) / max(r * r, 1e-5);
        return q < 1.0 ? d / max(r, 1e-3) * smoothstep(1.0, 0.55, q) : vec2(0.0);
      }
      void main() {
        vec2 bent = uWet > 0.01 ? drops(9.0, 0.09) + drops(17.0, 0.03) : vec2(0.0);
        vec3 soft = texture2D(uSoft, vUv).rgb;
        // The kart and the road ahead of it stay sharp.
        vec2 d = (vUv - vec2(0.5, 0.44)) * vec2(1.75, 1.5);
        float edge = smoothstep(0.42, 1.0, length(d)) * uEdge;
        vec3 c = mix(texture2D(uSharp, clamp(vUv - bent * 0.075, 0.0, 1.0)).rgb, soft, edge * (1.0 - min(1.0, 4.0 * dot(bent, bent))));
        c *= 1.0 + 0.28 * bent.y;
        // A mist filter: what is light runs a little into what is dark, and nothing loses its edge.
        c = mix(c, max(c, soft), 0.03 + 0.07 * uWarm);
        // An old film stock: amber in the light, a trace of blue left in the shade.
        float light = smoothstep(0.03, 0.55, dot(c, vec3(0.2126, 0.7152, 0.0722)));
        c *= mix(vec3(1.0), mix(vec3(0.985, 0.995, 1.03), vec3(1.05, 1.0, 0.9), light), uWarm);
        // The glow lifts the black a little too much: this puts it back.
        c *= mix(0.66, 1.0, smoothstep(0.0, 0.32, dot(c, vec3(0.2126, 0.7152, 0.0722))));
        c = max(vec3(0.0), mix(vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))), c, 1.0 + 0.12 * uWarm));
        c = c * (1.0 + 0.45 * uFlash) + soft * 0.18 * uFlash;
        gl_FragColor = vec4(c * (1.0 - 0.24 * smoothstep(0.55, 1.35, length(d))), 1.0);
      }`);
  }

  override setSize(width: number, height: number): void {
    for (const target of this.small) target.setSize(Math.max(1, Math.round(width / 4)), Math.max(1, Math.round(height / 4)));
    (this.shrink.uniforms.uStep!.value as Vector2).set(1 / width, 1 / height);
    this.mix.uniforms.uAspect!.value = width / height;
  }

  private draw(renderer: WebGLRenderer, material: ShaderMaterial, target: WebGLRenderTarget | null): void {
    this.quad.material = material;
    renderer.setRenderTarget(target);
    this.quad.render(renderer);
  }

  override render(renderer: WebGLRenderer, writeBuffer: WebGLRenderTarget, readBuffer: WebGLRenderTarget): void {
    const { small, gauss } = this;
    this.shrink.uniforms.uMap!.value = this.mix.uniforms.uSharp!.value = readBuffer.texture;
    this.draw(renderer, this.shrink, small[0]);
    const step = gauss.uniforms.uStep!.value as Vector2;
    for (const wide of [1, 2]) {
      gauss.uniforms.uMap!.value = small[0].texture;
      step.set(wide / small[0].width, 0);
      this.draw(renderer, gauss, small[1]);
      gauss.uniforms.uMap!.value = small[1].texture;
      step.set(0, wide / small[0].height);
      this.draw(renderer, gauss, small[0]);
    }
    this.draw(renderer, this.mix, this.renderToScreen ? null : writeBuffer);
  }

  override dispose(): void {
    for (const target of this.small) target.dispose();
    for (const material of [this.shrink, this.gauss, this.mix]) material.dispose();
    this.quad.dispose();
  }
}

/** The film the kart world is shot on: scene, bloom, lens, and ACES at the end. */
export class KartFilm {
  /** Off draws straight to the screen. */
  enabled = true;
  /** Water on the glass, 0..1, and the clock it runs down by. */
  wet = 0;
  time = 0;
  /** A moment of too much light, 0..1. */
  flash = 0;
  private readonly renderer: WebGLRenderer;
  private readonly composer: EffectComposer;
  private readonly bloom = new UnrealBloomPass(new Vector2(4, 4), BLOOM.strength, BLOOM.radius, BLOOM.threshold);
  private readonly lens = new LensPass();
  private readonly size = new Vector2();
  private width = 0;
  private height = 0;

  constructor(renderer: WebGLRenderer, scene: Scene, camera: PerspectiveCamera, samples: number) {
    this.renderer = renderer;
    renderer.toneMapping = ACESFilmicToneMapping;
    this.composer = new EffectComposer(renderer, new WebGLRenderTarget(4, 4, { type: HalfFloatType, samples }));
    // Two passes swap the buffers, so the scene always lands in the second: only that one needs smooth edges.
    this.composer.renderTarget1.samples = 0;
    this.composer.renderTarget1.depthBuffer = false;
    this.composer.setPixelRatio(1);
    // A lamp of a few pixels would flicker in the glow.
    const pick = this.bloom.materialHighPassFilter;
    pick.fragmentShader = pick.fragmentShader.replace('vec4 texel = texture2D( tDiffuse, vUv );', 'vec4 texel = min( texture2D( tDiffuse, vUv ), vec4( 8.0 ) );');
    for (const pass of [new RenderPass(scene, camera), this.bloom, this.lens, new OutputPass()]) this.composer.addPass(pass);
  }

  /** `edge` 0..1 is how far the sides of the picture are blurred, `glow` the strength of the bloom, `warm` 0..1 the golden hour. */
  render(scene: Scene, camera: PerspectiveCamera, edge: number, glow: number, warm: number): void {
    const { renderer, composer, size, lens } = this;
    if (!this.enabled) {
      renderer.render(scene, camera);
      return;
    }
    renderer.getDrawingBufferSize(size);
    if (this.width !== size.x || this.height !== size.y) {
      this.width = size.x;
      this.height = size.y;
      composer.setSize(size.x, size.y);
      // The glow is wide and soft: a quarter of the picture is plenty, and four times less work for a phone.
      this.bloom.setSize(size.x / 2, size.y / 2);
    }
    this.bloom.strength = glow;
    const { uEdge, uWarm, uWet, uTime } = lens.mix.uniforms;
    lens.mix.uniforms.uFlash!.value = this.flash;
    uEdge!.value = edge;
    uWarm!.value = warm;
    uWet!.value = this.wet;
    uTime!.value = this.time;
    composer.render(0);
  }
}
