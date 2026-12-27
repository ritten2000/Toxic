import {
  BufferAttribute, CanvasTexture, Color, MathUtils, MeshPhysicalMaterial, SRGBColorSpace, Vector3, type BufferGeometry, type IUniform, type Matrix4,
} from 'three';
import { AssetManager } from '../core/AssetManager.ts';

export interface Livery {
  readonly id: string;
  readonly name: string;
  readonly primary: number;
  readonly secondary: number;
  readonly accent: number;
  readonly number: number;
  /** 0 spine stripe, 1 diagonal slash, 2 lower split, 3 chevrons, 4 tail fade. */
  readonly pattern: 0 | 1 | 2 | 3 | 4;
  /** 1 = smooth, strongly metallic base coat, 0 = softer satin base. The clear lacquer is the same on every car. */
  readonly gloss: number;
  readonly helmet: number;
}

/** Car paint: metallic base coat under a clear lacquer. */
export const PAINT_LOOK = {
  clearcoat: 1,
  clearcoatRoughness: 0.05,
  /** Base values at gloss 0 and gloss 1. */
  roughness: [0.44, 0.28],
  metalness: [0.35, 0.6],
} as const;

/** Ten colour schemes. Names, numbers and graphics are generic; no sponsor or team marks. */
export const LIVERIES: readonly Livery[] = [
  { id: 'scarlet', name: 'Scarlet', primary: 0xc4060f, secondary: 0x16161a, accent: 0xf5f1e6, number: 16, pattern: 2, gloss: 0.35, helmet: 0xf5f1e6 },
  { id: 'papaya', name: 'Papaya', primary: 0xff6a00, secondary: 0x17191c, accent: 0x36b5e8, number: 4, pattern: 1, gloss: 0.9, helmet: 0xd7f205 },
  { id: 'midnight', name: 'Midnight Bull', primary: 0x101c46, secondary: 0xd4142a, accent: 0xf7b718, number: 1, pattern: 4, gloss: 0.12, helmet: 0xf7b718 },
  { id: 'arrow', name: 'Silver Teal', primary: 0xa9b0b4, secondary: 0x0b0d0f, accent: 0x00c9b1, number: 63, pattern: 4, gloss: 1, helmet: 0x00c9b1 },
  { id: 'racing-green', name: 'Racing Green', primary: 0x01493d, secondary: 0x0a1f1a, accent: 0xc7e84a, number: 14, pattern: 0, gloss: 0.85, helmet: 0x2b6fd6 },
  { id: 'azure', name: 'Azure Rose', primary: 0x0872d3, secondary: 0xf472b8, accent: 0xf4f6f8, number: 10, pattern: 1, gloss: 0.8, helmet: 0xf472b8 },
  { id: 'grove', name: 'Grove Blue', primary: 0x0a2fae, secondary: 0x071338, accent: 0x62cbff, number: 23, pattern: 3, gloss: 0.9, helmet: 0xffffff },
  { id: 'polar', name: 'Polar', primary: 0xeceef0, secondary: 0x1a3fbf, accent: 0xe02331, number: 22, pattern: 0, gloss: 0.95, helmet: 0xe02331 },
  { id: 'volt', name: 'Volt', primary: 0x3fdc1c, secondary: 0x0e0f10, accent: 0xf2f4f2, number: 27, pattern: 2, gloss: 0.7, helmet: 0x0e0f10 },
  { id: 'monochrome', name: 'Monochrome', primary: 0xe9eaea, secondary: 0x121314, accent: 0xd3121f, number: 31, pattern: 3, gloss: 0.25, helmet: 0xd3121f },
];

/** Paint material whose graphics are evaluated in car space, so they flow across separate panels. */
export class LiverySystem {
  readonly paint: MeshPhysicalMaterial;
  readonly helmet = new MeshPhysicalMaterial({ roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.05 });
  readonly numberMaterial: MeshPhysicalMaterial;
  current: Livery = LIVERIES[0]!;
  private readonly uniforms: Record<'uSecondary' | 'uAccent' | 'uPattern', IUniform> = {
    uSecondary: { value: new Color() },
    uAccent: { value: new Color() },
    uPattern: { value: 0 },
  };
  private readonly canvas: HTMLCanvasElement;
  private readonly pen: CanvasRenderingContext2D;
  private readonly numberTexture: CanvasTexture;

  constructor() {
    [this.canvas, this.pen] = AssetManager.canvas(256, 256);
    this.numberTexture = new CanvasTexture(this.canvas);
    this.numberTexture.colorSpace = SRGBColorSpace;
    this.numberTexture.anisotropy = 8;
    this.numberMaterial = new MeshPhysicalMaterial({
      map: this.numberTexture, transparent: true, roughness: 0.35, clearcoat: 0.6, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
    });
    this.paint = new MeshPhysicalMaterial({ clearcoat: PAINT_LOOK.clearcoat, clearcoatRoughness: PAINT_LOOK.clearcoatRoughness });
    this.paint.name = 'Paint';
    this.paint.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, this.uniforms);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec3 aCar;\nvarying vec3 vCar;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCar = aCar;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', /* glsl */ `#include <common>
          varying vec3 vCar;
          uniform vec3 uSecondary, uAccent;
          uniform float uPattern;
          // Anti-aliased "d < 0" mask.
          float inside(float d) { return 1.0 - smoothstep(-0.5, 0.5, d / max(fwidth(d), 1e-5)); }
          float band(float d, float halfWidth) { return inside(abs(d) - halfWidth); }`)
        .replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
          {
            // Car space: x left, y up, z forward, metres.
            float ax = abs(vCar.x);
            float second = 0.0, accent = 0.0;
            if (uPattern < 0.5) {
              float w = 0.075 + 0.02 * vCar.z;
              second = band(vCar.x, w);
              accent = band(ax - w - 0.022, 0.011);
            } else if (uPattern < 1.5) {
              float d = vCar.z + 0.3 + (vCar.y - 0.4) * 1.5 - ax * 0.35;
              second = inside(d);
              accent = band(d - 0.07, 0.03) + band(vCar.z - 2.42 + ax * 0.8, 0.05);
            } else if (uPattern < 2.5) {
              float d = vCar.y - 0.3 - 0.05 * sin(vCar.z * 1.6 + 0.6);
              second = inside(d);
              accent = band(d - 0.022, 0.01) + inside(2.7 - vCar.z);
            } else if (uPattern < 3.5) {
              float d = vCar.z + ax * 1.35;
              second = inside(d + 0.55) + band(d - 2.62, 0.06);
              accent = band(d + 0.42, 0.05) + band(d + 0.24, 0.025) + band(d - 2.45, 0.045);
            } else {
              float d = vCar.z + 0.85 + vCar.y * 0.6;
              second = inside(d);
              accent = band(d - 0.05, 0.02) + band(d - 0.13, 0.012) + band(ax - 0.05, 0.012) * inside(1.0 - vCar.z);
            }
            diffuseColor.rgb = mix(diffuseColor.rgb, uSecondary, saturate(second));
            diffuseColor.rgb = mix(diffuseColor.rgb, uAccent, saturate(accent));
          }`)
        // Shut lines and undersides see less sky than the top surfaces.
        .replace('#include <aomap_fragment>', /* glsl */ `
          float bodyOcclusion = mix(0.45, 1.0, smoothstep(0.02, 0.42, vCar.y));
          reflectedLight.indirectDiffuse *= bodyOcclusion;
          reflectedLight.indirectSpecular *= mix(bodyOcclusion, 1.0, 0.4);`);
    };
    this.apply(this.current);
  }

  apply(livery: Livery): void {
    this.current = livery;
    this.paint.color.setHex(livery.primary);
    (this.uniforms.uSecondary.value as Color).setHex(livery.secondary);
    (this.uniforms.uAccent.value as Color).setHex(livery.accent);
    this.uniforms.uPattern.value = livery.pattern;
    this.paint.roughness = MathUtils.lerp(PAINT_LOOK.roughness[0], PAINT_LOOK.roughness[1], livery.gloss);
    this.paint.metalness = MathUtils.lerp(PAINT_LOOK.metalness[0], PAINT_LOOK.metalness[1], livery.gloss);
    this.helmet.color.setHex(livery.helmet);

    const g = this.pen;
    g.clearRect(0, 0, 256, 256);
    g.font = 'italic 800 190px "Helvetica Neue", Arial, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    g.lineWidth = 20;
    const luma = new Color(livery.primary).getHSL({ h: 0, s: 0, l: 0 }).l;
    g.strokeStyle = luma > 0.6 ? '#f6f6f4' : '#0d0e10';
    g.fillStyle = luma > 0.6 ? '#0d0e10' : '#f6f6f4';
    g.strokeText(String(livery.number), 124, 138, 230);
    g.fillText(String(livery.number), 124, 138, 230);
    this.numberTexture.needsUpdate = true;
  }

  /** Stores car-space positions on a mesh; `toCar` maps mesh-local to car space at rest. */
  static bakeCarSpace(geometry: BufferGeometry, toCar: Matrix4): void {
    const p = geometry.attributes.position!;
    const out = new Float32Array(p.count * 3);
    const v = new Vector3();
    for (let i = 0; i < p.count; i++) v.fromBufferAttribute(p, i).applyMatrix4(toCar).toArray(out, i * 3);
    geometry.setAttribute('aCar', new BufferAttribute(out, 3));
  }
}
