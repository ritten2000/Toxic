import {
  BoxGeometry, CylinderGeometry, Group, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, SRGBColorSpace, SphereGeometry, Vector3,
} from 'three';
import { AssetManager } from '../core/AssetManager.ts';
import { Picture } from '../core/Picture.ts';
import type { Glow } from '../vfx/Glow.ts';
import { weather } from '../shaders/Weather.ts';
import { PIT_LANE, SpaSpline } from './SpaSpline.ts';
import { SignKit } from './SignKit.ts';
import { BRAND, createSignMaterial } from './SponsorBoards.ts';

/** Place along the lap of the arch at the end of the pit lane, and of the tower behind its beginning. */
const EXIT = PIT_LANE.end - PIT_LANE.taper - 2;
const TOWER = PIT_LANE.start + PIT_LANE.taper - 6;
/** Sideways position of the post, and the size of the board that hangs over the lane from it. */
const POST = PIT_LANE.inner + PIT_LANE.width + 0.9;
const BOARD = { wide: 10.4, high: 2.5, foot: 4.5 } as const;
const CLOCK = 0.98;
const CASING = 0x101418;
const GOLD = 0xb98a35;
/** From further away the lamps are too small to light up the air. */
const GLOW_RANGE = 160;
/** Signs, clock and lamps are left out from further away; the arch and the tower stay. */
const DETAIL_RANGE = 420;
const RED = [1, 0.03, 0.02] as const;
const GREEN = [0.05, 1, 0.25] as const;

/** The end of the pit lane: an arch with a clock that tells the real time, two traffic lights and signs; and the tower of race control. */
export class PitExit {
  readonly group = new Group();
  private readonly details: readonly { readonly group: Group; readonly at: Vector3 }[];
  /** Where `put` adds its meshes. */
  private site: Group;
  private readonly lamps: Record<'red' | 'green', { readonly lens: MeshBasicMaterial; readonly at: Vector3 }>;
  /** The way the lamps shine: at the cars that come down the lane. */
  private readonly aim = new Vector3();
  private open = true;

  constructor(spline: SpaSpline) {
    this.group.name = 'PitExit';
    const frame = SpaSpline.createFrame();
    // +X to the left of travel, +Z along it.
    const place = (s: number, lat: number, yaw = 0): Matrix4 => {
      const f = spline.sample(s, frame);
      return new Matrix4().makeRotationY(f.heading + yaw).setPosition(f.x - f.tz * lat, spline.heightAt(f, lat), f.z + f.tx * lat);
    };
    const exit = this.site = new Group();
    const kit = new SignKit();
    const arch = place(EXIT, POST);
    this.arch(kit, arch);
    this.tower(kit, place(TOWER, PIT_LANE.inner + PIT_LANE.width + 13));
    const site = new Mesh(kit.build(), weather(createSignMaterial(), { dirt: 0.3 }));
    site.name = 'PitSite';
    site.castShadow = site.receiveShadow = true;
    this.group.add(site);

    const entry = new Group();
    this.details = [
      { group: entry, at: new Vector3().setFromMatrixPosition(place(PIT_LANE.start + PIT_LANE.taper, PIT_LANE.inner)) },
      { group: exit, at: new Vector3().setFromMatrixPosition(arch) },
    ];
    this.group.add(entry, exit);
    // White signs with black letters, on both sides of the lane.
    this.sign(place(EXIT - 0.6, POST + 1.9, Math.PI), ['PIT', 'EXIT'], 2.3, 1.7, 1.5);
    this.site = entry;
    this.sign(place(PIT_LANE.start + PIT_LANE.taper + 4, PIT_LANE.wall + 0.32, Math.PI), ['PIT', 'ENTRY'], 2.3, 1.7, 2.1);
    this.sign(place(PIT_LANE.start + PIT_LANE.taper + 8, POST - 0.4, Math.PI), ['80'], 1.3, 1.3, 2.4, true);

    this.site = exit;
    const lights = place(EXIT - 1.5, PIT_LANE.wall + 0.75, Math.PI);
    const box = new Mesh(new BoxGeometry(0.46, 1.3, 0.3).translate(0, 2.0, 0), new MeshStandardMaterial({ color: 0x0c0d0f, roughness: 0.5 }));
    const pole = new Mesh(new CylinderGeometry(0.05, 0.05, 2, 8).translate(0, 1, 0), new MeshStandardMaterial({ color: 0x8f969b, roughness: 0.4, metalness: 0.8 }));
    const lamp = (y: number): { lens: MeshBasicMaterial; at: Vector3 } => {
      const lens = new MeshBasicMaterial();
      const m = new Mesh(new SphereGeometry(0.15, 14, 8).scale(1, 1, 0.4).translate(0, y, 0.15), lens);
      this.put(m, lights);
      return { lens, at: new Vector3(0, y, 0.24).applyMatrix4(lights) };
    };
    this.put(box, lights);
    this.put(pole, lights);
    this.lamps = { red: lamp(2.36), green: lamp(1.64) };
    this.aim.setFromMatrixColumn(lights, 2);
    this.set(false);
  }

  private put(mesh: Mesh, matrix: Matrix4): void {
    mesh.matrixAutoUpdate = false;
    mesh.matrix.copy(matrix);
    this.site.add(mesh);
  }

  /** Post beside the garages and a board across the lane, the same on both sides. */
  private arch(kit: SignKit, base: Matrix4): void {
    const mid = BOARD.foot + BOARD.high / 2;
    kit.box(base, [1.1, BOARD.foot + BOARD.high, 0.9], [-0.2, (BOARD.foot + BOARD.high) / 2, 0], CASING);
    kit.box(base, [BOARD.wide, BOARD.high, 0.9], [BOARD.wide / 2 - 0.4, mid, 0], CASING);
    for (const y of [BOARD.foot + 0.05, BOARD.foot + BOARD.high - 0.05]) kit.box(base, [BOARD.wide + 0.04, 0.06, 0.94], [BOARD.wide / 2 - 0.4, y, 0], GOLD);
    const [canvas, g] = AssetManager.canvas(1024, 96);
    g.fillStyle = '#07080a';
    g.fillRect(0, 0, 1024, 96);
    g.fillStyle = '#f0b93a';
    g.font = '700 58px "DIN Alternate", "Avenir Next Condensed", "Roboto Condensed", Arial, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('SPA BRACE  ·  47GAMES GRAND PRIX', 512, 52, 980);
    const ticker = new MeshBasicMaterial({ map: new Picture(canvas, SRGBColorSpace, 4) });
    const face = new MeshStandardMaterial({ map: PitExit.dial(), roughness: 0.3 });
    const metal = new MeshStandardMaterial({ color: GOLD, roughness: 0.28, metalness: 0.9 });
    const ink = new MeshStandardMaterial({ color: 0x0b0c0e, roughness: 0.4 });
    for (const turn of [0, Math.PI]) {
      const side = new Matrix4().makeTranslation(BOARD.wide / 2 - 0.1, 0, 0).premultiply(base).multiply(new Matrix4().makeRotationY(turn));
      const at = (x: number, y: number, z = 0.46): Matrix4 => side.clone().multiply(new Matrix4().makeTranslation(x, y, z));
      for (const x of [-2.95, 2.95]) kit.board(at(x, mid + 0.28), 3.5, 0.875, BRAND.hendrix);
      this.put(new Mesh(new PlaneGeometry(6.6, 0.42), ticker), at(0, BOARD.foot + 0.36));
      const clock = at(0, mid + 0.3);
      this.put(new Mesh(new CylinderGeometry(CLOCK, CLOCK, 0.12, 48).rotateX(Math.PI / 2), metal), clock);
      this.put(new Mesh(new PlaneGeometry(CLOCK * 1.8, CLOCK * 1.8).translate(0, 0, 0.065), face), clock);
      for (const [long, wide, round] of [[0.42, 0.055, 720], [0.66, 0.035, 60]] as const) {
        const hand = new Mesh(new BoxGeometry(wide, long, 0.015).translate(0, long / 2 - 0.08, round > 60 ? 0.085 : 0.105), ink);
        this.put(hand, clock);
        const spin = new Matrix4();
        hand.onBeforeRender = () => {
          const now = new Date();
          const minutes = now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60;
          hand.matrixWorld.copy(clock).multiply(spin.makeRotationZ((-minutes / round) * Math.PI * 2));
        };
      }
    }
  }

  /** White dial with bars for the hours. */
  private static dial(): Picture {
    const [canvas, g] = AssetManager.canvas(256, 256);
    g.fillStyle = '#b98a35';
    g.fillRect(0, 0, 256, 256);
    g.translate(128, 128);
    g.fillStyle = '#f6f4ec';
    g.beginPath();
    g.arc(0, 0, 122, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#15171a';
    for (let i = 0; i < 60; i++) {
      const [w, h] = i % 15 === 0 ? [11, 26] : i % 5 === 0 ? [7, 20] : [2, 8];
      g.fillRect(-w / 2, -116, w, h);
      g.rotate(Math.PI / 30);
    }
    g.font = '800 17px Arial, sans-serif';
    g.textAlign = 'center';
    g.fillText('47GAMES', 0, -48);
    return new Picture(canvas, SRGBColorSpace, 4);
  }

  /** Board on two legs, facing +Z of `base`; `round` makes it a speed limit. */
  private sign(base: Matrix4, lines: readonly string[], wide: number, high: number, foot: number, round = false): void {
    const [canvas, g] = AssetManager.canvas(256, Math.round((256 * high) / wide));
    const h = canvas.height;
    g.fillStyle = '#f7f6f1';
    g.fillRect(0, 0, 256, h);
    if (round) {
      g.lineWidth = 26;
      g.strokeStyle = '#c8201c';
      g.beginPath();
      g.arc(128, h / 2, 108, 0, Math.PI * 2);
      g.stroke();
    }
    g.fillStyle = '#0e1013';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `900 ${round ? 112 : (h / lines.length) * 0.94}px "Helvetica Neue", Arial, sans-serif`;
    lines.forEach((text, i) => g.fillText(text, 128, ((i + 0.55) * h) / lines.length, round ? 150 : 240));
    this.put(new Mesh(new PlaneGeometry(wide, high).translate(0, foot + high / 2, 0.05), new MeshStandardMaterial({ map: new Picture(canvas, SRGBColorSpace, 4), roughness: 0.55 })), base);
    const steel = new MeshStandardMaterial({ color: 0x8f969b, roughness: 0.45, metalness: 0.7 });
    this.put(new Mesh(new BoxGeometry(wide + 0.06, high + 0.06, 0.06).translate(0, foot + high / 2, 0), steel), base);
    for (const x of round ? [0] : [-wide * 0.35, wide * 0.35]) this.put(new Mesh(new CylinderGeometry(0.045, 0.045, foot + 0.2, 8).translate(x, foot / 2, 0), steel), base);
  }

  /** Race control: a shaft with red steel around it, a glazed cabin that leans out on all sides, and masts. */
  private tower(kit: SignKit, base: Matrix4): void {
    const [grey, red, white] = [0xb4b1a8, 0x9c2424, 0xe4e4e0];
    kit.box(base, [6, 20, 6], [0, 6.5, 0], grey);
    for (const y of [4.6, 8.4, 12.2]) {
      kit.box(base, [7.6, 0.25, 7.6], [0, y, 0], white);
      for (const [w, d, x, z] of [[7.6, 0.07, 0, 3.76], [7.6, 0.07, 0, -3.76], [0.07, 7.6, 3.76, 0], [0.07, 7.6, -3.76, 0]] as const) for (const up of [0.6, 1.1]) kit.box(base, [w, 0.07, d], [x, y + up, z], red);
    }
    for (const x of [-3.7, 3.7]) for (const z of [-3.7, 3.7]) kit.box(base, [0.24, 18.6, 0.24], [x, 7.2, z], red);
    kit.box(base, [8.6, 0.5, 8.6], [0, 16.7, 0], white);
    kit.shape(new CylinderGeometry(6.4, 5.7, 2.9, 8).rotateY(Math.PI / 8).scale(0.92, 1, 0.92), base.clone().multiply(new Matrix4().makeTranslation(0, 18.4, 0)), 0x161c22);
    kit.shape(new CylinderGeometry(6.9, 6.9, 0.35, 8).rotateY(Math.PI / 8).scale(0.92, 1, 0.92), base.clone().multiply(new Matrix4().makeTranslation(0, 20.0, 0)), white);
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4;
      kit.box(base.clone().multiply(new Matrix4().makeRotationY(a + Math.PI / 8)), [0.14, 3, 0.14], [0, 18.4, 5.6], white);
      // Leaning panes, a little in front of the dark drum.
      const pane = base.clone().multiply(new Matrix4().makeRotationY(a)).multiply(new Matrix4().makeTranslation(0, 18.4, 5.18)).multiply(new Matrix4().makeRotationX(0.2));
      kit.glass(pane, 4.1, 2.5, 1.37);
    }
    for (const [x, z, high] of [[1.5, 1, 6], [-1.2, -1.4, 4.4], [0.4, -2.2, 3.2]] as const) kit.box(base, [0.09, high, 0.09], [x, 20 + high / 2, z], 0xc9ccce);
    kit.board(base.clone().multiply(new Matrix4().makeTranslation(3.03, 14.7, 0)).multiply(new Matrix4().makeRotationY(Math.PI / 2)), 5.6, 1.4, BRAND.brace);
  }

  /** Green lets cars out of the pits. */
  set(open: boolean): void {
    if (open === this.open) return;
    this.open = open;
    this.lamps.red.lens.color.setRGB(open ? 0.05 : 3, 0.005, 0.005);
    this.lamps.green.lens.color.setRGB(0.005, open ? 2.4 : 0.04, open ? 0.7 : 0.01);
  }

  update(glow: Glow, eye: Vector3): void {
    for (const { group, at } of this.details) group.visible = eye.distanceToSquared(at) < DETAIL_RANGE * DETAIL_RANGE;
    const { at } = this.open ? this.lamps.green : this.lamps.red;
    if (eye.distanceTo(at) < GLOW_RANGE) glow.add(at, at, this.aim, this.open ? GREEN : RED, 0.55, 0, 1);
  }
}
