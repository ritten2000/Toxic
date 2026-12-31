import type { DataTexture, Material, Object3D } from 'three';
import {
  AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, CapsuleGeometry, CatmullRomCurve3, Color, CylinderGeometry, DoubleSide, DynamicDrawUsage, Group, InstancedBufferAttribute, InstancedMesh, LatheGeometry, MathUtils, Matrix4, Mesh,
  MeshBasicMaterial, MeshStandardMaterial, Quaternion, SphereGeometry, SRGBColorSpace, TorusGeometry, TubeGeometry, Vector2, Vector3,
} from 'three';
import { Noise, WORLD_SEED } from '../core/Noise.ts';
import { Picture } from '../core/Picture.ts';
import { place, then } from './KartBatter.ts';
import { BRIDGE } from './KartBridge.ts';
import { bowler } from './KartFolly.ts';
import { loadSculpture, type Sculpture } from './KartKid.ts';
import { kitMaterial, LIT, MineKit, MineLight, STUFF, type Stuff } from './KartMineLight.ts';
import { bar, box } from './KartMineSite.ts';
import { CRANE, POST, type KartQuay } from './KartQuay.ts';
import { HALF_WIDTH, KartTrack } from './KartTrack.ts';

/** The surface of the water lies this far below the quay. */
export const TIDE = -2.2;
/**
 * What may come as a model, public/models/<file>.glb, with +Z towards whoever is coming, in metres, standing on y = 0. Without a
 * file, or when it does not arrive, the shape that is built here stands in its place. A new file also has to be named in
 * `Sculpture` (KartKid.ts) and in the list of the kart in vite.config.ts.
 */
const HEROES = {
  gate: 'havenpoort', crane: 'havenkraan', arch: 'havenboog', kiosk: null, tugboat: null, buoy: null, bollard: null, propeller: null,
} as const satisfies Record<string, Sculpture | null>;
type Hero = keyof typeof HEROES;

/** The canal under the bridge, seen along the road: half its length, and how far it runs to the water and to the land. */
const CANAL = { half: BRIDGE.long / 2, sea: -22, land: 14 } as const;
const COAT: Stuff = [0.45, 0.06];
const WOOD: Stuff = [0.8, 0];
const FELT: Stuff = [0.75, 0];
const BRONZE: Stuff = [0.28, 0.85];
const HUE = { concrete: 0x77736b, coping: 0x9a958a, red: 0x8f2416, steel: 0x3a4048, dark: 0x16191d, yellow: 0xd09a1c, tyre: 0x0c0c0d, plank: 0x7a5736, pale: 0xcfc6b2, teal: 0x2d6a66, rope: 0x9c8a68, bronze: 0xb4763a, warm: 0xffc98a, crust: 0xb06a22 } as const;
/** Where they stand: x, z and which way they look. The kiosk stands on the quay, the propeller where the road turns. */
const KIOSK = [97.5, -111.5, -0.5] as const;
const PROPELLER = [39.5, -83.5, 1.08] as const;
const GULLS = 14;
const BUOYS = 7;
const SHAFTS = 7;

/** A model with the picture of its drawing, in the light of the port. `open` is lattice work that is cut out of the picture. */
function pictured(source: MeshStandardMaterial, night: { value: number }, open: boolean, glow = 0): MeshStandardMaterial {
  const { map } = source;
  if (map) map.anisotropy = 8;
  const material = new MeshStandardMaterial({ map, roughness: 0.58, metalness: 0.1, side: DoubleSide, alphaTest: open ? 0.4 : 0, alphaToCoverage: open });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uNight = night;
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\nuniform float uNight;\n${LIT.vertexHead}`).replace('#include <begin_vertex>', `#include <begin_vertex>\n${LIT.vertex}\nvGlow *= uNight;`);
    // The drawing has its own shade in it: a little of it stays when no lamp comes near.
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\n${LIT.head}`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${LIT.fragment}\ntotalEmissiveRadiance += diffuseColor.rgb * ${(0.05 + glow).toFixed(2)};`);
  };
  material.customProgramCacheKey = () => `port-picture-${open}-${glow}`;
  return material;
}

/** Everything on the quay that one meets: the gate and the crane from the drawings, the drawbridge, the kiosk and what floats. */
export class KartQuayside {
  readonly group = new Group();
  private readonly track: KartTrack;
  private readonly quay: KartQuay;
  private readonly noise = new Noise(WORLD_SEED + 733);
  private readonly kit: MineKit;
  private readonly light: MineLight;
  /** From metres past the middle of the canal, height and metres to the right, to the world. */
  readonly canal: Matrix4;
  private readonly leaves: [Group, Group] = [new Group(), new Group()];
  private readonly beams: Object3D[] = [];
  private readonly chains: Object3D[] = [];
  private readonly signals = [new MeshBasicMaterial(), new MeshBasicMaterial()] as const;
  private readonly crane: Matrix4;
  /** The hook with its load, and the cables above it. */
  private readonly load = new Group();
  private readonly cargo: Object3D[] = [];
  private readonly cables = new Group();
  private hung = 0;
  private readonly screw = new Group();
  private buoys: InstancedMesh | null = null;
  private readonly floats: [number, number, number][] = [];
  private gulls: InstancedMesh | null = null;
  private readonly flap = { value: 0 };
  private readonly m = new Matrix4();
  private readonly q = new Quaternion();
  private readonly tilt = new Quaternion();
  private readonly v = new Vector3();
  private readonly one = new Vector3(1, 1, 1);

  /** Fixed things go into `kit`, lamps into `light`, and `taken` keeps the containers away. */
  constructor(track: KartTrack, quay: KartQuay, kit: MineKit, light: MineLight, taken: [number, number, number][]) {
    this.track = track;
    this.quay = quay;
    this.kit = kit;
    this.light = light;
    this.canal = this.along(track.bridge.from + CANAL.half);
    // It looks back at whoever comes: its left is the right of the road.
    this.crane = then(this.along(track.crane), place(0, 0, 0, -Math.PI / 2));
    const keep = (m: Matrix4, spots: readonly (readonly [number, number, number])[]): void => {
      for (const [x, z, r] of spots) {
        this.v.set(x, 0, z).applyMatrix4(m);
        taken.push([this.v.x, this.v.z, r]);
      }
    };
    keep(this.canal, [-19, -12, -5, 2, 9, 14].map((z) => [0, z, 7.2] as const));
    keep(this.along(track.gate), [[0, 7.5, 3.4], [0, -7.5, 3.4]]);
    keep(this.crane, [-6.2, 6.2].flatMap((x) => [-5, 0, 5].map((z) => [x, z, 1.8] as const)));
    // Room in front of the kiosk, so that one sees it from the road.
    taken.push([KIOSK[0], KIOSK[1], 4.6], [KIOSK[0] - 4, KIOSK[1] + 5, 5], [KIOSK[0] - 9, KIOSK[1] + 5, 5], [PROPELLER[0], PROPELLER[1], 4.2]);
    this.dig();
    this.towers();
    this.bollards(taken);
    this.pedestal();
    if (HEROES.kiosk === null) this.kiosk(place(KIOSK[0], 0, KIOSK[1], KIOSK[2]));
    if (HEROES.tugboat === null) this.tugboat(then(this.canal, place(0.6, TIDE, -14.5, 0.35)));
    const gate = then(this.along(track.gate), place(0, 0, 0, -Math.PI / 2));
    const at = (m: Matrix4, x: number, y: number, z: number): Vector3 => new Vector3(x, y, z).applyMatrix4(m);
    light.add('bulb', at(gate, 3.27, 10.3, 2.6), 5, 24, false, 1.3);
    for (const [x, z] of [[-5.8, 2.7], [5.8, 2.7]] as const) light.add('amber', at(gate, x, 20.2, z), 4, 16, false, 1.6);
    for (const x of [-7, 7]) light.add('flood', at(gate, x, 5, 11), 3.2, 22, false, 0);
    const arch = this.arch();
    light.add('bulb', at(arch, 0, 10.9, 0), 7, 26, false, 1.5);
    for (const x of [-7.5, 7.5]) for (const y of [4, 13]) light.add('flood', at(arch, x, y, 9.5), 3.2, 22, false, 0);
    for (const x of [-9, 9]) {
      light.add('flood', at(this.crane, x, 9, 11), 4.5, 30, false, 0);
      light.add('flood', at(this.crane, x, 24, 9), 4, 24, false, 0);
    }
    light.add('flood', at(this.crane, 2.4, 23.4, 5), 4, 26, false, 1.9);
    light.add('flood', at(this.crane, -2.4, 23.4, 5), 0, 0, false, 1.9);
    light.add('strip', at(this.crane, 0, 12.8, 7), 4, 20, false, 1.4);
  }

  /** Before the tunnel of containers, across the road: +Z towards whoever is coming. */
  private arch(): Matrix4 {
    return then(this.along(this.track.arch), place(0, 0, 0, -Math.PI / 2));
  }

  /** On the road at `s`: X along it, Z to the right. */
  private along(s: number, lat = 0): Matrix4 {
    const spot = this.track.sample(s, KartTrack.createSpot());
    return new Matrix4().makeRotationY(Math.atan2(-spot.tz, spot.tx)).setPosition(spot.x - spot.tz * lat, spot.y, spot.z + spot.tx * lat);
  }

  // -------------------------------------------------------------------------------------------------------- the bridge

  /** True in GLSL where the canal is, for a point `v` of the quay. */
  digGlsl(v: string): string {
    const { elements: e } = this.canal;
    const [dx, dz] = [`(${v}.x - ${e[12].toFixed(3)})`, `(${v}.y - ${e[14].toFixed(3)})`];
    const [x, z] = [`(${dx} * ${e[0].toFixed(5)} + ${dz} * ${e[2].toFixed(5)})`, `(${dx} * ${e[8].toFixed(5)} + ${dz} * ${e[10].toFixed(5)})`];
    return `(abs(${x}) < ${CANAL.half.toFixed(2)} && ${z} > ${CANAL.sea.toFixed(1)} && ${z} < ${CANAL.land.toFixed(1)})`;
  }

  /** The water in the canal: its corners in the world. */
  water(): { size: readonly [number, number]; m: Matrix4 } {
    return { size: [CANAL.half * 2 + 0.4, CANAL.land - CANAL.sea], m: then(this.canal, place(0, TIDE + 0.02, (CANAL.land + CANAL.sea) / 2)) };
  }

  private dig(): void {
    const { kit, canal } = this;
    const { half, sea, land } = CANAL;
    for (const side of [-1, 1]) {
      box(kit, canal, [0.5, 4, land - sea], [side * (half + 0.25), -2.06, (land + sea) / 2], HUE.concrete, [0.6, 0]);
      // The coping, with a gap for the road, and tyres to moor against.
      for (const [a, b] of [[sea + 3, -HALF_WIDTH - 0.4], [HALF_WIDTH + 0.4, land]] as const) box(kit, canal, [0.7, 0.24, b - a], [side * (half + 0.3), 0.02, (a + b) / 2], HUE.coping, [0.5, 0]);
      for (const z of [-15, -10, 8, 12]) kit.add(new TorusGeometry(0.42, 0.17, 7, 14).rotateY(Math.PI / 2).translate(side * (half - 0.12), -0.95, z), HUE.tyre, STUFF.rubber, canal);
    }
    box(kit, canal, [half * 2, 4, 0.5], [0, -2.06, land + 0.2], HUE.concrete, [0.6, 0]);
    // Beams under both barriers.
    for (const z of [-HALF_WIDTH - 0.16, HALF_WIDTH + 0.16]) box(kit, canal, [half * 2 + 0.6, 0.62, 0.3], [0, -0.33, z], HUE.red, COAT);
    // The pontoon: planks on drums, lower in the middle.
    const n = 24;
    const [a, b] = [-HALF_WIDTH, BRIDGE.lane - 0.12];
    for (let k = 0; k < n; k++) {
      const u = (k + 0.5) / n;
      const wave = Math.sin(Math.PI * u);
      const tilt = Math.atan((-BRIDGE.dip * Math.PI * Math.sin(2 * Math.PI * u)) / BRIDGE.long);
      box(kit, canal, [(half * 2) / n - 0.035, 0.12, b - a], [(u - 0.5) * half * 2, -BRIDGE.dip * wave * wave - 0.07, (a + b) / 2], k % 5 === 2 ? 0x6a4a2c : HUE.plank, WOOD, tilt);
    }
    for (const x of [-3.4, -1.1, 1.1, 3.4]) kit.add(new CylinderGeometry(0.55, 0.55, b - a - 0.3, 12).rotateX(Math.PI / 2).translate(x, TIDE + 0.62, (a + b) / 2), x * x > 4 ? 0x27506e : 0xa85a1c, COAT, canal);
    // Yellow edge on the side of the leaves.
    for (let k = 0; k < 8; k++) box(kit, canal, [half / 4 - 0.03, 0.16, 0.12], [(k - 3.5) * (half / 4), -BRIDGE.dip * Math.sin((Math.PI * (k + 0.5)) / 8) ** 2 + 0.04, b + 0.02], k % 2 ? HUE.dark : HUE.yellow, COAT);
    // The post between the two ways: a mooring post with a tyre round it and a hat on.
    const post = then(canal, place(-half - POST.before, 0, BRIDGE.lane));
    kit.add(new CylinderGeometry(0.2, 0.24, 1.25, 12).translate(0, 0.62, 0), HUE.yellow, COAT, post);
    for (const y of [0.17, 0.47]) kit.add(new TorusGeometry(0.27, 0.13, 8, 16).rotateX(Math.PI / 2).translate(0, y, 0), HUE.tyre, STUFF.rubber, post);
    bowler(kit, then(post, place(0, 1.24, 0)), 0.36);
  }

  /** Towers with a beam on top that goes up and down with the leaves; lamps tell what the bridge does. */
  private towers(): void {
    const { kit, light, canal } = this;
    const wide = HALF_WIDTH + 1.5;
    for (const end of [-1, 1]) {
      const x = end * (CANAL.half + 0.7);
      for (const side of [-1, 1]) {
        for (const dx of [-0.45, 0.45]) bar(kit, new Vector3(x + dx * 1.6, 0, side * wide).applyMatrix4(canal), new Vector3(x + dx * 0.6, 7.6, side * wide).applyMatrix4(canal), 0.24, HUE.red, COAT);
        for (const y of [2.2, 4.4, 6.4]) box(kit, canal, [1.2 - y * 0.07, 0.14, 0.18], [x, y, side * wide], HUE.red, COAT);
        box(kit, canal, [1.9, 0.5, 1], [x, 0.2, side * wide], HUE.coping, [0.5, 0]);
        kit.add(new BoxGeometry(0.34, 0.2, 0.34), HUE.warm, STUFF.lamp, then(canal, place(x, 8.15, side * wide)));
      }
      box(kit, canal, [0.3, 0.42, wide * 2], [x, 7.5, 0], HUE.red, COAT);
      light.add('amber', new Vector3(x, 7, 0).applyMatrix4(canal), 6, 22, false, 0);
      for (const side of [-1, 1]) light.add('amber', new Vector3(x, 8.15, side * wide).applyMatrix4(canal), 0, 0, false, 1.4);
    }
  }

  /** One leaf from its hinge along +X: girders with bars of steel on them. `turn` is 1 for the first and -1 for the one across the water. */
  private leaf(turn: number, material: Material): Mesh {
    const kit = new MineKit();
    const m = new Matrix4();
    const [a, b] = [BRIDGE.lane, HALF_WIDTH - 0.03];
    const long = CANAL.half - 0.05;
    const at = (z: number): number => z * turn;
    for (const z of [a + 0.1, (a + b) / 2, b - 0.1]) box(kit, m, [long, 0.5, 0.16], [long / 2, -0.33, at(z)], HUE.red, COAT);
    for (let k = 0; k <= 26; k++) box(kit, m, [0.075, 0.09, b - a], [0.05 + (k * (long - 0.1)) / 26, -0.045, at((a + b) / 2)], k % 13 === 0 ? HUE.dark : 0x59616a, [0.38, 0.75]);
    for (let k = 0; k < 9; k++) box(kit, m, [long, 0.05, 0.04], [long / 2, -0.05, at(a + 0.3 + (k * (b - a - 0.6)) / 8)], 0x444b53, [0.4, 0.7]);
    // The tip is painted for whoever sees it too late.
    for (let k = 0; k < 12; k++) box(kit, m, [0.22, 0.34, (b - a) / 12], [long - 0.08, -0.17, at(a + ((k + 0.5) * (b - a)) / 12)], k % 2 ? HUE.dark : HUE.yellow, COAT);
    // An arm out to the chain.
    box(kit, m, [0.24, 0.24, 1.6], [long - 0.7, -0.4, at(b + 0.75)], HUE.red, COAT);
    return this.cast(kit, material, then(this.canal, place(-turn * CANAL.half, 0, 0, turn > 0 ? 0 : Math.PI)));
  }

  /** A mesh in its own room, with the light that falls where `m` puts it. */
  private cast(kit: MineKit, material: Material, m: Matrix4): Mesh {
    const g = kit.build(new MineLight()).applyMatrix4(m);
    this.light.bake(g);
    return new Mesh(g.applyMatrix4(m.clone().invert()), material);
  }

  private bridge(material: Material): void {
    const wide = HALF_WIDTH + 1.5;
    this.leaves.forEach((leaf, i) => {
      const turn = i === 0 ? 1 : -1;
      const frame = then(this.canal, place(-turn * CANAL.half, 0, 0, i === 0 ? 0 : Math.PI));
      const stand = new Group();
      stand.applyMatrix4(frame);
      leaf.add(this.leaf(turn, material));
      stand.add(leaf);
      for (const z of [-wide, wide]) {
        const beam = new MineKit();
        box(beam, new Matrix4(), [9.4, 0.42, 0.3], [1.35, 0, 0], HUE.red, COAT);
        box(beam, new Matrix4(), [1.5, 1.2, 0.9], [-3, -0.4, 0], HUE.dark, COAT);
        const pivot = place(-0.7, 7.95, z);
        const swing = this.cast(beam, material, then(frame, pivot));
        swing.applyMatrix4(pivot);
        const chain = new MineKit();
        for (let k = 0; k < 14; k++) link(chain, k);
        // Only the side with an arm on the leaf is pulled by it, the other keeps the beam in step.
        const hang = this.cast(chain, material, then(frame, pivot));
        hang.visible = Math.sign(z) === turn;
        this.beams.push(swing);
        this.chains.push(hang);
        stand.add(swing, hang);
      }
      this.group.add(stand);
    });
    // Lamps beside the road, before the bridge.
    const lamp = new CylinderGeometry(0.17, 0.17, 0.08, 14).rotateZ(Math.PI / 2);
    for (const side of [-1, 1]) {
      const m = then(this.canal, place(-CANAL.half - 1.9, 2.5, side * (HALF_WIDTH + 0.62)));
      this.signals.forEach((lit, k) => {
        const mesh = new Mesh(lamp, lit);
        mesh.applyMatrix4(then(m, place(-0.12, k * 0.5 - 0.25, 0)));
        this.group.add(mesh);
      });
    }
  }

  // --------------------------------------------------------------------------------------------------------- the quay

  /** Cast iron along the water, with ropes to the ships. */
  private readonly irons: Matrix4[] = [];

  private bollards(taken: readonly (readonly [number, number, number])[]): void {
    const { irons, kit, canal, noise } = this;
    const [cx, cz] = [canal.elements[12], canal.elements[14]];
    for (let x = -10; x < 250; x += 9) if (Math.abs(x - cx) > 8.5 || cz > -90) irons.push(place(x, 0, -122.2));
    for (const side of [-1, 1]) for (const z of [-15.5, -11.5, -7.6, 7.4, 11]) irons.push(then(canal, place(side * (CANAL.half + 1.5), 0, z)));
    // A few beside the road, where one sees them.
    for (let s = this.track.gate + 9; s < this.track.yard[1] - 34; s += 21) {
      for (const side of [-1, 1]) {
        const m = this.along(s + side * 4, side * (HALF_WIDTH + 1.25));
        const [x, y, z] = [m.elements[12], m.elements[13], m.elements[14]];
        if (y < 0.05 && !taken.some(([a, b, r]) => Math.hypot(a - x, b - z) < r + 0.4)) irons.push(m);
      }
    }
    for (let i = 1; i < 28; i += 4) {
      const m = irons[i]!;
      const a = new Vector3(m.elements[12], 0.42, m.elements[14]);
      if (a.z > -120) continue;
      const b = new Vector3(a.x + 9 + 5 * noise.hash(i), 13.6, -131.2);
      const middle = a.clone().lerp(b, 0.45).setY(3.2);
      kit.add(new TubeGeometry(new CatmullRomCurve3([a, middle, b]), 12, 0.07, 5), HUE.rope, WOOD);
    }
  }

  private static iron(): MineKit {
    const kit = new MineKit();
    const line = ([[0.36, 0], [0.36, 0.07], [0.2, 0.12], [0.16, 0.4], [0.2, 0.52], [0.31, 0.6], [0.31, 0.68], [0.2, 0.76], [0, 0.78]] as const).map(([r, y]) => new Vector2(r, y));
    kit.add(new LatheGeometry(line, 14), 0x23272c, [0.42, 0.75]);
    kit.add(new TorusGeometry(0.21, 0.05, 6, 14).rotateX(Math.PI / 2 - 0.1).translate(0, 0.3, 0), HUE.rope, WOOD);
    kit.add(new TorusGeometry(0.19, 0.035, 6, 14).rotateX(Math.PI / 2).translate(0.08, 0.05, 0.56), 0x4a3426, STUFF.rust);
    return kit;
  }

  /** Croquettes and shrimps, until late. */
  private kiosk(m: Matrix4): void {
    const { kit, light } = this;
    const [w, h, d] = [5.4, 3, 3.2];
    box(kit, m, [w + 0.8, 0.22, d + 1.6], [0, 0.11, 0.4], HUE.coping, [0.5, 0]);
    // Boards with salt in the paint; the front is open above the counter.
    const boards = (x: number, y: number, z: number, wide: number, tall: number, turned: boolean): void => {
      const n = Math.round(wide / 0.3);
      for (let k = 0; k < n; k++) {
        const at = (k + 0.5) * (wide / n) - wide / 2;
        const hue = k % 7 === 3 ? 0x5f8d86 : k % 4 === 1 ? 0x255a57 : HUE.teal;
        box(kit, m, turned ? [0.09, tall, wide / n - 0.02] : [wide / n - 0.02, tall, 0.09], turned ? [x, y, z + at] : [x + at, y, z], hue, WOOD);
      }
    };
    boards(0, 0.22 + 0.5, d / 2, w, 1, false);
    boards(0, 0.22 + h / 2, -d / 2, w, h, false);
    for (const side of [-1, 1]) boards((side * w) / 2, 0.22 + h / 2, 0, d, h, true);
    boards(0, 0.22 + h - 0.25, d / 2, w, 0.5, false);
    for (const x of [-w / 2 + 0.1, -0.9, 0.9, w / 2 - 0.1]) box(kit, m, [0.16, h, 0.16], [x, 0.22 + h / 2, d / 2 + 0.02], HUE.pale, WOOD);
    box(kit, m, [w + 0.3, 0.1, 0.75], [0, 1.27, d / 2 + 0.3], HUE.plank, WOOD);
    // Light inside, shelves with jars, and somebody's hat on a hook.
    box(kit, m, [w - 0.3, 1.5, 0.05], [0, 2, -d / 2 + 0.12], 0xffb060, [1, 0, 0.55]);
    for (let k = 0; k < 13; k++) box(kit, m, [0.24, 0.3 + 0.12 * this.noise.hash(k), 0.2], [-2.3 + k * 0.38, 1.98, -d / 2 + 0.4], [0x7a2a12, 0x8a6a1a, 0x3b4a22][k % 3]!, [0.2, 0]);
    box(kit, m, [w - 0.4, 0.06, 0.4], [0, 1.8, -d / 2 + 0.4], HUE.plank, WOOD);
    // An awning in stripes.
    for (let k = 0; k < 14; k++) kit.add(new BoxGeometry(w / 14 + 0.004, 0.05, 1.5).rotateX(0.38).translate(-w / 2 + ((k + 0.5) * w) / 14, 2.83, d / 2 + 0.72), k % 2 ? 0xb4342a : 0xe7dfcc, FELT, m);
    kit.add(new BoxGeometry(w + 0.7, 0.16, d + 0.7).translate(0, h + 0.32, 0), 0x2b3238, COAT, m);
    // Trays of croquettes, and one that is meant to be seen from far.
    for (let k = 0; k < 10; k++) kit.add(new CapsuleGeometry(0.075, 0.2, 3, 8).rotateX(Math.PI / 2).translate(-1.9 + k * 0.19, 1.41, d / 2 + 0.35), HUE.crust, [0.7, 0], m);
    const roof = then(m, new Matrix4().makeTranslation(0, h + 1.2, 0), new Matrix4().makeRotationZ(0.12));
    const huge = new CapsuleGeometry(0.85, 2.7, 10, 22).rotateZ(Math.PI / 2);
    const p = huge.attributes.position!;
    for (let i = 0; i < p.count; i++) {
      const bump = 1 + 0.05 * this.noise.simplex2(p.getX(i) * 4 + p.getZ(i) * 3, p.getY(i) * 5);
      p.setXYZ(i, p.getX(i), p.getY(i) * bump, p.getZ(i) * bump);
    }
    huge.computeVertexNormals();
    kit.add(huge, HUE.crust, [0.75, 0], roof);
    bowler(kit, then(roof, place(-1.35, 0.78, 0)), 0.62);
    // The shrimp beside it, curled up.
    for (let k = 0; k < 9; k++) {
      const a = 0.5 + k * 0.42;
      kit.add(new SphereGeometry(0.36 - k * 0.026, 10, 8).scale(1, 1, 0.8).translate(2.55 + Math.cos(a) * 0.62, 0.05 + Math.sin(a) * 0.62, 0.3), k % 2 ? 0xe07a4a : 0xf0a070, [0.35, 0], roof);
    }
    light.add('bulb', new Vector3(0, 2.6, d / 2 + 0.9).applyMatrix4(m), 11, 17, false, 1.5);
    light.add('bulb', new Vector3(-1.6, 2.4, 0.4).applyMatrix4(m), 5, 7, false, 0);
    light.add('bulb', new Vector3(0, h + 3.6, 3).applyMatrix4(m), 6, 9, false, 0);
  }

  private sign(): Mesh {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 72;
    const c = canvas.getContext('2d')!;
    c.fillStyle = '#f3e3b8';
    c.fillRect(0, 0, 512, 72);
    c.strokeStyle = '#8a2a1c';
    c.lineWidth = 5;
    c.strokeRect(5, 5, 502, 62);
    c.fillStyle = '#7c2015';
    c.font = '700 40px "Barlow Condensed", "Arial Narrow", sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('KROKETTEN  &  GARNALEN', 256, 38, 470);
    const mesh = new Mesh(new BoxGeometry(4.6, 0.62, 0.06), new MeshBasicMaterial({ map: new Picture(canvas, SRGBColorSpace, 4), color: new Color(1.25, 1.1, 0.9) }));
    mesh.applyMatrix4(then(place(KIOSK[0], 0, KIOSK[1], KIOSK[2]), place(0, 3.42, 1.98)));
    return mesh;
  }

  /** Small, round and strong, with a hat on its funnel. */
  private tugboat(m: Matrix4): void {
    const { kit, light } = this;
    const hull = new SphereGeometry(1, 24, 14, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
    const p = hull.attributes.position!;
    for (let i = 0; i < p.count; i++) {
      const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
      // Blunt behind, sharper and higher in front, which is -X.
      const bow = Math.max(0, -x);
      p.setXYZ(i, x * 5.2, y * 1.6 + 1.35 + 0.75 * bow ** 2 * (1 + y), z * 2.1 * (1 - 0.35 * bow ** 3));
    }
    hull.computeVertexNormals();
    kit.add(hull, 0x7e1d14, COAT, m);
    kit.add(new CylinderGeometry(1, 1, 0.12, 24).scale(5, 1, 1.95).translate(0.1, 1.36, 0), HUE.plank, WOOD, m);
    kit.add(new TorusGeometry(1, 0.05, 6, 30).rotateX(Math.PI / 2).scale(5.25, 5, 2.12).translate(0, 1.42, 0), HUE.tyre, STUFF.rubber, m);
    box(kit, m, [3, 1.5, 2.2], [0.2, 2.15, 0], HUE.pale, COAT);
    box(kit, m, [1.9, 1.35, 1.8], [-0.4, 3.5, 0], HUE.pale, COAT);
    box(kit, m, [1.95, 0.6, 1.86], [-0.4, 3.65, 0], 0xffbe70, [1, 0, 0.5]);
    for (const x of [-1.38, -0.75, 0, 0.56]) box(kit, m, [0.1, 0.66, 1.92], [x, 3.65, 0], HUE.pale, COAT);
    box(kit, m, [2.3, 0.14, 2.2], [-0.4, 4.24, 0], 0x7e1d14, COAT);
    kit.add(new CylinderGeometry(0.42, 0.5, 2, 16).translate(1.35, 3.8, 0), HUE.yellow, COAT, m);
    kit.add(new CylinderGeometry(0.44, 0.44, 0.4, 16).translate(1.35, 4.5, 0), HUE.dark, COAT, m);
    bowler(kit, then(m, place(1.35, 4.82, 0)), 0.7);
    for (const x of [-3, -1, 1, 3]) for (const side of [-1, 1]) kit.add(new TorusGeometry(0.34, 0.14, 7, 12).translate(x, 0.95, side * 2.02 * Math.sqrt(1 - (x / 5.4) ** 2)), HUE.tyre, STUFF.rubber, m);
    light.add('bulb', new Vector3(-0.4, 5.6, 0).applyMatrix4(m), 8, 13, false, 1.2);
    light.add('bulb', new Vector3(0, 4.5, 4).applyMatrix4(m), 5, 11, false, 0);
  }

  private pedestal(): void {
    const { kit } = this;
    const m = place(PROPELLER[0], 0, PROPELLER[1], PROPELLER[2]);
    box(kit, m, [3.4, 0.8, 2.6], [0, 0.4, -0.6], HUE.concrete, [0.6, 0]);
    box(kit, m, [0.7, 3.2, 0.5], [0, 2.3, -1], HUE.steel, COAT);
    box(kit, m, [0.5, 0.5, 1.2], [0, 3.75, -0.8], HUE.steel, COAT);
  }

  /** The screw of a ship that is not coming back for it. */
  private propeller(material: Material): void {
    const m = place(PROPELLER[0], 0, PROPELLER[1], PROPELLER[2]);
    const blades = new MineKit();
    const line = ([[0, 0.85], [0.28, 0.72], [0.48, 0.35], [0.55, 0], [0.55, -0.4], [0.45, -0.55], [0, -0.55]] as const).map(([r, y]) => new Vector2(r, y));
    blades.add(new LatheGeometry(line, 20).rotateX(Math.PI / 2), HUE.bronze, BRONZE);
    const [nu, nv] = [10, 12];
    for (let k = 0; k < 5; k++) {
      const points: number[] = [];
      const index: number[] = [];
      for (let i = 0; i <= nv; i++) for (let j = 0; j <= nu; j++) {
        const [t, u] = [i / nv, (j / nu) * 2 - 1];
        const r = 0.4 + 2.55 * t;
        const chord = 0.34 + 1.02 * Math.sin(Math.PI * Math.min(1, t * 0.86 + 0.08)) ** 0.8 * Math.sqrt(Math.max(0, 1 - Math.max(0, (t - 0.72) / 0.28) ** 2));
        const twist = MathUtils.lerp(1.05, 0.42, t);
        const a = (u * chord * Math.cos(twist)) / r + 0.32 * t * t;
        points.push(Math.sin(a) * r, Math.cos(a) * r, u * chord * Math.sin(twist));
        if (i < nv && j < nu) {
          const o = i * (nu + 1) + j;
          index.push(o, o + 1, o + nu + 1, o + 1, o + nu + 2, o + nu + 1);
        }
      }
      const g = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(points), 3)).setIndex(index);
      g.computeVertexNormals();
      blades.add(g, HUE.bronze, BRONZE, new Matrix4().makeRotationZ((k * Math.PI * 2) / 5));
    }
    const hub = then(m, place(0, 3.75, 0));
    this.screw.add(this.cast(blades, material, hub));
    const stand = new Group();
    stand.applyMatrix4(hub);
    stand.add(this.screw);
    this.group.add(stand);
  }

  // --------------------------------------------------------------------------------------------------------- the load

  /** What the crane carries by turns, hanging under the hook: a blue mussel and a fish, as large as a container is wide. */
  private absurd(material: Material): void {
    const m = then(this.crane, place(0, 6.5, CRANE.ahead));
    const mussel = new MineKit();
    const shell = (open: number): void => {
      const g = new SphereGeometry(1, 34, 22, 0, Math.PI);
      const p = g.attributes.position!;
      for (let i = 0; i < p.count; i++) {
        const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
        // A drop: pointed above, round below, with rings of growth.
        const t = (1 - y) / 2;
        const wide = 1.05 * Math.sin(Math.PI * t ** 0.72) ** 0.85 + 0.03;
        const ring = 1 + 0.018 * Math.sin(t * 60);
        const flat = Math.hypot(x, z) || 1;
        p.setXYZ(i, (x / flat) * wide * 1.05, 1.75 - 3.5 * t, (z / flat) * wide * 0.72 * ring);
      }
      g.computeVertexNormals();
      const turn = open > 0 ? 0 : Math.PI;
      const hinge = then(place(0, -2.9, 0, turn), new Matrix4().makeTranslation(0, 1.7, 0), new Matrix4().makeRotationX(-0.2), new Matrix4().makeTranslation(0, -1.7, 0));
      mussel.add(g.clone(), 0x1a2552, [0.16, 0.1], hinge);
      mussel.add(g.scale(0.94, 0.95, 0.88), 0xb9bcd6, [0.2, 0.1], hinge);
    };
    shell(1);
    shell(-1);
    mussel.add(new SphereGeometry(1, 18, 14).scale(0.72, 1.15, 0.36).translate(0, -3.3, 0), 0xe07a1c, [0.3, 0]);
    const fish = new MineKit();
    const body = new SphereGeometry(1, 26, 20);
    const p = body.attributes.position!;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i);
      const t = (1 - y) / 2;
      const thick = 0.92 * Math.sin(Math.PI * t ** 0.85) ** 0.7 * (1 - 0.35 * t) + 0.05;
      const flat = Math.hypot(p.getX(i), p.getZ(i)) || 1;
      p.setXYZ(i, (p.getX(i) / flat) * thick, 2.1 - 4.2 * t, (p.getZ(i) / flat) * thick * 0.55);
    }
    body.computeVertexNormals();
    const hang = new Matrix4().makeTranslation(0, -3.15, 0);
    fish.add(body, 0x8fa3b0, [0.2, 0.45], hang);
    const fin = (points: readonly (readonly [number, number])[], colour: number): void => {
      const g = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(points.flatMap(([x, y]) => [x, y, 0])), 3)).setIndex(points.slice(2).flatMap((_, k) => [0, k + 1, k + 2]));
      g.computeVertexNormals();
      fish.add(g, colour, [0.35, 0.2], hang);
    };
    fin([[0, -1.8], [-1, -3], [-0.35, -2.75], [0, -2.6], [0.35, -2.75], [1, -3]], 0x4d6272);
    fin([[-0.6, 0.7], [-1.35, 0.1], [-1.05, -0.7], [-0.5, -0.9]], 0x4d6272);
    fin([[0.6, 0.2], [1.2, -0.25], [0.8, -0.8], [0.45, -0.9]], 0x4d6272);
    for (const side of [-1, 1]) {
      fish.add(new SphereGeometry(0.17, 12, 8).translate(-0.26, 1.25, side * 0.36), 0xf2e6b0, [0.1, 0], hang);
      fish.add(new SphereGeometry(0.1, 10, 8).translate(-0.27, 1.25, side * 0.47), 0x08080a, [0.05, 0], hang);
    }
    bowler(fish, new Matrix4().makeTranslation(0, -1.35, 0), 0.72);
    for (const thing of [mussel, fish]) {
      bar(thing, new Vector3(0, 0, 0), new Vector3(0, -1.25, 0), 0.07, HUE.dark, COAT);
      box(thing, new Matrix4(), [0.42, 0.7, 0.42], [0, -0.35, 0], HUE.yellow, COAT);
      const mesh = this.cast(thing, material, m);
      mesh.visible = false;
      this.cargo.push(mesh);
    }
  }

  private hoist(material: Material): void {
    const cable = new MineKit();
    // One metre long, and pulled out to length.
    for (const [x, z] of [[-0.24, -0.28], [0.24, -0.28], [-0.24, 0.28], [0.24, 0.28]] as const) box(cable, new Matrix4(), [0.035, 1, 0.035], [x, -0.5, z], HUE.dark, COAT);
    this.cables.add(this.cast(cable, material, then(this.crane, place(0, 14, CRANE.ahead))));
    this.group.add(this.cables, this.load);
    this.absurd(material);
    this.load.add(...this.cargo);
  }

  // ------------------------------------------------------------------------------------------------- what comes as a file

  /** Puts a model in its place, or what stands in for it. */
  private async fetch(hero: Hero, m: Matrix4, fallback: () => void, use?: (part: Mesh, name: string) => void): Promise<void> {
    const file = HEROES[hero];
    const model = file === null ? null : await loadSculpture(file);
    const parts: Mesh[] = [];
    model?.updateMatrixWorld(true);
    model?.traverse((o) => {
      if (o instanceof Mesh && o.material instanceof MeshStandardMaterial) parts.push(o as Mesh);
    });
    if (parts.length === 0) {
      fallback();
      return;
    }
    for (const part of parts) {
      const own = part.name.endsWith('_Lit') ? 1.6 : 0;
      const mesh = new Mesh(part.geometry.applyMatrix4(part.matrixWorld), pictured(part.material as MeshStandardMaterial, this.night, part.name.endsWith('_Open'), own));
      mesh.name = part.name;
      if (use && part.name.endsWith('_Last')) {
        use(mesh, part.name);
        continue;
      }
      this.light.bake(mesh.geometry.applyMatrix4(m));
      this.group.add(mesh);
    }
  }

  private night = { value: 0 };

  private models(material: Material): void {
    const { track, crane, light } = this;
    const gate = then(this.along(track.gate), place(0, 0, 0, -Math.PI / 2));
    const add = (kit: MineKit): void => void this.group.add(new Mesh(kit.build(light), material));
    void this.fetch('gate', gate, () => {
      const kit = new MineKit();
      for (const side of [-1, 1]) for (let k = 0; k < 3; k++) box(kit, gate, [3.9, 4, 5.8], [side * 7.4, 2 + k * 4.1, 0], [0x1c4f86, 0xa8281c, 0xb8891c][k]!, COAT);
      box(kit, gate, [18.8, 4, 5.8], [0, 15.4, 0], 0xb2521a, COAT);
      box(kit, gate, [11, 1, 5.6], [0, 12.8, 0], HUE.steel, COAT);
      bowler(kit, then(gate, place(0, 19, 2.4)), 1.2);
      add(kit);
    });
    const arch = this.arch();
    void this.fetch('arch', arch, () => {
      const kit = new MineKit();
      for (const side of [-1, 1]) box(kit, arch, [4.6, 7.8, 7.7], [side * 8.1, 3.9, 0], side < 0 ? 0x2f6b9c : 0xc4962e, COAT);
      for (let k = 0; k < 9; k++) {
        const a = ((k + 0.5) * Math.PI) / 9;
        box(kit, then(arch, place(-8.1 * Math.cos(a), 7.8 + 8.1 * Math.sin(a), 0), new Matrix4().makeRotationZ(-a)), [4.6, 3.1, 7.7], [0, 0, 0], k < 7 ? 0x2f6b9c : 0x2d5f49, COAT);
      }
      bowler(kit, then(arch, place(0, 18.4, 0)), 1.2);
      add(kit);
    });
    const hang = then(crane, place(0, 6.5, CRANE.ahead));
    const hook = (g: BufferGeometry): BufferGeometry => {
      g.applyMatrix4(hang);
      light.bake(g);
      return g.applyMatrix4(hang.clone().invert());
    };
    void this.fetch('crane', crane, () => {
      const kit = new MineKit();
      for (const x of [-1, 1]) for (const z of [-1, 1]) {
        bar(kit, new Vector3(x * 6.3, 0.6, z * 4.2).applyMatrix4(crane), new Vector3(x * 6.2, 9.5, z * 2.4).applyMatrix4(crane), 1, HUE.yellow, COAT);
        bar(kit, new Vector3(x * 6.2, 9.5, z * 2.4).applyMatrix4(crane), new Vector3(x * 3.4, 14.5, z * 2.4).applyMatrix4(crane), 1, HUE.yellow, COAT);
      }
      box(kit, crane, [9.6, 1.6, 6], [0, 14.9, 0], HUE.yellow, COAT);
      box(kit, crane, [6, 4.4, 8], [0, 20, -1.8], HUE.yellow, COAT);
      box(kit, crane, [1.4, 1.6, 15], [0, 23.4, 8], HUE.yellow, COAT);
      box(kit, crane, [1.8, 7, 1.8], [0, 26, 0], HUE.yellow, COAT);
      add(kit);
      const crate = new MineKit();
      box(crate, new Matrix4(), [3.4, 1.5, 2.8], [0, -5.4, 0], HUE.plank, WOOD);
      bar(crate, new Vector3(0, 0, 0), new Vector3(0, -4.6, 0), 0.08, HUE.dark, COAT);
      bowler(crate, new Matrix4().makeTranslation(0, -4.4, 0), 0.9);
      const mesh = new Mesh(hook(crate.build(new MineLight())), material);
      this.cargo.unshift(mesh);
      this.load.add(mesh);
    }, (part) => {
      part.geometry.scale(CRANE.size, CRANE.size, CRANE.size);
      hook(part.geometry);
      this.cargo.unshift(part);
      this.load.add(part);
    });
    const nothing = (): void => undefined;
    if (HEROES.kiosk !== null) void this.fetch('kiosk', place(KIOSK[0], 0, KIOSK[1], KIOSK[2]), nothing);
    if (HEROES.tugboat !== null) void this.fetch('tugboat', then(this.canal, place(0.6, TIDE, -14.5, 0.35)), nothing);
  }

  // ---------------------------------------------------------------------------------------------------- what is many

  /** Copies of one thing, each in the light of its own place. */
  private many(kit: MineKit, places: readonly Matrix4[], material: Material, name: string): InstancedMesh {
    const g = kit.build(new MineLight());
    const [glow, from] = [new Float32Array(places.length * 3), new Float32Array(places.length * 3)];
    const mesh = new InstancedMesh(g, material, places.length);
    places.forEach((m, i) => {
      mesh.setMatrixAt(i, m);
      const { sum, way } = this.light.at(m.elements[12], m.elements[13] + 0.8, m.elements[14], false);
      sum.toArray(glow, i * 3);
      way.toArray(from, i * 3);
    });
    g.setAttribute('aGlow', new InstancedBufferAttribute(glow, 3));
    g.setAttribute('aFrom', new InstancedBufferAttribute(from, 3));
    mesh.name = name;
    mesh.frustumCulled = false;
    return mesh;
  }

  /** Buoys with a hat on. */
  private float(material: Material): void {
    const kit = new MineKit();
    kit.add(new CylinderGeometry(1, 0.8, 0.9, 18).translate(0, 0.1, 0), 0xb02a1a, COAT);
    kit.add(new CylinderGeometry(1.02, 1.02, 0.16, 18).translate(0, 0.5, 0), 0xe2ddd0, COAT);
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2;
      bar(kit, new Vector3(Math.cos(a) * 0.75, 0.55, Math.sin(a) * 0.75), new Vector3(Math.cos(a) * 0.28, 3.3, Math.sin(a) * 0.28), 0.09, 0xb02a1a, COAT);
      const b = a + Math.PI / 2;
      for (const [y, r] of [[1.4, 0.6], [2.4, 0.43]] as const) bar(kit, new Vector3(Math.cos(a) * r, y, Math.sin(a) * r), new Vector3(Math.cos(b) * r, y, Math.sin(b) * r), 0.06, 0xe2ddd0, COAT);
    }
    kit.add(new CylinderGeometry(0.4, 0.4, 0.1, 14).translate(0, 3.32, 0), 0xb02a1a, COAT);
    kit.add(new CylinderGeometry(0.17, 0.17, 0.4, 10).translate(0, 3.55, 0), 0xffa030, STUFF.lamp);
    bowler(kit, place(0, 3.76, 0), 0.52);
    const at = (x: number, z: number): [number, number, number] => {
      this.v.set(x, 0, z).applyMatrix4(this.canal);
      return [this.v.x, this.v.z, x * 1.7 + z];
    };
    this.floats.push(at(-3.2, -7.6), at(3.6, 9.4), at(-2.6, 12), [68, -127, 1], [84, -127.4, 2.4], [150, -127.2, 4], [212, -127, 5.2]);
    this.buoys = this.many(kit, this.floats.slice(0, BUOYS).map(([x, z]) => place(x, TIDE, z)), material, 'Buoys');
    this.buoys.instanceMatrix.setUsage(DynamicDrawUsage);
    this.group.add(this.buoys);
  }

  /** Gulls that sleep badly, white in the floodlights. */
  private flock(): void {
    const g = new BufferGeometry();
    // Wings of two parts, a body and a tail; the third number of the uv tells how much it flaps.
    const wing = (side: number): number[][] => [
      [0, 0, 0.16, 0], [0, 0, -0.16, 0], [side * 0.5, 0.04, 0.12, 0.6], [0, 0, -0.16, 0], [side * 0.5, 0.04, -0.12, 0.6], [side * 0.5, 0.04, 0.12, 0.6],
      [side * 0.5, 0.04, 0.12, 0.6], [side * 0.5, 0.04, -0.12, 0.6], [side * 1.1, 0, -0.16, 1.5],
    ];
    const body = [[0, 0.06, 0.42, 0], [-0.08, 0, 0, 0], [0.08, 0, 0, 0], [-0.08, 0, 0, 0], [0, 0.02, -0.45, 0], [0.08, 0, 0, 0], [0, -0.07, 0.05, 0], [0, 0.06, 0.42, 0], [0.08, 0, 0, 0], [0, -0.07, 0.05, 0], [-0.08, 0, 0, 0], [0, 0.06, 0.42, 0]];
    const all = [...wing(1), ...wing(-1), ...body];
    g.setAttribute('position', new BufferAttribute(new Float32Array(all.flatMap(([x, y, z]) => [x!, y!, z!])), 3));
    g.setAttribute('aFlap', new BufferAttribute(new Float32Array(all.map((p) => p[3]!)), 1));
    const material = new MeshBasicMaterial({ color: new Color(0.62, 0.64, 0.68), side: DoubleSide });
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uFlap = this.flap;
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nuniform float uFlap;\nattribute float aFlap;').replace('#include <begin_vertex>', `#include <begin_vertex>
        float own = float(gl_InstanceID);
        // A few beats, and then they glide.
        float beat = sin(uFlap * (7.0 + mod(own, 3.0)) + own * 2.1) * smoothstep(-0.2, 0.5, sin(uFlap * 0.6 + own * 1.3));
        transformed.y += aFlap * (0.1 + 0.28 * beat);`);
    };
    material.customProgramCacheKey = () => 'gulls';
    this.gulls = new InstancedMesh(g, material, GULLS);
    this.gulls.instanceMatrix.setUsage(DynamicDrawUsage);
    this.gulls.frustumCulled = false;
    this.gulls.name = 'Gulls';
    this.group.add(this.gulls);
  }

  /** Light that falls between the containers of the tunnel, thick with dust and mist. */
  private shafts([from, to]: readonly [number, number]): void {
    const g = new BufferGeometry();
    const points: number[] = [];
    const fade: number[] = [];
    for (const [ax, az] of [[1, 0], [0, 1]] as const) for (const [side, y] of [[-1, 5.1], [1, 5.1], [-1.9, 0], [1, 5.1], [1.9, 0], [-1.9, 0]] as const) {
      const w = Math.abs(side) === 1 ? 0.12 : 0.62;
      points.push(ax * Math.sign(side) * w, y, az * Math.sign(side) * w);
      fade.push(y > 0 ? 1 : 0, Math.sign(side));
    }
    g.setAttribute('position', new BufferAttribute(new Float32Array(points), 3));
    g.setAttribute('uv', new BufferAttribute(new Float32Array(fade), 2));
    const material = new MeshBasicMaterial({ color: new Color(0.5, 0.42, 0.3), transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide, fog: false });
    material.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vBeam;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBeam = uv;');
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vBeam;').replace('#include <color_fragment>', '#include <color_fragment>\nfloat rim_ = 1.0 - vBeam.y * vBeam.y;\ndiffuseColor.rgb *= 0.5 * rim_ * rim_ * (0.12 + 0.88 * vBeam.x * vBeam.x);');
    };
    material.customProgramCacheKey = () => 'port-shafts';
    const mesh = new InstancedMesh(g, material, SHAFTS);
    for (let k = 0; k < SHAFTS; k++) mesh.setMatrixAt(k, this.along(MathUtils.lerp(from + 3, to - 4, k / (SHAFTS - 1)), [-2.4, 1.6, 3][k % 3]!));
    mesh.name = 'LightShafts';
    mesh.renderOrder = 4;
    this.group.add(mesh);
  }

  build(grain: DataTexture, night: { value: number }, tunnel: readonly [number, number]): Group {
    this.night = night;
    const material = kitMaterial(grain, night);
    this.bridge(material);
    this.hoist(material);
    this.propeller(material);
    this.models(material);
    if (HEROES.bollard === null) this.group.add(this.many(KartQuayside.iron(), this.irons, material, 'Bollards'));
    this.float(material);
    this.flock();
    this.shafts(tunnel);
    if (HEROES.kiosk === null) this.group.add(this.sign());
    this.group.name = 'Quayside';
    this.update(0, new Vector3());
    return this.group;
  }

  /** Moves what moves; `time` is that of the world, the bridge and the crane keep to the race. */
  update(time: number, eye: Vector3): void {
    const { track, quay, load, cables, m, q, tilt, v, one } = this;
    const { angle, moving } = track.bridge;
    for (const leaf of this.leaves) {
      leaf.rotation.z = angle;
      leaf.updateMatrix();
    }
    this.beams.forEach((beam, i) => {
      beam.rotation.z = angle;
      beam.updateMatrix();
      const chain = this.chains[i]!;
      // The chain hangs from the end of the beam, straight above the arm of the leaf.
      const long = CANAL.half - 0.75;
      chain.position.set(-0.7 + (long + 0.7) * Math.cos(angle), 7.95 + (long + 0.7) * Math.sin(angle), beam.position.z);
      chain.updateMatrix();
    });
    const [amber, green] = this.signals;
    const up = angle > 0.01 || moving !== 0;
    amber.color.setRGB(3, 1.1, 0.1).multiplyScalar(up && Math.sin(time * 9) > -0.2 ? 1 : 0.03);
    green.color.setRGB(0.15, 2.4, 0.7).multiplyScalar(up ? 0.03 : 1);

    // The load swings from the trolley: the cables lean with it.
    const { x: s, y: lat, z: high } = quay.load;
    const e = this.crane.elements;
    const [ahead, beside] = [track.crane - s, lat];
    v.set(-beside, high + CRANE.deep, ahead).applyMatrix4(this.crane);
    load.position.copy(v);
    const top = CRANE.trolley - (high + CRANE.deep);
    q.setFromRotationMatrix(this.crane);
    // Around the way the road goes; positive when it hangs to the right.
    tilt.setFromAxisAngle(this.up.set(e[8], e[9], e[10]).normalize(), -Math.atan2(beside, top) * 1.4);
    load.quaternion.copy(tilt).multiply(q);
    load.updateMatrix();
    cables.position.set(0, CRANE.trolley, CRANE.ahead).applyMatrix4(this.crane);
    tilt.setFromAxisAngle(this.up, -Math.atan2(beside, top));
    cables.quaternion.copy(tilt).multiply(q);
    cables.scale.set(1, Math.hypot(top, beside), 1);
    cables.updateMatrix();
    // Something else on the hook every time nobody looks.
    if (Math.hypot(eye.x - v.x, eye.z - v.z) > 95) this.hung = Math.floor(quay.time / 40) % Math.max(1, this.cargo.length);
    this.cargo.forEach((thing, i) => (thing.visible = i === this.hung % this.cargo.length));

    this.screw.rotation.z = time * 0.35;
    this.screw.updateMatrix();
    if (this.buoys) {
      this.floats.forEach(([x, z, own], i) => {
        q.setFromAxisAngle(v.set(Math.cos(own), 0, Math.sin(own)), 0.11 * Math.sin(time * 1.1 + own));
        this.buoys!.setMatrixAt(i, m.compose(v.set(x, TIDE + 0.12 * Math.sin(time * 0.9 + own * 2), z), q, one));
      });
      this.buoys.instanceMatrix.needsUpdate = true;
    }
    if (!this.gulls) return;
    this.flap.value = time;
    for (let i = 0; i < GULLS; i++) {
      // Two groups: over the quay and over the bridge.
      const [cx, cz] = i % 2 ? [102, -104] : [190, -100];
      const r = 13 + (i % 5) * 5;
      const a = time * (0.3 + 0.02 * (i % 4)) * (i % 4 < 2 ? 1 : -1) + i * 2.4;
      const way = i % 4 < 2 ? 1 : -1;
      v.set(cx + Math.cos(a) * r * 1.5, 10 + (i % 6) * 1.9 + 1.6 * Math.sin(time * 0.4 + i), cz + Math.sin(a) * r);
      q.setFromAxisAngle(this.up.set(0, 1, 0), Math.atan2(-Math.sin(a) * 1.5 * way, Math.cos(a) * way));
      tilt.setFromAxisAngle(this.up.set(0, 0, 1), 0.4 * way);
      this.gulls.setMatrixAt(i, m.compose(v, q.multiply(tilt), one));
    }
    this.gulls.instanceMatrix.needsUpdate = true;
  }

  private readonly up = new Vector3();
}

/** One link of a chain, `k` from the top, by turns this way and that. */
function link(kit: MineKit, k: number): void {
  kit.add(new TorusGeometry(0.17, 0.045, 5, 8).scale(0.7, 1.75, 1).rotateY((k % 2) * (Math.PI / 2)).translate(0, -0.35 - k * 0.57, 0), 0x3b352f, STUFF.rust);
}
