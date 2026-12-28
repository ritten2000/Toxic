import { BoxGeometry, CircleGeometry, CylinderGeometry, Group, InstancedBufferAttribute, InstancedMesh, Matrix4, MeshBasicMaterial, MeshStandardMaterial, DoubleSide, Vector3, type BufferGeometry, type Material } from 'three';
import type { Glow } from '../vfx/Glow.ts';

const COLUMNS = 5;
const ROWS = 4;
const SPACING = 1.12;
const PITCH = 0.43;
const RADIUS = 0.175;
/** Leans over to the grid. */
const TILT = 0.13;
/** From further away the lamps are too small to light up the air around them. */
const GLOW_RANGE = 260;
const RED = [1, 0.03, 0.02] as const;
const GREEN = [0.05, 1, 0.25] as const;

/**
 * Five columns of four round LED lamps. The lower two of a column turn red one column at a time; the top row is green
 * while the track is open. Faces +Z.
 */
export class StartLights {
  readonly group = new Group();
  /** Red columns that are on, and 1 when the track is open. */
  private readonly red = { value: 0 };
  private readonly green = { value: 0 };
  /** World positions of the lamps, column by column, and the way they shine; filled at first use. */
  private readonly lamps: Vector3[] = [];
  private readonly aim = new Vector3();

  constructor() {
    const spots: Matrix4[] = [];
    const index = new Float32Array(COLUMNS * ROWS * 2);
    const pods: Matrix4[] = [];
    for (let c = 0; c < COLUMNS; c++) {
      const x = (c - (COLUMNS - 1) / 2) * SPACING;
      pods.push(new Matrix4().makeTranslation(x, 0, 0));
      for (let r = 0; r < ROWS; r++) {
        index.set([c, r], spots.length * 2);
        spots.push(new Matrix4().makeTranslation(x, ((ROWS - 1) / 2 - r) * PITCH, 0.13));
      }
    }
    const add = (geometry: BufferGeometry, material: Material, places: Matrix4[]): InstancedMesh => {
      const mesh = new InstancedMesh(geometry, material, places.length);
      places.forEach((m, i) => mesh.setMatrixAt(i, m));
      this.group.add(mesh);
      return mesh;
    };
    const casing = new MeshStandardMaterial({ color: 0x15171a, roughness: 0.42, metalness: 0.35, side: DoubleSide });
    add(new BoxGeometry(0.52, ROWS * PITCH + 0.14, 0.22), casing, pods);
    // A second, lower panel hangs behind each column, as on the real gantry.
    add(new BoxGeometry(0.46, ROWS * PITCH, 0.08), casing, pods.map((m) => m.clone().multiply(new Matrix4().makeTranslation(0.13, -0.3, -0.42))));
    // Visor around the upper part of each lamp.
    add(new CylinderGeometry(RADIUS + 0.015, RADIUS + 0.015, 0.2, 16, 1, true, Math.PI * 0.35, Math.PI * 1.3).rotateX(Math.PI / 2).translate(0, 0, 0.08), casing, spots);
    const steel = new MeshStandardMaterial({ color: 0x5d646a, roughness: 0.4, metalness: 0.8 });
    add(new CylinderGeometry(0.045, 0.045, COLUMNS * SPACING + 0.5, 8).rotateZ(Math.PI / 2), steel, [0.62, 0, -0.62].map((y) => new Matrix4().makeTranslation(0, y, -0.2)));

    const lens = new MeshBasicMaterial();
    lens.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, { uRed: this.red, uGreen: this.green });
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec2 aLamp;\nflat varying vec2 vLamp;\nvarying vec2 vLens;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLamp = aLamp;\nvLens = uv * 2.0 - 1.0;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uRed, uGreen;\nflat varying vec2 vLamp;\nvarying vec2 vLens;')
        .replace('#include <color_fragment>', /* glsl */ `
          vec3 lit = vec3(0.0);
          if (vLamp.y > 1.5) lit = vec3(3.2, 0.06, 0.05) * step(vLamp.x + 0.5, uRed);
          else if (vLamp.y < 0.5) lit = vec3(0.05, 2.3, 0.5) * uGreen;
          // A honeycomb of LEDs that melts into one disc from further away.
          vec2 p = vLens * 9.0;
          vec2 a = mod(p, vec2(1.0, 1.732)) - vec2(0.5, 0.866);
          vec2 b = mod(p + vec2(0.5, 0.866), vec2(1.0, 1.732)) - vec2(0.5, 0.866);
          float dot2 = min(dot(a, a), dot(b, b));
          float led = mix(0.25 + 1.3 * exp(-dot2 * 9.0), 0.8, smoothstep(0.35, 1.1, fwidth(p.y)));
          float rim = 1.0 - 0.35 * dot(vLens, vLens);
          diffuseColor.rgb = lit * led * rim + vec3(0.012, 0.012, 0.014) * (0.5 + led);`);
    };
    const lamps = new CircleGeometry(RADIUS, 24);
    lamps.setAttribute('aLamp', new InstancedBufferAttribute(index, 2));
    add(lamps, lens, spots);
    this.group.rotation.x = TILT;
  }

  /** `columns` red columns are on; `open` shows green. */
  set(columns: number, open: boolean): void {
    this.red.value = columns;
    this.green.value = open ? 1 : 0;
  }

  glow(glow: Glow, eye: Vector3): void {
    if (this.lamps.length === 0) {
      this.group.updateWorldMatrix(true, false);
      for (let c = 0; c < COLUMNS; c++) {
        for (let r = 0; r < ROWS; r++) {
          this.lamps.push(new Vector3((c - (COLUMNS - 1) / 2) * SPACING, ((ROWS - 1) / 2 - r) * PITCH, 0.15).applyMatrix4(this.group.matrixWorld));
        }
      }
      this.aim.setFromMatrixColumn(this.group.matrixWorld, 2);
    }
    if (eye.distanceTo(this.lamps[0]!) > GLOW_RANGE) return;
    for (let i = 0; i < this.lamps.length; i++) {
      const row = i % ROWS;
      const red = row > 1 && Math.floor(i / ROWS) < this.red.value;
      if (!red && !(row === 0 && this.green.value > 0)) continue;
      const at = this.lamps[i]!;
      glow.add(at, at, this.aim, red ? RED : GREEN, 0.62, 0, red ? 1.5 : 0.8);
    }
  }
}
