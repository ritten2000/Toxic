import {
  BackSide, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, LinearSRGBColorSpace, NoBlending, PMREMGenerator, ShaderMaterial,
  WebGLCubeRenderTarget, type WebGLRenderer,
} from 'three';

/** Smallest face that the prefilter reads. */
const SMALLEST = 4;

/** What PMREMGenerator keeps to itself and this class replaces. */
interface Inside {
  _cubeSize: number;
  _sourceTarget: WebGLCubeRenderTarget | null;
  _cubeMapGenerator: { render(target: WebGLCubeRenderTarget, lod: number, material: ShaderMaterial): void };
  _getSourceTarget(): WebGLCubeRenderTarget;
  _applyPMREM(target: WebGLCubeRenderTarget): void;
}

/** Each face at half its size: one sample between four texels is their average. */
const halve = (): ShaderMaterial => new ShaderMaterial({
  uniforms: { envMap: { value: null } }, side: BackSide, blending: NoBlending, depthTest: false, depthWrite: false, toneMapped: false,
  vertexShader: /* glsl */ `
    varying vec3 vDir;
    void main() {
      vDir = (modelMatrix * vec4(position, 0.0)).xyz;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`,
  fragmentShader: /* glsl */ `
    varying vec3 vDir;
    uniform samplerCube envMap;
    void main() { gl_FragColor = vec4(textureLod(envMap, normalize(vDir), 0.0).rgb, 1.0); }`,
});

const target = (size: number): WebGLCubeRenderTarget => new WebGLCubeRenderTarget(size, {
  type: HalfFloatType, colorSpace: LinearSRGBColorSpace, generateMipmaps: false, magFilter: LinearFilter, minFilter: LinearFilter, depthBuffer: false,
});

/**
 * Prefilter for the light of the sky that draws the smaller copies of its source itself. The generator of three.js leaves
 * them to generateMipmap, which can fail without an error on iPhones: all light from the sky is then black.
 */
export class SkyLight extends PMREMGenerator {
  private readonly material = halve();
  private smaller: WebGLCubeRenderTarget[] = [];

  constructor(renderer: WebGLRenderer) {
    super(renderer);
    const inside = this as unknown as Inside;
    const filter = inside._applyPMREM.bind(this);
    inside._getSourceTarget = () => this.source();
    inside._applyPMREM = (result) => {
      this.fill();
      filter(result);
    };
  }

  /** Has no depth buffer, so `fromScene` is only for a scene without overlap, such as the dome of the sky. */
  private source(): WebGLCubeRenderTarget {
    const inside = this as unknown as Inside;
    const size = inside._cubeSize;
    const old = inside._sourceTarget;
    if (old?.width === size) return old;
    old?.dispose();
    for (const t of this.smaller) t.dispose();
    this.smaller = [];
    const source = target(size);
    source.texture.minFilter = LinearMipmapLinearFilter;
    const sizes = source.texture.mipmaps as { width: number; height: number }[];
    for (let s = size; s >= SMALLEST; s >>= 1) {
      sizes.push({ width: s, height: s });
      if (s < size) this.smaller.push(target(s));
    }
    return (inside._sourceTarget = source);
  }

  /** A texture may not be read while it is drawn on, so every size goes by way of a target of its own. */
  private fill(): void {
    const { _sourceTarget: source, _cubeMapGenerator: painter } = this as unknown as Inside;
    if (!source) return;
    const from = this.material.uniforms.envMap!;
    from.value = source.texture;
    this.smaller.forEach((small, i) => {
      painter.render(small, 0, this.material);
      from.value = small.texture;
      painter.render(source, i + 1, this.material);
    });
  }
}
