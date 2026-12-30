import {
  BackSide, Color, Mesh, Scene, ShaderMaterial, SphereGeometry, Vector3,
  type IUniform, type Texture, type WebGLRenderer, type WebGLRenderTarget,
} from 'three';
import { SkyLight } from './SkyLight.ts';

const vertexShader = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = position;
    vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position, 1.0);
    // Pin to the far plane.
    gl_Position = p.xyww;
  }
`;

const fragmentShader = /* glsl */ `
  varying vec3 vDir;
  uniform vec3 uSunDir, uSunColour, uHorizon, uGround;
  uniform float uTime, uCover, uStorm, uSunDisk;

  // Relative Rayleigh scattering at 680/550/440 nm and wavelength-neutral Mie haze.
  const vec3 BETA_R = vec3(0.0058, 0.0135, 0.0331);
  const float BETA_M = 0.0039;

  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float fbm(vec2 p) {
    float a = 0.5, s = 0.0;
    for (int i = 0; i < OCTAVES; i++) {
      s += a * noise(p);
      p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.1;
      a *= 0.5;
    }
    return s;
  }
  // Density of one cloud deck seen along dir; height sets the parallax between decks.
  float deck(vec3 dir, float height, float scale, float speed, float cover) {
    vec2 p = dir.xz / (dir.y + 0.09) * height;
    vec2 wind = vec2(0.8, 0.45) * uTime * speed;
    float n = fbm(p * scale + wind);
    n += 0.35 * (fbm(p * scale * 2.7 - wind * 1.6) - 0.5);
    return smoothstep(1.02 - cover, 1.42 - cover, n + 0.32);
  }

  void main() {
    vec3 dir = normalize(vDir);
    float mu = dot(dir, uSunDir);
    float up = max(dir.y, 0.0);

    // Single scattering with an exponential atmosphere: optical depth grows towards the horizon.
    float airmass = 1.0 / (up + 0.15 * pow(max(93.885 - degrees(acos(up)), 1.0), -1.253) + 0.045);
    float sunAir = 1.0 / (max(uSunDir.y, 0.02) + 0.05);
    vec3 extinction = exp(-(BETA_R + BETA_M) * airmass * 2.1);
    vec3 sunlight = exp(-(BETA_R * 1.4 + BETA_M) * sunAir);
    float rayleigh = 0.0596831 * (1.0 + mu * mu);
    const float g = 0.78;
    float mie = 0.0795775 * (1.0 - g * g) / pow(1.0 + g * g - 2.0 * g * mu, 1.5);
    vec3 beta = BETA_R * rayleigh + BETA_M * mie;
    vec3 sky = 16.0 * sunlight * beta / (BETA_R + BETA_M) * (1.0 - extinction);
    // Light scattered more than once, which single scattering misses, keeps the zenith azure instead of navy.
    sky = sky * 1.3 + vec3(0.012, 0.045, 0.095);

    // Two parallax cloud decks, lit by a density step towards the sun.
    float fade = smoothstep(0.0, 0.16, dir.y);
    float low = deck(dir, 1.0, 1.15, 0.0065, uCover);
    float lit = deck(normalize(dir + uSunDir * 0.09), 1.0, 1.15, 0.0065, uCover);
    float high = deck(dir, 2.3, 0.62, 0.0032, uCover * 0.82);
    float shade = clamp(0.72 + (low - lit) * 0.85, 0.32, 1.0);
    vec3 bright = mix(vec3(0.86, 0.87, 0.9), vec3(0.33, 0.35, 0.385), uStorm);
    vec3 dark = mix(vec3(0.44, 0.48, 0.55), vec3(0.125, 0.14, 0.165), uStorm);
    vec3 cloud = mix(dark, bright, shade) + uSunColour * 0.09 * pow(max(mu, 0.0), 8.0) * (1.0 - uStorm);
    sky = mix(sky, mix(bright, dark, 0.35), high * 0.55 * fade);
    sky = mix(sky, cloud, low * fade);

    // Haze meets the scene fog exactly at the horizon.
    float haze = exp(-max(dir.y, 0.0) * mix(9.0, 4.0, uStorm));
    sky = mix(sky, uHorizon, haze);
    sky = min(sky, vec3(0.98));
    float clear = (1.0 - low * fade) * (1.0 - high * 0.6) * (1.0 - uStorm);
    sky += uSunColour * uSunDisk * clear * (smoothstep(0.99985, 0.99996, mu) * 28.0 + pow(max(mu, 0.0), 900.0) * 0.5);
    sky = mix(sky, uGround, smoothstep(0.0, -0.12, dir.y));

    gl_FragColor = vec4(sky, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export interface SkyState {
  /** 0 clear .. 1 fully overcast. */
  cover: number;
  /** 0 fair .. 1 dark storm clouds. */
  storm: number;
}

/** Sky dome plus the live PMREM environment derived from it. */
export class VolumetricSky {
  readonly mesh: Mesh<SphereGeometry, ShaderMaterial>;
  readonly sunDirection = new Vector3();
  readonly horizon = new Color();
  environment: Texture | null = null;

  readonly uniforms: Readonly<Record<'uSunDir' | 'uSunColour' | 'uHorizon' | 'uGround' | 'uTime' | 'uCover' | 'uStorm', IUniform>>;
  private readonly envScene = new Scene();
  private readonly envMesh: Mesh<SphereGeometry, ShaderMaterial>;
  private pmrem: SkyLight;
  private envTarget: WebGLRenderTarget | null = null;
  /** Light that is being made while the last one still shines. */
  private nextTarget: WebGLRenderTarget | null = null;
  private envSize = 128;
  private bakedCover = -1;
  private bakedStorm = -1;
  private sinceBake = 99;

  private static readonly FAIR = new Color(0.56, 0.67, 0.8);
  private static readonly GREY = new Color(0.27, 0.295, 0.325);

  constructor(renderer: WebGLRenderer, octaves: number) {
    this.pmrem = new SkyLight(renderer);
    this.setSun(38, 232);
    this.uniforms = {
      uSunDir: { value: this.sunDirection },
      uSunColour: { value: new Color(1, 0.93, 0.82) },
      uHorizon: { value: this.horizon },
      uGround: { value: new Color(0.055, 0.07, 0.045) },
      uTime: { value: 0 },
      uCover: { value: 0.4 },
      uStorm: { value: 0 },
    };
    const make = (disk: number, oct: number): ShaderMaterial =>
      new ShaderMaterial({
        vertexShader, fragmentShader, side: BackSide, depthWrite: false, fog: false,
        defines: { OCTAVES: oct },
        uniforms: { ...this.uniforms, uSunDisk: { value: disk } },
      });
    const geometry = new SphereGeometry(10, 32, 24);
    this.mesh = new Mesh(geometry, make(1, octaves));
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 10;
    // No disk in the environment: the directional light already supplies the sun highlight.
    this.envMesh = new Mesh(geometry, make(0, 3));
    this.envMesh.material.toneMapped = false;
    this.envScene.add(this.envMesh);
  }

  /** After a lost graphics context the baked environment is empty; the next update bakes it again. */
  rebuild(renderer: WebGLRenderer): void {
    this.pmrem = new SkyLight(renderer);
    // The old target died with its context, so there is nothing left to dispose.
    this.envTarget = this.nextTarget = null;
    this.bakedCover = -1;
  }

  setSun(elevation: number, azimuth: number): void {
    const e = (elevation * Math.PI) / 180;
    const a = (azimuth * Math.PI) / 180;
    this.sunDirection.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e));
  }

  setQuality(octaves: number, envSize: number): void {
    const m = this.mesh.material;
    if (m.defines.OCTAVES !== octaves) {
      m.defines.OCTAVES = octaves;
      m.needsUpdate = true;
    }
    if (envSize !== this.envSize) {
      this.envSize = envSize;
      this.bakedCover = -1;
    }
  }

  /** Returns true when a new environment map was baked and must be assigned to the scene. */
  update(dt: number, state: SkyState): boolean {
    this.uniforms.uTime.value += dt;
    this.uniforms.uCover.value = 0.06 + state.cover * 1.12;
    this.uniforms.uStorm.value = state.storm;
    this.horizon.lerpColors(VolumetricSky.FAIR, VolumetricSky.GREY, Math.min(1, state.cover * 0.35 + state.storm * 0.75));
    this.sinceBake += dt;
    const first = this.bakedCover < 0;
    if (this.nextTarget && !first) return this.pmrem.step() && this.shine(this.nextTarget);
    const drift = Math.abs(state.cover - this.bakedCover) + Math.abs(state.storm - this.bakedStorm);
    if (!first && (drift < 0.05 || this.sinceBake < 0.8)) return false;
    this.bakedCover = state.cover;
    this.bakedStorm = state.storm;
    this.sinceBake = 0;
    const make = (): WebGLRenderTarget => this.pmrem.fromScene(this.envScene, 0, 0.1, 100, { size: this.envSize });
    if (!first) {
      this.nextTarget = this.pmrem.begin(make);
      return false;
    }
    // Without any light yet, or with one of another size, it has to be there at once.
    this.pmrem.drop();
    this.nextTarget?.dispose();
    return this.shine(make());
  }

  private shine(target: WebGLRenderTarget): boolean {
    this.envTarget?.dispose();
    this.envTarget = target;
    this.nextTarget = null;
    this.environment = target.texture;
    return true;
  }
}
