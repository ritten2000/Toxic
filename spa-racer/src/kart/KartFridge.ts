import type { DataTexture, Object3D } from 'three';
import { BoxGeometry, type BufferGeometry, CapsuleGeometry, ConeGeometry, CylinderGeometry, ExtrudeGeometry, IcosahedronGeometry, LatheGeometry, Matrix4, Mesh, MeshStandardMaterial, Path, PlaneGeometry, Shape, SphereGeometry, SRGBColorSpace, Vector2 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Picture } from '../core/Picture.ts';
import { Batter, CRUST, place, type Skin, SKIN, then } from './KartBatter.ts';
import { bowler, chips } from './KartFolly.ts';
import { HALF_WIDTH, KartTrack } from './KartTrack.ts';

const ENAMEL: Skin = [0.22, 0, 0];
/** The white inside, which does not rust. */
const PLASTIC: Skin = [0.27, 0, 0];
const CHROME: Skin = [0.16, 0.9, 0];
const [MINT, SILVER] = [0x86b9ab, 0xd6d8da] as const;
/** Half as wide as the refrigerator is, how high, how deep, and where the freezer compartment ends. */
const [W, H, D, SPLIT] = [9.2, 19.5, 9, 7.9] as const;

function rounded(shape: Shape | Path, w: number, y0: number, y1: number, r0: number, r1: number): void {
  shape.moveTo(-w + r0, y0);
  shape.lineTo(w - r0, y0);
  if (r0 > 0) shape.absarc(w - r0, y0 + r0, r0, -Math.PI / 2, 0, false);
  shape.lineTo(w, y1 - r1);
  shape.absarc(w - r1, y1 - r1, r1, 0, Math.PI / 2, false);
  shape.lineTo(-w + r1, y1);
  shape.absarc(-w + r1, y1 - r1, r1, Math.PI / 2, Math.PI, false);
  shape.lineTo(-w, y0 + r0);
  if (r0 > 0) shape.absarc(-w + r0, y0 + r0, r0, Math.PI, Math.PI * 1.5, false);
  shape.closePath();
}

/** An egg, an ice lolly and a bottle; each stands on its foot. */
function lolly(b: Batter, m: Matrix4, h: number, colours: readonly [number, number]): void {
  const r = h * 0.17;
  b.add(new BoxGeometry(h * 0.09, h * 0.36, h * 0.045).translate(0, h * 0.18, 0), 0xc99a5c, SKIN.wood, m);
  for (const [k, colour] of colours.entries()) {
    const body = new CapsuleGeometry(r, h * 0.36, 6, 14).scale(1, 1, 0.55).translate(0, h * 0.63 + k * h * 0.012, 0);
    if (k === 1) body.scale(1.03, 0.62, 1.05).translate(0, h * 0.37, 0);
    b.add(body, colour, SKIN.ice, m);
  }
  for (const x of [-0.5, 0.5]) b.add(new CapsuleGeometry(r * 0.17, h * 0.3, 4, 8).translate(x * r, h * 0.62, r * 0.5), colours[0], SKIN.ice, m);
}

function bottle(b: Batter, m: Matrix4, h: number, glass: number, label: number): void {
  const line = ([[0, 0], [0.13, 0], [0.145, 0.03], [0.145, 0.52], [0.12, 0.62], [0.055, 0.74], [0.05, 0.93], [0.062, 0.94], [0.06, 0.98], [0, 0.98]] as const).map(([r, y]) => new Vector2(r * h, y * h));
  b.add(new LatheGeometry(line, 20), glass, [0.1, 0, 0], m);
  b.add(new CylinderGeometry(0.149 * h, 0.149 * h, h * 0.24, 20, 1, true).translate(0, h * 0.3, 0), label, [0.7, 0, 0], m);
  b.add(new CylinderGeometry(0.066 * h, 0.07 * h, h * 0.05, 14).translate(0, h * 0.98, 0), 0xc23a2c, CHROME, m);
}

/** The refrigerator that somebody left open in the wood: the road drives into its freezer. The foot of the front is the origin, +Z looks at who comes. */
function cabinet(b: Batter, m: Matrix4, wide: number, high: number, open: boolean): void {
  /** A plate as large as the front, with the hole for the road in it. */
  const plate = (half: number, tall: number): Shape => {
    const shape = new Shape();
    rounded(shape, W, -3, H, 0, 3);
    const hole = new Path();
    hole.moveTo(-half, -3);
    hole.lineTo(-half, tall - 1.6);
    hole.absarc(-half + 1.6, tall - 1.6, 1.6, Math.PI, Math.PI / 2, true);
    hole.lineTo(half - 1.6, tall);
    hole.absarc(half - 1.6, tall - 1.6, 1.6, Math.PI / 2, 0, true);
    hole.lineTo(half, -3);
    hole.closePath();
    shape.holes.push(hole);
    return shape;
  };
  // The front is a plate; behind it there is room for the frost.
  b.add(new ExtrudeGeometry(plate(wide, high), { depth: 1, bevelEnabled: true, bevelSize: 0.4, bevelThickness: 0.4, bevelSegments: 4, curveSegments: 10 }).translate(0, 0, -1), MINT, ENAMEL, m);
  b.add(new ExtrudeGeometry(plate(wide + 1.5, high + 1), { depth: D - 1, bevelEnabled: true, bevelSize: 0.4, bevelThickness: 0.4, bevelSegments: 4, curveSegments: 10 }).translate(0, 0, -D), MINT, ENAMEL, m);
  // White plastic round the opening, with the rubber of the door on it.
  const lining = new Shape();
  rounded(lining, W - 0.7, -3, SPLIT, 0, 1.4);
  lining.holes.push(...plate(wide, high).holes);
  b.add(new ExtrudeGeometry(lining, { depth: 0.3, bevelEnabled: false }).translate(0, 0, 0.45), 0xf4f4f0, PLASTIC, m);
  // The door of the refrigerator above it, shut, with its handle.
  const door = new Shape();
  rounded(door, W - 0.15, SPLIT + 0.5, H - 0.2, 0.9, 2.8);
  b.add(new ExtrudeGeometry(door, { depth: 1.2, bevelEnabled: true, bevelSize: 0.35, bevelThickness: 0.35, bevelSegments: 4, curveSegments: 10 }).translate(0, 0, 0.75), MINT, ENAMEL, m);
  b.add(new CapsuleGeometry(0.32, 3.8, 6, 12).translate(W - 2, 13.6, 3.1), SILVER, CHROME, m);
  for (const y of [11.9, 15.3]) b.add(new CylinderGeometry(0.28, 0.4, 1, 12).rotateX(Math.PI / 2).translate(W - 2, y, 2.6), SILVER, CHROME, m);
  for (const y of [SPLIT + 1.4, SPLIT + 1.85, SPLIT + 2.3]) b.add(new CapsuleGeometry(0.09, 13.6, 4, 8).rotateZ(Math.PI / 2).translate(-0.6, y, 2.35), SILVER, CHROME, m);
  // Magnets, and a hat on top of it all.
  for (const [x, y, c] of [[-5.4, 12.9, 0xd23c2c], [-3.5, 13, 0xe8b631], [-7, 11.6, 0x2f6fb0]] as const) b.add(new CylinderGeometry(0.55, 0.55, 0.24, 18).rotateX(Math.PI / 2).translate(x, y, 2.4), c, ENAMEL, m);
  b.add(new BoxGeometry(2.5, 3, 0.05).rotateZ(0.06).translate(-4.4, 11.9, 2.34), 0xfaf6ea, [0.8, 0, 0], m);
  bowler(b, then(m, place(3, H + 0.4, -D / 2, 0.3)), 2.6);
  for (const x of [-W + 1.4, W - 1.4]) b.add(new CylinderGeometry(0.6, 0.75, 0.9, 12).translate(x, 0.1, -0.6), 0x2a2c2e, SKIN.iron, m);
  if (!open) return;

  // The door of the freezer stands open to the left, with everything that belongs in a door.
  const hinge = then(m, place(-W + 0.3, 0.35, 0.9), new Matrix4().makeRotationY(-1.95));
  const slab = new Shape();
  rounded(slab, W - 0.9, 0, SPLIT - 0.35, 0.8, 1.2);
  b.add(new ExtrudeGeometry(slab, { depth: 1.1, bevelEnabled: true, bevelSize: 0.3, bevelThickness: 0.3, bevelSegments: 3 }).translate(W - 0.7, 0, 0.1), MINT, ENAMEL, hinge);
  const inner = new Shape();
  rounded(inner, W - 1.5, 0.7, SPLIT - 1, 0.5, 0.9);
  b.add(new ExtrudeGeometry(inner, { depth: 0.3, bevelEnabled: false }).translate(W - 0.7, 0, -0.42), 0xf6f6f2, PLASTIC, hinge);
  b.add(new CapsuleGeometry(0.26, 3, 6, 12).translate(W * 2 - 2.4, 5, 2.1), SILVER, CHROME, hinge);
  for (const y of [0.9, 4.6]) {
    b.add(new BoxGeometry(W * 2 - 3.6, 0.22, 2).translate(W - 0.7, y, -1.3), 0xeaf1f3, PLASTIC, hinge);
    for (const up of [0.55, 1.05]) b.add(new CapsuleGeometry(0.09, W * 2 - 3.8, 4, 8).rotateZ(Math.PI / 2).translate(W - 0.7, y + up, -2.25), SILVER, CHROME, hinge);
  }
  for (const [k, x] of [2.4, 4.6, 6.8].entries()) bottle(b, then(hinge, place(x, 1, -1.35)), 3.4, [0x23492a, 0x6b3a12, 0x2f5f3a][k]!, [0xf0e6cf, 0xe2b23a, 0xf0e6cf][k]!);
  chips(b, then(hinge, place(10, 1, -1.35)), 1.7);
  for (let k = 0; k < 6; k++) b.add(new SphereGeometry(0.62, 16, 12).scale(1, 1.28, 1).translate(2.2 + k * 1.45, 5.5, -1.3), k % 3 === 1 ? 0xf3ece0 : 0xd8a67c, [0.55, 0, 0], hinge);
  for (const x of [12.2, 14]) lolly(b, then(hinge, place(x, 1, -1.3)), 3, x > 13 ? [0xe85d8a, 0xf6efe2] : [0x53b7d8, 0xd9402f]);
}

/** The ice tunnel is the freezer of a refrigerator; what one passes was put there long ago. */
export function buildFridge(track: KartTrack, grain: DataTexture, time: { value: number }, wide: number, high: number): Object3D[] {
  const b = new Batter();
  const spot = KartTrack.createSpot();
  const at = (s: number, lat: number, y = 0, back = false): Matrix4 => {
    track.sample(s, spot);
    return place(spot.x - spot.tz * lat, spot.y + y, spot.z + spot.tx * lat, Math.atan2(-spot.tx, -spot.tz) + (back ? Math.PI : 0));
  };
  const [from, to] = track.ice;
  cabinet(b, at(from - 1, 0), wide - 0.15, high - 0.05, true);
  cabinet(b, at(to + 1, 0, 0, true), wide - 0.15, high - 0.05, false);

  const frozen: BufferGeometry[] = [];
  const block = (m: Matrix4, r: number, w: number, h: number): void => {
    const g = new IcosahedronGeometry(r, 1).scale(w, h, w * 0.7);
    frozen.push(g.applyMatrix4(m));
  };
  const PAIRS = [[0xe85d8a, 0xf6efe2], [0x53b7d8, 0xd9402f], [0xf0a12c, 0x7a3a18], [0x7fc24a, 0xf4e38c]] as const;
  let k = 0;
  for (let s = from + 9; s < to - 8; s += 8.5, k++) {
    const side = k % 2 === 0 ? 1 : -1;
    // Along the wall, turned to who comes by.
    const m = then(at(s, side * (HALF_WIDTH + 1.05)), new Matrix4().makeRotationY(-side * 0.75));
    if (k % 4 === 0) {
      block(then(m, place(0, 1.5, 0)), 1.5, 0.9, 1.15);
      bowler(b, then(m, place(0, 1.5, 0.1)), 0.62);
    } else if (k % 4 === 1) for (const x of [-0.75, 0.75]) lolly(b, then(m, place(x, 0, x * 0.3), new Matrix4().makeRotationZ(-x * 0.12)), 3.4, PAIRS[(k + (x > 0 ? 1 : 0)) % 4]!);
    else if (k % 4 === 2) {
      block(then(m, place(0, 1.4, 0)), 1.5, 1, 1.05);
      chips(b, then(m, place(0, 0.7, 0)), 1);
    } else {
      block(then(m, place(0, 1.6, 0)), 1.6, 0.95, 1.1);
      b.waffle(then(m, place(0, 1.6, 0.1)), 1.4, 2.1, 0.32, { cols: 4, rows: 6, crust: CRUST.brussels, pit: 0.08 });
    }
    // More lollies hang from the frost on the roof.
    if (k % 2 === 1) lolly(b, then(at(s + 4, -side * 2.6, high - 0.55), new Matrix4().makeRotationZ(Math.PI)), 1.9, PAIRS[(k >> 1) % 4]!);
  }
  // Rails of a drawer under the frost, and cones of ice on them.
  for (let s = from + 3; s < to; s += 6) for (const lat of [-3.6, 3.6]) b.add(new ConeGeometry(0.16, 0.8, 7).rotateX(Math.PI).translate(0, high - 1.6, 0), 0xcfeaf5, SKIN.ice, at(s, lat));
  const built = b.build(grain, time);
  // Enamel that has stood in the rain for years: rust where it chipped, streaks below it, moss at its feet.
  const old = built[1]!.material as MeshStandardMaterial;
  const bake = old.onBeforeCompile.bind(old);
  old.onBeforeCompile = (shader, renderer) => {
    bake(shader, renderer);
    shader.fragmentShader = shader.fragmentShader
      .replace('float powder = step(0.95, vSkin.x);', /* glsl */ `float powder = step(0.95, vSkin.x);
          float enamel = step(0.2, vSkin.x) * step(vSkin.x, 0.24) * step(vSkin.y, 0.1);
          float chip = texture2D(uGrain, across * 0.17 + 0.2).r * 0.62 + texture2D(uGrain, across * 0.71).r * 0.38;
          float low = smoothstep(4.5, 0.0, vCake.y);
          float rust = enamel * smoothstep(0.68 - 0.1 * low, 0.7 - 0.1 * low, chip);
          float upright_ = step(facing.y, max(facing.x, facing.z));
          float drip = enamel * upright_ * smoothstep(0.56, 0.74, texture2D(uGrain, vec2(across.x * 0.55, across.y * 0.035)).r) * (0.35 + 0.65 * low);
          float moss = enamel * smoothstep(0.42, 0.62, texture2D(uGrain, across * 0.33).r + 0.5 * smoothstep(1.6, 0.0, vCake.y) - 0.18) * smoothstep(2.4, 0.3, vCake.y);
          diffuseColor.rgb *= 1.0 - 0.16 * enamel * lumps.z;
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.32, 0.15, 0.06), 0.42 * drip);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.2, 0.075, 0.025) * (0.6 + 0.8 * pocks.z), rust);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.1, 0.14, 0.035), 0.8 * moss);`)
      .replace('float roughnessFactor = clamp(', 'float roughnessFactor = clamp(0.6 * max(rust, moss) + 0.2 * drip + ');
  };
  old.customProgramCacheKey = () => 'fridge';
  built.forEach((mesh, i) => (mesh.name = ['FridgeWaffles', 'Fridge', 'FridgeLamps'][i]!));

  const ice = new Mesh(mergeGeometries(frozen.map((g) => {
    g.computeVertexNormals();
    return g;
  })), new MeshStandardMaterial({ color: 0xa6dcf0, roughness: 0.08, transparent: true, opacity: 0.42, emissive: 0x2a7ea6, emissiveIntensity: 0.35, flatShading: true, depthWrite: false }));
  ice.name = 'IceBlocks';

  const c = document.createElement('canvas');
  [c.width, c.height] = [1024, 200];
  const g = c.getContext('2d')!;
  g.clearRect(0, 0, 1024, 200);
  g.font = 'italic 700 150px Georgia, "Times New Roman", serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineWidth = 14;
  g.strokeStyle = '#3d4a4a';
  g.strokeText('Diepvries', 512, 104);
  const shine = g.createLinearGradient(0, 30, 0, 170);
  for (const [t, colour] of [[0, '#ffffff'], [0.48, '#c3cacc'], [0.52, '#7d878a'], [1, '#eef2f3']] as const) shine.addColorStop(t, colour);
  g.fillStyle = shine;
  g.fillText('Diepvries', 512, 104);
  const badge = new Mesh(new PlaneGeometry(10.5, 2.05), new MeshStandardMaterial({ map: new Picture(c, SRGBColorSpace, 8), alphaTest: 0.4, roughness: 0.3, metalness: 0.2 }));
  badge.applyMatrix4(then(at(from - 1, 0), place(-0.8, 16.2, 2.36)));
  badge.name = 'FridgeBadge';
  return [...built, ice, badge];
}
