import {
  AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, CylinderGeometry, DynamicDrawUsage, Euler, Group, InstancedMesh, LatheGeometry, MathUtils, Matrix4, Mesh, MeshPhysicalMaterial, MeshStandardMaterial,
  PlaneGeometry, Quaternion, ShaderMaterial, SphereGeometry, SRGBColorSpace, TorusGeometry, TubeGeometry, Vector2, Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { LIVERIES, type LiveryId } from '../cars/Liveries.ts';
import { occlude, openAir } from '../cars/Occlusion.ts';
import { Picture } from '../core/Picture.ts';
import { shade } from '../shaders/Shade.ts';
import { NOISE_GLSL } from '../shaders/Weather.ts';
import { People, Stance, statue, type Dress } from '../track/People.ts';
import { BRAND } from '../track/SponsorBoards.ts';
import { ContactShadow, type Footprint } from '../vfx/ContactShadow.ts';
import type { Kart } from './Kart.ts';
import { roughness, unevenness } from './KartRough.ts';
import { BUMP_GLSL } from './Sweep.ts';

const WHEEL = { front: { x: 0.49, z: 0.56, r: 0.132, wide: 0.13 }, rear: { x: 0.49, z: -0.5, r: 0.142, wide: 0.17 } } as const;
/** How far a kart tips in a hard bend, radians: sideways, and over its nose. */
const TIP = { side: 0.042, nose: 0.014 } as const;
const STEERING = { at: new Vector3(0, 0.5, 0.2), tilt: -0.95, radius: 0.145 } as const;
/** The back of the seat, seen from behind: where its lamp sits and how far it leans. */
const BACK = { lamp: new Vector3(0, 0.845, -0.682), lean: -0.13 } as const;
const SKINS = [0xd9a883, 0xc58c66, 0xe6bd9c, 0x8a5a3c, 0xd2a07a, 0xb97f58] as const;

type Slot = 'go' | 'stop' | 'led' | 'paint' | 'second' | 'accent' | 'frame' | 'plastic' | 'metal' | 'seat';
/** What a surface is made of; the shader gives each its own grain and wear. */
const STUFF = { plain: 0, paint: 1, plastic: 2, rubber: 3, metal: 4, shell: 5 } as const;
type Finish = readonly [rough: number, metal: number, stuff: number];
const FINISH: Record<Slot, Finish> = {
  go: [0.35, 0.5, STUFF.metal], stop: [0.35, 0.3, STUFF.plain], led: [0.2, 0, STUFF.plain],
  paint: [0.34, 0.05, STUFF.paint], second: [0.36, 0.05, STUFF.paint], accent: [0.34, 0.1, STUFF.paint], frame: [0.42, 0.6, STUFF.metal],
  plastic: [0.62, 0, STUFF.plastic], metal: [0.32, 0.9, STUFF.metal], seat: [0.5, 0, STUFF.shell],
};

/** Where a kart keeps the light off the floor: under the tray, inside the bumper, and tighter at the tyres. */
const FOOTPRINT: Footprint = {
  half: [1.2, 1.5],
  glsl: /* glsl */ `
    float body(vec2 p) { return 0.8 * exp(-outside(p - vec2(0.0, 0.08), vec2(0.5, 0.76)) * 7.5); }
    float tyres(vec2 p, float hard) {
      vec2 q = vec2(abs(p.x), p.y);
      return exp(-min(outside(q - vec2(0.49, 0.56), vec2(0.05, 0.03)), outside(q - vec2(0.49, -0.5), vec2(0.07, 0.03))) * hard * 1.6);
    }`,
};

const tube = (points: readonly (readonly [number, number, number])[], radius: number, closed = false): BufferGeometry =>
  new TubeGeometry(new CatmullRomCurve3(points.map((p) => new Vector3(...p)), closed, 'catmullrom', 0.4), points.length * 4, radius, 6, closed);

type Point = readonly [number, number, number];

/** A flat, angular panel: its upper face through four points, `deep` metres thick. */
function slab(points: readonly [Point, Point, Point, Point], deep: number): BufferGeometry {
  const low = points.map(([x, y, z]) => [x, y - deep, z] as const);
  const position: number[] = [];
  // Large faces get points in between, so that shade can fall on a part of them.
  const quad = (a: Point, b: Point, c: Point, d: Point): void => {
    const size = (p: Point, q: Point): number => Math.min(6, Math.max(1, Math.round(Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) / 0.09)));
    const [n, m] = [size(a, b), size(a, d)];
    const at = (i: number, j: number): Point => [0, 1, 2].map((k) => MathUtils.lerp(MathUtils.lerp(a[k]!, b[k]!, i / n), MathUtils.lerp(d[k]!, c[k]!, i / n), j / m)) as unknown as Point;
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) position.push(...at(i, j), ...at(i + 1, j), ...at(i + 1, j + 1), ...at(i, j), ...at(i + 1, j + 1), ...at(i, j + 1));
  };
  quad(...points);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    quad(points[i]!, low[i]!, low[j]!, points[j]!);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
  g.setAttribute('uv', new BufferAttribute(new Float32Array((position.length / 3) * 2), 2));
  g.computeVertexNormals();
  return g;
}

/** Shrinks an instance to nothing. */
const NOWHERE = new Matrix4().makeScale(0, 0, 0);

/** Everything of a kart that does not move, with +Z ahead and +X to the left, and the slot of each part. */
function chassis(): [BufferGeometry, Slot][] {
  const parts: [BufferGeometry, Slot][] = [];
  const add = (slot: Slot, g: BufferGeometry): void => void parts.push([g, slot]);
  const bar = (slot: Slot, size: [number, number, number], at: [number, number, number], round = 0.04, turn: [number, number, number] = [0, 0, 0]): void =>
    add(slot, new RoundedBoxGeometry(...size, Math.max(...size) > 0.4 ? 2 : 1, Math.min(round, Math.min(...size) * 0.49)).rotateX(turn[0]).rotateY(turn[1]).rotateZ(turn[2]).translate(...at));

  // Frame rails, cross tubes, axles and the floor tray.
  for (const s of [-1, 1]) {
    add('frame', tube([[s * 0.2, 0.075, 0.82], [s * 0.25, 0.07, 0.5], [s * 0.3, 0.07, 0.1], [s * 0.31, 0.075, -0.4], [s * 0.3, 0.1, -0.68]], 0.016));
    add('frame', tube([[s * 0.3, 0.075, 0.42], [s * 0.39, 0.11, 0.5], [s * 0.43, 0.13, 0.56]], 0.018));
    add('metal', tube([[s * 0.44, 0.12, 0.49], [s * 0.2, 0.15, 0.42], [s * 0.04, 0.2, 0.36]], 0.009));
    // Pedals, green to go and red to stop.
    bar(s < 0 ? 'go' : 'stop', [0.13, 0.03, 0.03], [s * 0.17, 0.235, 0.72], 0.008);
    bar(s < 0 ? 'go' : 'stop', [0.02, 0.15, 0.03], [s * 0.12, 0.16, 0.73], 0.006, [-0.3, 0, 0]);
    // Covers beside the driver that climb to the back over motor and tank, with bands across.
    const side = (x: number, y: number, z: number): Point => [s * x, y, z];
    add('paint', slab([side(0.31, 0.3, 0.33), side(0.6, 0.26, 0.3), side(0.61, 0.33, -0.34), side(0.29, 0.44, -0.36)], 0.13));
    add('paint', slab([side(0.29, 0.44, -0.36), side(0.61, 0.33, -0.34), side(0.58, 0.31, -0.74), side(0.27, 0.41, -0.78)], 0.13));
    add('second', slab([side(0.33, 0.309, 0.25), side(0.59, 0.274, 0.18), side(0.59, 0.302, -0.06), side(0.33, 0.366, 0.0)], 0.02));
    add('accent', slab([side(0.33, 0.378, -0.05), side(0.59, 0.31, -0.11), side(0.59, 0.317, -0.17), side(0.33, 0.397, -0.12)], 0.02));
    add('second', slab([side(0.31, 0.434, -0.44), side(0.58, 0.333, -0.42), side(0.56, 0.325, -0.58), side(0.31, 0.422, -0.62)], 0.012));
    // Wings beside the nose, with a row of lamps.
    add('paint', slab([side(0.15, 0.27, 1.0), side(0.52, 0.31, 0.93), side(0.62, 0.35, 0.68), side(0.2, 0.33, 0.8)], 0.08));
    add('second', slab([side(0.19, 0.333, 0.84), side(0.6, 0.356, 0.72), side(0.61, 0.36, 0.68), side(0.2, 0.342, 0.8)], 0.015));
    add('led', slab([side(0.27, 0.293, 0.955), side(0.49, 0.313, 0.915), side(0.51, 0.323, 0.88), side(0.29, 0.303, 0.92)], 0.012));
  }
  add('metal', new CylinderGeometry(0.02, 0.02, 0.9, 12).rotateZ(Math.PI / 2).translate(0, WHEEL.rear.r, WHEEL.rear.z));
  add('metal', new CylinderGeometry(0.095, 0.095, 0.008, 28).rotateZ(Math.PI / 2).translate(0.2, WHEEL.rear.r, WHEEL.rear.z));
  bar('plastic', [0.5, 0.012, 0.86], [0, 0.062, 0.36], 0.005);
  add('frame', tube([[-0.31, 0.085, -0.3], [0, 0.08, -0.32], [0.31, 0.085, -0.3]], 0.015));

  // Rental karts wear a rubber bumper all the way round, with rollers' ribs at the back.
  const ring = (y: number, r: number): BufferGeometry => {
    const points: [number, number, number][] = [];
    const [w, front, rear, c] = [0.64, 0.99, -0.83, 0.2];
    for (const [sx, z, turn] of [[1, front, 0], [-1, front, 1], [-1, rear, 2], [1, rear, 3]] as const) {
      for (let k = 0; k <= 2; k++) {
        const a = ((turn + k / 2) * Math.PI) / 2;
        points.push([sx * (w - c) + Math.cos(a) * c, 0, z - Math.sign(z) * c + Math.sin(a) * c]);
      }
    }
    return new TubeGeometry(new CatmullRomCurve3(points.map((p) => new Vector3(...p)), true, 'centripetal'), 44, r, 7, true).scale(1, 1.25, 1).translate(0, y, 0);
  };
  add('plastic', ring(0.1, 0.06));
  add('plastic', ring(0.215, 0.066));
  // The long point from the steering wheel down to the nose; the number is on its broad upper end.
  add('plastic', slab([[0.17, 0.585, 0.4], [-0.17, 0.585, 0.4], [-0.08, 0.27, 1.0], [0.08, 0.27, 1.0]], 0.05));
  add('paint', slab([[0.145, 0.592, 0.41], [-0.145, 0.592, 0.41], [-0.13, 0.475, 0.64], [0.13, 0.475, 0.64]], 0.03));
  add('second', slab([[0.12, 0.468, 0.655], [0.04, 0.468, 0.655], [0.02, 0.283, 0.99], [0.055, 0.283, 0.99]], 0.02));
  add('accent', slab([[0.03, 0.468, 0.655], [-0.12, 0.468, 0.655], [-0.055, 0.283, 0.99], [0.01, 0.283, 0.99]], 0.02));
  // Small red lamps low at the back.
  for (const s of [-1, 1]) bar('stop', [0.13, 0.045, 0.02], [s * 0.42, 0.33, -0.775], 0.008);
  add('metal', new CylinderGeometry(0.011, 0.011, 0.5, 10).rotateX(Math.PI / 2 + STEERING.tilt * 0.62).translate(0, 0.34, 0.38));

  // Bucket seat: the lower half of a deep shell with a high back.
  const seat = new SphereGeometry(1, 20, 8, 0, Math.PI * 2, Math.PI * 0.44, Math.PI * 0.56).scale(0.235, 0.24, 0.31).translate(0, 0.3, -0.26);
  add('seat', seat);
  const shell = new CylinderGeometry(0.23, 0.225, 0.42, 18, 1, true, Math.PI * 0.56, Math.PI * 0.88).scale(1, 1, 0.75).rotateX(-0.32).translate(0, 0.48, -0.37);
  add('seat', shell);
  // High back that carries the number and the lamp, on a hoop.
  const back = new RoundedBoxGeometry(0.42, 0.62, 0.07, 2, 0.03);
  const at = back.attributes.position!;
  for (let i = 0; i < at.count; i++) at.setX(i, at.getX(i) * (0.86 - 0.42 * at.getY(i)));
  back.computeVertexNormals();
  add('seat', back.rotateX(BACK.lean).translate(0, 0.66, -0.6));
  add('accent', tube([[-0.24, 0.33, -0.6], [-0.21, 0.7, -0.63], [-0.15, 0.95, -0.665], [0, 1.0, -0.67], [0.15, 0.95, -0.665], [0.21, 0.7, -0.63], [0.24, 0.33, -0.6]], 0.014));

  // Motor beside the seat with cooling fins, airbox and exhaust; battery on the other side.
  bar('metal', [0.17, 0.2, 0.22], [-0.38, 0.23, -0.3], 0.02);
  for (let k = 0; k < 6; k++) add('frame', new BoxGeometry(0.2, 0.01, 0.25).translate(-0.38, 0.27 + k * 0.022, -0.3));
  add('plastic', new CylinderGeometry(0.055, 0.055, 0.2, 18).rotateX(Math.PI / 2).translate(-0.4, 0.44, -0.23));
  add('metal', tube([[-0.38, 0.2, -0.42], [-0.36, 0.16, -0.6], [-0.2, 0.15, -0.7], [0.08, 0.15, -0.71]], 0.034));
  bar('plastic', [0.15, 0.2, 0.26], [0.38, 0.2, -0.24], 0.03);
  bar('accent', [0.152, 0.03, 0.2], [0.38, 0.26, -0.24], 0.01);

  // The small things: screws, silencer, chain with its wheels, brake, tank cap, seat stays, stub axles and the cable to the plug.
  const screw = (x: number, y: number, z: number, lean = 0, tip = 0): void => {
    add('metal', new CylinderGeometry(0.013, 0.013, 0.008, 6).rotateX(lean).rotateZ(tip).translate(x, y, z));
    add('plastic', new CylinderGeometry(0.02, 0.02, 0.003, 10).rotateX(lean).rotateZ(tip).translate(x, y - 0.002, z));
  };
  for (const s of [-1, 1]) {
    for (const [x, y, z] of [[0.35, 0.312, 0.29], [0.56, 0.274, 0.27], [0.55, 0.327, -0.7], [0.32, 0.408, -0.72], [0.56, 0.348, -0.32], [0.24, 0.329, 0.83], [0.57, 0.347, 0.7]] as const) screw(s * x, y, z, 0.1, -s * 0.2);
    screw(s * 0.12, 0.584, 0.44, 0.47);
    screw(s * 0.115, 0.492, 0.62, 0.47);
    add('metal', tube([[s * 0.3, 0.09, -0.12], [s * 0.27, 0.22, -0.14], [s * 0.225, 0.34, -0.16]], 0.011));
    add('metal', tube([[s * 0.3, 0.1, -0.62], [s * 0.25, 0.32, -0.56], [s * 0.2, 0.5, -0.5]], 0.011));
    add('metal', new CylinderGeometry(0.013, 0.013, 0.09, 10).rotateZ(Math.PI / 2).translate(s * 0.43, WHEEL.front.r, WHEEL.front.z));
    add('metal', new CylinderGeometry(0.036, 0.036, 0.05, 14).rotateZ(Math.PI / 2).translate(s * 0.31, WHEEL.rear.r, WHEEL.rear.z));
    // Brackets that hold the bumper.
    for (const z of [0.72, -0.72]) bar('metal', [0.03, 0.12, 0.035], [s * 0.42, 0.155, z], 0.005);
  }
  add('metal', new CylinderGeometry(0.052, 0.052, 0.3, 18).rotateZ(Math.PI / 2).translate(-0.02, 0.27, -0.715));
  add('frame', new CylinderGeometry(0.018, 0.018, 0.07, 10).rotateZ(Math.PI / 2).translate(0.16, 0.27, -0.715));
  add('metal', new CylinderGeometry(0.1, 0.1, 0.01, 30).rotateZ(Math.PI / 2).translate(-0.235, WHEEL.rear.r, WHEEL.rear.z));
  for (const y of [0, 1]) add('frame', tube([[-0.235, 0.236 - y * 0.18, WHEEL.rear.z], [-0.235, 0.236 - y * 0.12, -0.3]], 0.006));
  bar('stop', [0.05, 0.07, 0.06], [0.2, 0.225, WHEEL.rear.z + 0.05], 0.012);
  add('plastic', new CylinderGeometry(0.034, 0.038, 0.03, 16).rotateZ(-0.35).translate(0.46, 0.383, -0.27));
  add('plastic', tube([[-0.38, 0.41, -0.3], [-0.35, 0.47, -0.36], [-0.29, 0.44, -0.42], [-0.28, 0.32, -0.42]], 0.007));
  // Padding in the seat and on the wheel hub.
  bar('plastic', [0.3, 0.4, 0.03], [0, 0.6, -0.5], 0.014, [-0.2, 0, 0]);
  return parts;
}

/** Tyre with a rounded shoulder and a dished rim, 1 wide and with radius 1, axle along X. */
function wheel(): BufferGeometry {
  const profile = (points: readonly (readonly [number, number])[]): BufferGeometry => new LatheGeometry(points.map(([r, y]) => new Vector2(r, y)), 20).rotateZ(Math.PI / 2);
  const paint = (g: BufferGeometry, colour: number, finish: Finish): BufferGeometry => dye(g, new Color(colour), finish);
  const tyre = paint(profile([[0.56, -0.5], [0.8, -0.5], [0.94, -0.46], [0.995, -0.36], [1, 0], [0.995, 0.36], [0.94, 0.46], [0.8, 0.5], [0.56, 0.5]]), 0x131416, [0.78, 0, STUFF.rubber]);
  const rim = paint(profile([[0.1, -0.2], [0.42, -0.22], [0.5, -0.46], [0.58, -0.5], [0.58, 0.5], [0.5, 0.46], [0.42, 0.22], [0.1, 0.2]]), 0xa9acb0, [0.36, 0.85, STUFF.metal]);
  const ring = paint(profile([[0.72, -0.503], [0.77, -0.503]]), 0xc79a3b, [0.6, 0, STUFF.rubber]);
  const ring2 = paint(profile([[0.77, 0.503], [0.72, 0.503]]), 0xc79a3b, [0.6, 0, STUFF.rubber]);
  const hub = paint(new CylinderGeometry(0.17, 0.17, 0.62, 12).rotateZ(Math.PI / 2), 0x2a2d31, [0.4, 0.6, STUFF.metal]);
  const nuts = Array.from({ length: 5 }, (_, i) => {
    const a = (i / 5) * Math.PI * 2;
    return paint(new BoxGeometry(0.52, 0.12, 0.12).translate(0, Math.sin(a) * 0.32, Math.cos(a) * 0.32), 0x2a2d31, [0.4, 0.6, STUFF.metal]);
  });
  const whole = mergeGeometries([tyre, rim, ring, ring2, hub, ...nuts]);
  // Turns with the wheel, so only its own hollows count, not the ground.
  const ao = shade(whole.translate(0, 3, 0), 0.07, 1.1).attributes._ao!;
  for (let i = 0; i < ao.count; i++) ao.setX(i, Math.min(1, ao.getX(i) * 1.15));
  return whole.translate(0, -3, 0);
}

/** Colour and finish on every vertex; indices are made where there are none, so parts can be joined. */
function dye(g: BufferGeometry, colour: Color, [rough, metal, stuff]: Finish): BufferGeometry {
  const n = g.attributes.position!.count;
  const rgb = new Float32Array(n * 3);
  const finish = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    colour.toArray(rgb, i * 3);
    finish.set([rough, metal, stuff], i * 3);
  }
  g.setAttribute('color', new BufferAttribute(rgb, 3));
  g.setAttribute('aFinish', new BufferAttribute(finish, 3));
  if (!g.index) g.setIndex(Array.from({ length: n }, (_, i) => i));
  return g;
}

function material(): MeshPhysicalMaterial {
  const m = new MeshPhysicalMaterial({ vertexColors: true, side: 2, clearcoat: 1, clearcoatRoughness: 0.16 });
  m.name = 'KartPaint';
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aFinish;\nvarying vec3 vFinish, vOn, vFacing;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFinish = aFinish;\nvOn = position;\nvFacing = normal;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vFinish, vOn, vFacing;\n${NOISE_GLSL}\nbool isStuff(int k) { return int(vFinish.z + 0.5) == k; }`)
      .replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
        float rough = vFinish.x, metal = vFinish.y, lacquer = 0.0, bumps = 0.0;
        float pixel = length(fwidth(vOn));
        float crisp = 1.0 - smoothstep(0.004, 0.012, pixel);
        if (isStuff(${STUFF.rubber})) {
          // Slick that has done its laps: dull and torn on the tread, clean on the side. The wheel is 1 wide with radius 1.
          float tread = smoothstep(0.95, 0.99, length(vOn.yz));
          float turn = atan(vOn.y, vOn.z);
          float torn = dustNoise(vec3(vOn.x * 14.0, vOn.yz * 26.0));
          float bands = dustNoise(vec3(vOn.x * 9.0, 0.0, 3.0));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.062, 0.059, 0.056), tread * (0.3 + 0.5 * bands) * mix(0.6, torn + 0.2, crisp));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.09, 0.08, 0.07), (1.0 - tread) * 0.25 * dustNoise(vec3(vOn.yz * 3.0, turn)));
          rough = mix(rough, 0.92, tread);
        } else {
          float cloud = dustNoise(vOn * 9.0);
          // Rubber dust settles low down and in the corners.
          float dust = (1.0 - smoothstep(0.06, 0.42, vOn.y)) * (0.25 + 0.75 * cloud) * 0.5 + 0.12 * cloud * max(vFacing.y, 0.0);
          if (isStuff(${STUFF.paint})) {
            // Fine scratches along the kart, deeper ones here and there down to the grey plastic.
            float hair = smoothstep(0.7, 0.86, dustNoise(vOn * vec3(260.0, 260.0, 9.0))) * crisp;
            float deep = smoothstep(0.72, 0.8, dustNoise(vOn * vec3(48.0, 48.0, 5.0) + 7.0)) * smoothstep(0.45, 0.75, dustNoise(vOn * 6.0 + 3.0));
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.3), 0.22 * hair + 0.4 * deep);
            lacquer = 1.0 - 0.8 * max(deep, dust);
          } else if (isStuff(${STUFF.plastic})) {
            // Grained plastic. Barriers and other karts have rubbed the outside of the bumper pale.
            float outer = smoothstep(0.62, 0.68, max(abs(vOn.x), abs(vOn.z - 0.08) - 0.27)) * (1.0 - smoothstep(0.3, 0.34, vOn.y));
            float along = abs(vFacing.x) > abs(vFacing.z) ? vOn.z : vOn.x;
            float scuff = smoothstep(0.42, 0.75, dustNoise(vec3(vOn.y * 150.0, along * 5.0, 2.0))) * smoothstep(0.3, 0.65, dustNoise(vec3(along * 3.0, vOn.y * 14.0, 5.0)));
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.13, 0.128, 0.125), outer * scuff * 0.75);
            rough = mix(rough, 0.85, outer * scuff);
            bumps = dustNoise(vOn * 420.0) * 0.0007;
          } else if (isStuff(${STUFF.metal})) {
            float brushed = dustNoise(vOn * vec3(40.0, 300.0, 300.0));
            rough = clamp(rough + 0.25 * (cloud - 0.5) + 0.2 * (brushed - 0.5) * crisp, 0.12, 1.0);
            // The exhaust has turned brown and blue from the heat.
            float hot = smoothstep(-0.6, -0.7, vOn.z) * (1.0 - smoothstep(0.31, 0.34, vOn.y)) * step(vOn.x, 0.2) * step(0.6, metal);
            diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.3, 0.16, 0.07), vec3(0.11, 0.12, 0.2), cloud), hot * 0.7);
          } else if (isStuff(${STUFF.shell})) {
            // Moulded glass fibre under a dull skin.
            float strands = dustNoise(vOn * vec3(90.0, 420.0, 90.0)) + dustNoise(vOn * vec3(420.0, 90.0, 90.0) + 9.0);
            diffuseColor.rgb *= 0.8 + 0.3 * strands * crisp + 0.2 * (1.0 - crisp);
            lacquer = 0.35;
          }
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.075, 0.066, 0.056), dust);
          rough = mix(rough, 0.95, dust);
          metal *= 1.0 - dust;
        }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = rough;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = metal;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\nif (crisp > 0.01 && bumps > 0.0) normal = embossed(-vViewPosition, normal, vec2(dFdx(bumps), dFdy(bumps)) * crisp);`)
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat *= lacquer;')
      .replace('bool isStuff', `${BUMP_GLSL}\nbool isStuff`);
  };
  m.customProgramCacheKey = () => 'kart';
  occlude(m);
  return m;
}

export interface KartDriver {
  readonly livery: LiveryId;
  readonly number: number;
}

/** What is drawn of a kart, between two steps of the simulation. */
interface Pose {
  x: number;
  y: number;
  z: number;
  yaw: number;
  s: number;
  lat: number;
}

/** In the comic book somebody is drawn with ink: no colour, a few tones only, and a dark line where the shape turns away. */
function inked(m: MeshStandardMaterial, ink: { value: number }): MeshStandardMaterial {
  const [make, key] = [m.onBeforeCompile.bind(m), m.customProgramCacheKey()];
  m.onBeforeCompile = (shader, renderer) => {
    make(shader, renderer);
    shader.uniforms.uInk = ink;
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uInk;').replace('#include <opaque_fragment>', /* glsl */ `
      if (uInk > 0.0) {
        float tone = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11));
        tone = tone > 0.28 ? 0.86 : tone > 0.07 ? 0.4 : 0.02;
        tone *= smoothstep(0.12, 0.26, dot(normalize(vViewPosition), normal));
        outgoingLight = mix(outgoingLight, tone * vec3(1.0, 0.96, 0.86), uInk);
      }
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `${key}-ink`;
  return m;
}

/** All karts with the people in them. */
export class KartField {
  readonly group = new Group();
  /** Frame of the first kart, for the camera, the bubbles and the marks. */
  readonly frames: readonly Matrix4[];
  /** How far the cobbles lift the first kart at this moment, metres. */
  hop = 0;
  /** Leaves out karts that are in another world, by where they are along the track. */
  apart: (s: number) => boolean = () => false;
  private readonly bodies: readonly Mesh[];
  private readonly wheels: InstancedMesh;
  private readonly steering: InstancedMesh;
  /** Red lamps on the seats: a glow while driving, bright under braking. */
  private readonly lamps: InstancedMesh;
  private readonly contact: ContactShadow;
  private readonly red = new Color();
  /** The player, and the others, who make do with fewer triangles on a phone. */
  /** How much the others are drawn instead of painted, 0..1. */
  readonly ink = { value: 0 };
  private readonly people: readonly [People, People];
  private dress: readonly Dress[];
  private readonly numbers: { readonly picture: Picture; readonly canvas: HTMLCanvasElement };
  private readonly parts = chassis();
  private worn: readonly KartDriver[];
  private readonly before: readonly Pose[];
  private readonly now: readonly Pose[];
  private readonly pitch: Float32Array;
  private readonly roll: Float32Array;
  private readonly spin: Float32Array;
  private readonly wheelTurn: Float32Array;
  /** Lean of each driver to the left, radians, and how far the inner wheel is up: 1 for the left one, -1 for the right one. */
  private readonly leans: Float32Array;
  private readonly lifts: Float32Array;
  /** The kart as if all wheels were down: that is where its shade lies. */
  private readonly flat = new Matrix4();
  private readonly stance = new Stance();
  private readonly m = new Matrix4();
  private readonly local = new Matrix4();
  private readonly q = new Quaternion();
  private readonly e = new Euler(0, 0, 0, 'YXZ');
  private readonly at = new Vector3();
  private readonly hub = new Vector3();
  private readonly size = new Vector3(1, 1, 1);

  constructor(drivers: readonly KartDriver[], detailed: boolean) {
    const { parts } = this;
    this.worn = drivers;
    const open = shade(mergeGeometries(parts.map(([g, slot]) => dye(g, new Color(), FINISH[slot]))), 0.03, 0.75).attributes._ao!;
    this.contact = new ContactShadow(drivers.length, FOOTPRINT);
    const paint = material();
    const drawn = inked(material(), this.ink);
    const canvas = document.createElement('canvas');
    canvas.width = 256 * drivers.length;
    canvas.height = 512;
    KartField.number(canvas, drivers);
    this.numbers = { canvas, picture: new Picture(canvas, SRGBColorSpace, 4) };
    const plates = new MeshStandardMaterial({ map: this.numbers.picture, transparent: true, roughness: 0.4, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const n = drivers.length;
    this.frames = drivers.map(() => new Matrix4());
    this.bodies = drivers.map(({ livery }, i) => {
      const mesh = new Mesh(this.coat(livery).setAttribute('_ao', open), i === 0 ? paint : drawn);
      mesh.name = `Kart${i}`;
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.matrixAutoUpdate = false;
      mesh.frustumCulled = false;
      // Upper row: in the colours of the car. Lower row: plain white, for the black seat.
      const plate = (w: number, h: number, row: number): PlaneGeometry => {
        const g = new PlaneGeometry(w, h);
        const uv = g.attributes.uv!;
        for (let k = 0; k < uv.count; k++) uv.setXY(k, (uv.getX(k) + i) / n, (uv.getY(k) + row) / 2);
        return g;
      };
      const decal = new Mesh(mergeGeometries([
        plate(0.23, 0.23, 1).rotateX(-Math.PI / 2 + 0.47).translate(0, 0.54, 0.525),
        plate(0.27, 0.27, 0).rotateY(Math.PI).rotateX(BACK.lean).translate(0, 0.63, -0.642),
      ]), plates);
      decal.name = `KartNumber${i}`;
      decal.frustumCulled = false;
      mesh.add(decal);
      return mesh;
    });
    this.wheels = new InstancedMesh(wheel(), paint, n * 4);
    this.wheels.name = 'KartWheels';
    const grip = dye(new TorusGeometry(STEERING.radius, 0.0135, 6, 22), new Color(0x17181b), [0.7, 0, STUFF.plain]);
    const spokes = [0, 2.2, -2.2].map((a) => dye(new BoxGeometry(0.03, STEERING.radius, 0.008).translate(0, -STEERING.radius / 2, 0).rotateZ(a), new Color(0x9a9ea4), [0.35, 0.8, STUFF.metal]));
    this.steering = new InstancedMesh(mergeGeometries([grip, ...spokes, dye(new CylinderGeometry(0.035, 0.035, 0.03, 16).rotateX(Math.PI / 2), new Color(0xc79a3b), [0.35, 0.5, STUFF.plain])]), paint, n);
    openAir(this.steering.geometry, 0.62);
    this.steering.name = 'KartSteering';
    this.lamps = new InstancedMesh(new PlaneGeometry(0.5, 0.5).rotateY(Math.PI).rotateX(BACK.lean).translate(BACK.lamp.x, BACK.lamp.y, BACK.lamp.z), KartField.lamp(), n);
    this.lamps.name = 'KartLamps';
    this.lamps.frustumCulled = false;
    drivers.forEach((_, i) => this.lamps.setColorAt(i, this.red.setRGB(1, 0, 0)));
    for (const mesh of [this.wheels, this.steering]) {
      mesh.instanceMatrix.setUsage(DynamicDrawUsage);
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.frustumCulled = false;
    }
    this.people = [new People('near', 1), new People(detailed ? 'near' : 'far', n - 1)];
    inked(this.people[1].mesh.material as MeshStandardMaterial, this.ink);
    this.dress = KartField.suits(drivers);
    const pose = (): Pose => ({ x: 0, y: 0, z: 0, yaw: 0, s: 0, lat: 0 });
    this.before = drivers.map(pose);
    this.now = drivers.map(pose);
    [this.pitch, this.roll, this.spin, this.wheelTurn] = [new Float32Array(n), new Float32Array(n), new Float32Array(n), new Float32Array(n)];
    [this.leans, this.lifts] = [new Float32Array(n), new Float32Array(n)];
    this.group.add(...this.bodies, this.wheels, this.steering, this.lamps, this.contact.mesh, ...this.people.map((p) => p.mesh));
    KartField.seat(this.stance);
  }

  /** The parts in the colours of a car. */
  private coat(livery: LiveryId): BufferGeometry {
    const { body, secondary, accent } = LIVERIES[livery].coats;
    const colours: Record<Slot, Color> = {
      go: new Color(0x1f9d4c), stop: new Color(0xc23a1e), led: new Color(0xffffff).multiplyScalar(3), paint: new Color(body.color), second: new Color(secondary.color), accent: new Color(accent.color),
      frame: new Color(0x2c2f34), plastic: new Color(0x16181b), metal: new Color(0x9a9ea4), seat: new Color(0x1d1f23),
    };
    return mergeGeometries(this.parts.map(([g, slot]) => dye(g, colours[slot], FINISH[slot])));
  }

  private static suits(drivers: readonly KartDriver[]): Dress[] {
    const brands = [BRAND.brace, BRAND.stance, BRAND.flavie, BRAND.hendrix, BRAND.kimchi, BRAND.millbrooks];
    return drivers.map(({ livery }, i) => {
      const l = LIVERIES[livery];
      return { suit: new Color(l.coats.body.color), sleeves: new Color(l.coats.accent.color), helmet: new Color(l.helmet), skin: new Color(SKINS[i % SKINS.length]), brand: brands[i % brands.length]! };
    });
  }

  /** Other people in the karts, in their own colours and with their own numbers. */
  redress(drivers: readonly KartDriver[]): void {
    const { worn, bodies, numbers } = this;
    if (drivers.every((d, i) => d.livery === worn[i]!.livery && d.number === worn[i]!.number)) return;
    drivers.forEach(({ livery }, i) => {
      if (livery === worn[i]!.livery) return;
      const { geometry } = bodies[i]!;
      const coat = this.coat(livery);
      geometry.setAttribute('color', coat.attributes.color!);
    });
    this.worn = drivers;
    this.dress = KartField.suits(drivers);
    KartField.number(numbers.canvas, drivers);
    numbers.picture.refresh();
  }

  /** A disc with a bright ring, and a halo around it; the red of the instance colour is its strength. */
  private static lamp(): ShaderMaterial {
    return new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      vertexShader: /* glsl */ `
        varying vec2 vAt;
        varying float vPower;
        void main() {
          vAt = uv * 2.0 - 1.0;
          vPower = instanceColor.r;
          gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        varying vec2 vAt;
        varying float vPower;
        void main() {
          float r = length(vAt) * 0.25;
          float w = fwidth(r) + 0.002;
          float disc = 1.0 - smoothstep(0.052, 0.052 + w, r);
          float ring = smoothstep(0.026, 0.026 + w, r) * disc;
          float halo = exp(-r * 17.0) * (1.0 - smoothstep(0.18, 0.25, r));
          vec3 colour = vec3(1.0, 0.05, 0.035) * (disc * 0.45 + ring * 1.5 + halo * 0.22) * vPower;
          gl_FragColor = vec4(colour, 1.0);
          #include <colorspace_fragment>
        }`,
    });
  }

  /** One square per kart: its number, outlined. */
  private static number(canvas: HTMLCanvasElement, drivers: readonly KartDriver[]): void {
    const g = canvas.getContext('2d')!;
    g.clearRect(0, 0, canvas.width, canvas.height);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    drivers.forEach(({ livery, number }, i) => {
      const { fill, outline } = LIVERIES[livery].numberInk;
      const text = String(number);
      g.font = `italic 900 ${text.length > 2 ? 130 : 180}px "Helvetica Neue", Arial, sans-serif`;
      g.lineWidth = 26;
      g.strokeStyle = outline;
      g.fillStyle = fill;
      g.strokeText(text, 256 * i + 124, 136, 220);
      g.fillText(text, 256 * i + 124, 136, 220);
      g.font = `900 ${text.length > 2 ? 130 : 180}px "Helvetica Neue", Arial, sans-serif`;
      g.fillStyle = '#f2f3f4';
      g.fillText(text, 256 * i + 128, 392, 220);
    });
  }

  /** A kart with its driver as one plain shape, for the ghost. */
  static outline(): BufferGeometry {
    const bare = (g: BufferGeometry): BufferGeometry => {
      const n = g.attributes.position!.count;
      const out = new BufferGeometry();
      out.setAttribute('position', g.attributes.position!);
      out.setAttribute('normal', g.attributes.normal!);
      out.setIndex(g.index ?? Array.from({ length: n }, (_, i) => i));
      return out;
    };
    const wheels = [1, -1].flatMap((side) => [WHEEL.front, WHEEL.rear].map(({ x, z, r, wide }) => wheel().scale(wide, r, r).translate(side * x, r, z)));
    const stance = KartField.seat(new Stance());
    stance.hands.forEach((hand, k) => hand.set((k === 0 ? 1 : -1) * STEERING.radius, 0, 0).add(STEERING.at));
    return mergeGeometries([...chassis().map(([g]) => g), ...wheels, statue('far', stance).geometry].map(bare));
  }

  /** Sits in the seat with the feet on the pedals. */
  private static seat(s: Stance): Stance {
    s.seated = true;
    s.at.set(0, 0, -0.29);
    s.hip = 0.215;
    s.lean = -0.2;
    s.nod = 0.12;
    s.elbows = 0.75;
    s.ankles[0].set(0.17, 0.15, 0.64);
    s.ankles[1].set(-0.17, 0.15, 0.64);
    s.heels[0] = s.heels[1] = -0.7;
    return s;
  }

  /** Remembers where the karts were; call before every step of the simulation. */
  remember(karts: readonly Kart[]): void {
    karts.forEach((kart, i) => KartField.copy(kart, this.before[i]!));
  }

  /** After a jump to another place nothing may be drawn in between. */
  settle(karts: readonly Kart[]): void {
    this.remember(karts);
    this.pitch.fill(0);
    this.roll.fill(0);
    this.leans.fill(0);
    this.lifts.fill(0);
  }

  private static copy(kart: Kart, out: Pose): void {
    out.x = kart.x;
    out.y = kart.y;
    out.z = kart.z;
    out.yaw = kart.yaw;
    out.s = kart.place.s;
    out.lat = kart.place.lat;
  }

  /**
   * Puts everything where it is now. `hidden` leaves the first driver out, for the view from the helmet. Karts right in front
   * of the camera at `eye` are left out too: they would fill the screen.
   */
  update(dt: number, alpha: number, karts: readonly Kart[], count: number, hidden: boolean, eye: Vector3): void {
    const { m, local, q, e, at, size, stance, people } = this;
    for (const p of people) p.begin();
    this.contact.begin();
    karts.forEach((kart, i) => {
      const mesh = this.bodies[i]!;
      mesh.visible = i < count;
      if (i >= count) return;
      KartField.copy(kart, this.now[i]!);
      const a = this.before[i]!;
      const b = this.now[i]!;
      const turn = Math.atan2(Math.sin(b.yaw - a.yaw), Math.cos(b.yaw - a.yaw));
      const yaw = a.yaw + turn * alpha;
      const { spot } = kart;
      const along = Math.sin(yaw) * spot.tx + Math.cos(yaw) * spot.tz;
      const aside = Math.cos(yaw) * spot.tx - Math.sin(yaw) * spot.tz;
      const slope = kart.airborne ? this.pitch[i]! * (1 - dt * 1.5) : -Math.atan(spot.slope * along + spot.bank * aside);
      this.pitch[i] = this.pitch[i]! + (slope - this.pitch[i]!) * (1 - Math.exp(-dt * 22));
      // A positive bend goes to the right.
      const pull = kart.bend * kart.speed * kart.speed;
      // No springs: only the frame gives a little, more so in a slide.
      const lean = MathUtils.clamp(pull * -0.0021, -0.035, 0.035) + (kart.airborne ? 0 : Math.atan(spot.slope * aside - spot.bank * along));
      this.roll[i] = this.roll[i]! + (lean - this.roll[i]!) * (1 - Math.exp(-dt * 9));
      // Nose up and over, slow at the beginning and at the end.
      const over = MathUtils.smoothstep(kart.flip / kart.turn, 0, 1) * Math.PI * 2;
      e.set(this.pitch[i]! - over, yaw, this.roll[i]!);
      at.set(MathUtils.lerp(a.x, b.x, alpha), MathUtils.lerp(a.y, b.y, alpha), MathUtils.lerp(a.z, b.z, alpha));
      // No springs, so every stone goes straight into the frame.
      const rough = kart.airborne ? 0 : roughness(kart.track, kart.place.s) * MathUtils.smoothstep(kart.speed, 1, 12);
      let hop = 0;
      if (rough > 0) {
        const s = a.s + kart.track.between(a.s, b.s) * alpha;
        const [left, right, ahead] = [unevenness(s, b.lat - 0.6), unevenness(s, b.lat + 0.6), unevenness(s + 1.05, b.lat)];
        hop = rough * 0.009 * (1 + 0.5 * (left + right));
        at.y += hop;
        e.z += rough * 0.0075 * (left - right);
        e.x -= rough * 0.006 * (ahead - 0.5 * (left + right));
      }
      if (i === 0) this.hop = hop;
      q.setFromEuler(e);
      // It turns round the driver, not round the wheels.
      if (over > 0) at.add(this.hub.set(0, 0.45, 0).applyQuaternion(q).multiplyScalar(-1)).setY(at.y + 0.45);
      // The body goes with the bend.
      const inward = kart.airborne || kart.looping ? 0 : MathUtils.clamp(-pull / 17, -1, 1);
      this.leans[i] = this.leans[i]! + (inward * 0.38 - this.leans[i]!) * (1 - Math.exp(-dt * 7));
      // A kart has no differential: hard in a bend it turns on three wheels, with the inner one at the back off the ground.
      const light = over > 0 || kart.airborne || kart.looping ? 0 : -Math.sign(pull) * MathUtils.smoothstep(Math.abs(pull), 9, 16.5);
      this.lifts[i] = this.lifts[i]! + (light - this.lifts[i]!) * (1 - Math.exp(-dt * 8));
      const lift = this.lifts[i]!;
      const frame = this.frames[i]!.compose(at, q, size.set(1, 1, 1));
      this.flat.copy(frame);
      // It tips over the outer wheels, and a little over the front one.
      if (Math.abs(lift) > 0.004) frame.multiply(m.makeTranslation(-Math.sign(lift) * WHEEL.rear.x, 0, WHEEL.front.z)).multiply(m.makeRotationFromEuler(e.set(Math.abs(lift) * TIP.nose, 0, lift * TIP.side))).multiply(m.makeTranslation(Math.sign(lift) * WHEEL.rear.x, 0, -WHEEL.front.z));
      if (kart.looping) {
        // The road says how the kart lies.
        const { track } = kart;
        const s = a.s + track.between(a.s, b.s) * alpha;
        track.frame(s, MathUtils.lerp(a.lat, b.lat, alpha), 0, frame).multiply(m.makeRotationY(yaw - Math.atan2(spot.tx, spot.tz)));
        at.setFromMatrixPosition(frame);
        this.pitch[i] = 0;
      }
      const gone = i > 0 && (kart.absent || this.apart(kart.place.s));
      if (gone) frame.copy(NOWHERE);
      if (gone || (i > 0 && at.distanceToSquared(eye) < (hidden ? 0.6 : 6.5))) {
        mesh.visible = false;
        for (let w = 0; w < 4; w++) this.wheels.setMatrixAt(i * 4 + w, NOWHERE);
        this.steering.setMatrixAt(i, NOWHERE);
        this.lamps.setMatrixAt(i, NOWHERE);
        return;
      }
      mesh.matrix.copy(frame);
      mesh.matrixWorldNeedsUpdate = true;
      this.lamps.setMatrixAt(i, frame);
      if (!kart.airborne && over === 0) this.contact.add(this.flat);
      this.lamps.setColorAt(i, this.red.setRGB(kart.brake > 0.15 || kart.speed < 0.5 ? 2.2 : 0.75, 0, 0));

      // The front wheels follow the bend, and point against a slide.
      const lock = MathUtils.clamp(Math.atan(kart.bend * 1.06) + kart.steer * 0.1 - kart.slip * 0.9, -0.55, 0.55);
      this.wheelTurn[i] = this.wheelTurn[i]! + (lock - this.wheelTurn[i]!) * (1 - Math.exp(-dt * 16));
      this.spin[i] = (this.spin[i]! + (kart.speed / WHEEL.rear.r) * dt) % (Math.PI * 2);
      for (let w = 0; w < 4; w++) {
        const front = w < 2;
        const side = w % 2 === 0 ? 1 : -1;
        const { x, z, r, wide } = front ? WHEEL.front : WHEEL.rear;
        e.set(this.spin[i]!, front ? -this.wheelTurn[i]! : 0, 0);
        // The front one inside is steered down to the ground again.
        const sunk = front && side === Math.sign(lift) ? Math.abs(lift) * TIP.side * 2 * x : 0;
        local.compose(at.set(side * x, r - sunk, z), q.setFromEuler(e), size.set(wide, r, r));
        this.wheels.setMatrixAt(i * 4 + w, m.multiplyMatrices(frame, local));
      }
      const hands = -this.wheelTurn[i]! * 2.2;
      e.set(STEERING.tilt, 0, 0);
      q.setFromEuler(e);
      local.compose(STEERING.at, q, size.set(1, 1, 1));
      m.makeRotationZ(-hands);
      local.multiply(m);
      this.steering.setMatrixAt(i, m.multiplyMatrices(frame, local));
      stance.hands.forEach((hand, k) => {
        const side = k === 0 ? 1 : -1;
        const angle = -hands;
        hand.set(side * STEERING.radius * Math.cos(angle), side * STEERING.radius * Math.sin(angle), 0.01).applyQuaternion(q).add(STEERING.at);
      });
      stance.look = MathUtils.clamp(-kart.bend * 3 - kart.slip * 0.8, -0.6, 0.6);
      if (i === 0 && hidden) return;
      stance.aside = this.leans[i]!;
      people[i === 0 ? 0 : 1].add(frame, stance, this.dress[i]!);
    });
    for (const p of people) p.end();
    this.contact.end(0);
    this.wheels.count = count * 4;
    this.steering.count = this.lamps.count = count;
    this.lamps.instanceMatrix.needsUpdate = this.lamps.instanceColor!.needsUpdate = true;
    this.wheels.instanceMatrix.needsUpdate = this.steering.instanceMatrix.needsUpdate = true;
  }
}
