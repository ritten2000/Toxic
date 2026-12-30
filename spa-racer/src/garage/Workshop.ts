import {
  AdditiveBlending, BackSide, BoxGeometry, Color, CylinderGeometry, FrontSide, Shape, ShapeGeometry, Vector2, type BufferGeometry, DirectionalLight, FogExp2, Group, HemisphereLight, MathUtils, Mesh, MeshBasicMaterial, MeshStandardMaterial, PerspectiveCamera, PlaneGeometry,
  RingGeometry, SRGBColorSpace, Scene, TorusGeometry, Vector3, type Object3D, type WebGLRenderer, type WebGLRenderTarget,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Picture } from '../core/Picture.ts';
import { SkyLight } from '../shaders/SkyLight.ts';
import { LedScreen } from '../track/LedScreen.ts';
import { drawPortrait, type Speaker, type TeamWear } from './Portrait.ts';
import { TailLights } from '../vfx/TailLights.ts';
import { FloorMirror } from './FloorMirror.ts';
import { RollerDoor } from './RollerDoor.ts';
import { Whiteboard, type BoardText } from './Whiteboard.ts';
import { Kit, PARTS_3D, TOOLS, kitMaterial, type ToolId } from './Parts.ts';

/** Half the width of the hall, its back wall and its height, metres. The car stands at the origin. */
const HALL = { x: 9.5, back: -5.2, front: 16, high: 4.05 } as const;
const TABLE = 3.15;
/** Metres of floor between the engineer and the middle of the car. */
const ENGINEER = { x: -3.35, z: -2.6 } as const;
/** Distance and height of the camera. */
const EYE = { away: 9.5, high: 1.4 } as const;
/** Metres that the camera stands further away while the door is shut. */
const OUTSIDE = 5;
/** The car waits in profile, nose to the right, for so many seconds. */
const PROFILE = { turn: Math.PI / 2, wait: 5.5, zoom: 1.06 } as const;
/** How much larger the whole car is on a wide screen than what is sure to fit. */
const CLOSE = 1.31;
/** Turns of the table, radians per second. */
const SPIN = 0.3;

/** Which way the car turns for each job, what the camera looks at in the space of the car, and how close it comes. */
const SHOTS: Readonly<Record<ToolId, { readonly turn: number; readonly at: readonly [number, number, number]; readonly zoom: number }>> = {
  engine: { turn: 2.35, at: [0, 0.6, -0.9], zoom: 1.75 },
  drivetrain: { turn: 2.75, at: [0.1, 0.45, -1.6], zoom: 1.75 },
  brakes: { turn: -1.15, at: [0.6, 0.4, 1.6], zoom: 1.9 },
  suspension: { turn: -0.35, at: [0.2, 0.45, 1.9], zoom: 1.85 },
  body: { turn: -0.7, at: [0, 0.4, 1.2], zoom: 1.35 },
  setup: { turn: 2.6, at: [0, 0.7, -1.2], zoom: 1.3 },
  paint: { turn: -1.0, at: [0, 0.5, 0], zoom: 1.1 },
};

/** Part of the screen that the car may fill, as shares of it: left, right, top and bottom. */
export type Room = readonly [number, number, number, number];

/** The workshop: a hall of its own with the car on a turning table, a screen with the sponsors passing, and tools. */
export class Workshop {
  readonly scene = new Scene();
  readonly camera = new PerspectiveCamera(30, 1, 0.3, 60);
  private readonly table = new Group();
  private readonly screen = new LedScreen(8.4, 0.86);
  private readonly rim = new MeshBasicMaterial({ color: 0xffffff });
  private readonly kit = kitMaterial();
  private readonly walls = kitMaterial(0.34);
  private mirror!: FloorMirror;
  private readonly door = new RollerDoor();
  private readonly plan = new Whiteboard(this.kit);
  /** Seconds before the car starts to turn. */
  private waiting = 0;
  /** Glow of the rear light in the air and on the floor. */
  private readonly tail = new TailLights(1);
  private readonly pool = new MeshBasicMaterial({ map: Workshop.spot('255 255 255'), color: 0xff1408, transparent: true, depthWrite: false, blending: AdditiveBlending });
  private lamp: { value: number } | null = null;
  private time = 0;
  private readonly bands = [new MeshStandardMaterial({ color: 0xb3221c, roughness: 0.4 }), new MeshStandardMaterial({ color: 0x6fc4d8, roughness: 0.4 })] as const;
  private readonly crew = [Workshop.drawn('Crew', 0.846), Workshop.drawn('Crew', 0.846)] as const;
  private readonly shade = new MeshBasicMaterial({ map: Workshop.spot(), transparent: true, depthWrite: false });
  private readonly boss = Workshop.drawn('Boss', 0.846);
  private readonly engineer = Workshop.drawn('Engineer', 1.385);
  private visit = 0;
  /** What the team wears next to dark blue. */
  private wear: TeamWear = { shirt: '', trim: '' };
  private away: Speaker | null = null;
  private light: WebGLRenderTarget;
  private car: Object3D | null = null;
  private home: Object3D | null = null;
  private room: Room = [0, 1, 0, 1];
  private readonly shown = { left: 0, right: 1, top: 0, bottom: 1, zoom: 1 };
  private tool: ToolId | null = null;
  private turn = -0.8;
  private rate = SPIN;
  /** Seconds that the table still follows the finger. */
  private held = 0;
  /** Glow of the rim after something was bought, 1..0. */
  private glow = 0;
  private readonly focus = new Vector3(0, 0.5, 0);
  private readonly goal = new Vector3();
  private readonly calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  constructor(renderer: WebGLRenderer) {
    const { scene } = this;
    this.light = Workshop.hallLight(renderer);
    scene.environment = this.light.texture;
    scene.environmentIntensity = 0.8;
    // The same kinds of light as outside, so the car needs no other shaders in here.
    scene.fog = new FogExp2(0xb4b8ba, 0.004);
    const lamp = new DirectionalLight(0xfff6e8, 1.75);
    lamp.position.set(3.5, 8, 5.5);
    lamp.castShadow = true;
    lamp.shadow.mapSize.set(2048, 2048);
    lamp.shadow.radius = 2.5;
    lamp.shadow.bias = -0.0003;
    lamp.shadow.normalBias = 0.02;
    Object.assign(lamp.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 18 });
    scene.add(lamp, lamp.target, new HemisphereLight(0xf0f5fa, 0x6f6e6a, 0.55), this.table);

    this.build();
    scene.add(this.tail.mesh);
    this.camera.position.set(0, EYE.high, EYE.away);
  }

  /** Lamps in the roof and a bright wall, as the paint sees them. */
  private static hallLight(renderer: WebGLRenderer): WebGLRenderTarget {
    const scene = new Scene();
    const box = (size: readonly [number, number, number], at: readonly [number, number, number], level: number, side: typeof BackSide | typeof FrontSide = FrontSide): void => {
      const material = new MeshBasicMaterial({ side });
      material.color.setRGB(level, level * 0.985, level * 0.96);
      const mesh = new Mesh(new BoxGeometry(...size), material);
      mesh.position.set(...at);
      scene.add(mesh);
    };
    box([16, 7, 14], [0, 0, 0], 0.2, BackSide);
    // Bright windows of light low along the sides draw long lines over the bodywork; dark gaps between them give it shape.
    for (const side of [1, -1]) {
      for (const z of [-3.6, 0, 3.6]) box([0.1, 1.5, 2.6], [side * 7.7, 0.9, z], 1.7);
      for (const x of [-4.4, 0, 4.4]) box([3, 1.3, 0.1], [x, 1.1, side * 6.8], 1.5);
    }
    // Two frames of light in the ceiling, a dark foot along the walls and a grey floor.
    for (const [x, z] of [[5.2, 4.4], [2.6, 2]] as const) {
      for (const side of [1, -1]) {
        box([x * 2, 0.06, 0.32], [0, 3.3, side * z], 9);
        box([0.32, 0.06, z * 2], [side * x, 3.3, 0], 9);
      }
    }
    box([15.6, 2, 0.1], [0, -2.4, -6.8], 0.03);
    box([0.1, 2, 13], [7.8, -2.4, 0], 0.05);
    box([15.8, 0.05, 13.8], [0, -3.4, 0], 0.2);
    const filter = new SkyLight(renderer);
    const target = filter.fromScene(scene, 0.015);
    filter.dispose();
    return target;
  }

  /** After a lost graphics context. */
  rebuild(renderer: WebGLRenderer): void {
    this.light = Workshop.hallLight(renderer);
    this.scene.environment = this.light.texture;
  }

  private build(): void {
    const { scene, kit: material } = this;
    const still = (mesh: Mesh, name: string, casts = false): Mesh => {
      mesh.name = name;
      mesh.castShadow = casts;
      mesh.receiveShadow = true;
      scene.add(mesh);
      return mesh;
    };
    const floor = new Mesh(new PlaneGeometry(HALL.x * 2, HALL.front - HALL.back), new MeshStandardMaterial({ map: Workshop.floorPicture(), roughness: 0.24, metalness: 0 }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, -0.09, (HALL.front + HALL.back) / 2);
    still(floor, 'GarageFloor');

    const hall = new Kit();
    const depth = HALL.front - HALL.back;
    const wide = HALL.x * 2;
    hall.box([wide, HALL.high, 0.1], [0, HALL.high / 2, HALL.back - 0.05], 0xc3c5c4);
    for (const side of [1, -1]) hall.box([0.1, HALL.high, depth], [side * HALL.x, HALL.high / 2, HALL.back + depth / 2], 0xbcbfbf);
    // Smooth panels with a narrow joint, and a dark skirting.
    for (let i = -5; i <= 5; i++) hall.add(new BoxGeometry(1.66, 2.9, 0.05).translate(i * 1.7, 2.35, HALL.back + 0.02), 0xd3d5d3, 0, 0.42);
    hall.box([wide, 0.14, 0.08], [0, 0, HALL.back + 0.05], 0x1a1c1f);

    // The ceiling steps up in the middle, with slats there and a frame of light round it.
    const top = HALL.high;
    const [cx, cz] = [6.4, 2.1];
    const middle = 0.4;
    hall.box([wide, 0.1, middle - cz - HALL.back], [0, top, (HALL.back + middle - cz) / 2], 0xd7d9d8);
    hall.box([wide, 0.1, HALL.front - middle - cz], [0, top, (HALL.front + middle + cz) / 2], 0xd7d9d8);
    for (const side of [1, -1]) hall.box([HALL.x - cx, 0.1, cz * 2], [(side * (HALL.x + cx)) / 2, top, middle], 0xd7d9d8);
    hall.box([cx * 2 + 0.6, 0.1, cz * 2 + 0.6], [0, top + 0.62, middle], 0x8e9190);
    for (let z = -cz + 0.12; z < cz; z += 0.2) hall.box([cx * 2, 0.09, 0.07], [0, top + 0.5, middle + z], 0xaeb1b0);
    for (const side of [1, -1]) {
      hall.box([cx * 2 + 0.2, 0.6, 0.08], [0, top + 0.28, middle + side * (cz + 0.04)], 0xe2e4e3);
      hall.box([0.08, 0.6, cz * 2], [side * (cx + 0.04), top + 0.28, middle], 0xe2e4e3);
    }
    for (let i = -5; i <= 5; i++) hall.box([0.02, 0.02, middle - cz - HALL.back], [i * 1.7 + 0.85, top - 0.055, (HALL.back + middle - cz) / 2], 0x9a9d9c);

    // One long black bench with drawers along the wall.
    const bench = HALL.back + 0.5;
    hall.add(new BoxGeometry(12.6, 0.86, 0.72).translate(0, 0.39, bench), 0x17191b, 0.2, 0.5);
    hall.add(new BoxGeometry(12.7, 0.05, 0.8).translate(0, 0.85, bench), 0x2b2e31, 0.5, 0.35);
    for (let x = -5.6; x <= 5.7; x += 1.4) {
      const rows = Math.round(x * 10) % 4 === 0 ? 5 : 3;
      for (let r = 0; r < rows; r++) {
        const h = 0.76 / rows;
        const y = 0.03 + (r + 0.5) * h;
        hall.add(new BoxGeometry(1.34, h - 0.02, 0.03).translate(x, y, bench + 0.365), 0x212427, 0.35, 0.42);
        hall.box([1.1, 0.014, 0.02], [x, y + h / 2 - 0.035, bench + 0.385], 0xaeb3b6, true);
      }
    }

    // Tyres in blankets of the compounds on a rack, a trolley, a bin and an extinguisher.
    const tyre = (x: number, y: number, z: number, band: number): void => {
      hall.add(new TorusGeometry(0.255, 0.115, 12, 30).scale(1, 1, 1.35).translate(x, y, z), 0x141517, 0, 0.8).add(new TorusGeometry(0.27, 0.012, 6, 30).translate(x, y, z + 0.142), band, 0, 0.6);
      hall.metal(new CylinderGeometry(0.16, 0.16, 0.22, 24).rotateX(Math.PI / 2).translate(x, y, z), 0x2b2f34);
    };
    for (const [row, band] of [0xe0342b, 0xe8c420, 0xe9e9e6].entries()) {
      const y = 0.4 + row * 0.84;
      for (let k = 0; k < 3; k++) for (const side of [1, -1]) tyre(side * (7 + k * 0.8), y, bench + 0.1, band);
      for (const side of [1, -1]) hall.box([2.7, 0.05, 0.4], [side * 7.8, y - 0.4, bench + 0.1], 0x3a4046, true);
    }
    for (const side of [1, -1]) for (const x of [6.47, 9.13]) hall.box([0.06, 2.6, 0.42], [side * x, 1.25, bench + 0.1], 0x3a4046, true);
    for (const y of [0.18, 0.55, 0.92]) hall.box([0.8, 0.03, 0.5], [-5.1, y, bench + 1.2], 0x202326, true);
    for (const x of [-5.48, -4.72]) for (const z of [-0.23, 0.23]) hall.box([0.03, 1, 0.03], [x, 0.46, bench + 1.2 + z], 0x202326, true);
    hall.add(new CylinderGeometry(0.17, 0.15, 0.62, 20).translate(4.95, 0.22, bench + 0.75), 0x1d1f21, 0.3, 0.45);
    hall.add(new CylinderGeometry(0.075, 0.075, 0.42, 16).translate(5.9, 1.45, HALL.back + 0.14), 0xb3170f, 0.1, 0.35).box([0.05, 0.09, 0.05], [5.9, 1.7, HALL.back + 0.14], 0x15171a);

    // Screens with numbers on the bench.
    for (const x of [-4.1, -3.05, 3.25, 4.25]) hall.box([0.92, 0.56, 0.04], [x, 1.27, bench - 0.1], 0x0e0f11).box([0.08, 0.16, 0.08], [x, 0.94, bench - 0.1], 0x0e0f11);
    hall.box([0.5, 0.2, 0.42], [-5.2, 0.98, bench], 0xb9bcbb).box([0.3, 0.02, 0.24], [-5.2, 1.09, bench + 0.02], 0x3a3d40);
    still(new Mesh(hall.build(), this.walls), 'GarageHall');
    for (const [i, id] of TOOLS.filter((t) => t !== 'setup').entries()) {
      const part = still(new Mesh(PARTS_3D[id](), material), `Bench_${id}`);
      part.scale.setScalar(0.34);
      part.position.set(-1.9 + i * 0.76, 1.06, bench + 0.05);
      part.rotation.y = 0.35;
    }
    const dials = new Picture(Workshop.dashboard(), SRGBColorSpace, 4);
    const glass = [-4.1, -3.05, 3.25, 4.25].map((x) => new PlaneGeometry(0.87, 0.5).translate(x, 1.27, bench - 0.075));
    scene.add(new Mesh(mergeGeometries(glass), new MeshBasicMaterial({ map: dials })));

    // Bands in the colours of the car along the wall, that climb to the right of the screen.
    const ribbon = (low: number, high: number, thick: number, z: number): BufferGeometry => {
      const line: [number, number][] = [[-HALL.x, low], [4.5, low], [6, high], [HALL.x, high]];
      const shape = new Shape([...line.map(([x, y]) => new Vector2(x, y - thick / 2)), ...line.reverse().map(([x, y]) => new Vector2(x, y + thick / 2))]);
      return new ShapeGeometry(shape).translate(0, 0, HALL.back + z);
    };
    scene.add(new Mesh(ribbon(1.36, 2.62, 0.24, 0.052), this.bands[0]), new Mesh(ribbon(1.16, 2.42, 0.07, 0.053), this.bands[1]));

    const lamps: BufferGeometry[] = [];
    const bar = (w: number, d: number, x: number, y: number, z: number): void => void lamps.push(new BoxGeometry(w, 0.04, d).translate(x, y, z));
    for (const side of [1, -1]) {
      bar(cx * 2, 0.09, 0, top + 0.03, middle + side * (cz - 0.05));
      bar(0.09, cz * 2, side * (cx - 0.05), top + 0.03, middle);
      bar(cx * 2 - 0.7, 0.06, 0, top + 0.44, middle + side * (cz - 0.35));
    }
    for (let i = -4; i <= 4; i++) lamps.push(new CylinderGeometry(0.075, 0.075, 0.02, 20).translate(i * 1.7, top - 0.06, -3.4));
    const tubes = new Mesh(mergeGeometries(lamps), new MeshBasicMaterial());
    tubes.material.color.setRGB(2.6, 2.55, 2.4);
    scene.add(tubes);

    this.plan.group.position.set(-1.75, -0.09, -3.35);
    this.plan.group.rotation.y = 0.16;
    scene.add(this.plan.group, this.door.mesh);
    this.screen.group.position.set(0, 2.02, HALL.back + 0.16);
    scene.add(this.screen.group);
    for (const mesh of [this.boss, this.engineer, ...this.crew]) {
      mesh.visible = false;
      mesh.add(new Mesh(new PlaneGeometry(1.15, 0.6).rotateX(-Math.PI / 2).translate(0, 0.012, 0.02), this.shade));
      this.scene.add(mesh);
    }
    this.crew[0].position.set(-3.6, -0.085, HALL.back + 1.25);
    this.crew[1].position.set(3.75, -0.085, HALL.back + 1.28);

    // The turning table: a steel plate with a rim of light.
    const plateKit = new Kit().add(new CylinderGeometry(TABLE, TABLE + 0.05, 0.08, 96).translate(0, -0.045, 0), 0x4c4f52, 0.25, 0.3);
    // A grating of narrow bars, tile by tile the other way.
    const tile = 0.62;
    for (let i = -5; i < 5; i++) {
      for (let k = -5; k < 5; k++) {
        const [x, z] = [(i + 0.5) * tile, (k + 0.5) * tile];
        if (Math.hypot(Math.abs(x) + tile / 2, Math.abs(z) + tile / 2) > TABLE - 0.36) continue;
        for (let n = 0; n < 6; n++) {
          const at = (n - 2.5) * 0.095;
          const lengthwise = (i + k) % 2 === 0;
          plateKit.add(new BoxGeometry(lengthwise ? 0.05 : 0.54, 0.004, lengthwise ? 0.54 : 0.05).translate(x + (lengthwise ? at : 0), -0.003, z + (lengthwise ? 0 : at)), 0x34373a, 0.3, 0.45);
        }
      }
    }
    for (let i = 0; i < 48; i++) {
      const long = i % 4 === 0;
      plateKit.add(new BoxGeometry(long ? 0.03 : 0.018, 0.004, long ? 0.3 : 0.14).translate(0, -0.003, TABLE - (long ? 0.24 : 0.16)).rotateY((i * Math.PI) / 24), 0xb98f1c, 0.4, 0.45);
    }
    const plate = new Mesh(plateKit.build(), kitMaterial(0.12));
    plate.receiveShadow = true;
    const edge = new Mesh(new RingGeometry(TABLE + 0.05, TABLE + 0.12, 96).rotateX(-Math.PI / 2).translate(0, -0.08, 0), this.rim);
    scene.add(edge);
    const under = new Mesh(new PlaneGeometry(2.7, 6.4).rotateX(-Math.PI / 2).translate(0, 0.004, 0), this.shade);
    // Dark where the rubber stands on the plate.
    const feet = new Mesh(
      mergeGeometries([[0.8, 1.962, 0.42], [-0.8, 1.962, 0.42], [0.77, -1.638, 0.5], [-0.77, -1.638, 0.5]].map(([x, z, w]) => new PlaneGeometry(w!, 0.4).rotateX(-Math.PI / 2).translate(x!, 0.006, z!))), this.shade,
    );
    // What the rear light throws on the floor behind the car.
    const pool = new Mesh(mergeGeometries([new PlaneGeometry(2.3, 2).rotateX(-Math.PI / 2).translate(0, 0.008, -2.75), new PlaneGeometry(0.8, 1.1).rotateX(-Math.PI / 2).translate(0, 0.009, -2.6)]), this.pool);
    this.table.add(plate, under, feet, pool);
    this.mirror = new FloorMirror([floor, plate, under, feet, pool, edge]);
    this.mirror.polish(floor.material, 0.16);
    this.mirror.polish(plate.material, 0.24);
  }

  /** Draws the team again, in the pose and the colour of now. */
  private async portray(): Promise<void> {
    const { wear } = this;
    const visit = this.visit;
    for (const [mesh, who, poses] of [[this.boss, 'boss', [0, 1, 4, 2, 3]], [this.engineer, 'engineer', [0, 4, 1, 2, 3]], [this.crew[0], 'crew', [0]], [this.crew[1], 'crew', [1]]] as const) {
      const canvas = document.createElement('canvas');
      try {
        await drawPortrait(canvas, who, poses[visit % poses.length]!, wear);
      } catch {
        // The garage does without them until the picture can be loaded.
        continue;
      }
      if (wear !== this.wear || visit !== this.visit) return;
      mesh.material.map?.dispose();
      mesh.material.map = new Picture(canvas, SRGBColorSpace, 4);
      mesh.material.needsUpdate = true;
      mesh.visible = true;
    }
  }

  /** Somebody of whom there is a drawing: a flat picture that stands up in the hall. */
  private static drawn(name: string, wide: number): Mesh<PlaneGeometry, MeshBasicMaterial> {
    const mesh = new Mesh(new PlaneGeometry(wide, 2).translate(0, 0.98, 0), new MeshBasicMaterial({ transparent: true, alphaTest: 0.04, color: 0xe4e4e4 }));
    mesh.name = name;
    return mesh;
  }

  /** Whoever speaks to the player is not at the back as well. */
  talk(speaker: Speaker | null): void {
    this.away = speaker;
  }

  /** What the engineer has on his whiteboard. */
  write(text: BoardText): void {
    this.plan.write(text);
  }

  /** The colours of the car on the wall. */
  dress(wear: TeamWear): void {
    if (wear.shirt !== this.wear.shirt || wear.trim !== this.wear.trim) {
      this.wear = wear;
      this.door.paint(wear);
      void this.portray();
    }
    this.bands[0].color.set(wear.shirt);
    this.bands[1].color.set(wear.trim);
  }

  /** A dark spot that gets lighter outwards, for under feet and car. */
  private static spot(rgb = '0 0 0'): Picture {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 128;
    const g = canvas.getContext('2d', { willReadFrequently: true })!;
    const dark = g.createRadialGradient(64, 64, 4, 64, 64, 63);
    dark.addColorStop(0, `rgb(${rgb} / 0.75)`);
    dark.addColorStop(0.55, `rgb(${rgb} / 0.45)`);
    dark.addColorStop(1, `rgb(${rgb} / 0)`);
    g.fillStyle = dark;
    g.fillRect(0, 0, 128, 128);
    return new Picture(canvas, SRGBColorSpace, 1);
  }

  /** Round gauges and lines of a run, for the screens on the bench. */
  private static dashboard(): HTMLCanvasElement {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 294;
    const g = canvas.getContext('2d', { willReadFrequently: true })!;
    g.fillStyle = '#0a0d12';
    g.fillRect(0, 0, 512, 294);
    g.lineCap = 'butt';
    for (const [x, r, share, colour] of [[256, 78, 0.72, '#ff9d2e'], [256, 60, 0.55, '#3f8dff'], [84, 40, 0.8, '#ffd23c'], [428, 40, 0.35, '#e0342b']] as const) {
      for (const [part, tint] of [[1, '#1d232b'], [share, colour]] as const) {
        g.beginPath();
        g.lineWidth = r > 50 ? 13 : 9;
        g.strokeStyle = tint;
        g.arc(x, 112, r, Math.PI * 0.75, Math.PI * (0.75 + 1.5 * part));
        g.stroke();
      }
    }
    g.fillStyle = '#f2efe6';
    g.font = '700 42px Arial, sans-serif';
    g.textAlign = 'center';
    g.fillText('100', 256, 126);
    for (const [k, colour] of ['#3fd06a', '#ff9d2e', '#3f8dff'].entries()) {
      g.beginPath();
      g.lineWidth = 3;
      g.strokeStyle = colour;
      for (let x = 14; x < 500; x += 6) g.lineTo(x, 244 + k * 6 - 26 * Math.abs(Math.sin(x * 0.021 + k)) * (0.6 + 0.4 * Math.sin(x * 0.09 + k * 2)));
      g.stroke();
    }
    return canvas;
  }

  /** Painted concrete: a little cloudy, with joints. */
  private static floorPicture(): Picture {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 512;
    const g = canvas.getContext('2d', { willReadFrequently: true })!;
    g.fillStyle = '#8f9191';
    g.fillRect(0, 0, 512, 512);
    let seed = 11;
    const random = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 260; i++) {
      const [x, y, r] = [random() * 512, random() * 512, 20 + random() * 70];
      const spot = g.createRadialGradient(x, y, 0, x, y, r);
      spot.addColorStop(0, random() < 0.5 ? 'rgb(255 255 255 / 0.03)' : 'rgb(0 0 0 / 0.05)');
      spot.addColorStop(1, 'rgb(0 0 0 / 0)');
      g.fillStyle = spot;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    g.fillStyle = 'rgb(0 0 0 / 0.16)';
    for (let i = 0; i < 5; i++) {
      g.fillRect(i * 128 - 1, 0, 2, 512);
      g.fillRect(0, i * 128 - 1, 512, 2);
    }
    return new Picture(canvas, SRGBColorSpace, 4);
  }

  get open(): boolean {
    return this.car !== null;
  }

  /** Drives the car in; `lamp` is the level of its rear light. */
  enter(car: Object3D, lamp: { value: number }): void {
    if (this.car) return;
    this.lamp = lamp;
    this.home = car.parent;
    this.car = car;
    this.table.add(car);
    car.position.set(0, 0, 0);
    car.quaternion.identity();
    this.tool = null;
    this.visit++;
    void this.portray();
    this.rate = 0;
    this.turn = PROFILE.turn;
    this.waiting = PROFILE.wait;
    if (!this.calm) this.door.shut();
  }

  /** And out again, to where it came from. */
  leave(): void {
    if (this.lamp) this.lamp.value = 0;
    this.lamp = null;
    if (this.car) this.home?.add(this.car);
    this.car = this.home = null;
  }

  /** Which part of the screen is free for the car. */
  fit(room: Room, now = false): void {
    this.room = room;
    if (now) [this.shown.left, this.shown.right, this.shown.top, this.shown.bottom] = room;
  }

  /** Turns the car to where the work is; null shows it from all sides. */
  look(tool: ToolId | null): void {
    this.tool = tool;
    this.held = 0;
  }

  /** The finger moved by this share of the width of the screen. */
  swipe(x: number): void {
    this.turn += x * 5;
    this.rate = x * 5 * 30;
    this.held = 2.5;
  }

  /** Something new on the car. */
  celebrate(): void {
    this.glow = 1;
  }

  /** Draws what the floor reflects; call before the hall itself is drawn. */
  reflect(renderer: WebGLRenderer): void {
    this.mirror.render(renderer, this.scene, this.camera);
  }

  update(dt: number, aspect: number): void {
    const { table, shown, camera, focus, goal } = this;
    const shot = this.tool && SHOTS[this.tool];
    this.held -= dt;
    this.waiting -= dt;
    if (this.held > 0) {
      this.rate *= Math.exp(-dt * 3.5);
      this.turn += this.rate * dt;
    } else if (shot) {
      const way = Math.atan2(Math.sin(shot.turn - this.turn), Math.cos(shot.turn - this.turn));
      this.turn += way * (1 - Math.exp(-dt * 3));
      this.rate = 0;
    } else {
      this.rate += ((this.calm || this.waiting > 0 ? 0 : SPIN) - this.rate) * (1 - Math.exp(-dt * 1.5));
      this.turn += this.rate * dt;
    }
    table.rotation.y = this.turn;

    // The rear light blinks slowly: on, off, with a soft edge. For who wants no motion it just burns.
    this.time += dt;
    this.tail.begin();
    if (this.lamp && this.car) {
      const beat = (this.time * 1.1) % 1;
      this.lamp.value = this.calm ? 0.6 : MathUtils.smoothstep(beat, 0, 0.06) * (1 - MathUtils.smoothstep(beat, 0.46, 0.58));
      this.pool.opacity = 0.62 * this.lamp.value;
      this.car.updateWorldMatrix(true, false);
      this.tail.add(this.car.matrixWorld, this.lamp.value);
    }
    this.tail.end(0, 1);

    // While the finger turns the car, the camera stays on all of it.
    const near = shot && this.held <= 0 ? shot : null;
    goal.set(0, 0.52, 0);
    if (near) goal.set(...near.at).applyAxisAngle(camera.up, this.turn);
    const ease = 1 - Math.exp(-dt * 3.2);
    focus.lerp(goal, ease);
    // On a wide screen the car comes close, unless somebody stands there to speak.
    const whole = aspect > 1 && !this.away ? (this.waiting > 0 ? PROFILE.zoom : CLOSE) : 1;
    shown.zoom += ((near?.zoom ?? whole) - shown.zoom) * ease;
    const [left, right, top, bottom] = this.room;
    shown.left += (left - shown.left) * ease;
    shown.right += (right - shown.right) * ease;
    shown.top += (top - shown.top) * ease;
    shown.bottom += (bottom - shown.bottom) * ease;

    // The whole car fits in the free part of the screen, whichever way it stands.
    const high = Math.max(6.1 / ((shown.right - shown.left) * aspect), 2.7 / (shown.bottom - shown.top)) / shown.zoom;
    camera.aspect = aspect;
    camera.fov = 2 * Math.atan(high / 2 / EYE.away) * MathUtils.RAD2DEG;
    const away = EYE.away + OUTSIDE * this.door.distance;
    camera.position.set(focus.x * 0.4, EYE.high, away);
    camera.lookAt(focus);
    const [w, h] = [1000 * aspect, 1000];
    camera.setViewOffset(w, h, (0.5 - (shown.left + shown.right) / 2) * w, (0.44 - (shown.top + shown.bottom) / 2) * h, w, h);

    this.door.update(dt, EYE.high + high * ((away - RollerDoor.z) / EYE.away));

    // On an upright screen he looks over the car, on a wide one he stands beside it.
    this.boss.position.set(aspect < 1 ? 2.1 : 3.35, -0.085, aspect < 1 ? -3.4 : -2.6);
    this.engineer.position.set(aspect < 1 ? -2.2 : ENGINEER.x, -0.085, aspect < 1 ? -3.4 : ENGINEER.z);
    this.boss.visible = this.away !== 'boss' && this.boss.material.map !== null;
    this.engineer.visible = this.away !== 'engineer' && this.engineer.material.map !== null;
    this.screen.update(dt);
    this.glow = Math.max(0, this.glow - dt * 0.8);
    const beat = 1 + 2.2 * this.glow;
    this.rim.color.setRGB(0.95 * beat, 0.93 * beat, 0.88 * beat);
  }

  /** Pictures of all the parts, drawn once on the canvas of the game and copied before anybody sees it. */
  pictures(renderer: WebGLRenderer, size = 176): Record<ToolId, string> {
    const { scene } = this;
    const studio = new Scene();
    studio.environment = scene.environment;
    studio.environmentIntensity = 1.5;
    studio.fog = scene.fog;
    const sun = new DirectionalLight(0xfff4e4, 2.6);
    sun.position.set(2, 3, 4);
    studio.add(sun, new HemisphereLight(0xffffff, 0x444444, 0.6));
    const camera = new PerspectiveCamera(24, 1, 0.1, 10);
    camera.position.set(0.85, 0.75, 2.75);
    camera.lookAt(0, 0.02, 0);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const g = canvas.getContext('2d', { willReadFrequently: true })!;
    const source = renderer.domElement;
    const ratio = renderer.getPixelRatio();
    const side = Math.min(size * 2, source.width, source.height);
    const exposure = renderer.toneMappingExposure;
    renderer.toneMappingExposure = 1.1;
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, side / ratio, side / ratio);
    const before = renderer.getClearColor(new Color());
    const alpha = renderer.getClearAlpha();
    renderer.setClearColor(0x14181d, 1);
    const result = {} as Record<ToolId, string>;
    for (const id of TOOLS) {
      const mesh = new Mesh(PARTS_3D[id](), this.kit);
      studio.add(mesh);
      renderer.render(studio, camera);
      studio.remove(mesh);
      mesh.geometry.dispose();
      g.drawImage(source, 0, source.height - side, side, side, 0, 0, size, size);
      // The tile shines through where nothing was drawn.
      const image = g.getImageData(0, 0, size, size);
      const { data } = image;
      const [r, gr, b] = [data[0]!, data[1]!, data[2]!];
      for (let i = 0; i < data.length; i += 4) {
        const far = Math.abs(data[i]! - r) + Math.abs(data[i + 1]! - gr) + Math.abs(data[i + 2]! - b);
        data[i + 3] = Math.min(255, far * 20);
      }
      g.putImageData(image, 0, 0);
      result[id] = canvas.toDataURL('image/png');
    }
    renderer.toneMappingExposure = exposure;
    renderer.setClearColor(before, alpha);
    renderer.setViewport(0, 0, source.width / ratio, source.height / ratio);
    return result;
  }
}
