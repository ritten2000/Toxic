import { ACESFilmicToneMapping, Color, HalfFloatType, LinearFilter, Matrix4, ShaderMaterial, Vector2, Vector3, WebGLRenderTarget, type PerspectiveCamera, type Scene, type WebGLRenderer } from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { FullScreenQuad, Pass } from 'three/examples/jsm/postprocessing/Pass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import type { Rush } from './KartFeel.ts';
import { KartGrade } from './KartGrade.ts';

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
    this.mix = make({ uSharp: { value: null }, uSoft: { value: this.small[0].texture }, uEdge: { value: 0 }, uWarm: { value: 0 }, uWet: { value: 0 }, uTime: { value: 0 }, uAspect: { value: 2 }, uFlash: { value: 0 }, uBack: { value: new Matrix4() }, uRay: { value: new Vector2(1, 1) }, uUp: { value: new Vector3(0, 1, 0) }, uHigh: { value: 1.2 }, uFocus: { value: new Vector2(0.5, 0.5) }, uShutter: { value: 0 }, uRadial: { value: 0 }, uLines: { value: 0 }, uShade: { value: new Color(1, 1, 1) }, uLight: { value: new Color(1, 1, 1) }, uContrast: { value: 1 }, uColour: { value: 1 } }, /* glsl */ `
      uniform sampler2D uSharp, uSoft;
      uniform float uEdge, uWarm, uWet, uTime, uAspect, uFlash, uHigh, uShutter, uRadial, uLines, uContrast, uColour;
      uniform vec3 uShade, uLight;
      uniform mat4 uBack;
      uniform vec2 uRay, uFocus;
      uniform vec3 uUp;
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
      /**
       * How far what is seen here has moved since the last picture. The depth is not read back from the graphics chip, which
       * would cost a phone too much memory: the road is a floor and what stands beside it a wall on either side.
       */
      vec2 velocity() {
        vec3 ray = vec3((vUv * 2.0 - 1.0) * uRay, -1.0);
        vec3 right = normalize(cross(vec3(0.0, 0.0, -1.0), uUp));
        float floor_ = uHigh / max(-dot(ray, uUp), 1e-3);
        float wall = 6.0 / max(abs(dot(ray, right)), 1e-3);
        vec4 was = uBack * vec4(ray * min(min(floor_, wall), 90.0), 1.0);
        vec2 way = was.w > 0.05 ? (vUv - (was.xy / was.w * 0.5 + 0.5)) * uShutter : vec2(0.0);
        return way * min(1.0, 0.075 / max(length(way), 1e-5));
      }
      /** Thin threads of light that shoot out from where the kart goes to. */
      float lines(vec2 from) {
        from.x *= uAspect;
        float far = length(from);
        float turn = atan(from.y, from.x) * 24.0;
        float beat = floor(uTime * 15.0);
        float sum = 0.0;
        for (int i = 0; i < 2; i++) {
          float at = turn * (1.0 + float(i) * 0.7) + float(i) * 5.0;
          vec3 h = dice(vec2(floor(at), beat + float(i) * 31.0));
          float wide = 0.05 + 0.13 * h.y;
          float start = 0.62 + 0.4 * h.z;
          sum += step(0.72, h.x) * (1.0 - smoothstep(wide * 0.3, wide, abs(fract(at) - 0.5))) * smoothstep(start, start + 0.3, far);
        }
        return sum;
      }
      void main() {
        vec2 bent = uWet > 0.01 ? drops(9.0, 0.09) + drops(17.0, 0.03) : vec2(0.0);
        vec3 soft = texture2D(uSoft, vUv).rgb;
        // The kart and the road ahead of it stay sharp.
        vec2 d = (vUv - vec2(0.5, 0.44)) * vec2(1.75, 1.5);
        float edge = smoothstep(0.42, 1.0, length(d)) * uEdge;
        vec3 c = mix(texture2D(uSharp, clamp(vUv - bent * 0.075, 0.0, 1.0)).rgb, soft, edge * (1.0 - min(1.0, 4.0 * dot(bent, bent))));
        // The sides of the picture run out: along the way they really move, and a little away from the middle at high speed.
        float side_ = smoothstep(0.45, 1.05, length((vUv - vec2(0.5, 0.42)) * vec2(2.0, 1.45)));
        // The kart itself goes along with the camera.
        side_ *= smoothstep(0.1, 0.2, length((vUv - vec2(0.5, 0.18)) * vec2(0.8, 0.6)));
        if (side_ > 0.01 && uShutter + uRadial > 0.0) {
          vec2 run = (velocity() + (vUv - uFocus) * 0.09 * uRadial) * side_;
          // Every spot begins somewhere else, or the steps show as ghosts.
          float from = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
          vec3 sum = vec3(0.0);
          for (int i = 0; i < 7; i++) sum += min(texture2D(uSharp, clamp(vUv - run * ((float(i) + from) / 7.0 - 0.5), 0.0, 1.0)).rgb, vec3(12.0));
          c = mix(c, sum / 7.0, smoothstep(0.0005, 0.003, length(run)) * (1.0 - 0.5 * edge));
        }
        if (uLines > 0.0) c += vec3(1.0, 0.97, 0.92) * lines(vUv - uFocus) * uLines * (0.1 + 0.5 * dot(soft, vec3(0.2126, 0.7152, 0.0722)));
        c *= 1.0 + 0.28 * bent.y;
        // A mist filter: what is light runs a little into what is dark, and nothing loses its edge.
        c = mix(c, max(c, soft), 0.03 + 0.07 * uWarm);
        // An old film stock: amber in the light, a trace of blue left in the shade.
        float light = smoothstep(0.03, 0.55, dot(c, vec3(0.2126, 0.7152, 0.0722)));
        c *= mix(vec3(1.0), mix(vec3(0.985, 0.995, 1.03), vec3(1.05, 1.0, 0.9), light), uWarm);
        // The glow lifts the black a little too much: this puts it back.
        c *= mix(0.66, 1.0, smoothstep(0.0, 0.32, dot(c, vec3(0.2126, 0.7152, 0.0722))));
        c = max(vec3(0.0), mix(vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))), c, 1.0 + 0.12 * uWarm));
        // The colours of this world: a tint for the shade and one for the light, round a middle grey that stays where it is.
        c = 0.18 * pow(c / 0.18 + 1e-5, vec3(uContrast));
        float grey = dot(c, vec3(0.2126, 0.7152, 0.0722));
        c = max(vec3(0.0), mix(vec3(grey), c, uColour)) * mix(uShade, uLight, smoothstep(0.02, 0.5, grey));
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
  readonly grade = new KartGrade();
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

  /** `edge` 0..1 is how far the sides of the picture are blurred, `glow` the strength of the bloom, `warm` 0..1 the golden hour, `rush` the way the picture moves. */
  render(scene: Scene, camera: PerspectiveCamera, edge: number, glow: number, warm: number, rush: Rush): void {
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
    const { uBack, uRay, uUp, uHigh, uFocus, uShutter, uRadial, uLines } = lens.mix.uniforms;
    uBack!.value = rush.back;
    uRay!.value = rush.ray;
    uUp!.value = rush.up;
    uHigh!.value = rush.high;
    uFocus!.value = rush.focus;
    uShutter!.value = rush.shutter;
    uRadial!.value = rush.radial;
    uLines!.value = rush.lines;
    const { uShade, uLight, uContrast, uColour } = lens.mix.uniforms;
    uShade!.value = this.grade.shade;
    uLight!.value = this.grade.light;
    uContrast!.value = this.grade.contrast;
    uColour!.value = this.grade.colour;
    composer.render(0);
  }
}
