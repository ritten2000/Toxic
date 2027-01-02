import type { InstancedMesh} from 'three';
import {
  BoxGeometry, BufferAttribute, type BufferGeometry, CatmullRomCurve3, Color, CylinderGeometry, type DataTexture, DynamicDrawUsage, type Group, Matrix4, Mesh, MeshBasicMaterial, type MeshStandardMaterial, type Object3D, PlaneGeometry, ShaderMaterial, SphereGeometry, TubeGeometry, Vector3, Vector4,
} from 'three';
import { gentleman } from './KartArcade.ts';
import { Batter, place, type Skin, sheet, then } from './KartBatter.ts';
import { type Bulb, lampLight, lamps } from './KartBulbs.ts';
import { chunks } from './KartChunks.ts';
import { fuse } from './KartFair.ts';
import { coverMaterial, FoorBoards } from './KartFoorArt.ts';
import { loadSculpture } from './KartKid.ts';
import { KartPinball } from './KartPinball.ts';
import { many } from './KartPlush.ts';
import { type KartScooters, SCOOTER } from './KartScooters.ts';
import { paint } from './Roadside.ts';
import { HALF_WIDTH, KartTrack } from './KartTrack.ts';

const [RUBBER, CHROME, NAVY, CREAM, PINK] = [0x15161a, 0xc4c9d0, 0x141c48, 0xf1e9d6, 0xd81e7c] as const;
const METAL: Skin = [0.25, 0.8, 0];
const GLOSS: Skin = [0.3, 0, 0];
/** Metres between two tubes of light, how high they hang, and how high the net is from which the cars take their power. */
const ROOF = { step: 6, tubes: 5.05, net: 3.72, eaves: 5.6 } as const;
/** Which of the cars has the gentleman with his newspaper in it. */
const READER = 4;
/** The colours of the tubes, and where they are; the floor mirrors them with the same words. */
const TUBES_GLSL = /* glsl */ `
  vec3 tubes(vec2 at, float blur) {
    float row = floor(at.y / ${ROOF.step.toFixed(1)} + 0.5);
    float off = abs(at.y - row * ${ROOF.step.toFixed(1)});
    float kind = mod(row, 3.0);
    vec3 hue = kind < 0.5 ? vec3(1.0, 0.12, 0.5) : kind < 1.5 ? vec3(0.1, 0.75, 1.0) : vec3(1.0, 0.72, 0.16);
    float wide = 0.07 + blur;
    return hue * exp(-off * off / (wide * wide)) * (0.07 + 0.25 * blur) / wide * smoothstep(10.6, 9.2, abs(at.x));
  }`;

/** The floor of the bumper cars: a hall of steel and neon in which nobody keeps to a line. */
export class KartDodgems {
  readonly parts: Object3D[];
  private readonly scooters: KartScooters;
  private readonly time: { value: number };
  private readonly track: KartTrack;
  /** x and z of the top of every pole, and how brightly it sparks. */
  private readonly poles = Array.from({ length: SCOOTER.count }, () => new Vector4());
  private readonly models: { readonly mesh: InstancedMesh; readonly cars: readonly number[] }[] = [];
  private readonly reader: Object3D[] = [];
  private readonly m = new Matrix4();
  private readonly n = new Matrix4();
  private readonly hall: Matrix4;
  private readonly pinball: KartPinball;
  private neon: Mesh | null = null;
  /** Where the gates of neon stand, metres along the track. */
  readonly gates: number[] = [];

  constructor(track: KartTrack, scooters: KartScooters, grain: DataTexture, time: { value: number }) {
    this.track = track;
    this.scooters = scooters;
    this.time = time;
    const [x, z] = scooters.at(0, 0);
    this.hall = place(x, 0, z, scooters.heading(0));
    const b = new Batter();
    const lights: Bulb[] = [];
    const boards = new FoorBoards();
    this.rim(b, lights);
    this.roof(b, lights, boards);
    this.street(b, lights, boards);
    this.pinball = new KartPinball(scooters, this.hall, time, TUBES_GLSL);
    const made = b.build(grain, time).filter((o) => o.geometry.attributes.position!.count > 0).flatMap((o) => chunks(o, 40));
    this.parts = [...made, lamps(lights, lampLight(time)), boards.build(), this.floor(grain), this.net(), this.glowing(), ...this.gentleman(grain), ...this.pinball.parts, this.neon!];
    this.update();
  }

  /** The cars come later, out of their files. */
  async furnish(into: Group): Promise<void> {
    const sets = [
      { name: 'botsauto', cars: [0, 2, 4, 6, 8, 10], tints: [0xff0000, 0x00ff00, 0xff0000, 0x0000ff, 0xff0000, 0x00ff00] },
      { name: 'botssport', cars: [1, 3, 5, 7, 9, 11], tints: [0xff0000, 0x0000ff, 0xff0000, 0x00ff00, 0x0000ff, 0xff0000] },
    ] as const;
    await Promise.all(sets.map(async ({ name, cars, tints }) => {
      const model = await loadSculpture(name);
      if (!model) return;
      for (const mesh of many(model, cars.map(() => new Matrix4()), tints, name === 'botsauto' ? 0.16 : 0.13)) {
        mesh.material = /Lit/.test(mesh.name) ? aglowFully(mesh) : swapped(mesh.material as MeshStandardMaterial, 0.16);
        mesh.instanceMatrix.setUsage(DynamicDrawUsage);
        mesh.frustumCulled = false;
        mesh.matrixAutoUpdate = false;
        into.add(mesh);
        this.models.push({ mesh, cars });
      }
    }));
    this.update();
  }

  /** Runs a section along one side of the floor, which is wide in the middle and narrow at both ends. */
  private along(side: number, line: readonly (readonly [number, number])[], from = 0, to = 1): BufferGeometry {
    const { track } = this;
    const long = track.floor[1] - track.floor[0];
    const at = (a: number): number => track.half(track.floor[0] + Math.min(long - 0.01, Math.max(0, a)));
    return sheet(to - from < 0.5 ? 6 : 130, line.length - 1, (u, v, out) => {
      const a = (from + (to - from) * u) * long;
      const [o, y] = line[Math.round(v * (line.length - 1))]!;
      // Square to the edge, also where it runs aslant.
      const slope = (at(a + 0.3) - at(a - 0.3)) / 0.6;
      const d = Math.hypot(1, slope);
      return out.set(-side * (at(a) + o / d), y, a + (o * slope) / d * -1);
    });
  }

  private rim(b: Batter, lights: Bulb[]): void {
    const { hall, track } = this;
    for (const side of [-1, 1]) {
      // A roll of rubber, a board in stripes behind it, chrome on top, and the boards on which everybody waits.
      b.add(this.along(side, [[0.42, 0.02], [0.1, 0.08], [0, 0.26], [0.1, 0.44], [0.42, 0.5]]), RUBBER, [0.55, 0, 0], hall);
      for (let k = 0; k < 74; k++) b.add(this.along(side, [[0.44, 0.48], [0.44, 0.95]], k / 74, (k + 1) / 74), k % 2 ? PINK : CREAM, GLOSS, hall);
      b.add(this.along(side, [[0.38, 0.95], [0.44, 1.04], [0.56, 1.02], [0.58, 0.9]]), CHROME, METAL, hall);
      b.add(this.along(side, [[0.58, 1], [0.6, 0.16], [3.9, 0.16], [3.95, -0.08]]), 0x5b3a22, [0.6, 0, 0], hall);
      const long = track.floor[1] - track.floor[0];
      for (let a = 1; a < long; a += 1.1) lights.push({ at: new Vector3(-side * (track.half(track.floor[0] + a) + 0.5), 1.12, a).applyMatrix4(hall), size: 0.065, colour: 0x5fe0ff, turn: Math.round(a / 1.1) });
    }
  }

  private roof(b: Batter, lights: Bulb[], boards: FoorBoards): void {
    const { hall, track } = this;
    const long = track.floor[1] - track.floor[0];
    const box = (w: number, h: number, d: number, x: number, y: number, z: number, colour: number, skin: Skin = GLOSS): void => b.add(new BoxGeometry(w, h, d).translate(x, y, z), colour, skin, hall);
    const wide = 15;
    const [from, to] = [6, long - 6];
    // A flat vault in dark blue, painted panels along its edge with a row of lamps above and below.
    b.add(sheet(14, 1, (u, v, out) => out.set((u - 0.5) * 2 * wide, ROOF.eaves + 0.5 + 1.8 * Math.cos((u - 0.5) * Math.PI), from + v * (to - from))), NAVY, [0.8, 0, 0], hall);
    for (let a = from + 1; a < to; a += 11.2) {
      for (const side of [-1, 1]) {
        b.add(new CylinderGeometry(0.13, 0.13, ROOF.eaves, 12).translate(side * 12.3, ROOF.eaves / 2, a), CHROME, METAL, hall);
        b.add(new SphereGeometry(0.24, 12, 8).translate(side * 12.3, ROOF.eaves - 0.1, a), 0xd39a34, METAL, hall);
      }
      box(wide * 2, 0.24, 0.2, 0, ROOF.eaves - 0.05, a, 0x2a3470);
    }
    for (const side of [-1, 1]) {
      for (let k = 0, a = from; a < to - 0.1; k++, a += 4) {
        const end = Math.min(4, to - a);
        box(0.2, 1.25, end, side * wide, ROOF.eaves + 0.4, a + end / 2, [PINK, NAVY, 0x17a5d8, 0xe7a514][k % 4]!);
      }
      for (let a = from; a <= to; a += 0.9) for (const y of [-0.28, 1.08]) lights.push({ at: new Vector3(side * (wide + 0.1), ROOF.eaves + y, a).applyMatrix4(hall), size: 0.11, colour: y > 0 ? 0xffd27a : 0xff4fa8, turn: Math.round(a / 0.9) });
    }
    // Both fronts: a board as wide as the hall, with a crown of rays over it.
    for (const [a, turn] of [[from, Math.PI], [to, 0]] as const) {
      const front = then(hall, place(0, 0, a, turn));
      b.add(new BoxGeometry(wide * 2, 2.9, 0.3).translate(0, ROOF.eaves + 1.15, 0), NAVY, GLOSS, front);
      const tall = boards.add(then(front, place(0, ROOF.eaves + 1.2, 0.17)), 13.5, turn === 0 ? 'fun' : 'cars');
      for (const side of [-1, 1]) for (let k = 0; k < 5; k++) b.add(new BoxGeometry(1.15, 2.3, 0.1).translate(side * (7.8 + k * 1.35), ROOF.eaves + 1.15, 0.17), [PINK, 0xe7a514, 0x17a5d8, CREAM, PINK][k]!, GLOSS, front);
      for (let k = 0; k < 13; k++) {
        const lean = ((k - 6) / 6) * 1.15;
        const high = 3.1 - Math.abs(k - 6) * 0.2;
        b.add(new BoxGeometry(0.5, high, 0.14).translate(0, high / 2, 0).rotateZ(-lean).translate((k - 6) * 0.75, ROOF.eaves + 2.5, 0), k % 2 ? 0xe7a514 : PINK, GLOSS, front);
        for (let i = 1; i <= 5; i++) lights.push({ at: new Vector3((k - 6) * 0.75 + Math.sin(lean) * high * (i / 5), ROOF.eaves + 2.5 + Math.cos(lean) * high * (i / 5), 0.14).applyMatrix4(front), size: 0.11, colour: k % 2 ? 0xffe08a : 0xff5fb0, turn: i + k });
      }
      for (let k = 0; k <= 27; k++) for (const y of [ROOF.eaves + 1.2 - tall / 2 - 0.08, ROOF.eaves + 1.2 + tall / 2 + 0.08]) lights.push({ at: new Vector3(-6.75 + k * 0.5, y, 0.24).applyMatrix4(front), size: 0.1, colour: 0x8fe8ff, turn: k });
    }
    // Where one buys a ride: a cabin on the boards, with a lamp in it.
    for (const [a, left] of [[26, false], [52, true], [92, false], [118, true]] as const) {
      const m = then(hall, place(left ? -13.6 : 13.6, 0.16, a, left ? Math.PI / 2 : -Math.PI / 2));
      b.add(new BoxGeometry(3.2, 1.05, 1.8).translate(0, 0.52, 0), PINK, GLOSS, m);
      for (const s of [-1.5, 1.5]) for (const d of [-0.8, 0.8]) b.add(new BoxGeometry(0.12, 1.5, 0.12).translate(s, 1.75, d), CREAM, GLOSS, m);
      b.add(new BoxGeometry(3.5, 0.16, 2.1).translate(0, 2.55, 0), NAVY, GLOSS, m);
      b.add(new BoxGeometry(3, 1.4, 0.06).translate(0, 1.75, -0.75), 0xffd890, [0.5, 0, 0.35], m);
      boards.add(then(m, place(0, 3.3, 0.95)), 3, 'token');
    }
  }

  /** The way back along the hall and on to the tower, on which some of the cars come along: gates of neon, and stalls that look on. */
  private street(b: Batter, lights: Bulb[], boards: FoorBoards): void {
    const { track } = this;
    // The quay of the harbour lies here for whoever is in the harbour; for the fair it is a yard.
    b.add(new BoxGeometry(150, 0.04, 78).translate(-35, -0.1, -84), 0x23232b, [0.9, 0, 0]);
    b.add(new BoxGeometry(34, 0.04, 104).translate(-78.6, -0.1, 7), 0x23232b, [0.9, 0, 0]);
    const spot = KartTrack.createSpot();
    const neon: BufferGeometry[] = [];
    const [from, to] = [track.floor[1] + 16, track.dash[1] - 8];
    for (let k = 0, s = from; s < to; k++, s += 15) {
      track.sample(s, spot);
      const m = place(spot.x, 0, spot.z, Math.atan2(spot.tx, spot.tz));
      this.gates.push(s);
      // Along the last straight they take the colours of the ice cream: strawberry, vanilla and mint.
      const hues = s > track.dash[0] - 12 ? [0xf03a72, 0xd98a24, 0x1fa880] : [0xff2f8e, 0x1fb6ff, 0xffb020];
      const [half, high] = [HALF_WIDTH + 1.15, 5.6];
      // A gate of two tubes, one inside the other, on feet of chrome.
      for (const [far, wide, hue] of [[0, 0.11, hues[k % 3]!], [0.42, 0.07, hues[(k + 1) % 3]!]] as const) {
        const line = new CatmullRomCurve3([[-half - far, 0.5], [-half - far, high * 0.62], [-half * 0.55 - far, high + far], [half * 0.55 + far, high + far], [half + far, high * 0.62], [half + far, 0.5]].map(([x, y]) => new Vector3(x, y, 0)), false, 'catmullrom', 0.35);
        neon.push(paint(new TubeGeometry(line, 40, wide, 7).applyMatrix4(m), hue));
        for (let i = 0; i <= 8; i++) lights.push({ at: line.getPoint(i / 8).applyMatrix4(m), size: 0.15, colour: hue, turn: i + k });
      }
      for (const side of [-1, 1]) b.add(new BoxGeometry(1.1, 0.6, 0.7).translate(side * (half + 0.2), 0.2, 0), CHROME, METAL, m);
    }
    this.neon = new Mesh(fuse(neon), new MeshBasicMaterial({ vertexColors: true, color: new Color(1.7, 1.7, 1.7) }));
    this.neon.name = 'NeonGates';
    ([[15, -113, -Math.PI / 2, 'token'], [16.5, -100, -Math.PI / 2, 'fun'], [15, -87, -Math.PI / 2, 'dozen'], [-6, -64, Math.PI, 'sugar'], [-21, -62, Math.PI, 'token'], [-36, -61.5, Math.PI, 'choice'], [-51, -59, Math.PI, 'fun'],
      [-87, -30, Math.PI / 2, 'choice'], [-88, -12, Math.PI / 2, 'sugar'], [-87, 6, Math.PI / 2, 'token'], [-88, 24, Math.PI / 2, 'dozen']] as const).forEach(([x, z, turn, kind], k) => {
      const m = place(x, 0, z, turn);
      const colour = [PINK, 0x17a5d8, 0xe7a514][k % 3]!;
      b.add(new BoxGeometry(9, 1.15, 0.5).translate(0, 0.57, 1.6), colour, GLOSS, m);
      b.add(new BoxGeometry(9, 3.4, 0.14).translate(0, 1.7, -1.6), 0xb98a5a, [0.7, 0, 0.14], m);
      // What is to be won hangs on the back wall.
      for (let i = 0; i < 24; i++) b.add(new SphereGeometry(0.34, 9, 7).translate(-4 + (i % 8) * 1.14, 1.25 + Math.floor(i / 8) * 0.85, -1.2), [0xd8443a, 0x3f8fd0, 0xf2b52a, 0x7cc48a, 0xf3ead6][(i * 3 + k) % 5]!, [0.7, 0, 0.12], m);
      for (const side of [-4.5, 4.5]) for (const d of [-1.6, 1.7]) b.add(new BoxGeometry(0.18, 3.6, 0.18).translate(side, 1.8, d), CREAM, GLOSS, m);
      for (let i = 0; i < 12; i++) b.add(new BoxGeometry(0.79, 0.1, 4.6).rotateX(0.24).translate(-4.35 + i * 0.79, 3.95, 0.3), i % 2 ? colour : CREAM, [0.85, 0, 0.05], m);
      for (let i = 0; i <= 18; i++) lights.push({ at: new Vector3(-4.6 + i * 0.51, 3.3, 2.65).applyMatrix4(m), size: 0.11, colour: i % 2 ? 0xffd27a : 0xff5fb0, turn: i });
      const wide = kind === 'choice' ? 5 : 7.5;
      boards.add(then(m, place(0, 5.4, 1)), wide, kind);
    });
    // The long wall of the kart hall wears a hoarding in stripes, with the way to the tower on it.
    const wall = place(-62.1, 0, 2, -Math.PI / 2);
    for (let k = 0; k < 36; k++) b.add(new BoxGeometry(2.1, 6.4, 0.14).translate(-36.75 + k * 2.1, 3.2, 0), k % 2 ? CREAM : [PINK, 0x2f9fb8][(k >> 1) % 2]!, [0.8, 0, 0.03], wall);
    for (const y of [0.25, 6.5]) b.add(new BoxGeometry(75.8, 0.4, 0.3).translate(0, y, 0.05), 0xd39a34, METAL, wall);
    for (let k = 0; k <= 84; k++) lights.push({ at: new Vector3(-37.8 + k * 0.9, 6.5, 0.3).applyMatrix4(wall), size: 0.12, colour: k % 2 ? 0xffd27a : 0xff5fb0, turn: k });
    for (const at of [-26, 0, 26]) {
      b.add(new BoxGeometry(15, 3.6, 0.1).translate(at, 3.5, 0.1), 0x5a1630, GLOSS, wall);
      boards.add(then(wall, place(at, 3.5, 0.17)), 14, 'tower');
    }
  }

  /** Steel, swept smooth, in which the tubes and the sparks can be seen once more. */
  private floor(grain: DataTexture): Mesh {
    const { hall, track } = this;
    const long = track.floor[1] - track.floor[0];
    const g = new PlaneGeometry(1, 1, 2, 110).rotateX(-Math.PI / 2);
    const at = g.attributes.position!;
    const way = new Float32Array(at.count * 3);
    for (let i = 0; i < at.count; i++) {
      const a = (at.getZ(i) + 0.5) * long;
      const lat = at.getX(i) * 2 * (track.half(track.floor[0] + Math.min(long - 0.01, a)) + 0.45);
      at.setXYZ(i, lat, 0.02, a);
      way.set([lat, a, 0], i * 3);
    }
    g.setAttribute('aWay', new BufferAttribute(way, 3));
    g.computeVertexNormals();
    const mesh = new Mesh(g.applyMatrix4(hall), coverMaterial(grain, {
      name: 'ScooterFloor',
      metal: 0.55,
      uniforms: { uPoles: { value: this.poles }, uTime: this.time },
      common: `uniform vec4 uPoles[${SCOOTER.count}];\nuniform float uTime;\n${TUBES_GLSL}`,
      look: /* glsl */ `
        float cloud = texture2D(uGrain, vWay.xy * 0.043).r;
        float fine = texture2D(uGrain, vWay.xy * vec2(1.3, 0.9)).r;
        // Plates of two metres with a seam, and the circles that rubber drew on them.
        vec2 plate = abs(fract(vWay.xy / vec2(2.2, 3.0)) - 0.5) * vec2(2.2, 3.0);
        vec2 aa = fwidth(vWay.xy) + 1e-4;
        float seam = max(1.0 - smoothstep(0.012, 0.02 + aa.x, 1.1 - plate.x), 1.0 - smoothstep(0.012, 0.02 + aa.y, 1.5 - plate.y));
        float turns = 0.0;
        for (int i = 0; i < 3; i++) {
          vec2 q = vWay.xy / (7.0 + float(i) * 2.0) + float(i) * vec2(0.31, 0.57);
          vec2 own = floor(q);
          float r = length((fract(q) - 0.5) + 0.12 * sin(own.yx * 9.0));
          turns = max(turns, (1.0 - smoothstep(0.012, 0.02 + aa.y * 0.12, abs(r - 0.26 - 0.1 * sin(own.x * 7.0 + own.y * 3.0)))));
        }
        road = vec3(0.17, 0.19, 0.23) * (0.55 + 0.5 * cloud + 0.3 * fine) * (1.0 - 0.6 * seam) * (1.0 - 0.35 * turns);
        dull = 0.32 + 0.25 * cloud + 0.3 * seam;
        // Straight up from the floor again to where the tubes hang, more blurred the further that is.
        vec3 ray = reflect(normalize(vAt - cameraPosition), normalize(vec3((fine - 0.5) * 0.02, 1.0, (cloud - 0.5) * 0.02)));
        float far = ${ROOF.tubes.toFixed(2)} / max(0.05, ray.y);
        vec2 hit = vec2(vWay.x + ray.z * far * ${Math.cos(this.scooters.heading(0) - Math.PI / 2) >= 0 ? '1.0' : '-1.0'}, vWay.y + ray.x * far);
        float clear = 0.35 + 0.65 * smoothstep(0.35, 0.7, cloud);
        glow = tubes(hit, 0.22 + 0.02 * min(far, 30.0)) * clear * 0.62 * step(hit.y, ${(long - 7).toFixed(1)}) * step(7.0, hit.y);
        // Below the tubes lies some of their light as well.
        glow += road * (tubes(vWay.xy, 1.6) * 1.6 + vec3(0.1, 0.12, 0.2));
        // Arrows of light run ahead over the middle, to the gap between the flippers.
        float run_ = vWay.y - abs(vWay.x) * 0.9;
        float arrow_ = smoothstep(0.34, 0.3, abs(fract(run_ / 4.0) - 0.5)) * smoothstep(1.15, 1.05, abs(vWay.x)) * step(9.0, vWay.y) * step(vWay.y, ${(long - 9).toFixed(1)});
        glow += vec3(0.1, 0.85, 1.0) * arrow_ * (0.08 + 0.75 * pow(1.0 - fract(run_ / 24.0 - uTime * 1.1), 5.0));
        for (int i = 0; i < ${SCOOTER.count}; i++) {
          vec2 d = vAt.xz - uPoles[i].xy;
          // The car stands in a shadow of its own, and above it it thunders.
          road *= 1.0 - 0.55 * exp(-dot(d, d) * 1.1);
          glow *= 1.0 - 0.75 * exp(-dot(d, d) * 1.1);
          glow += vec3(0.5, 0.72, 1.0) * uPoles[i].z * 0.5 * exp(-dot(d, d) * 0.35);
        }
        bump = vec3(relief(uGrain, vWay.xy * 0.9).xy * 0.006, 0.0);`,
    }));
    mesh.receiveShadow = true;
    mesh.name = 'ScooterFloor';
    return mesh;
  }

  /** The net overhead, and the blue sparks where a pole scrapes along it. */
  private net(): Mesh {
    const long = this.track.floor[1] - this.track.floor[0];
    const g = new PlaneGeometry(24.6, long - 12).rotateX(Math.PI / 2).translate(0, ROOF.net, long / 2).applyMatrix4(this.hall);
    const mesh = new Mesh(g, new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: 2,
      uniforms: { uPoles: { value: this.poles }, uTime: this.time },
      vertexShader: 'varying vec3 vAt;\nvoid main() { vAt = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: /* glsl */ `
        uniform vec4 uPoles[${SCOOTER.count}];
        uniform float uTime;
        varying vec3 vAt;
        float dice(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        void main() {
          vec2 cell = vAt.xz / 0.28;
          vec2 fine = fwidth(cell);
          vec2 wire = 1.0 - smoothstep(vec2(0.04), vec2(0.06) + fine, abs(fract(cell) - 0.5));
          float mesh = mix(max(wire.x, wire.y), 0.14, smoothstep(0.25, 0.8, max(fine.x, fine.y)));
          vec3 hue = vec3(0.42, 0.45, 0.52) * mesh;
          float alpha = mesh * 0.55;
          for (int i = 0; i < ${SCOOTER.count}; i++) {
            vec2 d = vAt.xz - uPoles[i].xy;
            float r = length(d);
            if (r > 1.6 || uPoles[i].z <= 0.0) continue;
            float ray = atan(d.y, d.x) * 2.55;
            float beat = floor(uTime * 24.0);
            float star = smoothstep(0.62, 1.0, 1.0 - abs(fract(ray) - 0.5) * 2.0) * step(0.45, dice(vec2(floor(ray) + float(i) * 17.0, beat))) * smoothstep(0.2 + 1.2 * dice(vec2(floor(ray), beat + 3.0)), 0.0, r);
            float spark = uPoles[i].z * (star * 1.8 + 0.5 * exp(-r * r * 9.0));
            hue += vec3(0.62, 0.82, 1.0) * spark * 2.2;
            alpha = max(alpha, min(1.0, spark));
          }
          gl_FragColor = vec4(hue, alpha);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }));
    mesh.renderOrder = 4;
    mesh.name = 'Net';
    return mesh;
  }

  /** The tubes of light themselves, under the roof. */
  private glowing(): Mesh {
    const long = this.track.floor[1] - this.track.floor[0];
    const g = new PlaneGeometry(22, long - 13).rotateX(Math.PI / 2).translate(0, ROOF.tubes, long / 2);
    const mesh = new Mesh(g.applyMatrix4(this.hall), new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: 2,
      uniforms: { uBack: { value: this.hall.clone().invert() } },
      vertexShader: 'uniform mat4 uBack;\nvarying vec2 vOn;\nvoid main() { vOn = (uBack * vec4(position, 1.0)).xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec2 vOn;\n${TUBES_GLSL}\nvoid main() {\n  vec3 on = tubes(vOn, 0.02 + 0.3 * fwidth(vOn.y));\n  vec3 halo = tubes(vOn, 0.5);\n  gl_FragColor = vec4(on * 2.2 + halo * 0.5 + 0.5 * step(0.5, max(on.r, max(on.g, on.b))), clamp(max(on.r, max(on.g, on.b)) * 2.0 + 0.5 * max(halo.r, max(halo.g, halo.b)), 0.0, 1.0));\n  #include <tonemapping_fragment>\n  #include <colorspace_fragment>\n}`,
    }));
    mesh.renderOrder = 3;
    mesh.name = 'Tubes';
    return mesh;
  }

  /** In one of the cars somebody reads his newspaper, whatever happens around him. */
  private gentleman(grain: DataTexture): Object3D[] {
    const b = new Batter();
    // He sits: what would be below the seat is left out.
    const m = place(0, -0.5, -0.28);
    const keep = new Batter();
    const cut = { add: (g: BufferGeometry, colour: number, skin: Skin, at?: Matrix4): void => {
      g.computeBoundingBox();
      if (g.boundingBox!.max.y > 1) b.add(g, colour, skin, at);
    } };
    gentleman(cut as unknown as Batter, m, 0.1, false, keep);
    // Arms forward, and a newspaper as wide as he is.
    for (const side of [-1, 1]) {
      b.add(new CylinderGeometry(0.06, 0.075, 0.5, 9).rotateX(Math.PI / 2 - 0.25).translate(side * 0.3, 0.82, 0), 0x2a2d35, [0.72, 0, 0]);
      b.add(new SphereGeometry(0.055, 10, 7).translate(side * 0.33, 0.9, 0.25), 0xc99f80, [0.6, 0, 0]);
      const page = then(place(0, 0.98, 0.27), new Matrix4().makeRotationY(side * 0.3), place(side * 0.22, 0, 0));
      b.add(new BoxGeometry(0.44, 0.6, 0.012), 0xece6d4, [0.9, 0, 0.06], page);
      for (const face of [-1, 1]) {
        b.add(new BoxGeometry(0.36, 0.05, 0.004).translate(0, 0.23, face * 0.008), 0x1a1a1c, [0.9, 0, 0], page);
        b.add(new BoxGeometry(0.17, 0.16, 0.004).translate(-0.09, 0.09, face * 0.008), 0x77736a, [0.9, 0, 0], page);
        for (let k = 0; k < 9; k++) b.add(new BoxGeometry(0.16, 0.012, 0.004).translate(k < 4 ? 0.1 : -0.09 + 0.19 * (k % 2), (k < 4 ? 0.15 : 0.08) - k * 0.035, face * 0.008), 0x4b4944, [0.9, 0, 0], page);
      }
    }
    const list = [...b.build(grain, this.time), ...keep.build(grain, this.time)].filter((o) => o.geometry.attributes.position!.count > 0);
    for (const o of list) {
      o.name = 'Reader';
      this.reader.push(o);
    }
    return list;
  }

  update(): void {
    const { scooters, m, n, poles } = this;
    this.pinball.update();
    const t = this.time.value;
    const pose = (i: number): Matrix4 => {
      const car = scooters.cars[i]!;
      const [x, z] = scooters.at(car.ahead, car.lat);
      // After a blow it rocks on its rubber.
      const rock = car.since < 1.2 ? Math.exp(-car.since * 4) * Math.sin(car.since * 22) * 0.09 : 0;
      return m.makeRotationY(scooters.heading(car.turn)).multiply(n.makeRotationX(rock)).setPosition(x, 0.02 + Math.abs(rock) * 0.3, z);
    };
    for (const { mesh, cars } of this.models) {
      cars.forEach((i, k) => mesh.setMatrixAt(k, pose(i)));
      mesh.instanceMatrix.needsUpdate = true;
    }
    for (const o of this.reader) {
      o.matrix.copy(pose(READER));
      o.matrixWorldNeedsUpdate = true;
    }
    scooters.cars.forEach((car, i) => {
      const [x, z] = scooters.at(car.ahead, car.lat);
      const nose = scooters.heading(car.turn);
      // The pole stands at the back of the car.
      const on = Math.sin(t * 7 + i * 2.7) + Math.sin(t * 11.3 + i * 5.1) > 1.1 || car.since < 0.45 ? 1 : 0;
      poles[i]!.set(x - Math.sin(nose) * 0.75, z - Math.cos(nose) * 0.75, on * (0.6 + 0.4 * Math.sin(t * 61 + i)), 0);
    });
  }
}

/** The same car in other paint: red, green and blue change places, as its tint says. What is white or chrome stays so. */
function swapped(material: MeshStandardMaterial, share: number): MeshStandardMaterial {
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <color_fragment>', '#ifdef USE_INSTANCING_COLOR\ndiffuseColor.rgb = mat3(diffuseColor.rgb, diffuseColor.gbr, diffuseColor.brg) * vColor.rgb;\n#endif')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * ${share.toFixed(2)};`);
  };
  material.customProgramCacheKey = () => 'scooter';
  return material;
}

/** Its lamps burn: they are their own light. */
function aglowFully(mesh: InstancedMesh): InstancedMesh['material'] {
  const material = (mesh.material as unknown as { clone(): MeshStandardMaterial }).clone();
  material.emissiveMap = material.map;
  material.emissive.setHex(0xffffff);
  material.emissiveIntensity = 1.6;
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', '');
  };
  material.customProgramCacheKey = () => 'scooter-lamps';
  return material;
}
