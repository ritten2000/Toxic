import type { BufferGeometry, DataTexture, Object3D } from 'three';
import {
  BoxGeometry, BufferAttribute, CircleGeometry, Color, ConeGeometry, CylinderGeometry, ExtrudeGeometry, Matrix4, Mesh, MeshStandardMaterial, Path, PlaneGeometry, Shape, SphereGeometry,
  SRGBColorSpace, TorusGeometry, Vector3,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Noise, WORLD_SEED } from '../core/Noise.ts';
import { Picture } from '../core/Picture.ts';
import { weather } from '../shaders/Weather.ts';
import { SignKit } from '../track/SignKit.ts';
import { buildBruges } from './KartBruges.ts';
import { KartMarket } from './KartMarket.ts';
import { follies } from './KartFolly.ts';
import { COBBLES_GLSL, type KartCobbles } from './KartCobbles.ts';
import { BUMP_GLSL } from './Sweep.ts';
import { SHADE_GLSL, SHADED_GLSL, type KartShade, type Point } from './KartShade.ts';
import { HALF_WIDTH, KartTrack } from './KartTrack.ts';
import { createWater, type Roadside } from './Roadside.ts';

/** The canal of Bruges: from and to in x, its middle in z and half its width. */
const CANAL = { from: 80, to: 168, z: 119, half: 4.2 } as const;
/** The belfry with its hall, and the town hall of Brussels; both look south. */
const BELFRY = { x: 120, z: 139 } as const;
const HALL = { x: 20, z: 147 } as const;
const CARPET = { x: 21, z: 126.5, a: 11.5, b: 7.5 } as const;
const STEEL = 0x2b2f35;
const GOLD = 0xc9973a;
const DEEP = 6.5;

/** Squares of stone, from and to in x and z. The grass leaves them out: a few centimetres are too little to tell them apart from afar. */
export const PAVED = [[-24, 66, 92, 156], [66, 176, 90, 156]] as const;

/** Part of a picture: left, bottom, right and top, 0..1. */
type Cut = readonly [number, number, number, number];
/** Fronts of the market square below, the front of its town hall and a tower above. */
const guild = (k: number): Cut => [k / 4, 0, (k + 1) / 4, 0.5];
const PALACE: Cut = [0, 0.5, 0.75, 1];
const SPIRE: Cut = [0.75, 0.5, 1, 1];
/** A spot of plain stone, for whatever has no drawing. */
const PLAIN: Cut = [0.765, 0.512, 0.77, 0.516];

function canvas(w: number, h: number): readonly [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

/** Colours a shape and gives it a part of the picture. */
function dress(g: BufferGeometry, colour: number, cut: Cut): BufferGeometry {
  const flat = g.index ? g.toNonIndexed() : g;
  const { position, uv } = flat.attributes;
  const rgb = new Float32Array(position!.count * 3);
  const c = new Color(colour);
  for (let i = 0; i < position!.count; i++) {
    c.toArray(rgb, i * 3);
    uv!.setXY(i, cut[0] + (cut[2] - cut[0]) * uv!.getX(i), cut[1] + (cut[3] - cut[1]) * uv!.getY(i));
  }
  flat.setAttribute('color', new BufferAttribute(rgb, 3));
  flat.deleteAttribute('normal');
  return flat;
}

/** Four fronts of brick houses side by side, and the same with only the lit windows. */
function brickFronts(): readonly [Picture, Picture] {
  const [w, h] = [256, 512];
  const [day, g] = canvas(w * 4, h);
  const [night, e] = canvas(w * 4, h);
  e.fillStyle = '#000';
  e.fillRect(0, 0, w * 4, h);
  const walls = ['#8a4a37', '#d8cdb6', '#a7a094', '#6f3a30'];
  const wood = ['#1f3b33', '#5b2622', '#20344d', '#e4dfd2'];
  walls.forEach((wall, k) => {
    const x0 = k * w;
    g.fillStyle = wall;
    g.fillRect(x0, 0, w, h);
    // Courses of brick or stone.
    g.fillStyle = 'rgb(0 0 0 / 0.13)';
    const course = k === 1 || k === 2 ? 26 : 9;
    for (let y = 0; y < h; y += course) {
      g.fillRect(x0, y, w, k === 1 || k === 2 ? 2 : 1.4);
      for (let x = (y / course) % 2 === 0 ? 0 : course; x < w; x += course * 2) g.fillRect(x0 + x, y, k === 1 || k === 2 ? 2 : 1.2, course);
    }
    g.fillStyle = '#6f6b64';
    g.fillRect(x0, h - 26, w, 26);
    const window = (x: number, y: number, ww: number, hh: number, lit: boolean): void => {
      g.fillStyle = '#d9d3c4';
      g.fillRect(x0 + x - 7, y - 9, ww + 14, hh + 17);
      g.fillStyle = lit ? '#e8b765' : '#26323d';
      g.fillRect(x0 + x, y, ww, hh);
      g.fillStyle = wood[k]!;
      for (const [a, b, c, d] of [[0, 0, ww, 4], [0, hh - 4, ww, 4], [0, 0, 4, hh], [ww - 4, 0, 4, hh], [ww / 2 - 2, 0, 4, hh], [0, hh * 0.36, ww, 4]] as const) g.fillRect(x0 + x + a, y + b, c, d);
      if (!lit) return;
      e.fillStyle = '#e09a45';
      e.fillRect(x0 + x + 4, y + 4, ww / 2 - 6, hh - 8);
      e.fillRect(x0 + x + ww / 2 + 2, y + 4, ww / 2 - 6, hh - 8);
    };
    for (let floor = 0; floor < 3; floor++) for (let c = 0; c < 3; c++) window(24 + c * 78, 34 + floor * 112, 50, 74, (floor * 3 + c * 5 + k * 7) % 4 < 2);
    // A shop with an awning, or a door between two windows.
    if (k % 2 === 0) {
      window(18, 386, 136, 92, true);
      for (let s = 0; s < 9; s++) {
        g.fillStyle = s % 2 === 0 ? wood[k]! : '#e9e2d0';
        g.fillRect(x0 + 8 + s * 17.5, 362, 17.5, 26);
      }
    } else {
      window(22, 392, 50, 78, false);
      window(100, 392, 50, 78, true);
    }
    g.fillStyle = '#d9d3c4';
    g.fillRect(x0 + 172, 376, 66, 136);
    g.fillStyle = wood[k]!;
    g.fillRect(x0 + 180, 388, 50, 124);
    g.fillStyle = '#c79a3b';
    g.fillRect(x0 + 222, 452, 4, 10);
  });
  return [new Picture(day, SRGBColorSpace, 4), new Picture(night, SRGBColorSpace, 4)];
}

/** The square of Brussels: four gilded guild houses with their gables, the gothic town hall and a tower. */
function stoneFronts(): readonly [Picture, Picture] {
  const size = 1024;
  const [day, g] = canvas(size, size);
  const [night, e] = canvas(size, size);
  e.fillStyle = '#000';
  e.fillRect(0, 0, size, size);
  const gold = '#d9a441';
  const pointed = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void => {
    c.beginPath();
    c.moveTo(x, y + h);
    c.lineTo(x, y + w * 0.8);
    c.quadraticCurveTo(x, y + w * 0.25, x + w / 2, y);
    c.quadraticCurveTo(x + w, y + w * 0.25, x + w, y + w * 0.8);
    c.lineTo(x + w, y + h);
    c.closePath();
    c.fill();
  };
  // Upper half of the canvas: the town hall and the tower.
  g.fillStyle = '#bfbab0';
  g.fillRect(0, 0, size, 512);
  g.fillStyle = 'rgb(60 45 25 / 0.13)';
  for (let y = 0; y < 512; y += 16) {
    g.fillRect(0, y, size, 1.5);
    for (let x = (y / 16) % 2 === 0 ? 0 : 16; x < size; x += 32) g.fillRect(x, y, 1.5, 16);
  }
  const gothic = (x: number, y: number, w: number, h: number, lit: boolean): void => {
    g.fillStyle = '#e4dbc6';
    pointed(g, x - 6, y - 9, w + 12, h + 12);
    g.fillStyle = lit ? '#e3ae5c' : '#222b35';
    pointed(g, x, y, w, h);
    if (lit) {
      e.fillStyle = '#d18e3e';
      pointed(e, x + 2, y + 4, w - 4, h - 6);
    }
    g.fillStyle = '#d8cdb6';
    g.fillRect(x + w / 2 - 1.5, y + 6, 3, h - 6);
    g.fillRect(x, y + h * 0.55, w, 3);
  };
  for (let k = 0; k < 16; k++) {
    const x = 8 + k * 47.5;
    // An open gallery below, two rows of windows above it with statues in between, and a crown of stone.
    g.fillStyle = '#8f8671';
    g.fillRect(x - 8, 60, 8, 452);
    g.fillStyle = '#efe7d3';
    g.fillRect(x - 7, 60, 3, 452);
    g.fillStyle = '#1d1a17';
    pointed(g, x + 3, 372, 34, 140);
    e.fillStyle = '#5a3a18';
    pointed(e, x + 5, 380, 30, 132);
    gothic(x + 6, 232, 27, 96, k % 3 !== 1);
    gothic(x + 6, 100, 27, 96, k % 4 < 2);
    g.fillStyle = gold;
    g.fillRect(x - 7, 214, 5, 13);
    g.fillRect(x - 7, 346, 5, 13);
    g.fillStyle = '#e4dbc6';
    pointed(g, x + 1, 28, 16, 32);
    pointed(g, x + 23, 28, 16, 32);
  }
  g.fillStyle = '#e9e0cb';
  for (const y of [58, 212, 344]) g.fillRect(0, y, 768, 8);
  g.fillStyle = '#4d4a48';
  g.fillRect(0, 0, 768, 27);
  for (let k = 0; k < 4; k++) for (let c = 0; c < 3; c++) gothic(800 + c * 66, 26 + k * 122, 46, 92, (k + c) % 2 === 0);
  g.fillStyle = '#e9e0cb';
  for (const x of [768, 852 + 1, 918 + 1, 1012]) g.fillRect(x, 0, 11, 512);
  for (let k = 0; k < 5; k++) g.fillRect(768, k * 122 + 6, 256, 7);
  g.fillStyle = '#b9ae97';
  g.fillRect(779, 494, 16, 16);
  // Lower half: the guild houses, cut out along their gables.
  const walls = ['#c9c3b8', '#b3aca1', '#d6d1c8', '#a39d94'];
  for (let k = 0; k < 4; k++) {
    const [x0, y0, w] = [k * 256, 512, 256];
    const mid = x0 + w / 2;
    g.save();
    g.beginPath();
    g.moveTo(x0 + 2, size);
    g.lineTo(x0 + 2, y0 + 150);
    if (k % 2 === 0) {
      // Scrolls that climb to a round top.
      g.quadraticCurveTo(x0 + 42, y0 + 146, x0 + 46, y0 + 100);
      g.lineTo(x0 + 66, y0 + 100);
      g.quadraticCurveTo(x0 + 76, y0 + 52, mid - 30, y0 + 44);
      g.arc(mid, y0 + 40, 30, Math.PI, 0);
      g.quadraticCurveTo(x0 + w - 76, y0 + 52, x0 + w - 66, y0 + 100);
      g.lineTo(x0 + w - 46, y0 + 100);
      g.quadraticCurveTo(x0 + w - 42, y0 + 146, x0 + w - 2, y0 + 150);
    } else {
      // Two storeys of gable under a pediment.
      for (const [x, y] of [[2, 118], [30, 112], [36, 66], [66, 60], [72, 34]] as const) g.lineTo(x0 + x, y0 + y);
      g.lineTo(mid, y0 + 6);
      for (const [x, y] of [[72, 34], [66, 60], [36, 66], [30, 112], [2, 118]] as const) g.lineTo(x0 + w - x, y0 + y);
    }
    g.lineTo(x0 + w - 2, size);
    g.closePath();
    g.clip();
    g.fillStyle = walls[k]!;
    g.fillRect(x0, y0, w, 512);
    g.fillStyle = 'rgb(50 35 15 / 0.1)';
    for (let y = y0; y < size; y += 13) g.fillRect(x0, y, w, 1.5);
    const window = (x: number, y: number, ww: number, hh: number, lit: boolean): void => {
      g.fillStyle = '#efe6d0';
      g.fillRect(x - 4, y - 6, ww + 8, hh + 10);
      g.fillStyle = lit ? '#e6b25e' : '#25303a';
      g.fillRect(x, y, ww, hh);
      if (lit) {
        e.fillStyle = '#d6923f';
        e.fillRect(x + 2, y + 2, ww - 4, hh - 4);
      }
      g.fillStyle = '#f1ead8';
      g.fillRect(x + ww / 2 - 1.5, y, 3, hh);
      for (const t of [0.33, 0.66]) g.fillRect(x, y + hh * t, ww, 2.5);
    };
    for (let floor = 0; floor < 3; floor++) {
      const y = y0 + 162 + floor * 82;
      for (let c = 0; c < 4; c++) window(x0 + 24 + c * 56, y, 38, 58, (c + floor * 2 + k) % 3 !== 0);
      for (let c = 0; c <= 4; c++) {
        const x = x0 + 8 + c * 57;
        g.fillStyle = '#e9dfc7';
        g.fillRect(x, y - 8, 10, 74);
        g.fillStyle = gold;
        g.fillRect(x - 2, y - 11, 14, 7);
        g.fillRect(x - 1, y + 62, 12, 4);
      }
      g.fillStyle = '#eee4cd';
      g.fillRect(x0, y + 66, w, 7);
      g.fillStyle = gold;
      g.fillRect(x0, y + 74, w, 2.5);
    }
    // In the gable a window between garlands of gold.
    window(mid - 24, y0 + 92, 48, 50, true);
    g.fillStyle = gold;
    for (const side of [-1, 1]) {
      g.beginPath();
      g.ellipse(mid + side * 48, y0 + 122, 12, 20, 0, 0, Math.PI * 2);
      g.fill();
    }
    g.beginPath();
    g.arc(mid, y0 + 60, 13, 0, Math.PI * 2);
    g.fill();
    g.fillRect(x0, y0 + 148, w, 4);
    // Doors under arches.
    for (let c = 0; c < 3; c++) {
      const x = x0 + 22 + c * 76;
      g.fillStyle = '#efe6d0';
      pointed(g, x - 6, y0 + 412, 72, 100);
      g.fillStyle = ['#4a1f1a', '#1d3a4c', '#2e2620', '#5a2a1c'][k]!;
      pointed(g, x, y0 + 420, 60, 92);
      e.fillStyle = '#c98a3a';
      pointed(e, x + 6, y0 + 428, 48, c === 1 ? 30 : 62);
      g.fillStyle = '#e2ad5a';
      pointed(g, x + 6, y0 + 428, 48, c === 1 ? 30 : 62);
    }
    g.restore();
  }
  return [new Picture(day, SRGBColorSpace, 4), new Picture(night, SRGBColorSpace, 4)];
}

/** A carpet of begonias, as it lies on the square every other summer; the pattern is our own. */
function carpet(noise: Noise): Mesh {
  const [c, g] = canvas(768, 512);
  const [w, h] = [768, 512];
  const ring = (k: number, colour: string): void => {
    g.fillStyle = colour;
    g.beginPath();
    g.ellipse(w / 2, h / 2, (w / 2) * k, (h / 2) * k, 0, 0, Math.PI * 2);
    g.fill();
  };
  ring(1, '#c9b13d');
  ring(0.95, '#9c1f2b');
  ring(0.8, '#e6dcc4');
  ring(0.76, '#c4561f');
  ring(0.5, '#e6dcc4');
  ring(0.46, '#8b1c3a');
  const petals = (n: number, at: number, long: number, wide: number, colour: string): void => {
    g.fillStyle = colour;
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2;
      g.save();
      g.translate(w / 2, h / 2);
      g.scale(w / h, 1);
      g.rotate(a);
      g.beginPath();
      g.ellipse(at, 0, long, wide, 0, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }
  };
  petals(16, 163, 25, 21, '#e8c23f');
  petals(16, 163, 14, 11, '#a3202c');
  petals(24, 224, 12, 12, '#efe6cf');
  petals(12, 66, 42, 13, '#e3b431');
  petals(12, 60, 26, 6, '#e6dcc4');
  ring(0.13, '#e6dcc4');
  ring(0.09, '#c4561f');
  // Every flower a dot of its own shade.
  for (let i = 0; i < 26000; i++) {
    g.fillStyle = noise.hash(i * 3) > 0.5 ? 'rgb(255 240 200 / 0.13)' : 'rgb(20 5 0 / 0.17)';
    g.fillRect(noise.hash(i * 3 + 1) * w, noise.hash(i * 3 + 2) * h, 2.4, 2.4);
  }
  const mesh = new Mesh(new CircleGeometry(1, 64).rotateX(-Math.PI / 2).scale(CARPET.a, 1, CARPET.b).translate(CARPET.x, 0.03, CARPET.z), new MeshStandardMaterial({ map: new Picture(c, SRGBColorSpace, 8), roughness: 0.95 }));
  mesh.receiveShadow = true;
  mesh.name = 'FlowerCarpet';
  return mesh;
}

/** The name of a place on its board beside the road. */
export function placeSign(side: Roadside, name: string, s: number, colours: readonly [string, string] = ['#f2f0ea', '#16181b']): Mesh {
  const [c, g] = canvas(512, 160);
  g.fillStyle = colours[1];
  g.fillRect(0, 0, 512, 160);
  g.fillStyle = colours[0];
  g.fillRect(8, 8, 496, 144);
  g.fillStyle = colours[1];
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = '700 92px "Barlow Condensed", "Arial Narrow", sans-serif';
  g.fillText(name, 256, 86, 460);
  const spot = side.track.sample(s, KartTrack.createSpot());
  const right = HALF_WIDTH + 2.1;
  const board = new PlaneGeometry(3.4, 1.06).translate(0, 2, 0);
  const mesh = new Mesh(board, new MeshStandardMaterial({ map: new Picture(c, SRGBColorSpace, 8), roughness: 0.5, side: 2 }));
  mesh.position.set(spot.x - spot.tz * right, 0, spot.z + spot.tx * right);
  mesh.rotation.y = Math.atan2(-spot.tx, -spot.tz);
  mesh.name = 'PlaceSign';
  return mesh;
}

/** Setts under the houses, around everything the road does not cover. */
function paving(grain: DataTexture, shade: KartShade, cobbles: KartCobbles): Mesh {
  const material = new MeshStandardMaterial({ roughness: 0.9 });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uGrain: { value: grain }, ...shade.uniforms(), ...cobbles.uniforms() });
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vSett;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSett = position.xz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform sampler2D uGrain;\nvarying vec2 vSett;\n${SHADE_GLSL}\n${BUMP_GLSL}\n${COBBLES_GLSL}`)
      .replace('#include <lights_fragment_end>', SHADED_GLSL)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = embossed(-vViewPosition, normal, laid.xy * 0.045);')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(0.62 - 0.4 * (cloud - 0.5) - 0.2 * smoothstep(0.5, 0.8, laid.z), 0.2, 1.0);')
      .replace('#include <map_fragment>', /* glsl */ `
        vec3 laid = settsRelief(vSett);
        diffuseColor.rgb = setts(vSett);
        // Bands of lighter stone across the square.
        vec2 band = abs(fract(vSett / 9.0) - 0.5) * 9.0;
        diffuseColor.rgb *= 1.0 + 0.35 * step(4.1, max(band.x, band.y));
        float cloud = texture2D(uGrain, vSett * 0.041).r;
        float fine = texture2D(uGrain, vSett * 0.37).r;
        diffuseColor.rgb *= 0.62 + 0.45 * cloud + 0.35 * fine;
        float lit_ = sunlit(vec3(vSett.x, 0.0, vSett.y));`);
  };
  const flat = ([x0, x1, z0, z1]: readonly [number, number, number, number]): BufferGeometry => new PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, -0.035, (z0 + z1) / 2);
  const mesh = new Mesh(mergeGeometries(PAVED.map(flat)), material);
  mesh.receiveShadow = true;
  mesh.name = 'Paving';
  return mesh;
}

/** A sightseeing boat, moored; its bow points along X. */
function boat(kit: SignKit, m: Matrix4, colour: number): void {
  const plan = new Shape();
  plan.moveTo(-3.6, -0.9);
  plan.lineTo(2, -1);
  plan.quadraticCurveTo(3.6, -0.6, 4.2, 0);
  plan.quadraticCurveTo(3.6, 0.6, 2, 1);
  plan.lineTo(-3.6, 0.9);
  plan.closePath();
  kit.shape(new ExtrudeGeometry(plan, { depth: 0.62, bevelEnabled: false }).rotateX(-Math.PI / 2), m, colour);
  kit.box(m, [5.4, 0.03, 1.5], [-0.7, 0.63, 0], 0x6b4a2c);
  kit.box(m, [7, 0.1, 0.06], [-0.4, 0.66, 0.96], 0xe8e2d2);
  kit.box(m, [7, 0.1, 0.06], [-0.4, 0.66, -0.96], 0xe8e2d2);
  for (let k = 0; k < 5; k++) kit.box(m, [0.35, 0.3, 1.4], [-2.8 + k * 1.05, 0.78, 0], 0x8a5a34);
}

function swan(kit: SignKit, m: Matrix4): void {
  const white = 0xece9e2;
  kit.shape(new SphereGeometry(0.42, 10, 7).scale(1.35, 0.62, 0.8).translate(0, 0.16, 0), m, white);
  kit.shape(new ConeGeometry(0.2, 0.5, 6).rotateZ(1.2).translate(-0.62, 0.3, 0), m, white);
  kit.shape(new TorusGeometry(0.24, 0.065, 6, 10, Math.PI).rotateZ(-Math.PI / 2).translate(0.42, 0.46, 0), m, white);
  kit.shape(new SphereGeometry(0.1, 7, 5).scale(1.4, 0.9, 0.9).translate(0.5, 0.71, 0), m, white);
  kit.shape(new ConeGeometry(0.045, 0.2, 5).rotateZ(-Math.PI / 2).translate(0.71, 0.68, 0), m, 0xc4561f);
}

interface Plot {
  m: Matrix4;
  kind: number;
  high: number;
  roof: number;
}

/** Plain brick houses, for when the drawn ones do not come. */
function plainHouses(plots: readonly Plot[]): BufferGeometry[] {
  const brick: BufferGeometry[] = [];
  const walls = [0x9a5f4a, 0xd8cdb6, 0xa7a094, 0x8a5044];
  /** In the pictures of the brick houses the light plinth stands for plain walls. */
  const bare: Cut = [0.27, 0.985, 0.27, 0.985];
  const [wide, steps, ridge] = [6.1, 5, 3.4];
  for (const { m, kind, high, roof } of plots) {
    const put = (g: BufferGeometry, colour: number, cut: Cut): void => void brick.push(dress(g, colour, cut).applyMatrix4(m));
    put(new BoxGeometry(wide, high, DEEP).translate(0, high / 2, 0), 0xffffff, [kind / 4, 0, (kind + 1) / 4, 1]);
    // Stepped gables to the street and the water, with the roof behind them.
    for (const front of [-1, 1]) for (let k = 0; k < steps; k++) put(new BoxGeometry(wide * (1 - k / steps) * 0.98, ridge / steps + 0.02, 0.34).translate(0, high + (k + 0.5) * (ridge / steps), front * (DEEP / 2 - 0.17)), walls[kind]!, bare);
    put(new BoxGeometry(0.8, 1.2, 0.05).translate(0, high + 0.9, DEEP / 2 + 0.02), 0x1f262e, bare);
    const run = Math.hypot(wide / 2, ridge * 0.82);
    for (const lean of [-1, 1]) put(new BoxGeometry(run, 0.14, DEEP - 0.5).rotateZ(-lean * Math.atan2(ridge * 0.82, wide / 2)).translate(lean * (wide / 4), high + ridge * 0.41, 0), roof, bare);
    put(new BoxGeometry(0.7, 1.7, 0.7).translate(wide * 0.28, high + ridge * 0.6, -1), 0x7a4a3a, bare);
  }
  return brick;
}

/** The road goes through Bruges, over its canal and past its belfry, and round the market square of Brussels. */
export function buildTowns(side: Roadside, grain: DataTexture, time: { value: number }, shade: KartShade, cobbles: KartCobbles): Object3D[] {
  const { track } = side;
  const noise = new Noise(WORLD_SEED + 211);
  const plots: Plot[] = [];
  const stone: BufferGeometry[] = [];
  const kit = new SignKit();
  const roofs = [0x3a3f47, 0x5e3a30, 0x33373d];
  const [canalLow, canalHigh] = [CANAL.z - CANAL.half - 0.5, CANAL.z + CANAL.half + 0.5];
  // Where something else stands: x, z and how far a house has to stay away.
  const kept: readonly (readonly [number, number, number])[] = follies(track).kept;
  const taken: [number, number][] = [];
  const block = (m: Matrix4, w: number, deep: number): Point[] => ([[-w, -deep], [w, -deep], [w, deep], [-w, deep]] as const).map(([x, z]) => {
    const p = new Vector3(x / 2, 0, z / 2).applyMatrix4(m);
    return [p.x, p.z];
  });
  /** Is x, z in the house on this plot, or closer to it than `wide`? */
  const inside = ({ elements: e }: Matrix4, x: number, z: number, wide: number): boolean => {
    const [a, b] = [x - e[12]!, z - e[14]!];
    return Math.abs(a * e[0]! + b * e[2]!) < 3.05 + wide - 0.4 && Math.abs(a * e[8]! + b * e[10]!) < DEEP / 2 + wide - 0.4;
  };
  const at = (x: number, z: number): Matrix4 => new Matrix4().makeTranslation(x, 0, z);
  shade.cast(block(at(BELFRY.x, BELFRY.z + 1), 29, 9), 0, 9);
  shade.cast(block(at(BELFRY.x, BELFRY.z), 8, 8), 0, 34);
  shade.cast(block(at(HALL.x, HALL.z), 33, 8), 0, 15);
  shade.cast(block(at(HALL.x + 2.4, HALL.z - 2.4), 5.6, 5.6), 0, 36);
  let d = 0;
  for (const { m, x, z, s } of side.beside(track.town, 3.1, HALF_WIDTH + 2.4 + DEEP / 2)) {
    const brussels = track.within(track.square, s);
    if (side.road(x, z, HALF_WIDTH + 0.9 + DEEP / 2 + 0.6) || taken.some(([a, b]) => Math.hypot(a - x, b - z) < 6.1) || kept.some(([a, b, far]) => Math.hypot(a - x, b - z) < far)) continue;
    // Room for the water, the belfry and the open square.
    if (z > canalLow - 3.4 && z < canalHigh + 3.4 && x > CANAL.from - 6 && x < CANAL.to + 4) continue;
    if ((Math.abs(x - BELFRY.x) < 20 && z > 122) || (x > 0 && x < 42 && z > 110)) continue;
    taken.push([x, z]);
    shade.cast(block(m, 6.1, DEEP), 0, brussels ? 13 : 10.5);
    const wide = 6.1;
    const put = (list: BufferGeometry[], g: BufferGeometry, colour: number, cut: Cut): void => void list.push(dress(g, colour, cut).applyMatrix4(m));
    if (brussels) {
      const k = Math.floor(noise.hash(d++) * 3.99);
      const high = 14.5 + 1.6 * noise.hash(d++);
      put(stone, new PlaneGeometry(wide, high).translate(0, high / 2, DEEP / 2), 0xffffff, guild(k));
      put(stone, new BoxGeometry(wide - 0.05, high * 0.7, DEEP - 0.2).translate(0, high * 0.35, -0.12), 0xe4e2de, [k / 4, 0, (k + 1) / 4, 0.345]);
      for (const lean of [-1, 1]) put(stone, new BoxGeometry(3.7, 0.14, DEEP).rotateZ(lean * -0.72).translate(lean * 1.45, high * 0.8, -0.2), 0x42464d, PLAIN);
      put(stone, new ConeGeometry(0.22, 1.1, 6).translate(0, high + 0.4, DEEP / 2 - 0.15), GOLD, PLAIN);
      continue;
    }
    plots.push({ m, kind: Math.floor(noise.hash(d++) * 3.99), high: 8.4 + 2.4 * noise.hash(d++), roof: roofs[Math.floor(noise.hash(d++) * 3)]! });
  }
  // More of Bruges: along the quays and round the end of the water, and a second row that looks over the first.
  const more: { m: Matrix4; x: number; z: number }[] = [];
  const row = (x: number, z: number, turn: number): void => void more.push({ m: new Matrix4().makeRotationY(turn).setPosition(x, 0, z), x, z });
  for (let x = 150; x < 172; x += 6.2) row(x, 131.2, Math.PI);
  for (let x = 147; x < 172; x += 6.2) row(x, 107, 0);
  for (let x = 78; x < 98; x += 6.2) row(x, 105.4, 0);
  for (let z = 110; z < 130; z += 6.2) row(174.2, z, -Math.PI / 2);
  const deep = HALF_WIDTH + 2.4 + DEEP * 1.5 + 1.6;
  for (const { m, x, z } of side.beside([track.town[0], track.square[0]], 3.1, deep)) if (z > 91 && z < 156) more.push({ m: m.scale(new Vector3(1, 1.28, 1)), x, z });
  for (const { m, x, z } of more) {
    if (side.road(x, z, HALF_WIDTH + 1.5 + DEEP / 2 + 0.6) || taken.some(([a, b]) => Math.hypot(a - x, b - z) < 6.1) || kept.some(([a, b, far]) => Math.hypot(a - x, b - z) < far + 1.5)) continue;
    if ((z > canalLow - 3.2 && z < canalHigh + 3.2 && x > CANAL.from - 6 && x < CANAL.to + 2) || (Math.abs(x - BELFRY.x) < 20 && z > 122)) continue;
    taken.push([x, z]);
    shade.cast(block(m, 6.1, DEEP), 0, 11);
    plots.push({ m, kind: Math.floor(noise.hash(d++) * 3.99), high: 8.4 + 2.4 * noise.hash(d++), roof: roofs[Math.floor(noise.hash(d++) * 3)]! });
  }
  const market = new KartMarket(kit, shade);
  for (const { m } of plots) market.front(m, DEEP / 2);
  market.fill(side, [track.town[0] + 6, track.square[0] - 6], (x, z, wide) => {
    if (z > canalLow - wide && z < canalHigh + wide && x > CANAL.from - wide && x < CANAL.to + wide) return false;
    if (Math.abs(x - BELFRY.x) < 14.5 + wide && z > BELFRY.z - 3.5 - wide) return false;
    return !kept.some(([a, b, far]) => Math.hypot(a - x, b - z) < far - 2 + wide) && !plots.some(({ m }) => inside(m, x, z, wide));
  });

  const build = (g: BufferGeometry, x: number, y: number, z: number, colour: number, cut: Cut): void => void stone.push(dress(g.translate(x, y, z), colour, cut));
  // The belfry: a hall of brick, two square stages, and the eight-sided lantern on top.
  const clay = 0xc08a62;
  const { x: bx, z: bz } = BELFRY;
  build(new BoxGeometry(29, 8.6, 9), bx, 4.3, bz + 1, clay, PALACE);
  build(new BoxGeometry(29.6, 0.7, 9.6), bx, 8.9, bz + 1, 0xd7c6a6, PLAIN);
  build(new BoxGeometry(8.4, 17, 8.4), bx, 8.5, bz, clay, SPIRE);
  build(new BoxGeometry(9, 0.8, 9), bx, 17.3, bz, 0xd7c6a6, PLAIN);
  build(new BoxGeometry(7, 9, 7), bx, 22, bz, clay, SPIRE);
  build(new BoxGeometry(7.6, 0.7, 7.6), bx, 26.7, bz, 0xd7c6a6, PLAIN);
  for (const [half, low, high] of [[4.1, 17.6, 4.6], [3.4, 27, 3.8]] as const) {
    for (const a of [-1, 1]) for (const b of [-1, 1]) {
      build(new CylinderGeometry(0.62, 0.62, high, 8), bx + a * half, low + high / 2, bz + b * half, 0xcfa27c, PLAIN);
      build(new ConeGeometry(0.72, 2, 8), bx + a * half, low + high + 1, bz + b * half, 0x4b5058, PLAIN);
    }
  }
  for (let k = 0; k < 8; k++) stone.push(dress(new PlaneGeometry(2.36, 8.2).translate(0, 0, 2.85), 0xd9b48e, [0.78, 0.5, 0.862, 1]).applyMatrix4(new Matrix4().makeRotationY((k * Math.PI) / 4).setPosition(bx, 31.1, bz)));
  build(new CylinderGeometry(3.3, 3.3, 0.9, 8).rotateY(Math.PI / 8), bx, 35.5, bz, 0xd7c6a6, PLAIN);
  for (let k = 0; k < 8; k++) build(new ConeGeometry(0.3, 1.5, 5), bx + Math.sin((k * Math.PI) / 4) * 2.9, 36.6, bz + Math.cos((k * Math.PI) / 4) * 2.9, 0xd7c6a6, PLAIN);
  // Its clock, on all four sides.
  for (let k = 0; k < 4; k++) {
    const m = new Matrix4().makeRotationY((k * Math.PI) / 2).setPosition(bx, 23.4, bz);
    for (const [r, z, colour] of [[1.75, 3.56, GOLD], [1.5, 3.6, 0x14161a]] as const) stone.push(dress(new CircleGeometry(r, 24).translate(0, 0, z), colour, PLAIN).applyMatrix4(m));
    for (let h = 0; h < 12; h++) stone.push(dress(new PlaneGeometry(0.1, 0.32).translate(0, 1.24, 3.63).applyMatrix4(new Matrix4().makeRotationZ((h * Math.PI) / 6)), GOLD, PLAIN).applyMatrix4(m));
    for (const [turn, long] of [[0.5, 1.2], [2.2, 0.8]] as const) stone.push(dress(new PlaneGeometry(0.1, long).translate(0, long / 2, 3.64).applyMatrix4(new Matrix4().makeRotationZ(turn)), GOLD, PLAIN).applyMatrix4(m));
  }

  // The town hall: a long gothic front with a steep roof, and the slender tower that does not stand in the middle.
  const { x: hx, z: hz } = HALL;
  const pale = 0xffffff;
  build(new BoxGeometry(33, 12.5, 8), hx, 6.25, hz, pale, PALACE);
  for (const lean of [-1, 1]) build(new BoxGeometry(33, 0.2, 7.2).rotateX(lean * 0.98), hx, 14.9, hz + lean * 1.95, 0x4a4e57, PLAIN);
  for (const end of [-1, 1]) {
    build(new CylinderGeometry(1, 1, 15, 8), hx + end * 16.5, 7.5, hz - 4, 0xe9dfca, PLAIN);
    build(new ConeGeometry(1.25, 5, 8), hx + end * 16.5, 17.5, hz - 4, 0x4a4e57, PLAIN);
    // Dormers in the roof.
    for (let k = 0; k < 3; k++) build(new BoxGeometry(1.1, 1.3, 1.6), hx + end * (5 + k * 4), 14.2, hz - 2.6, 0xd8cdb6, PLAIN);
  }
  const tx = hx + 2.4;
  build(new BoxGeometry(6, 21, 6), tx, 10.5, hz - 2.4, pale, SPIRE);
  build(new BoxGeometry(6.7, 0.7, 6.7), tx, 21, hz - 2.4, 0xe9dfca, PLAIN);
  for (const a of [-1, 1]) for (const b of [-1, 1]) {
    build(new CylinderGeometry(0.45, 0.5, 6, 6), tx + a * 2.9, 23.6, hz - 2.4 + b * 2.9, 0xe9dfca, PLAIN);
    build(new ConeGeometry(0.6, 2.6, 6), tx + a * 2.9, 27.9, hz - 2.4 + b * 2.9, 0xd8cdb6, PLAIN);
  }
  for (let k = 0; k < 8; k++) stone.push(dress(new PlaneGeometry(1.96, 10).translate(0, 0, 2.36), pale, [0.78, 0.5, 0.862, 1]).applyMatrix4(new Matrix4().makeRotationY((k * Math.PI) / 4).setPosition(tx, 26, hz - 2.4)));
  build(new CylinderGeometry(2.7, 2.7, 0.6, 8).rotateY(Math.PI / 8), tx, 31.2, hz - 2.4, 0xe9dfca, PLAIN);
  build(new CylinderGeometry(0.25, 2.1, 9.5, 8), tx, 36.2, hz - 2.4, pale, [0.78, 0.5, 0.99, 1]);
  build(new ConeGeometry(0.5, 1.9, 6), tx, 41.8, hz - 2.4, GOLD, PLAIN);
  build(new SphereGeometry(0.32, 8, 6), tx, 43, hz - 2.4, GOLD, PLAIN);

  const [stones, stonesLit] = stoneFronts();
  const town = (parts: BufferGeometry[], map: Picture, lit: Picture, name: string): Mesh => {
    const shape = mergeGeometries(parts);
    shape.computeVertexNormals();
    const mesh = new Mesh(shape, weather(new MeshStandardMaterial({ map, emissiveMap: lit, emissive: 0xffffff, emissiveIntensity: 0.75, vertexColors: true, roughness: 0.85, side: 2, alphaTest: 0.5 }), { splash: 0.6, dirt: 0.4 }));
    mesh.receiveShadow = true;
    mesh.name = name;
    return mesh;
  };

  const bruges = buildBruges(follies(track).at(track.port, 0), plots.map(({ m }) => m), shade, () => {
    const [bricks, bricksLit] = brickFronts();
    bruges.add(town(plainHouses(plots), bricks, bricksLit, 'Houses'));
  });

  // The canal between its quays, with the arches of the two bridges.
  const long = CANAL.to - CANAL.from;
  const canal = new Mesh(new PlaneGeometry(long, CANAL.half * 2).rotateX(-Math.PI / 2).translate((CANAL.from + CANAL.to) / 2, 0.02, CANAL.z), createWater(grain, time, 'canal'));
  canal.name = 'Canal';
  const flat = new Matrix4();
  for (const shore of [-1, 1]) kit.box(flat, [long, 0.55, 0.5], [(CANAL.from + CANAL.to) / 2, 0.25, CANAL.z + shore * (CANAL.half + 0.25)], 0x7b6f60);
  for (const x of [CANAL.from, CANAL.to]) kit.box(flat, [0.5, 0.55, CANAL.half * 2 + 1], [x, 0.25, CANAL.z], 0x7b6f60);
  const spot = KartTrack.createSpot();
  for (const near of [141, 104]) {
    track.sample(track.nearest(near, CANAL.z, 1), spot);
    const m = new Matrix4().makeRotationY(Math.atan2(spot.tx, spot.tz)).setPosition(spot.x, 0, spot.z);
    const wall = new Shape();
    wall.moveTo(-10, 0);
    for (let k = 0; k <= 20; k++) wall.lineTo(-10 + k, Math.max(0.05, spot.y * Math.cos(((k - 10) / 20) * Math.PI) ** 0.8));
    wall.lineTo(10, 0);
    wall.closePath();
    const arch = new Path();
    arch.moveTo(-3.4, 0);
    for (let k = 0; k <= 12; k++) arch.lineTo(-3.4 * Math.cos((k / 12) * Math.PI), 0.02 + (spot.y - 0.32) * Math.sin((k / 12) * Math.PI));
    wall.holes.push(arch);
    for (const x of [-HALF_WIDTH - 0.72, HALF_WIDTH + 0.34]) kit.shape(new ExtrudeGeometry(wall, { depth: 0.38, bevelEnabled: false }).rotateY(-Math.PI / 2).translate(x + 0.38, 0, 0), m, 0x9b8c76);
  }
  boat(kit, new Matrix4().makeTranslation(122, 0.03, CANAL.z - 2.6), 0x1d3f66);
  boat(kit, new Matrix4().makeRotationY(Math.PI).setPosition(116, 0.03, CANAL.z + 2.7), 0x7a2621);
  boat(kit, new Matrix4().makeRotationY(0.05).setPosition(154, 0.03, CANAL.z + 2.6), 0x7a2621);
  for (const [x, z, turn] of [[128.5, 0.6, 0.4], [130.2, -0.8, 0.9], [111, -0.4, 2.7], [150, -1.4, 3.4], [94, 0.5, 0.2], [92, -1.1, -0.5]] as const) swan(kit, new Matrix4().makeRotationY(turn).setPosition(x, 0.06, CANAL.z + z));
  for (let x = CANAL.from + 8.5; x < CANAL.to - 1; x += 4.5) for (const shore of [-1, 1]) if (!side.road(x, CANAL.z, HALF_WIDTH + 2)) market.sill(x, CANAL.z + shore * (CANAL.half + 0.25));
  // Lanterns along the water and round the carpet.
  const lamps: Vector3[] = [...market.lamps];
  const lantern = (x: number, z: number): void => {
    if (side.road(x, z, HALF_WIDTH + 0.9)) return;
    kit.box(flat, [0.12, 3.6, 0.12], [x, 1.8, z], STEEL);
    kit.box(flat, [0.42, 0.08, 0.42], [x, 4.15, z], STEEL);
    lamps.push(new Vector3(x, 3.85, z));
  };
  for (let x = CANAL.from + 4; x < CANAL.to; x += 9) for (const shore of [-1, 1]) lantern(x, CANAL.z + shore * (CANAL.half + 1));
  for (let k = 0; k < 10; k++) lantern(CARPET.x + Math.cos((k / 10) * Math.PI * 2) * (CARPET.a + 1.6), CARPET.z + Math.sin((k / 10) * Math.PI * 2) * (CARPET.b + 1.5));
  // Strings of lamps across the narrow streets; the square stays open to the sky.
  const strings: Vector3[] = [];
  for (let s = track.town[0] + 4; s < track.town[1]; s += 12) {
    if (track.within(track.square, s)) continue;
    track.sample(s, spot);
    const m = new Matrix4().makeRotationY(Math.atan2(spot.tx, spot.tz)).setPosition(spot.x, spot.y, spot.z);
    const reach = HALF_WIDTH + 2;
    for (let k = 0; k <= 14; k++) {
      const t = (k / 14) * 2 - 1;
      strings.push(new Vector3(t * reach, 5.3 + 1.1 * t * t, 0).applyMatrix4(m));
    }
    for (let k = 0; k < 6; k++) {
      const [a, b] = [(k / 6) * 2 - 1, ((k + 1) / 6) * 2 - 1];
      const [ya, yb] = [5.36 + 1.1 * a * a, 5.36 + 1.1 * b * b];
      const run = (b - a) * reach;
      kit.box(m.clone().multiply(new Matrix4().makeTranslation(((a + b) / 2) * reach, (ya + yb) / 2, 0)), [Math.hypot(run, yb - ya), 0.03, 0.03], [0, 0, 0], STEEL, Math.atan2(yb - ya, run));
    }
  }
  return [
    paving(grain, shade, cobbles), bruges, town(stone, stones, stonesLit, 'Landmarks'), canal, carpet(noise), side.site(kit, 'TownSite'),
    side.bulbs(strings, 0.085, () => new Color(0xffc56b).multiplyScalar(2.6)), side.bulbs(lamps, 0.2, () => new Color(0xffce86).multiplyScalar(2.2)),
    placeSign(side, 'BRUGES', track.port - 19), placeSign(side, 'BRUSSELS', track.square[0] - 4),
  ];
}
