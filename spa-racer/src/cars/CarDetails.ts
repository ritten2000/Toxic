import {
  BoxGeometry, CapsuleGeometry, CylinderGeometry, LatheGeometry, Mesh, MeshStandardMaterial, Quaternion, Raycaster, RingGeometry, SRGBColorSpace, TorusGeometry, Vector2, Vector3,
  type BufferGeometry, type Object3D,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { AssetManager } from '../core/AssetManager.ts';
import { Picture } from '../core/Picture.ts';
import { openAir } from './Occlusion.ts';

type Slot = 'MAT_Carbon' | 'MAT_Metal' | 'MAT_Dark';
interface Corner {
  readonly tag: string;
  readonly x: number;
  readonly width: number;
}

const UP = new Vector3(0, 1, 0);
/** Lettering on the side of a tyre: between these radii, metres. */
const LETTERS = { inner: 0.252, outer: 0.284 } as const;

/** Small parts of one node, gathered per material so that each costs one draw. */
class Bench {
  private readonly parts = new Map<Slot, BufferGeometry[]>();

  /** `open` is how much light reaches the part, 0..1. */
  add(slot: Slot, geometry: BufferGeometry, open = 0.6): void {
    const plain = geometry.index ? geometry.toNonIndexed() : geometry;
    openAir(plain, open);
    this.parts.set(slot, [...(this.parts.get(slot) ?? []), plain]);
  }

  both(slot: Slot, make: (side: 1 | -1) => BufferGeometry, open = 0.6): void {
    for (const side of [1, -1] as const) this.add(slot, make(side), open);
  }

  /** A rod between two points, in car space. */
  rod(slot: Slot, a: Vector3, b: Vector3, radius: number, open = 0.6): void {
    const way = b.clone().sub(a);
    const rod = new CylinderGeometry(radius, radius, way.length(), 8);
    this.add(slot, rod.applyQuaternion(new Quaternion().setFromUnitVectors(UP, way.normalize())).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2), open);
  }

  /** Hangs the parts under a node that stands at `at` in car space. */
  mount(node: Object3D): void {
    for (const [slot, list] of this.parts) {
      const geometry = mergeGeometries(list);
      geometry.userData.native = true;
      const material = new MeshStandardMaterial();
      material.name = slot;
      const mesh = new Mesh(geometry, material);
      mesh.userData.detail = true;
      node.add(mesh);
    }
  }
}

/** Tyre lettering: our own names, in raised light rubber. */
function lettering(): Picture {
  const [canvas, g] = AssetManager.canvas(2048, 64);
  g.clearRect(0, 0, 2048, 64);
  g.fillStyle = '#fff';
  g.textBaseline = 'middle';
  g.textAlign = 'center';
  for (let i = 0; i < 2; i++) {
    g.font = '900 italic 56px Inter, Arial, sans-serif';
    g.fillText('SPA BRACE', 256 + i * 1024, 34, 380);
    g.font = '700 34px Inter, Arial, sans-serif';
    g.fillText('47GAMES  RACING SLICK', 768 + i * 1024, 34, 400);
  }
  return new Picture(canvas, SRGBColorSpace, 8);
}

/**
 * Everything that makes a racing car look built instead of moulded: grilles, louvres, exhaust, sensors, fences, stays,
 * brake ducts and lettering. Call with the car at the origin, before the materials are handed out.
 */
export function addDetails(root: Object3D, corners: readonly Corner[], blur: { readonly value: number }): void {
  const find = (name: string): Object3D => root.getObjectByName(name)!;
  root.updateMatrixWorld(true);
  const ray = new Raycaster();
  /** Height and slope of the bodywork straight below a point. */
  const surface = (names: readonly string[], x: number, z: number): { readonly y: number; readonly normal: Vector3 } | null => {
    ray.set(new Vector3(x, 2, z), new Vector3(0, -1, 0));
    const hit = ray.intersectObjects(names.map(find), true)[0];
    if (!hit?.face) return null;
    const normal = hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
    return { y: hit.point.y, normal: normal.y < 0 ? normal.negate() : normal };
  };

  const body = new Bench();
  // Intakes of the sidepods: a carbon frame, a divider and the fins of the radiator behind it.
  body.both('MAT_Carbon', (s) => new BoxGeometry(0.366, 0.012, 0.075).translate(s * 0.545, 0.573, 0.622), 0.8);
  body.both('MAT_Carbon', (s) => new BoxGeometry(0.366, 0.012, 0.075).translate(s * 0.545, 0.427, 0.622), 0.45);
  for (const edge of [-1, 1]) body.both('MAT_Carbon', (s) => new BoxGeometry(0.012, 0.158, 0.075).translate(s * 0.545 + edge * 0.177, 0.5, 0.622), 0.6);
  body.both('MAT_Carbon', (s) => new BoxGeometry(0.007, 0.135, 0.04).translate(s * 0.545, 0.5, 0.634), 0.5);
  for (let i = 0; i < 10; i++) body.both('MAT_Metal', (s) => new BoxGeometry(0.34, 0.0025, 0.012).translate(s * 0.545, 0.439 + i * 0.0136, 0.634), 0.13);
  // Air intake above the driver.
  body.add('MAT_Carbon', new TorusGeometry(0.093, 0.0085, 8, 36).scale(1, 1.09, 1.6).translate(0, 0.835, -0.284), 0.8);
  body.add('MAT_Carbon', new BoxGeometry(0.006, 0.19, 0.03).translate(0, 0.835, -0.262), 0.4);
  body.add('MAT_Carbon', new BoxGeometry(0.176, 0.006, 0.03).translate(0, 0.835, -0.262), 0.4);
  // Exhaust: a pipe with a wall and a dark throat, with the two small pipes of the wastegate.
  const pipe = (radius: number, long: number): BufferGeometry =>
    new LatheGeometry([[radius * 0.86, 0], [radius * 0.86, long], [radius * 0.94, long + 0.004], [radius, long], [radius, 0]].map(([r, y]) => new Vector2(r, y)), 28).rotateX(-Math.PI / 2 - 0.09);
  body.add('MAT_Metal', pipe(0.054, 0.3).translate(0, 0.53, -1.87), 0.5);
  body.add('MAT_Dark', new CylinderGeometry(0.046, 0.046, 0.004, 24).rotateX(Math.PI / 2).translate(0, 0.518, -2.0), 0.1);
  body.both('MAT_Metal', (s) => pipe(0.017, 0.26).translate(s * 0.052, 0.478, -1.9), 0.4);

  // Louvres in the top of the sidepods: a dark slot with a blade over it.
  for (const x of [0.4, 0.53]) {
    for (let i = 0; i < 7; i++) {
      const z = -0.02 - i * 0.085;
      const wide = 0.105 - i * 0.006;
      const at = surface(['Sidepods'], x - i * 0.011, z);
      if (!at || at.normal.y < 0.6) continue;
      const turn = new Quaternion().setFromUnitVectors(UP, at.normal);
      for (const side of [1, -1] as const) {
        const place = (g: BufferGeometry): BufferGeometry => g.applyQuaternion(turn).translate(x - i * 0.011, at.y, z).scale(side, 1, 1);
        body.add('MAT_Dark', flip(place(new BoxGeometry(wide, 0.003, 0.05)), side), 0.15);
        body.add('MAT_Carbon', flip(place(new BoxGeometry(wide + 0.012, 0.0035, 0.042).rotateX(-0.3).translate(0, 0.0085, 0.008)), side), 0.75);
      }
    }
  }

  // Sensors and aerials along the nose.
  const mast = (z: number, x: number, high: number, radius: number): void => {
    const at = surface(['Chassis'], x, z);
    if (at) body.add('MAT_Metal', new CylinderGeometry(radius * 0.7, radius, high, 8).translate(x, at.y + high / 2 - 0.004, z), 0.85);
  };
  mast(1.42, 0, 0.12, 0.0035);
  mast(1.3, 0.06, 0.07, 0.003);
  mast(1.3, -0.06, 0.07, 0.003);
  const nose = surface(['Chassis'], 0, 1.62);
  if (nose) {
    // Pitot tube, pointing ahead.
    body.add('MAT_Carbon', new BoxGeometry(0.006, 0.07, 0.03).translate(0, nose.y + 0.03, 1.62), 0.85);
    body.add('MAT_Metal', new CylinderGeometry(0.003, 0.004, 0.11, 8).rotateX(Math.PI / 2).translate(0, nose.y + 0.063, 1.67), 0.9);
  }
  for (const [x, z] of [[0.075, 1.85], [0.075, 1.72]] as const) {
    const at = surface(['Chassis'], x, z);
    if (at) body.both('MAT_Dark', (s) => new CylinderGeometry(0.011, 0.012, 0.005, 14).translate(s * x, at.y + 0.001, z), 0.8);
  }
  // Camera pods beside the nose.
  body.both('MAT_Dark', (s) => new CapsuleGeometry(0.02, 0.085, 4, 12).rotateX(Math.PI / 2).translate(s * 0.205, 0.33, 2.32), 0.8);
  body.both('MAT_Carbon', (s) => new BoxGeometry(0.075, 0.005, 0.045).translate(s * 0.165, 0.326, 2.32), 0.6);
  // Lenses of the camera on the airbox.
  body.both('MAT_Metal', (s) => new CylinderGeometry(0.009, 0.009, 0.006, 14).rotateX(Math.PI / 2).translate(s * 0.075, 0.985, -0.384), 0.9);

  // Turning vanes ahead of the floor, small winglets along its edge and the stays that hold it up.
  for (const [i, x] of [0.36, 0.45, 0.54, 0.63].entries()) {
    body.both('MAT_Carbon', (s) => new BoxGeometry(0.005, 0.125 - i * 0.012, 0.3 - i * 0.03).rotateY(s * (0.12 + i * 0.05)).translate(s * x, 0.13 - i * 0.006, 0.98 - i * 0.075), 0.45);
  }
  for (let i = 0; i < 7; i++) body.both('MAT_Carbon', (s) => new BoxGeometry(0.055, 0.004, 0.075).rotateX(0.22).rotateY(s * 0.25).translate(s * 0.8, 0.098, 0.42 - i * 0.12), 0.7);
  for (const s of [1, -1]) {
    body.rod('MAT_Metal', new Vector3(s * 0.27, 0.3, -1.18), new Vector3(s * 0.66, 0.072, -0.98), 0.0035, 0.5);
    body.rod('MAT_Metal', new Vector3(s * 0.58, 0.26, -0.55), new Vector3(s * 0.745, 0.075, -0.55), 0.0035, 0.5);
    body.rod('MAT_Metal', new Vector3(s * 0.1, 0.4, -1.95), new Vector3(s * 0.46, 0.27, -2.12), 0.0045, 0.5);
  }
  body.mount(find('Body'));

  // Between the elements of the front wing: brackets that keep the gaps, strakes below and the adjusters of the flap.
  const front = new Bench();
  const lead = (x: number): number => (x > 0.5 ? 2.54 - (x - 0.5) * 0.44 : 2.54 + (0.5 - x) * 0.35);
  for (const x of [0.36, 0.56, 0.76]) front.both('MAT_Metal', (s) => new BoxGeometry(0.0035, 0.055, 0.17).rotateX(0.42).translate(s * x, 0.178, lead(x) - 0.17), 0.7);
  for (const x of [0.5, 0.64, 0.78]) front.both('MAT_Carbon', (s) => new BoxGeometry(0.005, 0.045, 0.2).rotateY(s * -0.16).translate(s * x, 0.064, lead(x) + 0.05), 0.3);
  front.both('MAT_Metal', (s) => new CylinderGeometry(0.0085, 0.0085, 0.07, 10).rotateX(0.5).translate(s * 0.255, 0.225, 2.42), 0.8);
  front.both('MAT_Carbon', (s) => new BoxGeometry(0.05, 0.004, 0.42).translate(s * 0.93, 0.07, 2.32), 0.5);
  front.mount(find('FrontWing'));

  // Actuator of the flap, and slots in the endplates above the logo.
  const rear = new Bench();
  rear.add('MAT_Carbon', new CapsuleGeometry(0.02, 0.12, 4, 12).rotateX(Math.PI / 2).translate(0, 0.905, -2.1), 0.7);
  rear.add('MAT_Metal', new CylinderGeometry(0.006, 0.006, 0.1, 8).rotateX(1.1).translate(0, 0.93, -2.2), 0.7);
  for (let i = 0; i < 3; i++) rear.both('MAT_Dark', (s) => new BoxGeometry(0.0025, 0.005, 0.17 - i * 0.02).translate(s * 0.5035, 0.941 + i * 0.013, -2.27), 0.3);
  rear.mount(find('RearWing'));

  const words = new MeshStandardMaterial({ map: lettering(), color: 0xb9b6ae, transparent: true, roughness: 0.75, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  words.name = 'MAT_Lettering';
  for (const { tag, x, width } of corners) {
    const outer = Math.sign(x);
    const h = width / 2;
    // Brake duct: a drum that fills the inside of the rim, with a scoop ahead of it.
    const hub = new Bench();
    const drum = new LatheGeometry([[0.03, -h * 0.86], [0.17, -h * 0.86], [0.186, -h * 0.78], [0.186, -h * 0.2]].map(([r, y]) => new Vector2(r, y)), 32).rotateZ(-outer * Math.PI / 2);
    hub.add('MAT_Carbon', drum, 0.4);
    hub.add('MAT_Carbon', new BoxGeometry(0.05, 0.17, 0.085).translate(-outer * (h * 0.86 + 0.022), 0.015, 0.1), 0.5);
    hub.add('MAT_Dark', new BoxGeometry(0.036, 0.15, 0.004).translate(-outer * (h * 0.86 + 0.022), 0.015, 0.1435), 0.15);
    hub.mount(find(`BrakeDisc_${tag}`));

    // Seen from outside the words run clockwise, with their feet to the axle.
    const ring = new RingGeometry(LETTERS.inner, LETTERS.outer, 64, 1);
    const p = ring.attributes.position!;
    const uv = ring.attributes.uv!;
    for (let i = 0; i < p.count; i++) uv.setXY(i, 1 - (i % 65) / 64, i < 65 ? 0 : 1);
    ring.rotateY((outer * Math.PI) / 2).translate(outer * (h * 0.99 + 0.002), 0, 0);
    ring.userData.native = true;
    openAir(ring);
    const text = new Mesh(ring, words);
    text.userData.detail = true;
    // At speed the words run together and are gone.
    text.onBeforeRender = () => {
      words.opacity = 0.85 * Math.max(0, 1 - blur.value * 2.5);
    };
    find(`Wheel_${tag}`).add(text);
  }
}

/** Mirrored triangles have to run the other way round. */
function flip(geometry: BufferGeometry, side: 1 | -1): BufferGeometry {
  if (side === 1 || !geometry.index) return geometry;
  const { index } = geometry;
  for (let i = 0; i < index.count; i += 3) {
    const a = index.getX(i);
    index.setX(i, index.getX(i + 1));
    index.setX(i + 1, a);
  }
  return geometry;
}
