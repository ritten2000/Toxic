import { type DataTexture, Mesh, MeshBasicMaterial, MeshStandardMaterial, type Matrix4, PlaneGeometry, type IUniform, SRGBColorSpace } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Picture } from '../core/Picture.ts';
import { HALF_WIDTH, type KartTrack } from './KartTrack.ts';
import { BUMP_GLSL, type Section, sweep } from './Sweep.ts';

/** What is painted on the boards of the Flemish fair: from where on the sheet, and how wide and high. */
export const BOARD = {
  shoot: [0, 0, 1024, 200], rule: [0, 200, 640, 150], choice: [640, 200, 384, 150],
  cars: [0, 350, 1024, 200], token: [0, 550, 384, 170], sugar: [384, 550, 640, 170],
  balls: [0, 720, 1024, 200], dozen: [0, 920, 512, 104], fun: [512, 920, 512, 104],
} as const satisfies Record<string, readonly [number, number, number, number]>;
const SHEET = 1024;

/** Letters like a painter of fairs makes them: fat, with an edge, a shadow and light from above. */
function letters(g: CanvasRenderingContext2D, text: string, [x, y, w, h]: readonly [number, number, number, number], top: string, bottom: string, edge: string, high: number): void {
  g.font = `900 ${high}px "Arial Black", Impact, sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const long = Math.min(1, (w - 70) / g.measureText(text).width);
  g.save();
  g.translate(x + w / 2, y + h / 2 + high * 0.04);
  g.scale(long, 1);
  g.lineJoin = 'round';
  g.fillStyle = g.strokeStyle = '#14060a';
  g.lineWidth = high * 0.2;
  g.strokeText(text, high * 0.05, high * 0.07);
  g.strokeStyle = edge;
  g.lineWidth = high * 0.13;
  g.strokeText(text, 0, 0);
  const shade = g.createLinearGradient(0, -high / 2, 0, high / 2);
  shade.addColorStop(0.1, top);
  shade.addColorStop(0.9, bottom);
  g.fillStyle = shade;
  g.fillText(text, 0, 0);
  g.restore();
}

/** The sheet with all boards. */
function painted(): Picture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SHEET;
  const g = canvas.getContext('2d', { willReadFrequently: true })!;
  const ground = ([x, y, w, h]: readonly [number, number, number, number], a: string, b: string, rim: string): void => {
    const fill = g.createLinearGradient(0, y, 0, y + h);
    fill.addColorStop(0, a);
    fill.addColorStop(1, b);
    g.fillStyle = fill;
    g.fillRect(x, y, w, h);
    g.strokeStyle = rim;
    g.lineWidth = 7;
    g.strokeRect(x + 9, y + 9, w - 18, h - 18);
  };
  ground(BOARD.shoot, '#7d0d12', '#3a0508', '#e9b23c');
  letters(g, 'SCHIETKRAAM', BOARD.shoot, '#fff3b0', '#f0a51c', '#8f1014', 128);
  ground(BOARD.rule, '#f3ead2', '#d9c9a0', '#9c1418');
  letters(g, '50 PUNTEN = EEN BEER', BOARD.rule, '#c01a1e', '#7d0d12', '#fff8e4', 62);
  ground(BOARD.choice, '#dff01e', '#a9c40c', '#20240a');
  letters(g, 'ALTIJD PRIJS', BOARD.choice, '#20240a', '#0d1004', '#f4ff8a', 56);
  ground(BOARD.cars, '#10205c', '#070b26', '#37d8ff');
  letters(g, 'AUTOSCOOTERS', BOARD.cars, '#ffffff', '#45d6ff', '#e01f86', 124);
  ground(BOARD.token, '#e01f86', '#8b0f55', '#ffe14a');
  letters(g, 'JETONS 3 + 1', BOARD.token, '#fff6c8', '#ffd02e', '#4d062d', 58);
  ground(BOARD.sugar, '#fdfaf2', '#dcd3c0', '#b97b2c');
  letters(g, 'BLOEMSUIKER', BOARD.sugar, '#c98a35', '#7c4711', '#ffffff', 88);
  ground(BOARD.balls, '#f6e3b4', '#dcae5c', '#8b2a12');
  letters(g, 'OLIEBOLLEN', BOARD.balls, '#d8481c', '#8b1c0c', '#fff6dd', 130);
  ground(BOARD.dozen, '#8b2a12', '#5b1608', '#f6e3b4');
  letters(g, '12 + 1 GRATIS', BOARD.dozen, '#fff6dd', '#f0c873', '#3a0c04', 54);
  ground(BOARD.fun, '#101418', '#05070a', '#ffe14a');
  letters(g, 'NOG EEN RITJE?', BOARD.fun, '#ffffff', '#ffe14a', '#c01a1e', 52);
  const picture = new Picture(canvas, SRGBColorSpace, 8);
  canvas.width = canvas.height = 0;
  return picture;
}

/** Boards with something on them, all out of one sheet and drawn in one go. */
export class FoorBoards {
  private static paint: MeshBasicMaterial | null = null;
  private readonly all: PlaneGeometry[] = [];

  /** `m` has the board in its middle, looking along +Z; its height follows from its width. */
  add(m: Matrix4, wide: number, kind: keyof typeof BOARD): number {
    const [x, y, w, h] = BOARD[kind];
    const high = (wide * h) / w;
    const g = new PlaneGeometry(wide, high);
    const uv = g.attributes.uv!;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (x + uv.getX(i) * w) / SHEET, 1 - (y + (1 - uv.getY(i)) * h) / SHEET);
    this.all.push(g.applyMatrix4(m));
    return high;
  }

  build(): Mesh {
    FoorBoards.paint ??= new MeshBasicMaterial({ map: painted(), color: 0xe4e4e4 });
    const mesh = new Mesh(mergeGeometries(this.all), FoorBoards.paint);
    mesh.name = 'FoorBoards';
    return mesh;
  }
}

/** What lies over the road: how it looks, `vWay` being metres right of the middle and along the track. */
export interface Cover {
  readonly name: string;
  /** GLSL that fills `road` (the colour), `dull` (the roughness) and `glow`. */
  readonly look: string;
  readonly common?: string;
  /** GLSL that moves `transformed`, with what it needs declared in `bends`. */
  readonly bend?: string;
  readonly bends?: string;
  readonly uniforms?: Record<string, IUniform>;
  readonly metal?: number;
}

/** A skin over the road between two places: a carpet, or the crust of a doughnut. */
export function cover(track: KartTrack, [from, to]: readonly [number, number], grain: DataTexture, what: Cover, half = HALF_WIDTH + 0.36): Mesh {
  const section: Section = [-half, -3, -1.5, 0, 1.5, 3, half].map((lat) => [lat, 0.018] as const);
  const g = sweep(track, section, Math.ceil(from / track.spacing), Math.floor(to / track.spacing));
  const mesh = new Mesh(g, coverMaterial(grain, what));
  mesh.receiveShadow = true;
  mesh.name = what.name;
  return mesh;
}

/** The material of a cover, for a shape that has `aWay` as well. */
export function coverMaterial(grain: DataTexture, { name, look, common = '', bend = '', bends = '', uniforms = {}, metal = 0 }: Cover): MeshStandardMaterial {
  const m = new MeshStandardMaterial({ side: 2, metalness: metal });
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uGrain: { value: grain } }, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nattribute vec3 aWay;\nvarying vec3 vWay, vAt;\n${bends}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvWay = aWay;\nvAt = position;\n${bend}`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform sampler2D uGrain;\nvarying vec3 vWay, vAt;\n${BUMP_GLSL}\n${common}`)
      .replace('#include <color_fragment>', `vec3 road = vec3(0.5), glow = vec3(0.0), bump = vec3(0.0);\nfloat dull = 0.8;\n{\n${look}\n}\ndiffuseColor.rgb = road;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(dull, 0.05, 1.0);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = embossed(-vViewPosition, normal, bump.xy);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += glow;');
  };
  m.customProgramCacheKey = () => `foor-${name}`;
  return m;
}
