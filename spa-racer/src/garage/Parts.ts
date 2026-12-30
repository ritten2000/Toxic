import {
  BoxGeometry, BufferAttribute, CatmullRomCurve3, Color, CylinderGeometry, ExtrudeGeometry, MeshStandardMaterial, Path, Shape, SphereGeometry, TorusGeometry, TubeGeometry, Vector3,
  type BufferGeometry,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** What can be done to the car, each with something to pick up on the bench. */
export const TOOLS = ['engine', 'drivetrain', 'brakes', 'suspension', 'body', 'setup', 'paint'] as const;
export type ToolId = (typeof TOOLS)[number];

type At = readonly [number, number, number];
const STEEL = 0xaeb4ba;
const DARK = 0x23262b;
const BLACK = 0x0f1114;
const GOLD = 0xd9a520;
const RED = 0xb5231c;
const BRONZE = 0x9a6a3a;

/** Collects coloured shapes into one geometry; the shine of each travels along, so one material does for all. */
export class Kit {
  private readonly parts: BufferGeometry[] = [];

  add(source: BufferGeometry, colour: number, metal: number, rough: number): this {
    const geometry = source.index ? source.toNonIndexed() : source;
    geometry.deleteAttribute('uv');
    const count = geometry.attributes.position!.count;
    const c = new Color(colour);
    const rgb = new Float32Array(count * 3);
    const shine = new Float32Array(count * 2);
    for (let i = 0; i < count; i++) {
      c.toArray(rgb, i * 3);
      shine.set([metal, rough], i * 2);
    }
    geometry.setAttribute('color', new BufferAttribute(rgb, 3));
    geometry.setAttribute('aShine', new BufferAttribute(shine, 2));
    this.parts.push(geometry);
    return this;
  }

  metal(geometry: BufferGeometry, colour = STEEL): this {
    return this.add(geometry, colour, 0.9, 0.32);
  }

  plain(geometry: BufferGeometry, colour = DARK): this {
    return this.add(geometry, colour, 0.1, 0.55);
  }

  box(size: At, at: At, colour = DARK, metal = false): this {
    const geometry = new BoxGeometry(...size).translate(...at);
    return metal ? this.metal(geometry, colour) : this.plain(geometry, colour);
  }

  build(): BufferGeometry {
    return mergeGeometries(this.parts);
  }
}

/** The one material of everything made with a `Kit`. */
/** `fill` is light that comes back from everywhere in a white hall, on top of the lamps. */
export function kitMaterial(fill = 0): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ vertexColors: true, metalness: 1, roughness: 1 });
  material.name = 'GarageKit';
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 aShine;\nvarying vec2 vShine;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvShine = aShine;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vShine;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughness * vShine.y;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = metalness * vShine.x;')
      .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance += diffuseColor.rgb * ${fill.toFixed(2)};`);
  };
  material.customProgramCacheKey = () => `kit${fill}`;
  return material;
}

/** A cylinder along x, y or z. */
function rod(radius: number, length: number, axis: 'x' | 'y' | 'z', at: At, sides = 24, end = radius): BufferGeometry {
  const g = new CylinderGeometry(end, radius, length, sides);
  if (axis === 'x') g.rotateZ(-Math.PI / 2);
  if (axis === 'z') g.rotateX(Math.PI / 2);
  return g.translate(...at);
}

const ring = (radius: number, tube: number, at: At): BufferGeometry => new TorusGeometry(radius, tube, 10, 40).translate(...at);

function plate(shape: Shape, depth: number, bevel = 0.012): BufferGeometry {
  return new ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 20 }).translate(0, 0, -depth / 2);
}

const disc = (radius: number, holes: readonly (readonly [number, number, number])[]): Shape => {
  const shape = new Shape();
  shape.absarc(0, 0, radius, 0, Math.PI * 2);
  for (const [x, y, r] of holes) shape.holes.push(new Path().absarc(x, y, r, 0, Math.PI * 2, true));
  return shape;
};

function cog(teeth: number, radius: number): Shape {
  const shape = new Shape();
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    for (const [share, r] of [[0, 0.88], [0.22, 0.9], [0.34, 1.04], [0.6, 1.04], [0.72, 0.9]] as const) {
      const a = (i + share) * step;
      const x = Math.cos(a) * r * radius;
      const y = Math.sin(a) * r * radius;
      if (i === 0 && share === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
  }
  shape.closePath();
  shape.holes.push(new Path().absarc(0, 0, radius * 0.2, 0, Math.PI * 2, true));
  if (teeth > 16) for (let i = 0; i < 6; i++) shape.holes.push(new Path().absarc(Math.cos((i * Math.PI) / 3) * radius * 0.54, Math.sin((i * Math.PI) / 3) * radius * 0.54, radius * 0.15, 0, Math.PI * 2, true));
  return shape;
}

/** A six in V form: heads, trumpets, pulleys and exhaust pipes. */
function engine(): BufferGeometry {
  const kit = new Kit();
  kit.box([0.5, 0.36, 0.92], [0, -0.16, 0], 0x3a3f45, true).box([0.62, 0.05, 0.98], [0, -0.36, 0], BLACK);
  for (const side of [1, -1]) {
    const lean = side * -0.62;
    const tilt = (g: BufferGeometry): BufferGeometry => g.rotateZ(lean).translate(side * 0.24, 0.12, 0);
    kit.metal(tilt(new BoxGeometry(0.3, 0.3, 0.9)), 0x8f959b).add(tilt(new BoxGeometry(0.25, 0.1, 0.84).translate(0, 0.19, 0)), RED, 0.2, 0.35);
    for (let i = 0; i < 3; i++) {
      const z = (i - 1) * 0.28;
      kit.metal(tilt(rod(0.035, 0.06, 'y', [0, 0.26, z], 16)), GOLD);
      kit.metal(rod(0.05, 0.2, 'y', [side * 0.09, 0.4, z], 20, 0.075)).metal(ring(0.075, 0.012, [0, 0, 0]).rotateX(Math.PI / 2).translate(side * 0.09, 0.5, z), GOLD);
      const pipe = new CatmullRomCurve3([new Vector3(side * 0.42, 0.06, z), new Vector3(side * 0.56, -0.02, z - 0.02), new Vector3(side * 0.55, -0.2, z * 0.6 - 0.18), new Vector3(side * 0.42, -0.26, -0.62)]);
      kit.metal(new TubeGeometry(pipe, 20, 0.04, 10), BRONZE);
    }
  }
  kit.plain(rod(0.16, 0.05, 'z', [0, -0.2, 0.5])).metal(rod(0.09, 0.07, 'z', [0, -0.2, 0.51])).plain(rod(0.09, 0.05, 'z', [0.19, 0.04, 0.5])).metal(rod(0.05, 0.07, 'z', [0.19, 0.04, 0.51]), GOLD)
    .plain(rod(0.09, 0.05, 'z', [-0.19, 0.04, 0.5])).metal(rod(0.05, 0.07, 'z', [-0.19, 0.04, 0.51]), GOLD);
  return kit.build();
}

/** Two gears in mesh on their shafts. */
function drivetrain(): BufferGeometry {
  return new Kit().metal(plate(cog(24, 0.36), 0.13).translate(-0.17, 0.04, 0)).metal(plate(cog(14, 0.21), 0.13).rotateZ(0.12).translate(0.39, 0.04, 0), GOLD)
    .metal(plate(cog(14, 0.2), 0.1).translate(-0.17, 0.04, 0.19), 0x7d848b).metal(rod(0.075, 0.62, 'z', [-0.17, 0.04, 0.02])).metal(rod(0.045, 0.62, 'z', [0.39, 0.04, 0.02]))
    .plain(rod(0.12, 0.05, 'z', [-0.17, 0.04, 0.3])).build();
}

/** Drilled disc with its caliper. */
function brakes(): BufferGeometry {
  const holes = Array.from({ length: 32 }, (_, i) => {
    const a = (i * Math.PI) / 16;
    const r = i % 2 === 0 ? 0.35 : 0.27;
    return [Math.cos(a) * r, Math.sin(a) * r, 0.018] as const;
  });
  const grip = new Shape();
  grip.absarc(0, 0, 0.5, -0.6, 0.6);
  grip.absarc(0, 0, 0.25, 0.6, -0.6, true);
  const kit = new Kit().add(plate(disc(0.42, [[0, 0, 0.17], ...holes]), 0.07), 0x565b61, 0.75, 0.42).metal(plate(disc(0.2, [[0, 0, 0.07]]), 0.16), GOLD).add(plate(grip, 0.22, 0.03), RED, 0.25, 0.32);
  for (const a of [-0.36, 0, 0.36]) kit.metal(rod(0.045, 0.3, 'z', [Math.cos(a) * 0.37, Math.sin(a) * 0.37, 0]));
  for (let i = 0; i < 5; i++) kit.plain(rod(0.018, 0.19, 'z', [Math.cos(i * 1.257) * 0.12, Math.sin(i * 1.257) * 0.12, 0], 6), BLACK);
  return kit.build();
}

/** A spring round its damper. */
function suspension(): BufferGeometry {
  const coil = Array.from({ length: 121 }, (_, i) => new Vector3(Math.cos(i * 0.36) * 0.17, -0.27 + (i / 120) * 0.56, Math.sin(i * 0.36) * 0.17));
  return new Kit().add(new TubeGeometry(new CatmullRomCurve3(coil), 260, 0.03, 10), RED, 0.35, 0.3).metal(rod(0.045, 0.8, 'y', [0, 0.08, 0])).metal(rod(0.095, 0.4, 'y', [0, -0.18, 0]), GOLD)
    .metal(rod(0.21, 0.035, 'y', [0, -0.31, 0]), 0x6d747b).metal(rod(0.21, 0.035, 'y', [0, 0.33, 0]), 0x6d747b).metal(ring(0.065, 0.03, [0, -0.46, 0])).metal(ring(0.065, 0.03, [0, 0.52, 0]))
    .metal(rod(0.065, 0.34, 'y', [0.3, -0.16, 0]), 0x33383e).metal(rod(0.066, 0.05, 'y', [0.3, 0.03, 0]), GOLD).metal(rod(0.025, 0.24, 'x', [0.17, -0.35, 0])).build();
}

/** Nose and front wing. */
function body(): BufferGeometry {
  const kit = new Kit();
  const nose = new CylinderGeometry(0.06, 0.2, 0.8, 28).rotateX(Math.PI / 2).scale(1, 0.62, 1).translate(0, 0.12, -0.08);
  kit.add(nose, RED, 0.15, 0.25).add(new SphereGeometry(0.06, 20, 12).scale(1, 0.62, 1).translate(0, 0.12, 0.32), RED, 0.15, 0.25);
  for (const [k, colour] of [DARK, RED, 0xe8e6df].entries()) kit.add(new BoxGeometry(1.24, 0.022, 0.15).rotateX(0.14 + k * 0.2).translate(0, -0.1 + k * 0.062, 0.24 - k * 0.14), colour, 0.15, 0.3);
  for (const side of [1, -1]) kit.add(new BoxGeometry(0.025, 0.24, 0.5).translate(side * 0.63, -0.02, 0.1), DARK, 0.15, 0.35).add(new BoxGeometry(0.03, 0.16, 0.16).translate(side * 0.06, 0.0, 0.2), BLACK, 0.1, 0.5);
  return kit.build();
}

/** A spanner across a screwdriver. */
function setup(): BufferGeometry {
  const spanner = new Shape();
  spanner.moveTo(-0.055, -0.3);
  spanner.lineTo(-0.045, 0.26);
  spanner.absarc(0, 0.42, 0.15, Math.PI * 1.3, Math.PI * 0.66, true);
  spanner.lineTo(-0.07, 0.42);
  spanner.lineTo(0.07, 0.42);
  spanner.absarc(0, 0.42, 0.15, Math.PI * 0.34, -Math.PI * 0.3, true);
  spanner.lineTo(0.055, -0.3);
  spanner.absarc(0, -0.42, 0.14, 1.15, Math.PI - 1.15, true);
  spanner.holes.push(new Path().absarc(0, -0.42, 0.075, 0, Math.PI * 2, true));
  const turn = (g: BufferGeometry, by: number, z: number): BufferGeometry => g.rotateZ(by).translate(0, 0, z);
  return new Kit().metal(turn(plate(spanner, 0.05), -0.72, 0.05)).metal(turn(rod(0.03, 0.6, 'y', [0, 0.24, 0]), 0.72, -0.06)).metal(turn(new BoxGeometry(0.075, 0.08, 0.02).translate(0, 0.56, 0), 0.72, -0.06))
    .add(turn(rod(0.075, 0.4, 'y', [0, -0.24, 0], 8, 0.085), 0.72, -0.06), RED, 0.1, 0.35).add(turn(rod(0.088, 0.05, 'y', [0, -0.06, 0], 20), 0.72, -0.06), GOLD, 0.6, 0.35).build();
}

/** Two cans of paint. */
function paint(): BufferGeometry {
  const kit = new Kit();
  for (const [x, z, colour, y] of [[-0.17, 0, RED, 0], [0.19, -0.05, GOLD, -0.06]] as const) {
    kit.metal(rod(0.155, 0.5, 'y', [x, -0.14 + y, z])).add(rod(0.158, 0.36, 'y', [x, -0.15 + y, z]), colour, 0.2, 0.3).metal(rod(0.155, 0.08, 'y', [x, 0.15 + y, z], 28, 0.09)).metal(ring(0.155, 0.012, [0, 0, 0]).rotateX(Math.PI / 2).translate(x, 0.11 + y, z))
      .add(rod(0.09, 0.15, 'y', [x, 0.26 + y, z], 24, 0.082), 0xe8e6df, 0.05, 0.4).add(new BoxGeometry(0.02, 0.2, 0.17).translate(x, -0.15 + y, z + 0.085), 0xe8e6df, 0.05, 0.5);
  }
  return kit.build();
}

/** Each about one metre across, around the origin, with its best side towards +Z. */
export const PARTS_3D: Readonly<Record<ToolId, () => BufferGeometry>> = { engine, drivetrain, brakes, suspension, body, setup, paint };
