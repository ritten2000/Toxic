import type { BufferGeometry, DataTexture, Object3D, Texture } from 'three';
import {
  BoxGeometry, CatmullRomCurve3, CircleGeometry, Color, ConeGeometry, CylinderGeometry, Group, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial,
  ShaderMaterial, TorusGeometry, TubeGeometry, Vector3,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Noise, WORLD_SEED } from '../core/Noise.ts';
import { SignKit } from '../track/SignKit.ts';
import { BRAND, POSTER } from '../track/SponsorBoards.ts';
import { FOOR, HALF_WIDTH, KartTrack, ROLL, TOWER } from './KartTrack.ts';
import { buildTowns } from './KartTowns.ts';
import type { KartHarbour } from './KartHarbour.ts';
import { KartFolly } from './KartFolly.ts';
import { KartArcade } from './KartArcade.ts';
import type { KartBrussels } from './KartBrussels.ts';
import { KartComic } from './KartComic.ts';
import { KartLife } from './KartLife.ts';
import { KartMount } from './KartMount.ts';
import { KartSprouts } from './KartSprouts.ts';
import { KartPortal } from './KartPortal.ts';
import { KartLace } from './KartLace.ts';
import type { KartPranks } from './KartPranks.ts';
import type { KartShade } from './KartShade.ts';
import type { KartCobbles } from './KartCobbles.ts';
import { buildWaffles, type WaffleTown } from './KartWaffles.ts';
import { buildForest } from './KartForest.ts';
import { KartClay } from './KartClay.ts';
import { KartFair } from './KartFair.ts';
import { KartBooth } from './KartBooth.ts';
import { KartDodgems } from './KartDodgems.ts';
import { buildGrounds } from './KartGrounds.ts';
import { KartFryer } from './KartFryer.ts';
import { buildScoop } from './KartScoop.ts';
import { createWater, Roadside } from './Roadside.ts';
import { sweep, type Section } from './Sweep.ts';

/** The pond under the planks, x, z, half its length and width. */
export const POND = { x: 236, z: 52, a: 34, b: 84 } as const;
const WHEEL = { x: -160, z: 78, turn: -0.95 } as const;
const STEEL = 0x2b2f35;
const PALE = 0xc3c8ce;

/** One stretch outside, drawn only while it can matter. */
interface Zone {
  readonly group: Group;
  readonly x: number;
  readonly z: number;
  /** From how far it is drawn, metres. */
  readonly reach: number;
}

/** Everything the long way round outside passes: containers, a pond, ice, Bruges and Brussels, a fair, a corkscrew, a town of waffles and the looping. */
export class KartZones {
  readonly group = new Group();
  private readonly track: KartTrack;
  private readonly time: { value: number };
  private readonly noise = new Noise(WORLD_SEED + 97);
  private readonly zones: Zone[] = [];
  private readonly side: Roadside;
  private readonly wheel = new Group();
  private readonly cabins: InstancedMesh;
  /** Only the looping is in the other world too. */
  dream = false;
  private readonly beyond = { value: 0 };
  private readonly waffles: WaffleTown;
  private readonly folly: KartFolly;
  readonly lace: KartLace;
  readonly comic: KartComic;
  private readonly funfair: KartFair;
  /** The Flemish fair: pipes to shoot at, bumper cars, and doughnuts. */
  readonly booth: KartBooth;
  private readonly dodgems: KartDodgems;
  readonly fryer: KartFryer;
  private readonly foor: readonly Group[];
  private readonly park: Group;
  private readonly ring: Group;
  private readonly sweet: Group;
  private readonly icing: { readonly mesh: Mesh; readonly x: number; readonly z: number; readonly r: number }[] = [];
  /** What only shows from close by: chairs, lamps and ducks, and the shops of the gallery with everybody in them. */
  private readonly small: { readonly mesh: Mesh; readonly x: number; readonly z: number; readonly r: number }[] = [];
  private readonly shops: Object3D[] = [];
  private readonly avenue: Object3D[] = [];
  private readonly rim: { readonly mesh: InstancedMesh; readonly x: number; readonly z: number; readonly r: number }[] = [];
  private readonly port: Group;
  private readonly pool: Group;
  private readonly harbour: KartHarbour;
  /** In the port nothing else can be seen but the pond, through its tunnel. */
  dark = false;
  readonly portal: KartPortal;
  private readonly brussels: KartBrussels;
  private readonly arcade: KartArcade;
  private readonly life: KartLife;
  private before = 0;
  private readonly m = new Matrix4();

  constructor(track: KartTrack, grain: DataTexture, time: { value: number }, shade: KartShade, cobbles: KartCobbles, pranks: KartPranks, harbour: KartHarbour, trees: readonly Object3D[]) {
    this.track = track;
    this.time = time;
    this.harbour = harbour;
    this.side = new Roadside(track);
    this.cabins = this.bigWheel();
    this.port = this.zone(140, -82, harbour.build(grain, time));
    this.pool = this.zone(POND.x, POND.z, this.pond(grain));
    const forest = this.zone(110, 220, buildForest(this.side, grain, time), 228);
    this.zone(-140, 255, new KartClay(track, grain, time).parts, 260);
    this.comic = new KartComic(track, pranks.gags, grain, time);
    this.zone(74, 212, [...this.comic.parts, this.comic.group], 225);
    this.folly = new KartFolly(this.side, grain, time, pranks, shade);
    this.lace = new KartLace(track, time);
    const towns = buildTowns(this.side, grain, time, shade, cobbles);
    this.brussels = towns.brussels;
    this.portal = new KartPortal(track, grain, time, towns.brussels.stone);
    // Everything of the towns lies behind whoever looks into the painting.
    this.portal.beyond = [...towns.parts, this.folly.group, this.lace.group, forest, ...trees];
    // From the hill of the arts one looks out over the city.
    this.zone(-30, 145, [...towns.parts, this.folly.group, this.lace.group, this.portal.group], 350);
    this.arcade = new KartArcade(track, towns.brussels, grain, time, shade);
    const [from, to] = [Math.floor(track.flip[0] / track.spacing), Math.ceil(track.flip[1] / track.spacing)];
    this.life = new KartLife(track, grain, time);
    this.zone(-190, 165, [...this.arcade.parts, ...this.life.parts, this.back(from, to, 'FlipBack'), this.glow(from, to, track.flip, 'FlipGlow')], 235);
    this.zone(-290, 150, [...new KartSprouts(grain, time, shade).parts, ...new KartMount(track, towns.brussels, grain, time, shade).parts], 330);
    this.waffles = buildWaffles(this.side, grain, time, shade);
    this.sweet = this.zone(108, 70, this.waffles.parts, 285);
    this.sweet.traverse((o) => {
      if (!(o instanceof Mesh) || o.name !== 'Toppings') return;
      const shape = o.geometry as BufferGeometry;
      shape.computeBoundingSphere();
      const { center, radius } = shape.boundingSphere!;
      this.icing.push({ mesh: o, x: center.x, z: center.z, r: radius });
    });
    for (const mesh of this.waffles.fences) {
      mesh.computeBoundingSphere();
      const { center, radius } = mesh.boundingSphere!;
      this.rim.push({ mesh, x: center.x, z: center.z, r: radius });
    }
    this.funfair = new KartFair(this.side, grain, time);
    this.park = this.zone(-125, 88, [...this.fair(), ...this.funfair.parts]);
    this.booth = new KartBooth(track, pranks.gallery, grain, time);
    this.dodgems = new KartDodgems(track, pranks.scooters, grain, time);
    this.fryer = new KartFryer(track, grain, time);
    const waiting: [number, number, number, number][] = [[14, -1, 12.9, 14], [30, 1, 12.9, 14], [50, -1, 12.9, 12], [84, 1, 12.9, 14], [110, -1, 12.9, 14]];
    const crowd = KartClay.crowd(track, grain, time, waiting.map(([far, side, lat, many]) => [track.between(track.clay[0], track.floor[0] + far), side, lat, many]));
    for (const o of crowd) o.position.y += 0.22;
    this.foor = [
      this.zone(FOOR.x, -8, this.booth.parts, 205), this.zone(-95, FOOR.z + 8, [...this.dodgems.parts, ...crowd], 185), this.zone(-82, 12, this.fryer.parts, 165), this.zone(-152, 4, buildGrounds(grain, time), 170),
    ];
    void this.booth.furnish(this.foor[0]!);
    void this.dodgems.furnish(this.foor[1]!);
    this.zone(TOWER.x, TOWER.z, buildScoop(this.side, grain, time));
    this.ring = this.zone(130, 25, this.looping());
    this.group.traverse((o) => {
      if (/^Shop/.test(o.name)) this.shops.push(o);
      if (/^(Flower\d|CloudHouse|Colonnade)/.test(o.name)) this.avenue.push(o);
      const far = o.name === 'TownSite' || o.name === 'TownCoats' ? 150 : o.name === 'Ducks' ? 110 : 0;
      if (!(o instanceof Mesh) || far === 0) return;
      const ball = o instanceof InstancedMesh ? (o.computeBoundingSphere(), o.boundingSphere!) : ((o.geometry as BufferGeometry).computeBoundingSphere(), (o.geometry as BufferGeometry).boundingSphere!);
      this.small.push({ mesh: o, x: ball.center.x, z: ball.center.z, r: ball.radius + far });
    });
    this.group.traverse((o) => {
      if (o === this.wheel) return;
      o.updateMatrix();
      o.matrixAutoUpdate = false;
    });
  }

  /** The low sun over Waffletown, for what shines there. */
  reflect(sky: Texture): void {
    this.waffles.reflect(sky);
  }

  /** The big wheel turns; what is far behind the hills or the haze is left out. */
  update(eye: Vector3, s: number, show: boolean): void {
    this.beyond.value = this.dream ? 1 : 0;
    for (const { group, x, z, reach } of this.zones) group.visible = this.dream ? group === this.ring : Math.hypot(eye.x - x, eye.z - z) < reach;
    if (this.port.visible) this.harbour.update(this.time.value, eye);
    if (this.dream) return;
    if (this.dark) for (const { group } of this.zones) group.visible = group === this.port || (group === this.pool && s > this.track.yard[1] - 50);
    // The comic book is shut on all sides: of the world outside nothing is to be seen.
    const { comic } = this.track;
    if (!show && s > comic[0] + 14 && s < comic[1] - 36) for (const { group } of this.zones) group.visible = group === this.comic.group.parent;
    // From the roof of the hall as far as the lake Waffletown is a speck behind the towns, and half of all the work.
    const { track } = this;
    // Between the walls of Bruges nobody can see that far; from the wooden road above the roofs they can.
    this.sweet.visible &&= show || (s > track.town[0] - 90 && !track.within([track.gate + 14, track.belfry[1] - 90], s) && !track.within([track.arcade[0] - 60, track.portal], s) && !track.within([track.merry, track.sugar - 1], s));
    // The icing and the fruit are half of all that is drawn, and nobody can see them from the far side of the towns.
    for (const { mesh, x, z, r } of this.icing) mesh.visible = show || Math.hypot(eye.x - x, eye.z - z) < r + 62;
    // Of the half waffles along the road those that are far off are left out.
    const along = track.within([track.court[0] - 130, track.waffles[1] + 60], s);
    for (const { mesh, x, z, r } of this.rim) mesh.visible = show || (along && Math.hypot(eye.x - x, eye.z - z) < r + 95);
    this.waffles.snow.update(eye);
    this.waffles.cutlery.update();
    this.waffles.bake();
    for (const kid of this.waffles.kids) kid.update(eye);
    this.waffles.caster.update();
    this.waffles.snow.points.visible = Math.hypot((eye.x - 108) / 1.4, eye.z - 70) < 80;
    if (Math.hypot(eye.x - 30, eye.z - 140) < 240) {
      this.folly.update(eye);
      this.brussels.update();
    }
    if (Math.hypot(eye.x + 190, eye.z - 165) < 130) this.arcade.update();
    if (eye.x < -20) this.life.update(eye);
    this.folly.group.visible = Math.hypot(eye.x - 30, eye.z - 140) < 240 && (show || !track.within([track.drum[0], track.portal - 45], s));
    const shopping = show || track.within([track.square[1] - 40, track.arcade[1] + 6], s);
    for (const o of this.shops) o.visible = shopping;
    // From the gardens in front of the painting the whole avenue lies behind the gallery.
    const garden = !show && (track.within([track.summit + 40, track.portal + 70], s) || track.within([track.merry, track.sugar], s));
    for (const o of this.avenue) o.visible = !garden;
    // The quay lies right behind the bumper cars, but it is another world.
    if (!show && track.within([track.shoot[0] - 60, track.tower[0] + 30], s)) this.port.visible = false;
    const [booth, dodgems, fryer] = this.foor as [Group, Group, Group];
    // From Brussels and the tower of ice cream it is a strip of lamps behind the others, and too much work for that.
    const foor = show || track.within([track.fair[0] + 40, track.tower[0] + 30], s);
    for (const group of this.foor) group.visible &&= foor;
    // Once past it nobody sees what lies on the shelves, and that is a third of a million triangles.
    const stock = show || track.within([track.fair[0], track.shoot[1] + 25], s);
    for (const o of booth.children) if (o.name === 'Plush' || o.name === 'Beer') o.visible = stock;
    if (booth.visible) this.booth.update(Math.min(0.05, Math.max(0, this.time.value - this.before)));
    this.before = this.time.value;
    if (dodgems.visible) this.dodgems.update();
    if (fryer.visible) this.fryer.update();
    if (!this.park.visible) return;
    this.funfair.update();
    for (const { mesh, x, z, r } of this.small) mesh.visible = show || Math.hypot(eye.x - x, eye.z - z) < r;
    const turn = this.time.value * 0.16;
    this.wheel.rotation.z = turn;
    for (let i = 0; i < this.cabins.count; i++) {
      const a = turn + (i / this.cabins.count) * Math.PI * 2;
      this.cabins.setMatrixAt(i, this.m.makeTranslation(Math.cos(a) * 12.4, Math.sin(a) * 12.4 - 1, 0));
    }
    this.cabins.instanceMatrix.needsUpdate = true;
  }

  private zone(x: number, z: number, parts: readonly Object3D[], reach = 260): Group {
    const group = new Group();
    group.add(...parts);
    this.group.add(group);
    this.zones.push({ group, x, z, reach });
    return group;
  }

  // ----------------------------------------------------------------------------------------------------------- pond

  private pond(grain: DataTexture): Mesh[] {
    const { track, time, noise } = this;
    const lake = new Mesh(new CircleGeometry(1, 72).rotateX(-Math.PI / 2).scale(POND.a, 1, POND.b).translate(POND.x, 0.015, POND.z), createWater(grain, time, 'pond'));
    lake.name = 'Pond';
    // Jets that leap over the planks from one side to the other.
    const [from, to] = track.lake;
    const jets: BufferGeometry[] = [];
    const spot = KartTrack.createSpot();
    for (const s of [from + 6, track.calm[0] + 2, track.calm[1] - 2, to - 4]) {
      for (const shift of [-0.8, 0, 0.8]) {
        track.sample(s + shift * 1.4, spot);
        const path: Vector3[] = [];
        for (let k = 0; k <= 10; k++) {
          const t = k / 10;
          const lat = (t * 2 - 1) * 7.6 * (shift === 0 ? 1 : -1);
          path.push(new Vector3(spot.x - spot.tz * lat, 0.1 + (22 + 4 * spot.y) * t * (1 - t) + 0.3 * shift, spot.z + spot.tx * lat));
        }
        jets.push(new TubeGeometry(new CatmullRomCurve3(path), 26, 0.1, 6));
      }
    }
    const jet = new Mesh(mergeGeometries(jets), new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uTime: time },
      vertexShader: 'varying vec2 vAt;\nvarying float vRim;\nvoid main() { vAt = uv; vec4 p = modelViewMatrix * vec4(position + normal * 0.09 * uv.x, 1.0); vRim = abs(dot(normalize(normalMatrix * normal), normalize(-p.xyz))); gl_Position = projectionMatrix * p; }',
      fragmentShader: /* glsl */ `
        uniform float uTime;
        varying vec2 vAt;
        varying float vRim;
        float hash(float n) { return fract(sin(n * 91.7) * 43758.5453); }
        void main() {
          float flow = vAt.x * 26.0 - uTime * 11.0;
          float broken = mix(1.0, 0.35 + 0.65 * hash(floor(flow) + floor(vAt.y * 5.0) * 7.0), 0.3 + 0.7 * vAt.x);
          gl_FragColor = vec4(mix(vec3(0.62, 0.8, 0.88), vec3(1.0), vRim * broken), (0.25 + 0.5 * vRim) * broken);
          #include <colorspace_fragment>
        }`,
    }));
    jet.renderOrder = 5;
    jet.name = 'Jets';
    // Lamps along the planks, reeds on the shore.
    const kit = new SignKit();
    for (const { m, side, s } of this.side.beside([from + 6, to - 4], 13, HALF_WIDTH + 0.55)) {
      if (Math.round(s) % 2 === (side > 0 ? 0 : 1) || (track.round(s, -1, 1) && !track.within(track.calm, s))) continue;
      m.elements[13] = track.sample(s, spot).y;
      kit.box(m, [0.1, 3.4, 0.1], [0, 1.7, 0], STEEL);
      kit.box(m, [0.34, 0.4, 0.34], [0, 3.5, 0], 0xfff0cf);
      kit.box(m, [0.42, 0.06, 0.42], [0, 3.73, 0], STEEL);
    }
    const blade = new ConeGeometry(0.035, 1.7, 3, 1, true).translate(0, 0.85, 0);
    const reeds = new InstancedMesh(blade, new MeshStandardMaterial({ color: 0x6b7038, roughness: 0.9 }), 700);
    const m = new Matrix4();
    let n = 0;
    for (let d = 0; n < 700 && d < 3000; d++) {
      const clump = Math.floor(d / 14);
      const a = noise.hash(clump * 5 + 1) * Math.PI * 2;
      const r = 0.9 + 0.07 * noise.hash(clump * 5 + 2);
      const x = POND.x + Math.cos(a) * POND.a * r + (noise.hash(d * 3) - 0.5) * 3;
      const z = POND.z + Math.sin(a) * POND.b * r + (noise.hash(d * 3 + 1) - 0.5) * 3;
      if (this.side.road(x, z, HALF_WIDTH + 1.2)) continue;
      const h = 0.7 + 0.7 * noise.hash(d * 3 + 2);
      reeds.setMatrixAt(n++, m.makeRotationZ((noise.hash(d * 7) - 0.5) * 0.3).scale(new Vector3(1, h, 1)).setPosition(x, 0, z));
    }
    reeds.count = n;
    reeds.name = 'Reeds';
    return [lake, reeds, jet, ...this.rolling(kit), this.side.site(kit, 'Pier')];
  }

  // ----------------------------------------------------------------------------------------------------------- fair

  /** The turning part stands in its own group; its cabins hang straight down. */
  private bigWheel(): InstancedMesh {
    const kit = new SignKit();
    const m = new Matrix4();
    const lights: Vector3[] = [];
    for (const side of [-0.9, 0.9]) {
      for (const r of [12.4, 9.6]) kit.shape(new TorusGeometry(r, 0.13, 5, 48).translate(0, 0, side), m, PALE);
      for (let k = 0; k < 16; k++) kit.box(new Matrix4().makeRotationZ((k / 16) * Math.PI * 2), [12.4, 0.12, 0.12], [6.2, 0, side], PALE);
      for (let k = 0; k < 64; k++) lights.push(new Vector3(Math.cos((k / 64) * Math.PI * 2) * 12.4, Math.sin((k / 64) * Math.PI * 2) * 12.4, side * 1.2));
      for (let k = 0; k < 16; k++) for (const r of [3, 5, 7]) lights.push(new Vector3(Math.cos((k / 16) * Math.PI * 2) * r, Math.sin((k / 16) * Math.PI * 2) * r, side * 1.15));
    }
    kit.shape(new CylinderGeometry(1, 1, 2.6, 16).rotateX(Math.PI / 2), m, 0xa8241c);
    this.wheel.add(this.side.site(kit, 'BigWheel'), this.side.bulbs(lights, 0.13, (i) => new Color().setHSL((i % 16) / 16, 0.85, 0.55).multiplyScalar(2)));
    const cabin = mergeGeometries([new BoxGeometry(1.7, 0.9, 1.5).translate(0, -0.5, 0), new BoxGeometry(1.8, 0.1, 1.6).translate(0, 0.9, 0), ...[-0.8, 0.8].flatMap((x) => [-0.7, 0.7].map((z) => new BoxGeometry(0.07, 1.1, 0.07).translate(x, 0.4, z)))]);
    const cabins = new InstancedMesh(cabin, new MeshStandardMaterial({ roughness: 0.45 }), 16);
    for (let i = 0; i < 16; i++) cabins.setColorAt(i, new Color([0xa8241c, 0xe8e2d2, 0x1d3f66, 0xc79a3b][i % 4]!));
    cabins.frustumCulled = false;
    cabins.name = 'Cabins';
    return cabins;
  }

  private fair(): (Mesh | Group)[] {
    // The big wheel faces the way in, beside the climb.
    const big = new Group();
    big.position.set(WHEEL.x, 14.4, WHEEL.z);
    big.rotation.y = WHEEL.turn;
    const legs = new SignKit();
    const m = new Matrix4();
    for (const side of [-1, 1]) for (const lean of [-0.38, 0.38]) legs.box(m, [0.5, 15.4, 0.4], [Math.sin(lean) * 7.2, -7.2, side * 1.9], 0x1d3f66, lean);
    legs.box(m, [13, 0.6, 5.4], [0, -14.2, 0], STEEL);
    legs.board(new Matrix4().makeTranslation(0, -12.6, 2.9), 8, 2, BRAND.brace);
    big.add(this.wheel, this.cabins, this.side.site(legs, 'WheelLegs'));
    return [big];
  }

  /** The outside of a road that turns over. */
  private back(from: number, to: number, name: string): Mesh {
    const w = HALF_WIDTH + 0.31;
    const under = new Mesh(sweep(this.track, [[-w, -0.34], [-w * 0.6, -0.5], [w * 0.6, -0.5], [w, -0.34]], from, to), new MeshStandardMaterial({ color: 0x23272d, roughness: 0.5, metalness: 0.4, side: 2 }));
    under.name = name;
    return under;
  }

  /** Lines of light along both edges that run ahead of the kart; in this world only on the stretch `day`. */
  private glow(from: number, to: number, day: readonly [number, number], name: string): Mesh {
    const w = HALF_WIDTH + 0.31;
    const strips = [-1, 1].map((side) => {
      const line: Section = [[side * (w + 0.02), 0.36], [side * (w + 0.16), 0.36], [side * (w + 0.16), 0.16]];
      return sweep(this.track, line, from, to);
    });
    const glow = new Mesh(mergeGeometries(strips), new ShaderMaterial({
      side: 2,
      uniforms: { uTime: this.time, uBeyond: this.beyond },
      vertexShader: 'attribute vec3 aWay;\nvarying float vS;\nvoid main() { vS = aWay.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: /* glsl */ `
        uniform float uTime, uBeyond;
        varying float vS;
        void main() {
          // The lines beside the rest of the road burn in the other world alone.
          if (uBeyond < 0.5 && (vS < ${day[0].toFixed(1)} || vS > ${day[1].toFixed(1)})) discard;
          float run = fract(vS / 9.0 - uTime * 2.6);
          vec3 hue = clamp(abs(fract(vS / 70.0 + vec3(0.0, 0.667, 0.333)) * 6.0 - 3.0) - 1.0, 0.0, 1.0);
          gl_FragColor = vec4(mix(hue, vec3(1.0), 0.25) * (0.45 + 2.2 * smoothstep(0.55, 1.0, run)), 1.0);
          #include <colorspace_fragment>
        }`,
    }));
    glow.name = name;
    return glow;
  }

  // ------------------------------------------------------------------------------------------------------------ roll

  /** The rolls over the lake go round inside hoops of red steel that stand in the water. */
  private rolling(kit: SignKit): Mesh[] {
    const { track } = this;
    const [from, to] = [Math.ceil(track.roll[0] / track.spacing) - 4, Math.floor(track.roll[1] / track.spacing) + 4];
    const lie = new Matrix4();
    const [red, wide, high] = [0xa8241c, 7.75, ROLL.up + ROLL.r];
    const hoops: number[] = [];
    const long = (ROLL.end - ROLL.z - ROLL.rest) / 2;
    for (const start of [ROLL.z, ROLL.end - long]) for (let k = 0; k < 8; k++) hoops.push(start + 1 + (k / 7) * (long - 2));
    for (const z of hoops) {
      const m = new Matrix4().makeTranslation(ROLL.x, 0, z);
      kit.shape(new TorusGeometry(wide, 0.17, 8, 48).translate(0, high, 0), m, red);
      // Legs that stand wide, with a foot in the water.
      for (const side of [-1, 1]) {
        kit.box(m, [0.32, high + 1.4, 0.32], [side * 8.3, (high + 1.4) / 2 - 0.5, 0], STEEL, side * 0.12);
        kit.box(m, [1.1, 0.5, 1.1], [side * 8.9, 0.05, 0], 0x8b8579);
      }
    }
    for (const side of [-1, 1]) kit.box(new Matrix4().makeTranslation(ROLL.x + side * 7.9, high, (ROLL.z + ROLL.end) / 2), [0.22, 0.22, ROLL.end - ROLL.z - 1.8], [0, 0, 0], STEEL);
    for (let i = from + 8; i < to - 6; i += 7) if (!track.within(track.calm, i * track.spacing)) kit.box(track.frame(i * track.spacing, 0, 0, lie), [HALF_WIDTH * 2 + 1.1, 0.36, 0.22], [0, -0.62, 0], red);
    return [this.back(from, to, 'RollBack'), this.glow(from, to, [track.roll[0] - 10, track.roll[1] + 10], 'RollGlow')];
  }

  // --------------------------------------------------------------------------------------------------------- looping

  /** The back of the looping, lines of light along its edges that run ahead of the kart, and the frame it hangs in. */
  private looping(): Mesh[] {
    const { track } = this;
    const [from, to] = [Math.ceil(track.loop[0] / track.spacing) - 6, Math.floor(track.loop[1] / track.spacing) + 6];
    const under = this.back(from, to, 'LoopBack');
    const glow = this.glow(Math.ceil(track.waffles[1] / track.spacing) + 1, Math.round(track.door / track.spacing), [track.loop[0] - 12, track.loop[1] + 10], 'LoopGlow');
    const kit = new SignKit();
    const lie = new Matrix4();
    // Ribs on the back, and from the sides of every third one a post to the ground.
    for (let i = from + 10, n = 0; i < to - 8; i += 7, n++) {
      track.frame(i * track.spacing, 0, 0, lie);
      kit.box(lie, [HALF_WIDTH * 2 + 1.12, 0.36, 0.22], [0, -0.62, 0], 0xa8241c);
    }
    const mid = (track.loop[0] + track.loop[1]) / 2;
    const crown = track.frame(mid, 0, 0, new Matrix4()).elements;
    const [cx, cy, cz] = [crown[12]!, crown[13]!, crown[14]!];
    // Two masts beside the ring with a beam over it.
    for (const [z, lean] of [[cz - 14.5, 1], [cz + 14.5, -1]] as const) {
      for (const x of [-7.5, 7.5]) {
        const m = new Matrix4().makeTranslation(cx, 0, z);
        kit.box(m, [0.6, cy + 2.6, 0.6], [x * 0.55, (cy + 2.6) / 2, 0], STEEL, (x > 0 ? 1 : -1) * 0.18);
      }
      for (const y of [5, 10.5, 16]) kit.box(new Matrix4().makeTranslation(cx, 0, z), [0.36, 0.36, 9.6 - y * 0.32], [0, y, 0], STEEL);
      kit.box(new Matrix4().makeTranslation(cx, cy + 1.4, z + lean * 0.4), [8.4, 0.4, 0.8], [0, 0, 0], STEEL);
    }
    for (const x of [-2.2, 2.2]) kit.box(new Matrix4().makeTranslation(cx + x, cy + 1.6, cz), [0.4, 0.7, 29.6], [0, 0, 0], STEEL);
    for (const [turn, side] of [[Math.PI / 2, 1], [-Math.PI / 2, -1]] as const) {
      const m = new Matrix4().makeRotationY(turn).setPosition(cx + side * 2.6, cy + 3.3, cz);
      kit.board(m, 11, 2.75, BRAND.brace);
      kit.box(m, [11.3, 3, 0.16], [0, 0, -0.1], 0x14161a);
    }
    // Posters where the run-up begins.
    const m = new Matrix4().makeRotationY(Math.PI / 2).setPosition(cx - 24, 3.6, 36.5);
    kit.board(m, 8.6, 4.84, POSTER.stanceRacing);
    kit.box(m, [8.9, 5.1, 0.1], [0, 0, -0.08], 0x14161a);
    return [under, glow, this.side.site(kit, 'LoopFrame')];
  }
}
