import type { Object3D} from 'three';
import {
  BackSide, BufferAttribute, BufferGeometry, Color, CatmullRomCurve3, CylinderGeometry, DataTexture, Group, InstancedBufferAttribute, InstancedMesh, LatheGeometry, MathUtils, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  PlaneGeometry, RedFormat, RepeatWrapping, ShaderMaterial, SphereGeometry, SRGBColorSpace, TubeGeometry, Vector2, Vector3,
} from 'three';
import { ownMipmaps, Picture } from '../core/Picture.ts';
import { Noise, WORLD_SEED } from '../core/Noise.ts';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { People, Stance, ANKLE } from '../track/People.ts';
import { SignKit } from '../track/SignKit.ts';
import { ART_RAILS, BOARD_GLSL, BRAND, createSignMaterial, POSTER, sponsorBoards } from '../track/SponsorBoards.ts';
import { HALF_WIDTH, HALL, KartTrack } from './KartTrack.ts';
import { FIELD, GRID, LINE } from './KartRace.ts';
import { KartScreen } from './KartScreen.ts';

/** Sober colours: the karts and the bubbles bring the rest. */
const PAINT = { steel: 0x2b2f35, dark: 0x14161a, wall: 0xc4c0b6, beam: 0x8d8b85, truss: 0xc3c8ce, ramp: 0x20242a, red: 0xa8241c, band: 0x1d3f66, cream: 0xe8e2d2, gold: 0xc79a3b, concrete: 0x625f5a, light: 0xfff4dd } as const;
/** Thickness of the bridge floor. */
const DECK = 0.34;
/** Below this height the side of a ramp is closed; higher up it stands on posts. */
const CLOSED = 2;
const RAIL = 0.52;
/** Big bottles in the open spaces: x, z, height. */
export const BOTTLES: readonly (readonly [number, number, number])[] = [[-38, 15.5, 8.6], [-20, 20, 7.2], [31, -15, 9], [17, -13, 7], [-29, -8, 5.2], [54, 33, 8]];
const TUNNEL_RADIUS = 4.9;

/** Fine speckle for floors: 0.5 on average, repeats without a seam. */
function speckle(): DataTexture {
  const size = 256;
  const noise = new Noise(WORLD_SEED + 71);
  const data = new Uint8Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const n = 0.5 * noise.tile2(x / 32, y / 32, 8) + 0.3 * noise.tile2(x / 8, y / 8, 32) + 0.2 * noise.hash(y * size + x);
      data[y * size + x] = Math.round(MathUtils.clamp(n, 0, 1) * 255);
    }
  }
  const texture = new DataTexture(data, size, size, RedFormat);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.anisotropy = 4;
  ownMipmaps(texture, 1);
  return texture;
}

/** Where a point of the cross-section of the track lies: metres beside the middle and above the road. */
type Section = readonly (readonly [number, number])[];

/** The indoor circuit: hall, track, barriers, bridge, tunnel and the giant bottles. */
export class KartHall {
  readonly group = new Group();
  private readonly time = { value: 0 };
  /** Above the line, facing the grid. */
  readonly screen = new KartScreen(3.7);
  private readonly track: KartTrack;

  constructor(track: KartTrack) {
    this.track = track;
    const grain = speckle();
    const kit = new SignKit();
    this.group.add(this.floor(grain), this.road(grain), this.rails(), this.tunnel(), this.lights(), this.windows(), this.springs(), this.neon(), this.boxes(), this.crowd(kit), ...this.bottles());
    this.shell(kit);
    this.supports(kit);
    this.signs(kit);
    this.columns(kit);
    this.gantry(kit);
    const site = new Mesh(kit.build(), createSignMaterial());
    site.name = 'KartSite';
    site.receiveShadow = true;
    this.group.add(site);
    this.group.traverse((o) => {
      if (o === this.group || o instanceof InstancedMesh) return;
      o.updateMatrix();
      o.matrixAutoUpdate = false;
    });
  }

  update(dt: number): void {
    this.time.value += dt;
  }

  /** Sweeps a cross-section along the whole track. */
  private sweep(section: Section, from = 0, to = this.track.count): BufferGeometry {
    const { track } = this;
    const across = section.length;
    const rows = to - from + 1;
    const position = new Float32Array(rows * across * 3);
    const way = new Float32Array(rows * across * 3);
    const bend = new Float32Array(rows * across);
    const index = new Uint32Array((rows - 1) * (across - 1) * 6);
    for (let r = 0; r < rows; r++) {
      const i = (from + r) % track.count;
      // Positive where the road bends to the right.
      const j = (i + 6) % track.count;
      const k = (i + track.count - 6) % track.count;
      const turn = track.tx[k]! * track.tz[j]! - track.tz[k]! * track.tx[j]!;
      section.forEach(([lat, up], c) => {
        const o = (r * across + c) * 3;
        position[o] = track.px[i]! - track.tz[i]! * lat;
        position[o + 1] = track.py[i]! + up;
        position[o + 2] = track.pz[i]! + track.tx[i]! * lat;
        way[o] = lat;
        way[o + 1] = (from + r) * track.spacing;
        way[o + 2] = track.line[i]!;
        bend[r * across + c] = turn;
      });
    }
    for (let r = 0, n = 0; r < rows - 1; r++) {
      for (let c = 0; c < across - 1; c++) {
        const a = r * across + c;
        index.set([a, a + 1, a + across, a + 1, a + across + 1, a + across], n);
        n += 6;
      }
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(position, 3));
    g.setAttribute('aWay', new BufferAttribute(way, 3));
    g.setAttribute('aBend', new BufferAttribute(bend, 1));
    g.setIndex(new BufferAttribute(index, 1));
    g.computeVertexNormals();
    return g;
  }

  private floor(grain: DataTexture): Mesh {
    const material = new MeshStandardMaterial({ color: PAINT.concrete, roughness: 0.42, metalness: 0 });
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uGrain = { value: grain };
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vFloor;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFloor = position.xz;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform sampler2D uGrain;\nvarying vec2 vFloor;')
        .replace('#include <map_fragment>', /* glsl */ `
          float grain = texture2D(uGrain, vFloor * 0.23).r;
          float cloud = texture2D(uGrain, vFloor * 0.021).r;
          vec2 slab = abs(fract(vFloor / 6.0) - 0.5) * 6.0;
          float joint = smoothstep(2.97, 2.99, max(slab.x, slab.y));
          diffuseColor.rgb *= (0.55 + 0.35 * grain + 0.6 * cloud) * (1.0 - 0.5 * joint);`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = 0.18 + 0.34 * cloud;');
    };
    const mesh = new Mesh(new PlaneGeometry(HALL.x * 2, HALL.z * 2).rotateX(-Math.PI / 2).translate(0, -0.03, 0), material);
    mesh.receiveShadow = true;
    mesh.name = 'Floor';
    return mesh;
  }

  /** Dark, polished road with a rubbered line, painted edges and the line across at the start. */
  private road(grain: DataTexture): Mesh {
    const g = this.sweep([[-HALF_WIDTH, 0], [-2.6, 0], [-1.3, 0], [0, 0], [1.3, 0], [2.6, 0], [HALF_WIDTH, 0]]);
    const material = new MeshStandardMaterial({ color: 0x303236, roughness: 0.4, metalness: 0 });
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uGrain = { value: grain };
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aWay;\nattribute float aBend;\nvarying vec3 vWay;\nvarying float vBend;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWay = aWay;\nvBend = aBend;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform sampler2D uGrain;\nvarying vec3 vWay;\nvarying float vBend;')
        .replace('#include <map_fragment>', /* glsl */ `
          float grain = texture2D(uGrain, vWay.xy * 0.31).r;
          float cloud = texture2D(uGrain, vWay.xy * vec2(0.06, 0.017)).r;
          float streak = texture2D(uGrain, vWay.xy * vec2(0.55, 0.012)).r;
          // Rubber where everybody drives, in streaks.
          float beside = vWay.x - vWay.z;
          float rubber = exp(-beside * beside * 0.9) * (0.45 + 0.75 * streak);
          float aa = fwidth(vWay.x) + 1e-4;
          float rim = ${HALF_WIDTH.toFixed(2)} - abs(vWay.x);
          float edge = 1.0 - smoothstep(0.045, 0.045 + aa, abs(rim - 0.5));
          // Which side of the bend: above 0 on the inside.
          float inner = vBend * sign(vWay.x);
          float dirt = 1.0 - smoothstep(0.0, 0.25, rim);
          vec3 road = diffuseColor.rgb * (0.62 + 0.4 * grain + 0.45 * cloud);
          road *= 1.0 - 0.62 * rubber;
          // Outside a corner a band in the blue of the water, inside it a kerb.
          float strip = 1.0 - smoothstep(0.42, 0.42 + aa, rim);
          road = mix(road, vec3(0.09, 0.36, 0.42) * (0.7 + 0.5 * grain), strip * smoothstep(0.24, 0.27, -inner));
          float block = step(0.5, fract(vWay.y / 1.2));
          road = mix(road, mix(vec3(0.5, 0.03, 0.025), vec3(0.7), block) * (0.7 + 0.45 * grain), strip * smoothstep(0.4, 0.43, inner));
          road = mix(road, vec3(0.72) * (0.75 + 0.4 * grain), edge * 0.9);
          road *= 1.0 - 0.4 * dirt;
          // Chequered line at the start.
          float over = vWay.y - ${LINE.toFixed(2)};
          float on = step(0.0, over) * step(over, 1.0);
          vec2 square = floor(vec2(vWay.x + 40.0, over) / 0.5);
          road = mix(road, mod(square.x + square.y, 2.0) > 0.5 ? vec3(0.7) : vec3(0.02), on);
          diffuseColor.rgb = road;`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(0.12 + 0.26 * cloud + 0.1 * grain + 0.14 * rubber, 0.0, 1.0);');
    };
    const mesh = new Mesh(g, material);
    mesh.receiveShadow = true;
    mesh.name = 'Road';
    return mesh;
  }

  /** Black rubber barriers on both sides, with a white strip of own brands on the road side and on the back. */
  private rails(): Mesh {
    const h = HALF_WIDTH;
    const section: Section = [[h, 0], [h + 0.03, 0.2], [h + 0.07, RAIL - 0.04], [h + 0.1, RAIL], [h + 0.24, RAIL], [h + 0.28, RAIL - 0.04], [h + 0.31, 0], [h + 0.31, -DECK]];
    const parts = [1, -1].map((side) => {
      const line = section.map(([lat, up]) => [lat * side, up] as const);
      const g = this.sweep(side > 0 ? line : line.reverse());
      const way = g.attributes.aWay!;
      const n = section.length;
      for (let i = 0; i < way.count; i++) {
        const c = side > 0 ? i % n : n - 1 - (i % n);
        // Height plus 2, with a sign for the way the text runs; it passes through 0 on top.
        way.setX(i, (section[c]![1] + 2) * side * (c < 4 ? -1 : 1));
      }
      return g;
    });
    const material = new MeshStandardMaterial({ roughness: 0.42, metalness: 0 });
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uBoards = { value: sponsorBoards().texture };
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aWay;\nvarying vec3 vWay;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWay = aWay;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>\nvarying vec3 vWay;\n${BOARD_GLSL}\nconst float BRANDS[${ART_RAILS.length}] = float[](${ART_RAILS.map((b) => b.toFixed(1)).join(', ')});`)
        .replace('#include <map_fragment>', /* glsl */ `
          float up = abs(vWay.x) - 2.0;
          float aa = fwidth(vWay.x) + 1e-4;
          float strip = smoothstep(0.19 - aa, 0.19, up) * (1.0 - smoothstep(0.45, 0.45 + aa, up));
          // Panels of 1.6 m; a brand every other panel, a new pair after a while.
          float along = vWay.y / 1.6;
          float panel = floor(along);
          float cut = min(fract(along), 1.0 - fract(along)) * 1.6;
          float seam = smoothstep(0.008, 0.008 + fwidth(vWay.y), cut);
          vec2 at = vec2((fract(along) - 0.5) * 1.6 / 1.0, (up - 0.2) / 0.24);
          if (vWay.x < 0.0) at.x = -at.x;
          at.x += 0.5;
          vec4 slope = vec4(dFdx(vWay.y), dFdx(up) / 0.24, dFdy(vWay.y), dFdy(up) / 0.24);
          float pick = floor(mod(floor(panel / 14.0) * 5.0 + mod(panel, 2.0) * 3.0, ${ART_RAILS.length.toFixed(1)}));
          vec3 label = boardColour(BRANDS[int(pick)], clamp(at, 0.0, 1.0), slope);
          float inside = step(0.0, at.x) * step(at.x, 1.0);
          vec3 paint = mix(vec3(0.68, 0.68, 0.66), label, inside);
          diffuseColor.rgb = mix(vec3(0.018, 0.019, 0.021), paint, strip) * (0.45 + 0.55 * seam);`);
    };
    const mesh = new Mesh(mergeGeometries(parts), material);
    mesh.receiveShadow = true;
    mesh.name = 'Rails';
    return mesh;
  }

  /** Walls with a band, columns, and trusses under a dark roof. */
  private shell(kit: SignKit): void {
    const m = new Matrix4();
    const { x, z, roof } = HALL;
    for (const [w, turn, px, pz] of [[x * 2, 0, 0, -z], [x * 2, Math.PI, 0, z], [z * 2, Math.PI / 2, -x, 0], [z * 2, -Math.PI / 2, x, 0]] as const) {
      m.makeRotationY(turn).setPosition(px, 0, pz);
      kit.box(m, [w, roof, 0.2], [0, roof / 2, -0.1], PAINT.wall);
      kit.box(m, [w, 1.9, 0.06], [0, 0.95, 0.03], PAINT.dark);
      // Seams between the wall panels, and a beam on top.
      for (const y of [3.4, 5.4, 7.4]) kit.box(m, [w, 0.035, 0.02], [0, y, 0.01], PAINT.beam);
      kit.box(m, [w, 1.1, 0.5], [0, roof - 1.3, 0.25], PAINT.beam);
      for (let c = -w / 2; c <= w / 2 + 0.1; c += w / Math.round(w / 12.2)) kit.box(m, [0.6, roof, 0.5], [c, roof / 2, 0.25], PAINT.dark);
    }
    m.identity();
    kit.box(m, [x * 2, 0.2, z * 2], [0, roof + 0.1, 0], PAINT.dark);
    for (let t = -x + 6.1; t < x; t += 12.2) {
      kit.box(m, [0.16, 0.16, z * 2], [t, roof - 0.25, 0], PAINT.steel);
      kit.box(m, [0.16, 0.16, z * 2], [t, roof - 1.7, 0], PAINT.steel);
      for (let k = -z + 1.5; k < z; k += 3) {
        const brace = new Matrix4().makeRotationY(Math.PI / 2).setPosition(t, roof - 0.98, k);
        kit.box(brace, [0.08, 2.05, 0.08], [0, 0, 0], PAINT.steel, Math.round((k + z) / 3) % 2 === 0 ? 0.78 : -0.78);
      }
    }
  }

  /** Rows of fluorescent tubes the length of the hall. */
  private lights(): InstancedMesh {
    const spots: [number, number][] = [];
    for (let b = -HALL.z + 5; b < HALL.z - 3; b += 9) for (let a = -HALL.x + 4; a < HALL.x - 3; a += 4.4) spots.push([a, b]);
    const lamp = new InstancedMesh(new PlaneGeometry(2.7, 0.26).rotateX(Math.PI / 2), new MeshBasicMaterial({ color: new Color(0xf6f8ff).multiplyScalar(2.6) }), spots.length);
    const m = new Matrix4();
    spots.forEach(([a, b], i) => lamp.setMatrixAt(i, m.makeTranslation(a, HALL.roof - 1.95, b)));
    lamp.name = 'Lamps';
    return lamp;
  }

  /** Small windows high in the long walls, with daylight behind them. */
  private windows(): InstancedMesh {
    const places = [-54, -34, -10, 14, 38, 50];
    const mesh = new InstancedMesh(new PlaneGeometry(2.6, 1.3), new MeshBasicMaterial({ color: new Color(0xdbe9f2).multiplyScalar(1.15) }), places.length * 2);
    const m = new Matrix4();
    places.forEach((x, i) => {
      mesh.setMatrixAt(i * 2, m.makeTranslation(x, 9.2, -HALL.z + 0.06));
      mesh.setMatrixAt(i * 2 + 1, m.makeRotationY(Math.PI).setPosition(-x, 9.2, HALL.z - 0.06));
    });
    mesh.name = 'Windows';
    return mesh;
  }

  /** Black columns wherever there is room between the stretches, with padding below and now and then an extinguisher. */
  private columns(kit: SignKit): void {
    const m = new Matrix4();
    let n = 0;
    for (let x = -HALL.x + 12.2; x < HALL.x - 6; x += 12.2) {
      for (let z = -HALL.z + 9.2; z < HALL.z - 5; z += 9) {
        if (this.below(x, z, 99, HALF_WIDTH + 1.3) || BOTTLES.some(([bx, bz]) => Math.hypot(bx - x, bz - z) < 3)) continue;
        m.makeTranslation(x, 0, z);
        kit.box(m, [0.7, HALL.roof, 0.7], [0, HALL.roof / 2, 0], PAINT.dark);
        kit.box(m, [0.95, 1.5, 0.95], [0, 0.75, 0], PAINT.steel);
        if (n++ % 2 === 0) for (const side of [-1, 1]) kit.box(m, [0.16, 0.5, 0.16], [0, 2.1, side * 0.43], PAINT.red);
      }
    }
  }

  /** White springs that hold the barriers. */
  private springs(): InstancedMesh {
    const { track } = this;
    const spots: [number, number, number][] = [];
    for (let i = 0; i < track.count; i += 4) {
      if (track.py[i]! > 0.04) continue;
      for (const side of [-1, 1]) {
        const far = side * (HALF_WIDTH + 1.6);
        if (this.below(track.px[i]! - track.tz[i]! * far, track.pz[i]! + track.tx[i]! * far, 3, HALF_WIDTH + 1.1)) continue;
        const out = side * (HALF_WIDTH + 0.33);
        spots.push([track.px[i]! - track.tz[i]! * out, track.pz[i]! + track.tx[i]! * out, Math.atan2(-track.tz[i]! * side, track.tx[i]! * side)]);
      }
    }
    const coil: Vector2[] = [];
    for (let k = 0; k <= 8; k++) coil.push(new Vector2(k % 2 === 0 ? 0.075 : 0.11, k * 0.045));
    const mesh = new InstancedMesh(new LatheGeometry(coil, 7).rotateX(Math.PI / 2).translate(0, 0.27, 0), new MeshStandardMaterial({ color: 0xd9d8d2, roughness: 0.5 }), spots.length);
    const m = new Matrix4();
    spots.forEach(([x, z, turn], i) => mesh.setMatrixAt(i, m.makeRotationY(turn).setPosition(x, 0, z)));
    mesh.name = 'Springs';
    return mesh;
  }

  /** Arches of light over the climb and the big drop, from blue to violet. */
  private neon(): InstancedMesh {
    const spots: number[] = [];
    for (let s = 90; s <= 122; s += 4) spots.push(s);
    for (let s = 170; s <= 194; s += 4) spots.push(s);
    const [w, h, round] = [HALF_WIDTH + 0.3, 3.7, 1.7];
    const path: Vector3[] = [new Vector3(-w, 0, 0), new Vector3(-w, 1, 0)];
    for (let k = 0; k <= 5; k++) path.push(new Vector3(-w + round - Math.cos((k / 10) * Math.PI) * round, h - round + Math.sin((k / 10) * Math.PI) * round, 0));
    for (let k = 5; k >= 0; k--) path.push(new Vector3(w - round + Math.cos((k / 10) * Math.PI) * round, h - round + Math.sin((k / 10) * Math.PI) * round, 0));
    path.push(new Vector3(w, 1, 0), new Vector3(w, 0, 0));
    const mesh = new InstancedMesh(new TubeGeometry(new CatmullRomCurve3(path, false, 'catmullrom', 0.3), 34, 0.055, 6), new MeshBasicMaterial(), spots.length);
    const m = new Matrix4();
    const colour = new Color();
    const spot = KartTrack.createSpot();
    spots.forEach((s, i) => {
      this.track.sample(s, spot);
      m.makeRotationY(Math.atan2(spot.tx, spot.tz)).setPosition(spot.x, spot.y + RAIL - 0.1, spot.z);
      mesh.setMatrixAt(i, m);
      const t = (s < 150 ? s - 90 : 194 - s) / (s < 150 ? 32 : 24);
      mesh.setColorAt(i, colour.setHSL(0.55 + 0.33 * t, 1, 0.5).multiplyScalar(1.7));
    });
    mesh.name = 'Neon';
    return mesh;
  }

  /** Painted boxes on the grid with their numbers. */
  private boxes(): Mesh {
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = size * FIELD;
    canvas.height = size;
    const g = canvas.getContext('2d')!;
    g.fillStyle = '#d8d8d4';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = '900 62px "Arial Black", "Helvetica Neue", Arial, sans-serif';
    for (let i = 0; i < FIELD; i++) {
      // The line in front of the kart, a short piece back on both sides, and the number behind it.
      g.fillRect(i * size + 6, 8, size - 12, 9);
      for (const x of [6, size - 15]) g.fillRect(i * size + x, 8, 9, 34);
      g.fillText(String(i + 1), i * size + size / 2, 66, 70);
    }
    const spot = KartTrack.createSpot();
    const parts = Array.from({ length: FIELD }, (_, i) => {
      const [back, lat] = GRID(i);
      this.track.sample(LINE - back + 0.55, spot);
      const plane = new PlaneGeometry(1.9, 1.9).translate(0, 0, 0);
      const uv = plane.attributes.uv!;
      for (let k = 0; k < 4; k++) uv.setX(k, (uv.getX(k) + i) / FIELD);
      // Top of the picture ahead, its right side to the right of the driver.
      const m = new Matrix4().makeBasis(new Vector3(-spot.tz, 0, spot.tx), new Vector3(spot.tx, 0, spot.tz), new Vector3(0, 1, 0));
      return plane.applyMatrix4(m.setPosition(spot.x - spot.tz * lat, spot.y + 0.006, spot.z + spot.tx * lat));
    });
    const mesh = new Mesh(mergeGeometries(parts), new MeshStandardMaterial({ map: new Picture(canvas, SRGBColorSpace, 8), transparent: true, opacity: 0.85, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    mesh.receiveShadow = true;
    mesh.name = 'GridBoxes';
    return mesh;
  }

  /** Is there track within `reach` metres of this spot, lower than `height`? */
  private below(x: number, z: number, height: number, reach: number): boolean {
    const { px, py, pz, count } = this.track;
    for (let i = 0; i < count; i++) if (py[i]! < height && (px[i]! - x) ** 2 + (pz[i]! - z) ** 2 < reach * reach) return true;
    return false;
  }

  /** Closed sides under the ramps, posts and a floor under the bridge. */
  private supports(kit: SignKit): void {
    const { track } = this;
    const { count, px, py, pz, tx, tz } = track;
    const wide = HALF_WIDTH + 0.29;
    const wall: number[] = [];
    const slab: number[] = [];
    const quad = (out: number[], ...p: [number, number, number][]): void => {
      for (const k of [0, 1, 2, 0, 2, 3]) out.push(...p[k]!);
    };
    for (let i = 0; i < count; i++) {
      const j = (i + 1) % count;
      if (py[i]! < 0.03 && py[j]! < 0.03) continue;
      const corner = (k: number, side: number, y: number): [number, number, number] => [px[k]! - tz[k]! * side * wide, y, pz[k]! + tx[k]! * side * wide];
      const [a, b] = [py[i]! - DECK, py[j]! - DECK];
      if (Math.max(py[i]!, py[j]!) < CLOSED) {
        quad(wall, corner(i, 1, py[i]!), corner(j, 1, py[j]!), corner(j, 1, -0.03), corner(i, 1, -0.03));
        quad(wall, corner(j, -1, py[j]!), corner(i, -1, py[i]!), corner(i, -1, -0.03), corner(j, -1, -0.03));
      } else {
        quad(slab, corner(i, 1, a), corner(j, 1, b), corner(j, -1, b), corner(i, -1, a));
        if (Math.min(py[i]!, py[(i + count - 1) % count]!) < CLOSED && py[i]! > CLOSED - 0.2) quad(wall, corner(i, -1, a + DECK), corner(i, 1, a + DECK), corner(i, 1, -0.03), corner(i, -1, -0.03));
      }
    }
    const solid = (list: number[]): BufferGeometry => {
      const g = new BufferGeometry();
      g.setAttribute('position', new BufferAttribute(new Float32Array(list), 3));
      g.setAttribute('uv', new BufferAttribute(new Float32Array((list.length / 3) * 2), 2));
      g.computeVertexNormals();
      return g;
    };
    const here = new Matrix4();
    // Seen from either side: a second copy the other way round.
    const both = (list: number[]): number[] => {
      const all = [...list];
      for (let t = 0; t < list.length; t += 9) all.push(...list.slice(t, t + 3), ...list.slice(t + 6, t + 9), ...list.slice(t + 3, t + 6));
      return all;
    };
    kit.shape(solid(both(wall)), here, PAINT.ramp);
    kit.shape(solid(both(slab)), here, PAINT.steel);
    for (let i = 0; i < count; i += 9) {
      const top = py[i]! - DECK;
      if (py[i]! < CLOSED) continue;
      const m = new Matrix4().makeBasis(new Vector3(-tz[i]!, 0, tx[i]!), new Vector3(0, 1, 0), new Vector3(-tx[i]!, 0, -tz[i]!)).setPosition(px[i]!, 0, pz[i]!);
      const free = [1, -1].filter((side) => !this.below(px[i]! - tz[i]! * side * 3.4, pz[i]! + tx[i]! * side * 3.4, 2.6 < top ? 1.5 : 0, HALF_WIDTH + 0.9));
      if (free.length === 2) kit.box(m, [7.6, 0.24, 0.2], [0, top - 0.12, 0], PAINT.dark);
      for (const side of free) {
        kit.box(m, [0.2, top, 0.2], [side * 3.4, top / 2, 0], PAINT.steel);
        kit.box(m, [0.5, 0.06, 0.5], [side * 3.4, 0.03, 0], PAINT.dark);
      }
    }
  }

  /** Own brands on the walls, on the bridge, and arrows where the track turns. */
  private signs(kit: SignKit): void {
    const m = new Matrix4();
    const walls: readonly (readonly [number, number, number, number, number])[] = [
      [-42, -HALL.z + 0.4, 0, POSTER.kimchi, 5], [-18, -HALL.z + 0.4, 0, POSTER.stance, 5], [6, -HALL.z + 0.4, 0, POSTER.daddy, 5], [30, -HALL.z + 0.4, 0, POSTER.flavieRacing, 5],
      [42, HALL.z - 0.4, Math.PI, POSTER.hendrix, 5], [18, HALL.z - 0.4, Math.PI, POSTER.stanceRacing, 5], [-6, HALL.z - 0.4, Math.PI, POSTER.millbrooks, 5], [-30, HALL.z - 0.4, Math.PI, POSTER.flavie, 5],
      [HALL.x - 0.4, -20, -Math.PI / 2, POSTER.stanceWorks, 5], [HALL.x - 0.4, 12, -Math.PI / 2, POSTER.kimchi, 5], [-HALL.x + 0.4, 12, Math.PI / 2, POSTER.daddy, 5], [-HALL.x + 0.4, -14, Math.PI / 2, POSTER.hendrix, 5],
    ];
    for (const [x, z, turn, cell] of walls) {
      m.makeRotationY(turn).setPosition(x, 4.7, z);
      kit.board(m, 8.6, 4.84, cell);
      kit.box(m, [8.9, 5.1, 0.08], [0, 0, -0.06], PAINT.dark);
    }
    // Banners on both sides of the bridge, over the road that passes below.
    const { track } = this;
    let deck = 0;
    for (let i = 0; i < track.count; i++) if (track.py[i]! > 3 && Math.abs(track.px[i]! - 0.6) < 0.4) deck = i;
    for (const [side, cell] of [[1, BRAND.brace], [-1, BRAND.stance]] as const) {
      const out = HALF_WIDTH + 0.42;
      const nx = -track.tz[deck]! * side;
      const nz = track.tx[deck]! * side;
      m.makeRotationY(Math.atan2(nx, nz)).setPosition(track.px[deck]! + nx * out, track.py[deck]! - 0.05, track.pz[deck]! + nz * out);
      kit.board(m, 5.6, 1.1, cell);
      kit.box(m, [5.7, 1.2, 0.05], [0, 0, -0.04], PAINT.dark);
    }
    this.arrows(kit);
  }

  /** Chevron boards on the outside of the slow corners. */
  private arrows(kit: SignKit): void {
    const { track } = this;
    const { count, px, py, pz, tx, tz } = track;
    const m = new Matrix4();
    for (let i = 0, last = -99; i < count; i++) {
      const j = (i + 10) % count;
      const k = (i + count - 10) % count;
      const turn = tx[k]! * tz[j]! - tz[k]! * tx[j]!;
      if (Math.abs(turn) < 0.85 || i - last < 7) continue;
      last = i;
      // Positive when the road bends to the right, so the outside is on the left.
      const out = -Math.sign(turn) * (HALF_WIDTH + 0.6);
      const nx = -tz[i]! * out;
      const nz = tx[i]! * out;
      if (this.below(px[i]! + nx * 1.1, pz[i]! + nz * 1.1, py[i]! + 0.5, HALF_WIDTH) || Math.abs(px[i]! + nx) > HALL.x - 1) continue;
      m.makeRotationY(Math.atan2(-nx, -nz)).setPosition(px[i]! + nx, py[i]! + 1.12, pz[i]! + nz);
      kit.box(m, [1.7, 0.7, 0.05], [0, 0, 0], PAINT.dark);
      // The kart comes from the side; seen from the road the arrow points along the bend.
      const way = Math.sign(turn);
      for (const x of [-0.42, 0.14]) {
        kit.box(m, [0.42, 0.13, 0.03], [x * way + 0.12 * way, 0.115, 0.03], PAINT.gold, -0.72 * way);
        kit.box(m, [0.42, 0.13, 0.03], [x * way + 0.12 * way, -0.115, 0.03], PAINT.gold, 0.72 * way);
      }
      kit.box(m, [0.07, 1.6, 0.07], [0.6, -0.5, -0.06], PAINT.steel);
      kit.box(m, [0.07, 1.6, 0.07], [-0.6, -0.5, -0.06], PAINT.steel);
    }
  }

  /** Lattice beam from `a` to `b` in the space of `matrix`, both on one line along x or y. */
  private static truss(kit: SignKit, matrix: Matrix4, a: Vector3, b: Vector3): void {
    const upright = a.x === b.x;
    const length = upright ? b.y - a.y : b.x - a.x;
    const m = matrix.clone().multiply(new Matrix4().makeTranslation(a.x, a.y, a.z));
    if (upright) m.multiply(new Matrix4().makeRotationZ(Math.PI / 2));
    const r = 0.17;
    for (const y of [-r, r]) for (const z of [-r, r]) kit.box(m, [length, 0.05, 0.05], [length / 2, y, z], PAINT.truss);
    const n = Math.round(length / 0.42);
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) / n) * length;
      const turn = i % 2 === 0 ? 0.68 : -0.68;
      for (const z of [-r, r]) kit.box(m, [0.52, 0.024, 0.024], [x, 0, z], PAINT.truss, turn);
    }
  }

  /** Aluminium arch over the line that carries the screen. */
  private gantry(kit: SignKit): void {
    const spot = this.track.sample(LINE + 1.5, KartTrack.createSpot());
    // Faces the grid.
    const m = new Matrix4().makeBasis(new Vector3(-spot.tz, 0, spot.tx), new Vector3(0, 1, 0), new Vector3(-spot.tx, 0, -spot.tz)).setPosition(spot.x, 0, spot.z);
    const [w, h] = [4.75, 4.6];
    for (const x of [-w, w]) KartHall.truss(kit, m, new Vector3(x, 0, 0), new Vector3(x, h - 0.2, 0));
    KartHall.truss(kit, m, new Vector3(-w - 0.2, h, 0), new Vector3(w + 0.2, h, 0));
    const { mesh } = this.screen;
    kit.box(m, [3.86, 2.24, 0.16], [0, h - 0.15, 0.27], PAINT.dark);
    mesh.position.set(0, h - 0.15, 0.36).applyMatrix4(m);
    mesh.quaternion.setFromRotationMatrix(m);
    this.group.add(mesh);
    const back = m.clone().multiply(new Matrix4().makeRotationY(Math.PI)).multiply(new Matrix4().makeTranslation(0, h - 0.15, -0.18));
    kit.board(back, 3.8, 0.95, BRAND.brace);
  }

  /** Round tube with rings of light, and bubbles that rise along its wall. */
  private tunnel(): Group {
    const { track } = this;
    const [from, to] = track.tunnel.map((s) => Math.round(s / track.spacing)) as [number, number];
    const group = new Group();
    const arch: [number, number][] = [];
    const steps = 22;
    for (let k = 0; k <= steps; k++) {
      const a = Math.PI * (k / steps);
      arch.push([-Math.cos(a) * TUNNEL_RADIUS, Math.sin(a) * TUNNEL_RADIUS * 0.94]);
    }
    const shell = this.sweep(arch, from, to);
    const count = shell.attributes.aWay!.count;
    for (let i = 0; i < count; i++) shell.attributes.aWay!.setX(i, (i % (steps + 1)) / steps);
    const inside = new ShaderMaterial({
      side: 2,
      uniforms: { uTime: this.time },
      vertexShader: /* glsl */ `
        attribute vec3 aWay;
        varying vec2 vAt;
        void main() {
          vAt = aWay.xy;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        varying vec2 vAt;
        float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        /* Rings of light in cells that drift upwards from both sides. */
        float bubbles(vec2 p, float seed) {
          vec2 cell = floor(p);
          float h = hash(cell + seed);
          vec2 c = vec2(0.5) + 0.22 * vec2(hash(cell + seed + 3.1) - 0.5, hash(cell + seed + 7.7) - 0.5);
          float r = 0.1 + 0.2 * h;
          vec2 q = fract(p) - c;
          float d = length(q);
          float w = fwidth(d) + 0.012;
          float ring = smoothstep(r - 0.05 - w, r, d) * (1.0 - smoothstep(r, r + w, d));
          float glint = 1.0 - smoothstep(0.03, 0.03 + w, length(q + r * 0.4));
          return step(0.45, h) * (ring + 0.8 * glint);
        }
        void main() {
          float up = min(vAt.x, 1.0 - vAt.x) * 2.0;
          float side = vAt.x < 0.5 ? 0.0 : 17.0;
          vec3 water = mix(vec3(0.012, 0.05, 0.11), vec3(0.03, 0.16, 0.3), up);
          float b = bubbles(vec2(vAt.y * 0.9, up * 6.0 - uTime * 0.55), side) + 0.6 * bubbles(vec2(vAt.y * 1.9 + 0.4, up * 13.0 - uTime * 0.8), side + 5.0);
          float hoop = abs(fract(vAt.y / 3.25) - 0.5) * 3.25;
          float light = 1.0 - smoothstep(0.05, 0.06 + fwidth(hoop), hoop);
          float halo = exp(-hoop * 2.2);
          vec3 colour = water * (0.7 + 1.6 * halo) + vec3(0.35, 0.7, 0.95) * b * 0.55 + vec3(0.75, 0.95, 1.1) * light * 1.25;
          if (gl_FrontFacing) colour = vec3(0.018, 0.06, 0.13) + vec3(0.2, 0.5, 0.7) * light * 0.35;
          gl_FragColor = vec4(colour, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    const tube = new Mesh(shell, inside);
    tube.name = 'Tunnel';
    group.add(tube);
    return group;
  }

  /** Giant bottles of the house water, with bubbles that keep rising in them. */
  private bottles(): Object3D[] {
    // Radius and height of a slender bottle, 1 high.
    const outline = [[0, 0], [0.105, 0], [0.118, 0.012], [0.12, 0.03], [0.12, 0.54], [0.112, 0.62], [0.085, 0.7], [0.055, 0.78], [0.043, 0.85], [0.041, 0.93]] as const;
    const smooth = outline.map(([r, y]) => new Vector2(r, y));
    const glassShape = new LatheGeometry(smooth, 40);
    const glass = new InstancedMesh(glassShape, new MeshStandardMaterial({ color: 0x9fd4e6, roughness: 0.06, metalness: 0.1, transparent: true, opacity: 0.34, depthWrite: false }), BOTTLES.length);
    const water = new InstancedMesh(new LatheGeometry(outline.slice(0, 8).map(([r, y]) => new Vector2(r * 0.93, 0.008 + y * 0.985)), 28), new MeshStandardMaterial({
      color: 0x3f93b8, roughness: 0.15, transparent: true, opacity: 0.55, emissive: 0x0b3a55, emissiveIntensity: 0.7, side: BackSide,
    }), BOTTLES.length);
    const cap = new InstancedMesh(new CylinderGeometry(0.048, 0.048, 0.055, 28).translate(0, 0.945, 0), new MeshStandardMaterial({ color: PAINT.gold, roughness: 0.32, metalness: 0.75 }), BOTTLES.length);
    const label = new InstancedMesh(new CylinderGeometry(0.1215, 0.1215, 0.27, 48, 1, true).translate(0, 0.33, 0), new MeshStandardMaterial({ map: KartHall.label(), roughness: 0.6 }), BOTTLES.length);
    const m = new Matrix4();
    BOTTLES.forEach(([x, z, h], i) => {
      m.makeRotationY(i * 1.3).scale(new Vector3(h * 1.15, h, h * 1.15)).setPosition(x, 0, z);
      for (const mesh of [glass, water, cap, label]) mesh.setMatrixAt(i, m);
    });
    water.renderOrder = 1;
    glass.renderOrder = 3;
    return [water, cap, label, glass, this.fizz()];
  }

  private static label(): Picture {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 360;
    const g = canvas.getContext('2d')!;
    g.fillStyle = '#efe8d6';
    g.fillRect(0, 0, 1024, 360);
    g.fillStyle = '#173a60';
    g.fillRect(0, 0, 1024, 34);
    g.fillRect(0, 326, 1024, 34);
    g.fillStyle = '#c79a3b';
    g.fillRect(0, 40, 1024, 5);
    g.fillRect(0, 315, 1024, 5);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    // Twice round the bottle, so it reads from every side.
    for (const x of [256, 768]) {
      g.fillStyle = '#173a60';
      g.font = '900 96px "Avenir Next Condensed", "Roboto Condensed", "Arial Narrow", Arial, sans-serif';
      g.fillText('BARIKART', x, 186, 440);
      g.font = '700 44px "Avenir Next Condensed", "Roboto Condensed", "Arial Narrow", Arial, sans-serif';
      g.fillText('S P A', x, 106, 400);
      g.fillStyle = '#a3382c';
      g.fillText('racing with bubbles', x, 262, 420);
    }
    return new Picture(canvas, SRGBColorSpace, 4);
  }

  /** Bubbles in the bottles and a few that got away. All movement is in the shader. */
  private fizz(): InstancedMesh {
    const each = 34;
    const n = BOTTLES.length * each;
    const noise = new Noise(WORLD_SEED + 72);
    const material = new MeshBasicMaterial({ transparent: true, depthWrite: false, color: 0xdff4ff });
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = this.time;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uTime;\nattribute vec4 aRise;\nvarying float vRim, vShow;')
        .replace('#include <begin_vertex>', /* glsl */ `
          float t = fract(uTime * aRise.x + aRise.y);
          vec3 transformed = position * aRise.w * (0.6 + 0.6 * t);
          transformed.y += t * aRise.z;
          transformed.x += 0.07 * sin(uTime * 2.1 + aRise.y * 40.0);
          vShow = smoothstep(0.0, 0.06, t) * (1.0 - smoothstep(0.9, 1.0, t));
          vec3 look = normalize(normalMatrix * mat3(instanceMatrix) * normal);
          vRim = pow(1.0 - abs(look.z), 1.6);`);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vRim, vShow;')
        .replace('#include <color_fragment>', 'diffuseColor.a = (0.12 + 0.75 * vRim) * vShow;');
    };
    const g = new SphereGeometry(1, 8, 6);
    const rise = new Float32Array(n * 4);
    const mesh = new InstancedMesh(g, material, n);
    const m = new Matrix4();
    let d = 0;
    const dice = (): number => noise.hash(d++);
    BOTTLES.forEach(([x, z, h], b) => {
      for (let k = 0; k < each; k++) {
        const i = b * each + k;
        const a = dice() * Math.PI * 2;
        const free = k % 6 === 0;
        const r = Math.sqrt(dice()) * h * (free ? 0.05 : 0.115);
        mesh.setMatrixAt(i, m.makeTranslation(x + Math.cos(a) * r, free ? h * 0.97 : h * 0.03, z + Math.sin(a) * r));
        const way = free ? HALL.roof - 2.5 - h * 0.97 : h * 0.66;
        rise.set([(0.7 + dice()) / way, dice(), way, (free ? 0.1 : 0.05) + 0.09 * dice()], i * 4);
      }
    });
    g.setAttribute('aRise', new InstancedBufferAttribute(rise, 4));
    mesh.frustumCulled = false;
    mesh.renderOrder = 2;
    mesh.name = 'Fizz';
    return mesh;
  }

  /** Family and friends on a platform beside the start. */
  private crowd(kit: SignKit): InstancedMesh {
    const spot = this.track.sample(LINE + 3, KartTrack.createSpot());
    const length = 26;
    const m = new Matrix4().makeBasis(new Vector3(spot.tx, 0, spot.tz), new Vector3(0, 1, 0), new Vector3(-spot.tz, 0, spot.tx)).setPosition(spot.x + spot.tz * 7, 0, spot.z - spot.tx * 7);
    for (let step = 0; step < 2; step++) kit.box(m, [length, 0.55 * (step + 1), 1.1], [0, 0.275 * (step + 1), -step * 1.1], PAINT.dark);
    kit.box(m, [length, 0.06, 0.06], [0, 1.35, 0.6], PAINT.gold);
    for (let x = -length / 2; x <= length / 2; x += 2) kit.box(m, [0.05, 0.85, 0.05], [x, 0.95, 0.6], PAINT.steel);
    const count = 26;
    const people = new People('cap', count);
    const noise = new Noise(WORLD_SEED + 73);
    let d = 0;
    const dice = (): number => noise.hash(d++);
    const cloth = [0x7d2b2b, 0x20406b, 0xbdb6a4, 0x2b2d31, 0x9a7431, 0x4f5a66, 0xc9c4b8];
    const skins = [0xd9a883, 0xc58c66, 0x8a5a3c, 0xe6bd9c];
    const stance = new Stance();
    const base = new Matrix4();
    people.begin();
    for (let i = 0; i < count; i++) {
      const row = i % 2;
      const x = -length / 2 + 0.8 + (i / count) * (length - 1.4) + dice() * 0.3;
      base.makeTranslation(x, 0.55 * (row + 1), -row * 1.1).premultiply(m);
      stance.heading = (dice() - 0.5) * 0.7;
      stance.lean = 0.02 + dice() * 0.1;
      stance.look = (dice() - 0.5) * 0.8;
      stance.hip = 0.965;
      stance.ankles[0].set(0.14, ANKLE, 0);
      stance.ankles[1].set(-0.14, ANKLE, 0.03);
      const cheer = dice() < 0.3;
      stance.hands.forEach((hand, k) => {
        const side = k === 0 ? 1 : -1;
        if (cheer) hand.set(side * (0.3 + 0.1 * dice()), 1.86 + 0.1 * dice(), 0.12);
        else hand.set(side * 0.27, 0.86 + 0.25 * dice(), 0.16 + 0.12 * dice());
      });
      const pick = (list: readonly number[]): Color => new Color(list[Math.floor(dice() * list.length)]);
      people.add(base, stance, { suit: pick(cloth), sleeves: pick(cloth), helmet: pick(cloth), skin: pick(skins), brand: [BRAND.stance, BRAND.flavie, BRAND.brace, BRAND.kimchi][i % 4]! });
    }
    people.end();
    people.mesh.castShadow = false;
    people.mesh.computeBoundingSphere();
    people.mesh.frustumCulled = true;
    return people.mesh;
  }
}
