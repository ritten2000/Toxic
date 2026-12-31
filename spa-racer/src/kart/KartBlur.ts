import { HalfFloatType, LinearFilter, Mesh, OrthographicCamera, PlaneGeometry, ShaderMaterial, Vector2, WebGLRenderTarget, type PerspectiveCamera, type Scene, type WebGLRenderer } from 'three';

const VERTEX = 'varying vec2 vUv;\nvoid main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

/** A soft lens: gaussian blur towards the edges of the picture, more with speed, and a glow round lamps and neon. */
export class KartBlur {
  /** Off draws straight to the screen. */
  enabled = true;
  /** Water on the glass, 0..1, and the clock it runs down by. */
  wet = 0;
  time = 0;
  private readonly renderer: WebGLRenderer;
  private readonly full: WebGLRenderTarget;
  private readonly small: readonly [WebGLRenderTarget, WebGLRenderTarget];
  private readonly quad: Mesh<PlaneGeometry, ShaderMaterial>;
  private readonly flat = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private readonly shrink: ShaderMaterial;
  private readonly gauss: ShaderMaterial;
  private readonly mix: ShaderMaterial;
  private readonly size = new Vector2();

  constructor(renderer: WebGLRenderer, samples: number) {
    this.renderer = renderer;
    this.full = new WebGLRenderTarget(4, 4, { type: HalfFloatType, samples });
    const small = (): WebGLRenderTarget => new WebGLRenderTarget(4, 4, { type: HalfFloatType, depthBuffer: false, minFilter: LinearFilter, magFilter: LinearFilter });
    this.small = [small(), small()];
    const make = (uniforms: ShaderMaterial['uniforms'], fragmentShader: string): ShaderMaterial => new ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader, depthTest: false, depthWrite: false });
    this.shrink = make({ uMap: { value: this.full.texture }, uStep: { value: new Vector2() } }, /* glsl */ `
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
    this.mix = make({ uSharp: { value: this.full.texture }, uSoft: { value: this.small[0].texture }, uEdge: { value: 0 }, uGlow: { value: 0.3 }, uWet: { value: 0 }, uTime: { value: 0 }, uAspect: { value: 2 } }, /* glsl */ `
      uniform sampler2D uSharp, uSoft;
      uniform float uEdge, uGlow, uWet, uTime, uAspect;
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
        c += max(soft - 0.85, 0.0) * uGlow;
        gl_FragColor = vec4(c * (1.0 - 0.22 * smoothstep(0.55, 1.35, length(d))), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`);
    this.quad = new Mesh(new PlaneGeometry(2, 2), this.shrink);
    this.quad.frustumCulled = false;
  }

  private pass(material: ShaderMaterial, target: WebGLRenderTarget | null): void {
    this.quad.material = material;
    this.renderer.setRenderTarget(target);
    this.renderer.render(this.quad, this.flat);
  }

  /** `edge` 0..1 is how far the sides of the picture are blurred, `glow` how much light runs out of lamps. */
  render(scene: Scene, camera: PerspectiveCamera, edge: number, glow: number): void {
    const { renderer, full, small, size } = this;
    if (!this.enabled) {
      renderer.render(scene, camera);
      return;
    }
    renderer.getDrawingBufferSize(size);
    if (full.width !== size.x || full.height !== size.y) {
      full.setSize(size.x, size.y);
      for (const target of small) target.setSize(Math.max(1, Math.round(size.x / 4)), Math.max(1, Math.round(size.y / 4)));
    }
    renderer.setRenderTarget(full);
    renderer.render(scene, camera);
    (this.shrink.uniforms.uStep!.value as Vector2).set(1 / size.x, 1 / size.y);
    this.pass(this.shrink, small[0]);
    const step = this.gauss.uniforms.uStep!.value as Vector2;
    for (const wide of [1, 2]) {
      this.gauss.uniforms.uMap!.value = small[0].texture;
      this.pass(this.gauss, (step.set(wide / small[0].width, 0), small[1]));
      this.gauss.uniforms.uMap!.value = small[1].texture;
      this.pass(this.gauss, (step.set(0, wide / small[0].height), small[0]));
    }
    this.mix.uniforms.uEdge!.value = edge;
    this.mix.uniforms.uGlow!.value = glow;
    this.mix.uniforms.uWet!.value = this.wet;
    this.mix.uniforms.uTime!.value = this.time;
    this.mix.uniforms.uAspect!.value = size.x / size.y;
    this.pass(this.mix, null);
  }

  dispose(): void {
    this.full.dispose();
    for (const target of this.small) target.dispose();
  }
}
