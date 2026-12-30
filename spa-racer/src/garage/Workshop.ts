import {
  BackSide, BoxGeometry, Color, CylinderGeometry, DirectionalLight, FogExp2, Group, HemisphereLight, MathUtils, Mesh, MeshBasicMaterial, MeshStandardMaterial, PerspectiveCamera, PlaneGeometry,
  RingGeometry, SRGBColorSpace, Scene, TorusGeometry, Vector3, type Object3D, type WebGLRenderer, type WebGLRenderTarget,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Picture } from '../core/Picture.ts';
import { SkyLight } from '../shaders/SkyLight.ts';
import { LedScreen } from '../track/LedScreen.ts';
import { Kit, PARTS_3D, TOOLS, kitMaterial, type ToolId } from './Parts.ts';

/** Half the width of the hall, its back wall and its height, metres. The car stands at the origin. */
const HALL = { x: 9.5, back: -5.2, front: 11, high: 5.6 } as const;
const TABLE = 3.15;
/** Distance and height of the camera. */
const EYE = { away: 9.5, high: 1.4 } as const;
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
    scene.environmentIntensity = 0.75;
    // The same kinds of light as outside, so the car needs no other shaders in here.
    scene.fog = new FogExp2(0x0b0d10, 0.012);
    const lamp = new DirectionalLight(0xfff1de, 2.1);
    lamp.position.set(3.5, 8, 5.5);
    lamp.castShadow = true;
    lamp.shadow.mapSize.set(1024, 1024);
    lamp.shadow.bias = -0.0003;
    lamp.shadow.normalBias = 0.02;
    Object.assign(lamp.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 18 });
    scene.add(lamp, lamp.target, new HemisphereLight(0xdfe8f2, 0x2a2622, 0.35), this.table);

    this.build();
    this.camera.position.set(0, EYE.high, EYE.away);
  }

  /** Lamps in the roof and a bright wall, as the paint sees them. */
  private static hallLight(renderer: WebGLRenderer): WebGLRenderTarget {
    const scene = new Scene();
    const walls = new Mesh(new BoxGeometry(14, 7, 14), new MeshBasicMaterial({ color: 0x15181c, side: BackSide }));
    scene.add(walls);
    const lamp = (size: readonly [number, number, number], at: readonly [number, number, number], level: number, warm = 1): void => {
      const material = new MeshBasicMaterial();
      material.color.setRGB(level, level * (0.94 + 0.06 * warm), level * (0.86 + 0.14 * (1 - warm)));
      const mesh = new Mesh(new BoxGeometry(...size), material);
      mesh.position.set(...at);
      scene.add(mesh);
    };
    for (const x of [-3.4, 0, 3.4]) lamp([0.5, 0.06, 9], [x, 3.3, 0], 11, 0.4);
    lamp([8, 1.2, 0.1], [0, 1, -6.8], 1.6, 0);
    lamp([0.1, 3, 8], [6.8, 0.4, 1], 0.7);
    lamp([14, 0.05, 14], [0, -3.4, 0], 0.09);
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
    const floor = new Mesh(new PlaneGeometry(HALL.x * 2, HALL.front - HALL.back), new MeshStandardMaterial({ map: Workshop.floorPicture(), roughness: 0.3, metalness: 0.15 }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, -0.09, (HALL.front + HALL.back) / 2);
    still(floor, 'GarageFloor');

    const hall = new Kit();
    const depth = HALL.front - HALL.back;
    hall.box([HALL.x * 2, HALL.high, 0.1], [0, HALL.high / 2, HALL.back - 0.05], 0x1b1f24);
    for (const side of [1, -1]) hall.box([0.1, HALL.high, depth], [side * HALL.x, HALL.high / 2, HALL.back + depth / 2], 0x171a1f);
    hall.box([HALL.x * 2, 0.1, depth], [0, HALL.high, HALL.back + depth / 2], 0x0e1013);
    // Panels with a seam between them, a light band at the foot and beams under the roof.
    for (let i = -5; i <= 5; i++) hall.box([1.6, 3.5, 0.06], [i * 1.68, 1.95, HALL.back + 0.03], i % 2 === 0 ? 0x252a30 : 0x21252b);
    hall.box([HALL.x * 2, 0.16, 0.09], [0, 0, HALL.back + 0.05], 0xc79a1e);
    for (let z = HALL.back + 1.2; z < 6; z += 2.4) hall.box([HALL.x * 2, 0.24, 0.16], [0, HALL.high - 0.2, z], 0x2c3238, true);

    // A workbench along the wall with the parts on it, cabinets with drawers on both sides.
    const bench = HALL.back + 0.55;
    hall.box([4.6, 0.07, 0.85], [0, 0.9, bench], 0x8a6a45).box([4.5, 0.12, 0.75], [0, 0.8, bench], 0x23272c, true);
    for (const x of [-2.15, -0.75, 0.75, 2.15]) hall.box([0.08, 0.85, 0.7], [x, 0.36, bench], 0x23272c, true);
    const cabinet = (x: number, wide: number, high: number, colour: number): void => {
      hall.add(new BoxGeometry(wide, high, 0.8).translate(x, high / 2 - 0.02, bench), colour, 0.35, 0.35);
      const drawers = Math.round(high / 0.21);
      for (let i = 0; i < drawers; i++) {
        const y = 0.12 + ((i + 0.5) * (high - 0.14)) / drawers;
        hall.add(new BoxGeometry(wide - 0.08, (high - 0.14) / drawers - 0.02, 0.03).translate(x, y, bench + 0.41), colour, 0.4, 0.3).box([wide * 0.6, 0.022, 0.03], [x, y + 0.05, bench + 0.44], 0xc9ced3, true);
      }
      hall.box([wide + 0.04, 0.04, 0.84], [x, high, bench], 0x14171a);
    };
    cabinet(-3.35, 1.4, 1.05, 0x9c1c17);
    cabinet(-4.85, 1.4, 1.9, 0x9c1c17);
    cabinet(3.35, 1.4, 1.05, 0x9c1c17);
    cabinet(4.85, 1.4, 1.9, 0x9c1c17);

    // Tyres on a rack and in stacks, with the colours of the compounds.
    const tyre = (x: number, y: number, z: number, band: number, flat: boolean): void => {
      const lay = (g: TorusGeometry | CylinderGeometry): TorusGeometry | CylinderGeometry => {
        if (flat) g.rotateX(Math.PI / 2);
        return g.translate(x, y, z) as TorusGeometry | CylinderGeometry;
      };
      hall.add(lay(new TorusGeometry(0.255, 0.115, 12, 30).scale(1, 1, 1.35)), 0x111214, 0, 0.85).add(lay(new TorusGeometry(0.27, 0.012, 6, 30).translate(0, 0, 0.142)), band, 0, 0.6);
      const hub = new CylinderGeometry(0.16, 0.16, 0.22, 24).rotateX(Math.PI / 2);
      hall.metal(lay(hub), 0x2b2f34);
    };
    for (const [row, band] of [0xe0342b, 0xe8c420, 0x1f6fe0].entries()) {
      const y = 0.45 + row * 0.86;
      for (let k = 0; k < 3; k++) tyre(6.4 + k * 0.8, y + 0.02, bench + 0.1, band, false);
      hall.box([2.7, 0.05, 0.4], [7.2, y - 0.4, bench + 0.1], 0x3a4046, true);
      for (let k = 0; k < 3; k++) tyre(-6.6 - (row % 2) * 0.95, 0.09 + k * 0.32, bench + 0.5 + (row === 2 ? 0.95 : 0), band, true);
    }
    for (const x of [5.87, 8.53]) hall.box([0.06, 2.8, 0.42], [x, 1.35, bench + 0.1], 0x3a4046, true);

    // Tools on the wall, from small to large.
    for (let i = 0; i < 13; i++) {
      const long = 0.24 + i * 0.022;
      for (const side of [1, -1]) {
        const x = side * (4.25 - i * 0.14);
        if (Math.abs(x) < 2.45) continue;
        hall.metal(new BoxGeometry(0.03, long, 0.015).translate(x, 1.62, HALL.back + 0.09)).metal(new TorusGeometry(0.03, 0.012, 6, 14).translate(x, 1.62 + long / 2 + 0.025, HALL.back + 0.09));
      }
    }
    still(new Mesh(hall.build(), material), 'GarageHall');
    for (const [i, id] of TOOLS.filter((t) => t !== 'setup').entries()) {
      const part = still(new Mesh(PARTS_3D[id](), material), `Bench_${id}`);
      part.scale.setScalar(0.42);
      part.position.set(-1.9 + i * 0.76, 1.15, bench);
      part.rotation.y = 0.35;
    }

    const lamps: BoxGeometry[] = [];
    for (const x of [-3.4, 0, 3.4]) lamps.push(new BoxGeometry(0.24, 0.05, 8).translate(x, HALL.high - 0.42, 1.5));
    lamps.push(new BoxGeometry(HALL.x * 2, 0.03, 0.03).translate(0, 3.75, HALL.back + 0.1));
    const tubes = new Mesh(mergeGeometries(lamps), new MeshBasicMaterial());
    tubes.material.color.setRGB(1.7, 1.62, 1.45);
    scene.add(tubes);

    this.screen.group.position.set(0, 1.98, HALL.back + 0.16);
    scene.add(this.screen.group);

    // The turning table: a steel plate with a rim of light.
    const plateKit = new Kit().add(new CylinderGeometry(TABLE, TABLE + 0.05, 0.08, 96).translate(0, -0.045, 0), 0x2a2e33, 0.75, 0.42);
    for (let i = 0; i < 48; i++) {
      const long = i % 4 === 0;
      plateKit.add(new BoxGeometry(long ? 0.03 : 0.018, 0.004, long ? 0.3 : 0.14).translate(0, -0.003, TABLE - (long ? 0.24 : 0.16)).rotateY((i * Math.PI) / 24), 0xb98f1c, 0.4, 0.45);
    }
    const plate = new Mesh(plateKit.build(), material);
    plate.receiveShadow = true;
    const edge = new Mesh(new RingGeometry(TABLE + 0.05, TABLE + 0.12, 96).rotateX(-Math.PI / 2).translate(0, -0.08, 0), this.rim);
    scene.add(edge);
    this.table.add(plate);
  }

  /** Painted concrete: a little cloudy, with joints. */
  private static floorPicture(): Picture {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 512;
    const g = canvas.getContext('2d', { willReadFrequently: true })!;
    g.fillStyle = '#3a3e43';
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
    g.fillStyle = 'rgb(0 0 0 / 0.35)';
    for (let i = 0; i < 5; i++) {
      g.fillRect(i * 128 - 1, 0, 2, 512);
      g.fillRect(0, i * 128 - 1, 512, 2);
    }
    return new Picture(canvas, SRGBColorSpace, 4);
  }

  get open(): boolean {
    return this.car !== null;
  }

  /** Drives the car in. */
  enter(car: Object3D): void {
    if (this.car) return;
    this.home = car.parent;
    this.car = car;
    this.table.add(car);
    car.position.set(0, 0, 0);
    car.quaternion.identity();
    this.tool = null;
    this.rate = this.calm ? 0 : SPIN;
  }

  /** And out again, to where it came from. */
  leave(): void {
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

  update(dt: number, aspect: number): void {
    const { table, shown, camera, focus, goal } = this;
    const shot = this.tool && SHOTS[this.tool];
    this.held -= dt;
    if (this.held > 0) {
      this.rate *= Math.exp(-dt * 3.5);
      this.turn += this.rate * dt;
    } else if (shot) {
      const way = Math.atan2(Math.sin(shot.turn - this.turn), Math.cos(shot.turn - this.turn));
      this.turn += way * (1 - Math.exp(-dt * 3));
      this.rate = 0;
    } else {
      this.rate += ((this.calm ? 0 : SPIN) - this.rate) * (1 - Math.exp(-dt * 1.5));
      this.turn += this.rate * dt;
    }
    table.rotation.y = this.turn;

    // While the finger turns the car, the camera stays on all of it.
    const near = shot && this.held <= 0 ? shot : null;
    goal.set(0, 0.52, 0);
    if (near) goal.set(...near.at).applyAxisAngle(camera.up, this.turn);
    const ease = 1 - Math.exp(-dt * 3.2);
    focus.lerp(goal, ease);
    shown.zoom += ((near?.zoom ?? 1) - shown.zoom) * ease;
    const [left, right, top, bottom] = this.room;
    shown.left += (left - shown.left) * ease;
    shown.right += (right - shown.right) * ease;
    shown.top += (top - shown.top) * ease;
    shown.bottom += (bottom - shown.bottom) * ease;

    // The whole car fits in the free part of the screen, whichever way it stands.
    const high = Math.max(6.1 / ((shown.right - shown.left) * aspect), 2.7 / (shown.bottom - shown.top)) / shown.zoom;
    camera.aspect = aspect;
    camera.fov = 2 * Math.atan(high / 2 / EYE.away) * MathUtils.RAD2DEG;
    camera.position.set(focus.x * 0.4, EYE.high, EYE.away);
    camera.lookAt(focus);
    const [w, h] = [1000 * aspect, 1000];
    camera.setViewOffset(w, h, (0.5 - (shown.left + shown.right) / 2) * w, (0.44 - (shown.top + shown.bottom) / 2) * h, w, h);

    this.screen.update(dt);
    this.glow = Math.max(0, this.glow - dt * 0.8);
    const beat = 1 + 2.2 * this.glow;
    this.rim.color.setRGB(1.25 * beat, 0.9 * beat, 0.2 * beat);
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
