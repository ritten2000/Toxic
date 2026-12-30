import {
  BufferAttribute, BoxGeometry, Color, CylinderGeometry, DynamicDrawUsage, Group, InstancedMesh, LatheGeometry, MathUtils, Matrix4, Mesh,
  MeshStandardMaterial, PlaneGeometry, Quaternion, SRGBColorSpace, TorusGeometry, Vector2, Vector3, type BufferGeometry,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Picture } from '../core/Picture.ts';
import { WHEEL_LAYOUT } from '../cars/CarBuilder.ts';
import { LIVERIES, LIVERY_IDS, type LiveryId } from '../cars/Liveries.ts';
import { ANKLE, People, Stance } from './People.ts';
import { BRAND } from './SponsorBoards.ts';
import { BOX_LAT, PIT_LANE, SpaSpline, pitBox } from './SpaSpline.ts';

/** Crews drawn at once: the player's and the two nearest rivals'. */
const CREWS = 3;
/** Three people at every wheel, two on the jacks, one with the signal. */
const PEOPLE = 15;
const JACK = 0.1;
/** Moments of a stop, as parts of its length. */
const OFF = 0.26;
const FITTED = 0.62;

const PARTS = ['tyre', 'band', 'gun', 'jack', 'pole', 'disc'] as const;
type PartName = (typeof PARTS)[number];
const PER_CREW: Record<PartName, number> = {
  tyre: 8, band: 8, gun: 4, jack: 2, pole: 3, disc: 1,
};

const DARK = 0x17191c;
const SKINS = [new Color(1, 1, 1), new Color(0.8, 0.67, 0.58), new Color(0.46, 0.33, 0.27)] as const;
const WHITE = new Color(1, 1, 1);
const STOP = new Color(0xe02a1c);
const GO = new Color(0x18b04a);

/** How a body follows where it has to be, rad/s: loose enough to lean into a move, and tight enough to keep its hands on the wheel. */
const FOLLOW = 26;
/** A foot is put down again when it stands this far from where it belongs, metres, and is that many seconds in the air. */
const STRIDE = { slack: 0.13, air: 0.17, high: 0.075 } as const;
/** The four corners are never equally quick: how much later each starts, as a part of the stop. */
const LATE = [0.006, 0.028, 0.018, 0] as const;
const WATCH = 1.05;

interface Foot {
  readonly at: Vector3;
  readonly from: Vector3;
  readonly to: Vector3;
  /** Way through the step, 1 when it stands. */
  swing: number;
}

/** What someone was doing a moment ago. */
interface Someone {
  fresh: boolean;
  readonly at: Vector3;
  readonly pace: Vector3;
  heading: number;
  hip: number;
  lean: number;
  look: number;
  readonly feet: readonly [Foot, Foot];
}

interface Squad {
  readonly people: readonly Someone[];
  seen: number;
  /** Seconds since the car was let go. */
  after: number;
}

const foot = (): Foot => ({ at: new Vector3(), from: new Vector3(), to: new Vector3(), swing: 1 });
const squad = (): Squad => ({
  people: Array.from({ length: PEOPLE }, () => ({ fresh: true, at: new Vector3(), pace: new Vector3(), heading: 0, hip: 0.9, lean: 0, look: 0, feet: [foot(), foot()] as const })),
  seen: -1, after: 0,
});
const turned = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));

/** 0 before `a`, 1 after `b`, smooth in between. */
const step = (p: number, a: number, b: number): number => MathUtils.smoothstep(p, a, b);

function tinted(source: BufferGeometry, colour: number): BufferGeometry {
  const g = source.index ? source.toNonIndexed() : source;
  g.deleteAttribute('uv');
  const n = g.attributes.position!.count;
  const c = new Color(colour);
  const data = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) data.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new BufferAttribute(data, 3));
  return g;
}

/** Everything a crew consists of, each around its own origin; white takes the colour of the team. */
function shapes(): Record<PartName, BufferGeometry> {
  const turn = Math.PI / 2;
  const tyre = ([[0.23, -0.15], [0.3, -0.165], [0.345, -0.14], [0.36, -0.1], [0.36, 0.1], [0.345, 0.14], [0.3, 0.165], [0.23, 0.15]] as const).map(([r, y]) => new Vector2(r, y));
  const spokes = Array.from({ length: 5 }, (_, i) => tinted(new BoxGeometry(0.02, 0.44, 0.04).rotateX((i / 5) * Math.PI).translate(0.1, 0, 0), 0x3a3d42));
  const merge = (list: BufferGeometry[]): BufferGeometry => mergeGeometries(list);
  return {
    tyre: merge([
      tinted(new LatheGeometry(tyre, 28).rotateZ(-turn), 0x141518),
      tinted(new CylinderGeometry(0.235, 0.235, 0.26, 24, 1, true).rotateZ(turn), 0x232529),
      tinted(new CylinderGeometry(0.236, 0.236, 0.01, 24).rotateZ(turn).translate(0.03, 0, 0), 0x1b1c1f),
      ...spokes,
      tinted(new CylinderGeometry(0.035, 0.035, 0.05, 10).rotateZ(turn).translate(0.12, 0, 0), 0xc9ccd0),
    ]),
    band: tinted(new TorusGeometry(0.3, 0.012, 5, 32).scale(1, 1, 0.6).rotateY(turn).translate(0.17, 0, 0), 0xffffff),
    gun: merge([
      tinted(new CylinderGeometry(0.036, 0.042, 0.1, 10).rotateZ(turn).translate(0.05, 0, 0), 0xb9bdc2),
      tinted(new CylinderGeometry(0.058, 0.05, 0.2, 12).rotateZ(turn).translate(0.2, 0, 0), 0x2b2e33),
      tinted(new BoxGeometry(0.045, 0.17, 0.05).translate(0.24, -0.11, 0), DARK),
    ]),
    jack: merge([
      tinted(new BoxGeometry(0.34, 0.05, 0.34).translate(0, 0.03, 0), 0xffffff),
      tinted(new BoxGeometry(0.06, 0.06, 0.5).translate(0, 0.02, 0.3), 0xffffff),
      ...[-0.17, 0.17].map((x) => tinted(new CylinderGeometry(0.06, 0.06, 0.04, 12).rotateZ(turn).translate(x, -0.02, 0.32), DARK)),
    ]),
    pole: tinted(new CylinderGeometry(0.017, 0.017, 1, 8).translate(0, 0.5, 0), 0xc2c6ca),
    disc: merge([
      tinted(new CylinderGeometry(0.21, 0.21, 0.025, 28).rotateX(turn), 0xffffff),
      tinted(new TorusGeometry(0.21, 0.016, 6, 28), 0xf2f2ee),
    ]),
  };
}

/**
 * The people who change the wheels. Their limbs are placed from the hands and feet inwards, so a hand stays on the wheel,
 * the gun or the jack it holds. Everything follows from the progress of the stop: 0 waiting, 1 done.
 */
export class PitTeam {
  readonly group = new Group();
  private readonly spline: SpaSpline;
  private readonly frame = SpaSpline.createFrame();
  private readonly mesh = {} as Record<PartName, InstancedMesh>;
  private readonly count = {} as Record<PartName, number>;
  private readonly sign: Mesh<PlaneGeometry, MeshStandardMaterial>;
  private readonly base = new Matrix4();
  /** The first crew of a frame is the one to look at; the others make do with fewer triangles. */
  private readonly near = new People('near', PEOPLE);
  private readonly others = new People('far', PEOPLE * (CREWS - 1));
  private readonly stance = new Stance();
  private readonly skin = new Color();
  private readonly dress = { suit: new Color(), sleeves: new Color(), helmet: new Color(), skin: this.skin, brand: BRAND.brace };
  private readonly squads = new Map<LiveryId, Squad>();
  private squad = squad();
  private dt = 0;
  private time = 0;
  private frames = 0;
  private stage = 0;
  private readonly aim = new Vector3();
  private crews = 0;
  private someone = 0;
  private readonly ring = new Color();
  /** Turns the gun round for the right-hand side of the car, handle down. */
  private readonly mirror = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), Math.PI);
  private readonly local = new Matrix4();
  private readonly turnTo = new Quaternion();
  private readonly size = new Vector3(1, 1, 1);
  private readonly up = new Vector3(0, 1, 0);
  private readonly reach = new Vector3();
  private readonly far = new Vector3();
  private readonly from = new Vector3();
  private readonly dir = new Vector3();
  private readonly handL = new Vector3();
  private readonly handR = new Vector3();
  private readonly spot = new Vector3();
  private readonly x = new Vector3();
  private readonly y = new Vector3();
  private readonly z = new Vector3();

  constructor(spline: SpaSpline) {
    this.spline = spline;
    const cloth = new MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0 });
    const hard = new MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.1 });
    const all = shapes();
    for (const name of PARTS) {
      const mesh = new InstancedMesh(all[name], name === 'gun' || name === 'jack' || name === 'disc' ? hard : cloth, PER_CREW[name] * CREWS);
      mesh.name = `Crew_${name}`;
      mesh.instanceMatrix.setUsage(DynamicDrawUsage);
      mesh.setColorAt(0, WHITE);
      mesh.instanceColor!.setUsage(DynamicDrawUsage);
      mesh.castShadow = name !== 'band' && name !== 'gun';
      mesh.frustumCulled = false;
      mesh.count = 0;
      mesh.visible = false;
      this.mesh[name] = mesh;
      this.group.add(mesh);
    }
    this.group.add(this.near.mesh, this.others.mesh);
    this.sign = new Mesh(new PlaneGeometry(7, 0.82), new MeshStandardMaterial({ roughness: 0.6 }));
    this.sign.matrixAutoUpdate = false;
    this.sign.visible = false;
    this.group.add(this.sign);
  }

  /** How far the car stands off the ground on the jacks, metres. */
  static lift(p: number): number {
    return JACK * step(p, 0.08, 0.17) * (1 - step(p, 0.84, 0.92));
  }

  /** Whether the wheels are off the car. */
  static bare(p: number): boolean {
    return p >= OFF && p < FITTED;
  }

  /** Whether the new tyres are the ones on the car. */
  static fitted(p: number): boolean {
    return p >= FITTED;
  }

  /** Matrix of a car that stands in the box of this team. */
  boxPose(team: number, out: Matrix4): Matrix4 {
    const f = this.spline.sample(pitBox(team), this.frame);
    const lat = BOX_LAT;
    this.y.set(-(f.slope * f.tx - f.bank * f.tz), 1, -(f.slope * f.tz + f.bank * f.tx)).normalize();
    this.z.set(f.tx, 0, f.tz);
    this.x.crossVectors(this.y, this.z).normalize();
    this.z.crossVectors(this.x, this.y);
    return out.makeBasis(this.x, this.y, this.z).setPosition(f.x - f.tz * lat, this.spline.heightAt(f, lat), f.z + f.tx * lat);
  }

  /** Puts the driver's name and number over the garage of the team. */
  setOwner(livery: LiveryId, number: number, name: string): void {
    const look = LIVERIES[livery];
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 120;
    const c = canvas.getContext('2d')!;
    c.fillStyle = look.coats.body.color;
    c.fillRect(0, 0, 1024, 120);
    c.fillStyle = look.coats.secondary.color;
    c.fillRect(0, 108, 1024, 12);
    const { r, g, b } = new Color(look.coats.body.color);
    c.fillStyle = 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.3 ? '#101214' : '#f6f6f4';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = 'italic 800 84px "Avenir Next", Montserrat, Roboto, system-ui, sans-serif';
    c.fillText(`${number || look.number}  ${(name || look.name).toUpperCase()}`, 512, 58, 960);
    const { material } = this.sign;
    material.map?.dispose();
    material.map = new Picture(canvas, SRGBColorSpace, 4);
    material.needsUpdate = true;
    // Just in front of the fascia, facing the track.
    const f = this.spline.sample(pitBox(LIVERY_IDS.indexOf(livery)), this.frame);
    const lat = PIT_LANE.inner + PIT_LANE.width + 6.4 - 4.95;
    this.z.set(f.tz, 0, -f.tx);
    this.x.crossVectors(this.up, this.z);
    this.sign.matrix.makeBasis(this.x, this.up, this.z).setPosition(f.x - f.tz * lat, this.spline.heightAt(f, PIT_LANE.inner + PIT_LANE.width + 6.4) + 4.36, f.z + f.tx * lat);
    this.sign.visible = true;
  }

  begin(dt: number): void {
    this.dt = Math.min(dt, 0.1);
    this.time = (this.time + this.dt) % 1000;
    this.frames++;
    for (const name of PARTS) this.count[name] = 0;
    this.crews = 0;
    this.near.begin();
    this.others.begin();
  }

  end(): void {
    this.near.end();
    this.others.end();
    for (const name of PARTS) {
      const mesh = this.mesh[name];
      const n = this.count[name];
      mesh.count = n;
      mesh.visible = n > 0;
      if (n === 0) continue;
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor!.needsUpdate = true;
    }
  }

  get full(): boolean {
    return this.crews >= CREWS;
  }

  /** One crew around a car at `base`. `worn` and `fresh` are the colours of the bands on the old and the new tyres. */
  add(base: Matrix4, livery: LiveryId, p: number, worn: number, fresh: number): void {
    if (this.full) return;
    this.base.copy(base);
    const look = LIVERIES[livery];
    const { dress } = this;
    // A touch of grey, so that folds show in black overalls.
    dress.suit.set(look.coats.body.color).lerp(WHITE, 0.04);
    dress.sleeves.set(look.coats.accent.color);
    dress.helmet.set(look.helmet);
    this.someone = 0;
    let crew = this.squads.get(livery);
    if (!crew) this.squads.set(livery, (crew = squad()));
    if (crew.seen !== this.frames - 1) for (const one of crew.people) one.fresh = true;
    crew.seen = this.frames;
    crew.after = p >= 1 ? crew.after + this.dt : 0;
    this.squad = crew;
    this.stage = p;
    WHEEL_LAYOUT.forEach((w, i) => this.corner(w, p, worn, fresh, LATE[(i + LIVERY_IDS.indexOf(livery)) % LATE.length]!));
    // The jacks are still being pulled away when the car already goes.
    this.jacks(p + crew.after / 3);
    this.signal(p);
    this.crews++;
  }

  private corner(w: (typeof WHEEL_LAYOUT)[number], p: number, worn: number, fresh: number, late: number): void {
    const early = 0.028 - late;
    const side = Math.sign(w.x);
    const hub = Math.abs(w.x);
    const lift = PitTeam.lift(p);
    const { handL, handR, spot } = this;
    // The gun: on the nut twice, and up in the air when the wheel is on.
    const on = step(p, 0.05 + late, 0.13 + late) * (1 - step(p, 0.24 + late, 0.31 + late)) + step(p, 0.58 - early, 0.65 - early) * (1 - step(p, 0.77 - early, 0.84 - early));
    const raised = step(p, 0.8 - early, 0.92 - early);
    const shake = on > 0.95 ? 0.004 * Math.sin(p * 700 + w.z * 9) : 0;
    const tip = side * (hub + 0.18 + 0.44 * (1 - on) + 0.1 * raised);
    const high = 0.36 + lift * on + 0.1 * (1 - on) + 0.62 * raised + shake;
    if (side < 0) this.turnTo.copy(this.mirror);
    else this.turnTo.identity();
    this.put('gun', this.local.compose(spot.set(tip, high, w.z), this.turnTo, this.size), WHITE);
    const grip = this.far.set(tip + side * 0.24, high - 0.1, w.z);
    const top = this.from.set(tip + side * 0.13, high + 0.05, w.z);
    (side > 0 ? handR : handL).copy(grip);
    (side > 0 ? handL : handR).copy(top);
    this.person(side * (hub + 1.12), w.z, side > 0 ? -Math.PI / 2 : Math.PI / 2, 0.54, 0.5 - 0.3 * raised, true);

    // Old wheel: straight out, then to the one side; the new one comes in from the other.
    const out = step(p, OFF + late, 0.36 + late);
    const away = step(p, 0.33 + late, 0.53 + late);
    const near = 1 - step(p, 0.36 - early, 0.56 - early);
    const gap = 1 - step(p, 0.52 - early, FITTED - early);
    // Carried a little off the ground, and set down.
    const y0 = 0.36 + lift * (1 - away) + 0.22 * away * (1 - away);
    const y1 = 0.36 + lift * (1 - near) + 0.22 * near * (1 - near);
    const x0 = hub + 0.42 * out + 0.16 * away;
    const z0 = w.z - 1.0 * away;
    const x1 = hub + 0.42 * gap + 0.16 * near;
    const z1 = w.z + 1.0 * near;
    if (p >= OFF) this.wheel(side, x0, y0, z0, worn);
    if (p < FITTED) this.wheel(side, x1, y1, z1, fresh);
    this.handler(side, x0, y0, z0, -1, step(p, 0.03 + late, 0.15 + late), 0.5 * (1 - step(p, 0.0, 0.16 + late)), 4 * away * (1 - away));
    this.handler(side, x1, y1, z1, 1, 1 - step(p, 0.65 - early, 0.74 - early), 0.75 * step(p, 0.68 - early, 0.9 - early), 4 * near * (1 - near));
  }

  private wheel(side: number, x: number, y: number, z: number, band: number): void {
    this.turnTo.setFromAxisAngle(this.up, side < 0 ? Math.PI : 0);
    this.local.compose(this.spot.set(side * x, y, z), this.turnTo, this.size);
    this.put('tyre', this.local, WHITE);
    this.put('band', this.local, this.ring.set(band));
  }

  /**
   * Someone who carries a wheel: beside it, with both hands on the tread. `hold` 0..1 is the grip, `back` metres out of the way and
   * `walking` 1 halfway from one place to the other.
   */
  private handler(side: number, x: number, y: number, z: number, along: number, hold: number, back: number, walking: number): void {
    const px = side * (x + 0.46 + back);
    const pz = z + along * 0.52;
    const heading = Math.atan2(side * x - px, z - pz);
    const { handL, handR } = this;
    // On the near side of the tread and on top of it.
    const near = this.far.set(side * x, y - 0.02, z + along * 0.37);
    const top = this.from.set(side * (x + 0.06), y + 0.33, z + along * 0.17);
    const nearIsLeft = side * along < 0;
    handL.copy(nearIsLeft ? near : top);
    handR.copy(nearIsLeft ? top : near);
    // Nearly upright on the way, down on the haunches to put a wheel on or off.
    this.person(px, pz, heading, MathUtils.lerp(0.92, 0.67 + 0.13 * walking, hold), MathUtils.lerp(0.06, 0.62 - 0.06 * walking, hold), false, hold);
  }

  private jacks(p: number): void {
    const up = step(p, 0.08, 0.17) * (1 - step(p, 0.84, 0.92));
    // The one in front waits where the car has to stop, and gets out of its way. The other one comes from behind it.
    this.jack(-1.7 * step(p, 0.89, 1.12), 3.95, Math.PI, up);
    this.jack(-1.25 * Math.max(1 - step(p, 0, 0.15), step(p, 0.9, 1.25)), -3.55, 0, up);
  }

  private jack(x: number, z: number, heading: number, up: number): void {
    const ahead = Math.cos(heading);
    this.turnTo.setFromAxisAngle(this.up, heading + Math.PI);
    this.put('jack', this.local.compose(this.spot.set(x, 0.07 + JACK * up, z + ahead * 1.12), this.turnTo, this.size), this.dress.suit);
    const y = 1.02 - 0.42 * up;
    const grip = z + ahead * (0.42 - 0.04 * up);
    this.from.set(x, 0.1 + JACK * up, z + ahead * 0.72);
    this.far.set(x, y, grip);
    this.bar(this.from, this.far);
    const left = ahead;
    this.handL.set(x + left * 0.1, y, grip);
    this.handR.set(x - left * 0.1, y, grip);
    this.person(x, z, heading, 0.9 - 0.1 * up, 0.16 + 0.26 * up, false);
  }

  /** The sign in front of the driver: red while the crew works, then green and out of the way. */
  private signal(p: number): void {
    const go = step(p, 0.93, 1);
    const x = -1.75;
    const z = 4.75;
    const disc = this.spot.set(-0.62 - 0.65 * go, 1.22 + 0.75 * go, 4.35);
    this.turnTo.identity();
    this.put('disc', this.local.compose(disc, this.turnTo, this.size), p >= 0.96 ? GO : STOP);
    this.from.set(x + 0.32, 1.12 + 0.12 * go, z - 0.22);
    this.far.copy(this.spot);
    this.handL.copy(this.from).lerp(this.far, -0.02);
    this.handR.copy(this.from).lerp(this.far, 0.22);
    this.from.lerp(this.far, -0.2);
    this.bar(this.from, this.far);
    this.person(x, z, 2.35, 0.93, 0.03, false);
  }

  /** A pole between two points. */
  private bar(a: Vector3, b: Vector3): void {
    const d = this.dir.subVectors(b, a);
    const length = d.length();
    this.turnTo.setFromUnitVectors(this.up, d.divideScalar(length));
    this.put('pole', this.local.compose(a, this.turnTo, this.reach.set(1, length, 1)), WHITE);
  }

  /** A person who has to be at (x, z), with the hands at `handL` and `handR`. With `hold` below 1 the arms hang down. */
  private person(x: number, z: number, heading: number, hip: number, lean: number, kneel: boolean, hold = 1): void {
    const { stance: s, spot, skin, dress, dt, stage } = this;
    const who = this.someone++;
    const one = this.squad.people[who]!;
    // Eyes on the car that comes in, on the work, and on the car that leaves.
    const far = stage <= 0 ? -25 : 25;
    const watch = stage <= 0 || stage >= 0.97 ? MathUtils.clamp(turned(Math.atan2(-x, far - z) - heading), -WATCH, WATCH) : 0.12 * Math.sin(this.time * 1.9 + who * 2.4);
    if (one.fresh) {
      one.at.set(x, 0, z);
      one.pace.set(0, 0, 0);
      Object.assign(one, { heading, hip, lean, look: watch });
    } else if (dt > 0) {
      // A critically damped spring, solved exactly so that a slow frame cannot upset it.
      const decay = Math.exp(-FOLLOW * dt);
      for (const [axis, goal] of [['x', x], ['z', z]] as const) {
        const off = one.at[axis] - goal;
        const push = (one.pace[axis] + FOLLOW * off) * dt;
        one.at[axis] = goal + (off + push) * decay;
        one.pace[axis] = (one.pace[axis] - FOLLOW * push) * decay;
      }
      const ease = 1 - Math.exp(-14 * dt);
      one.heading += turned(heading - one.heading) * ease;
      one.hip += (hip - one.hip) * ease;
      one.lean += (lean - one.lean) * ease;
      one.look += (watch - one.look) * (1 - Math.exp(-7 * dt));
    }
    const [ax, az] = [Math.sin(one.heading), Math.cos(one.heading)];
    const speed = Math.hypot(one.pace.x, one.pace.z);
    // Nobody stands still like a statue: they breathe, shift their weight and lean into where they go.
    const calm = Math.max(0, 1 - speed) * (kneel ? 0.5 : 1);
    const sway = calm * 0.014 * Math.sin(this.time * 0.9 + who * 1.7);
    s.at.set(one.at.x + sway * az, 0, one.at.z - sway * ax);
    s.heading = one.heading;
    s.hip = one.hip + 0.03 + calm * 0.004 * Math.sin(this.time * 2.1 + who);
    s.lean = one.lean + calm * 0.012 * Math.sin(this.time * 2.1 + who * 2.9) + 0.05 * MathUtils.clamp(one.pace.x * ax + one.pace.z * az, -2, 3);
    s.look = one.look;
    s.kneel = kneel;
    [this.handL, this.handR].forEach((hand, k) => {
      const side = k === 0 ? 1 : -1;
      // Arms that hold nothing hang down, slightly bent.
      spot.set(one.at.x + ax * 0.16 + side * az * 0.3, one.hip - 0.06, one.at.z + az * 0.16 - side * ax * 0.3);
      s.hands[k]!.copy(hand).lerp(spot, 1 - hold);
      const back = kneel && side < 0;
      const out = side * (kneel ? 0.12 : 0.15);
      const forward = kneel ? (back ? -0.44 : 0.27) : side * 0.08;
      const home = this.aim.set(one.at.x + az * out + ax * forward, 0, one.at.z - ax * out + az * forward);
      this.tread(one, k, home, speed);
      const { at, swing } = one.feet[k]!;
      const air = Math.sin(Math.PI * swing);
      s.ankles[k]!.set(at.x, ANKLE + STRIDE.high * air + (back ? 0.05 : 0), at.z);
      s.heels[k] = back ? 1.05 : 0.5 * air * (1 - swing);
    });
    one.fresh = false;
    skin.copy(SKINS[who % SKINS.length]!);
    (this.crews === 0 ? this.near : this.others).add(this.base, s, dress);
  }

  /** A foot stays where it was put down until the body has moved on, and only one of the two is in the air. */
  private tread(one: Someone, k: number, home: Vector3, speed: number): void {
    const mine = one.feet[k]!;
    const other = one.feet[1 - k]!;
    if (one.fresh) {
      mine.at.copy(home);
      mine.swing = 1;
      return;
    }
    // Quicker steps for someone in a hurry.
    const air = STRIDE.air / (1 + 0.25 * speed);
    if (mine.swing >= 1) {
      const off = Math.hypot(home.x - mine.at.x, home.z - mine.at.z);
      if (off > STRIDE.slack && (other.swing >= 1 || off > 0.55)) {
        mine.from.copy(mine.at);
        mine.swing = 0;
      }
    }
    if (mine.swing < 1) {
      mine.swing = Math.min(1, mine.swing + this.dt / air);
      // Lands ahead of the body, which walks on over it.
      mine.to.copy(home).addScaledVector(one.pace, air * (1 - mine.swing) + 0.06);
      mine.at.copy(mine.from).lerp(mine.to, MathUtils.smoothstep(mine.swing, 0, 1));
    }
  }

  private put(name: PartName, local: Matrix4, colour: Color): void {
    const mesh = this.mesh[name];
    const i = this.count[name]++;
    mesh.setMatrixAt(i, local.premultiply(this.base));
    mesh.setColorAt(i, colour);
  }
}
