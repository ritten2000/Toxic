import {
  BoxGeometry, BufferAttribute, type BufferGeometry, CanvasTexture, CapsuleGeometry, Color, CylinderGeometry, ExtrudeGeometry, Group, Mesh, MeshStandardMaterial, Path,
  PlaneGeometry, SRGBColorSpace, Shape, type Object3D,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { AssetManager } from '../core/AssetManager.ts';
import type { VehiclePhysics } from '../physics/VehiclePhysics.ts';

/** The wheel leans towards the driver, radians. */
export const WHEEL_TILT = -0.35;
const DEPTH = 0.016;
/** Front of the plate as the driver sees it. */
const FACE = -DEPTH / 2 - 0.0035;
const COLOURS = { red: '#d3222a', green: '#1fa855', blue: '#2a6fd6', yellow: '#f0c020', white: '#e9e7de', orange: '#ea7a1e', black: '#17181b' } as const;
type Colour = keyof typeof COLOURS;

/** Buttons on the right half: x, y and the colours left and right. After the driver's drawing on the cover. */
const BUTTONS: readonly (readonly [number, number, Colour, Colour])[] = [
  [0.1, 0.057, 'white', 'white'], [0.072, 0.051, 'red', 'green'], [0.069, 0.03, 'blue', 'yellow'], [0.069, 0.008, 'orange', 'white'], [0.07, -0.014, 'green', 'red'],
];
const KNOBS: readonly (readonly [number, number, number, Colour])[] = [[0.038, -0.037, 0.0125, 'yellow'], [-0.038, -0.037, 0.0125, 'red'], [0, -0.045, 0.009, 'white']];

function part(geometry: BufferGeometry, slot: string): Mesh {
  const material = new MeshStandardMaterial();
  material.name = slot;
  // Made for the game itself: its texture coordinates already run bottom-up.
  geometry.userData.native = true;
  return new Mesh(geometry, material);
}

function painted(geometry: BufferGeometry, colour: Colour): BufferGeometry {
  const c = new Color(COLOURS[colour]);
  const n = geometry.attributes.position!.count;
  const data = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(data, i * 3);
  geometry.setAttribute('color', new BufferAttribute(data, 3));
  return geometry;
}

/** Replaces the simple wheel of the model by a plate with grips, buttons, knobs, paddles and a working screen. */
export function dressSteeringWheel(node: Object3D): void {
  node.clear();
  const wheel = new Group();
  wheel.rotation.x = WHEEL_TILT;

  const outline = new Shape();
  outline.moveTo(-0.05, 0.058);
  outline.lineTo(0.05, 0.058);
  outline.lineTo(0.09, 0.07);
  outline.quadraticCurveTo(0.128, 0.076, 0.139, 0.042);
  outline.quadraticCurveTo(0.146, 0, 0.139, -0.042);
  outline.quadraticCurveTo(0.13, -0.08, 0.092, -0.074);
  outline.lineTo(0.05, -0.06);
  outline.lineTo(-0.05, -0.06);
  outline.lineTo(-0.092, -0.074);
  outline.quadraticCurveTo(-0.13, -0.08, -0.139, -0.042);
  outline.quadraticCurveTo(-0.146, 0, -0.139, 0.042);
  outline.quadraticCurveTo(-0.128, 0.076, -0.09, 0.07);
  for (const side of [-1, 1]) {
    // Room for the fingers behind each grip.
    const gap = new Path();
    gap.moveTo(side * 0.115, 0.04);
    gap.quadraticCurveTo(side * 0.09, 0.03, side * 0.09, 0);
    gap.quadraticCurveTo(side * 0.09, -0.034, side * 0.115, -0.044);
    outline.holes.push(gap);
  }
  wheel.add(part(new ExtrudeGeometry(outline, { depth: DEPTH, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.0035, bevelSegments: 2, curveSegments: 10 }).translate(0, 0, -DEPTH / 2), 'MAT_Carbon'));
  for (const side of [-1, 1]) {
    wheel.add(part(new CapsuleGeometry(0.0145, 0.084, 4, 12).scale(1, 1, 1.25).translate(side * 0.131, -0.002, 0), 'MAT_Dark'));
    // Shift paddles stick out behind the plate.
    wheel.add(part(new BoxGeometry(0.052, 0.034, 0.003).translate(side * 0.092, 0.006, 0.021), 'MAT_Metal'));
  }

  const small: BufferGeometry[] = [];
  const stud = (x: number, y: number, r: number, h: number, colour: Colour): void => {
    small.push(painted(new CylinderGeometry(r * 0.88, r, h, 14).rotateX(-Math.PI / 2).translate(x, y, FACE - h / 2), colour));
  };
  for (const [x, y, right, left] of BUTTONS) {
    // Seen from the seat the driver's right is -X.
    for (const [side, colour] of [[-1, right], [1, left]] as const) {
      stud(side * x, y, 0.0082, 0.003, 'black');
      stud(side * x, y, 0.0058, 0.0065, colour);
    }
  }
  for (const [x, y, r, colour] of KNOBS) {
    stud(x, y, r, 0.002, 'black');
    stud(x, y, r * 0.68, 0.011, 'black');
    small.push(painted(new BoxGeometry(r * 0.24, r * 0.95, 0.002).translate(x, y + r * 0.1, FACE - 0.012), colour));
  }
  wheel.add(part(mergeGeometries(small), 'MAT_Buttons'));
  // Screen in a raised frame.
  wheel.add(part(new BoxGeometry(0.108, 0.066, 0.006).translate(0, 0.019, FACE - 0.002), 'MAT_Dark'));
  wheel.add(part(new PlaneGeometry(0.1, 0.0586).rotateY(Math.PI).translate(0, 0.019, FACE - 0.0056), 'MAT_Display'));
  node.add(wheel);
}

const W = 256;
const H = 150;
const LEDS = 15;

/** The screen on the steering wheel: shift lights, gear, speed and tyres. Redrawn only when something changed. */
export class WheelDisplay {
  readonly texture: CanvasTexture;
  private readonly pen: CanvasRenderingContext2D;
  private last = '';
  private wait = 0;

  constructor() {
    const [canvas, pen] = AssetManager.canvas(W, H);
    this.pen = pen;
    this.texture = new CanvasTexture(canvas);
    this.texture.colorSpace = SRGBColorSpace;
    this.texture.anisotropy = 4;
  }

  update(dt: number, car: VehiclePhysics): void {
    this.wait -= dt;
    if (this.wait > 0) return;
    this.wait = 1 / 15;
    const gear = car.u < -0.5 ? 'R' : car.speed < 0.3 && car.throttle < 0.05 ? 'N' : String(car.gear);
    const speed = Math.round(Math.abs(car.u) * 3.6);
    const lit = Math.max(0, Math.min(LEDS, Math.round(((car.rpm - 8200) / 3500) * LEDS)));
    const life = Math.round((1 - car.tyreWear) * 100);
    const state = `${gear},${speed},${lit},${life},${car.drsOpen ? 'd' : ''}`;
    if (state === this.last) return;
    this.last = state;
    const g = this.pen;
    g.fillStyle = '#05070a';
    g.fillRect(0, 0, W, H);
    for (let i = 0; i < LEDS; i++) {
      const colour = i < 5 ? '#27e06a' : i < 10 ? '#ff3228' : '#4b7dff';
      g.fillStyle = i < lit ? colour : '#1c2126';
      g.beginPath();
      g.arc(15 + i * 16.1, 13, 5.6, 0, Math.PI * 2);
      g.fill();
    }
    g.textBaseline = 'middle';
    g.textAlign = 'center';
    g.fillStyle = '#f7f6ee';
    g.font = '800 104px "Helvetica Neue", Arial, sans-serif';
    g.fillText(gear, W / 2, 88);
    g.font = '700 38px "Helvetica Neue", Arial, sans-serif';
    g.fillText(String(speed), 46, 72, 82);
    g.fillStyle = life > 45 ? '#27e06a' : life > 25 ? '#f4c327' : '#ff5a4e';
    g.fillText(`${life}%`, W - 46, 72, 82);
    g.fillStyle = '#8f979e';
    g.font = '600 18px "Helvetica Neue", Arial, sans-serif';
    g.fillText('km/h', 46, 102);
    g.fillText('tyres', W - 46, 102);
    if (car.drsOpen) {
      g.fillStyle = '#27e06a';
      g.fillText('DRS', 46, 130);
    }
    this.texture.needsUpdate = true;
  }
}
