import type { BufferGeometry, DataTexture, MeshStandardMaterial as Standard, Object3D, WebGLProgramParametersWithUniforms } from 'three';
import { BufferAttribute, CylinderGeometry, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, Quaternion, SphereGeometry, SRGBColorSpace, TorusGeometry, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Noise, WORLD_SEED } from '../core/Noise.ts';
import { Picture } from '../core/Picture.ts';
import { Batter, place, sheet, type Skin, SKIN, then } from './KartBatter.ts';
import { bowler } from './KartFolly.ts';
import type { KartShade } from './KartShade.ts';
import { SPROUTS } from './KartTrack.ts';
import { BUMP_GLSL } from './Sweep.ts';

const PIPE: Skin = [0.34, 0.75, 0];
const [STEEL, RIM] = [0x8d8f90, 0xb9b6ad] as const;
const { r: R, edge: EDGE } = SPROUTS;
/** Pieces across and along a leaf. */
const [NU, NV] = [14, 18] as const;

/** One leaf from its stalk (below) to its tip, with a pale nerve that branches; also as a relief. */
function leaf(noise: Noise): { readonly map: Picture; readonly relief: Picture } {
  const size = 512;
  const sheets = [0, 1].map(() => {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    return [c, c.getContext('2d')!] as const;
  }) as [readonly [HTMLCanvasElement, CanvasRenderingContext2D], readonly [HTMLCanvasElement, CanvasRenderingContext2D]];
  const [[colour, g], [height, h]] = sheets;
  const dot = g.createImageData(size, size);
  const up = h.createImageData(size, size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const [u, v] = [x / size, 1 - y / size];
    const cloud = 0.5 + 0.5 * noise.simplex2(u * 5, v * 5);
    const fine = 0.5 + 0.5 * noise.simplex2(u * 38 + 9, v * 38);
    const edge = Math.max(0, Math.abs(u - 0.5) * 2 - 0.8) / 0.2;
    // Paler towards the stalk, darker and bluer in the middle, a light rim.
    const pale = Math.min(1, Math.max(0, 1 - v * 2.3) * 0.75 + 0.3 * edge * edge + Math.max(0, v - 0.93) * 4);
    const k = 0.8 + 0.22 * cloud + 0.1 * fine;
    const i = (y * size + x) * 4;
    dot.data.set([(82 + 88 * pale) * k, (122 + 62 * pale) * k, (30 + 62 * pale) * k, 255], i);
    const lump = 90 + 46 * cloud + 14 * fine;
    up.data.set([lump, lump, lump, 255], i);
  }
  g.putImageData(dot, 0, 0);
  h.putImageData(up, 0, 0);
  g.lineCap = h.lineCap = 'round';
  const line = (x0: number, y0: number, cx: number, cy: number, x1: number, y1: number, wide: number, much: number): void => {
    for (const [ctx, style] of [[g, `rgb(206 220 150 / ${much})`], [h, `rgb(255 255 255 / ${much * 0.8})`]] as const) {
      ctx.strokeStyle = style;
      ctx.lineWidth = wide;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(cx, cy, x1, y1);
      ctx.stroke();
    }
  };
  for (const [wide, much] of [[17, 0.35], [10, 0.7], [5, 0.9]] as const) line(256, 512, 252, 260, 258, 18, wide, much);
  let n = 0;
  const dice = (): number => noise.hash(5200 + n++);
  for (let k = 0; k < 8; k++) for (const side of [-1, 1]) {
    const y = 478 - k * 56 - (side > 0 ? 24 : 0);
    const long = 235 * Math.sin(0.55 + k * 0.29);
    const [x1, y1] = [256 + side * long, y - 105 - 26 * dice()];
    line(256, y, 256 + side * long * 0.5, y - 26, x1, y1, 9 - k * 0.6, 0.4);
    line(256, y, 256 + side * long * 0.5, y - 26, x1, y1, 4.6 - k * 0.3, 0.85);
    for (let c = 1; c < 6; c++) {
      const t = c / 6;
      const [px, py] = [256 + side * long * t, y - 26 * 2 * t * (1 - t) - (y - y1) * t * t];
      for (const way of [-1, 1]) {
        const reach = 26 + 26 * dice();
        line(px, py, px + side * reach * 0.5, py - way * reach * 0.3, px + side * reach * 0.75, py - way * reach, 2, 0.45);
      }
    }
  }
  return { map: new Picture(colour, SRGBColorSpace, 8), relief: new Picture(height, '', 4) };
}

/** A sprout of radius 1 out of leaves that lie over one another, all from the stalk below. */
function sprout(noise: Noise): BufferGeometry {
  const parts: BufferGeometry[] = [];
  const [along, aside, out] = [new Vector3(), new Vector3(), new Vector3()];
  const wrap = (turn: number, reach: number, wide: number, up: number, curl: number, lean: number, seed: number): void => {
    const g = sheet(NU, NV, (u, v, p) => {
      const t = 0.12 + v * reach;
      const side = (u - 0.5) * 2;
      // Heart-shaped: narrow at the stalk, widest past the middle, a blunt tip.
      const w = wide * Math.sin(Math.PI * Math.min(1, 0.06 + 0.94 * v ** 0.72)) ** 0.62;
      const a = side * w;
      const m = turn + lean * v;
      along.set(Math.cos(m) * Math.sin(t), -Math.cos(t), Math.sin(m) * Math.sin(t));
      aside.set(-Math.sin(m), 0, Math.cos(m));
      out.copy(along).multiplyScalar(Math.cos(a)).addScaledVector(aside, Math.sin(a));
      const rim = Math.max(Math.abs(side) ** 6, v ** 9);
      const wave = noise.simplex2(out.x * 2.4 + seed, out.y * 2.4 + out.z * 1.9);
      const lift = up + 0.02 * wave + rim * (curl + 0.5 * curl * noise.simplex2(side * 2 + seed, v * 7)) + 0.012 * Math.exp(-((side / 0.06) ** 2)) * (1 - v);
      return p.copy(out).multiplyScalar(lift);
    });
    const uv = new Float32Array((NU + 1) * (NV + 1) * 2);
    for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) uv.set([i / NU, j / NV], (j * (NU + 1) + i) * 2);
    parts.push(g.setAttribute('uv', new BufferAttribute(uv, 2)));
  };
  // The heart, that shows between the tips, and three rows of leaves.
  for (let k = 0; k < 4; k++) wrap(k * 1.6 + 0.5, 3.2, 0.95, 0.93 + k * 0.006, 0.01, 0.2, k * 7);
  for (let k = 0; k < 5; k++) wrap(k * 1.257 + 0.2, 2.75, 0.92, 0.965 + k * 0.006, 0.018, 0.25, k * 5 + 40);
  for (let k = 0; k < 5; k++) wrap(k * 1.257 + 0.8, 2.2, 0.86, 1 + k * 0.006, 0.03, -0.18, k * 3 + 80);
  for (let k = 0; k < 4; k++) wrap(k * 1.571 + 0.1, 1.45, 0.8, 1.03 + k * 0.005, 0.1, 0.1, k * 9 + 120);
  return mergeGeometries(parts);
}

/** Where the nine middles are: a cube of iron atoms that stands on one of its points. */
export function atoms(): { readonly low: Vector3; readonly under: readonly Vector3[]; readonly over: readonly Vector3[]; readonly top: Vector3; readonly heart: Vector3 } {
  const { x, z, up } = SPROUTS;
  const [flat, step] = [EDGE * Math.sqrt(2 / 3), EDGE / Math.sqrt(3)];
  const ring = (turn: number, y: number): Vector3[] => [0, 1, 2].map((k) => new Vector3(x + Math.cos(turn + (k * Math.PI * 2) / 3) * flat, y, z + Math.sin(turn + (k * Math.PI * 2) / 3) * flat));
  // One of the lowest three hangs over the way out, one of the next three over the way in.
  return { low: new Vector3(x, up, z), under: ring(Math.PI, up + step), over: ring(0, up + step * 2), top: new Vector3(x, up + step * 3, z), heart: new Vector3(x, up + step * 1.5, z) };
}

/** The Spruitomium: an atom of iron, magnified until it turned out to be a sprout. The road goes through the lowest. */
export class KartSprouts {
  readonly parts: Object3D[] = [];

  constructor(grain: DataTexture, time: { value: number }, shade: KartShade) {
    const noise = new Noise(WORLD_SEED + 2207);
    const { low, under, over, top, heart } = atoms();
    const { map, relief } = leaf(noise);
    /** Waxy leaves: light comes through where they are thin, and dew lies on them. */
    const wax = (shader: WebGLProgramParametersWithUniforms): void => {
      shader.uniforms.uGrain = { value: grain };
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>\nuniform sampler2D uGrain;\n${BUMP_GLSL}`)
        .replace('#include <roughnessmap_fragment>', /* glsl */ `
          vec2 cell_ = vMapUv * vec2(34.0, 46.0);
          vec2 id_ = floor(cell_);
          vec2 seed_ = fract(sin(vec2(dot(id_, vec2(127.1, 311.7)), dot(id_, vec2(269.5, 183.3)))) * 43758.5453);
          vec2 drop_ = fract(cell_) - 0.25 - 0.5 * seed_;
          float size_ = 0.07 + 0.17 * seed_.x * seed_.y;
          float bead = (1.0 - smoothstep(size_ - 0.04, size_, length(drop_))) * step(0.52, seed_.x) * (1.0 - smoothstep(0.12, 0.45, fwidth(cell_.x)));
          float bloom_ = texture2D(uGrain, vMapUv * 1.7).r;
          diffuseColor.rgb *= mix(0.72 + 0.5 * bloom_, 0.6, bead);
          // Brown where a slug has been, and a pale bloom of wax.
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.2, 0.13, 0.04), 0.65 * smoothstep(0.66, 0.72, texture2D(uGrain, vMapUv * 0.9 + 0.31).r));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.5, 0.58, 0.46), 0.22 * smoothstep(0.5, 0.75, bloom_));
          float roughnessFactor = mix(0.34 + 0.34 * bloom_, 0.04, bead);`)
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(normal + bead * 2.2 * (dFdx(-vViewPosition) * drop_.x + dFdy(-vViewPosition) * drop_.y) / max(1e-4, length(fwidth(vViewPosition))));')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(0.55, 0.7, 0.2) * 0.22 * pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))), 2.0);');
    };
    const skin = (): Standard => {
      const material = new MeshStandardMaterial({ map, bumpMap: relief, bumpScale: 5, roughness: 0.5, side: 2 });
      material.onBeforeCompile = wax;
      material.customProgramCacheKey = () => 'sprout';
      return material;
    };
    const shape = sprout(noise);
    const high = [...under, ...over, top, heart];
    const many = new InstancedMesh(shape, skin(), high.length);
    const turned = (k: number): Quaternion => new Quaternion().setFromAxisAngle(new Vector3(Math.cos(k * 2.4), 0, Math.sin(k * 2.4)), 0.16 * (k % 3)).multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), k * 1.9));
    high.forEach((p, k) => many.setMatrixAt(k, new Matrix4().compose(p, turned(k), new Vector3(R, R, R))));
    many.name = 'Sprouts';
    // The lowest has a tunnel through it.
    const bored = skin();
    bored.onBeforeCompile = (shader) => {
      wax(shader);
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBore;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBore = (modelMatrix * vec4(position, 1.0)).xyz;');
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vBore;').replace('#include <map_fragment>', `if (length(vBore.yz - vec2(${SPROUTS.floor.toFixed(2)}, ${SPROUTS.z.toFixed(2)})) < ${(SPROUTS.hole + 0.1).toFixed(2)}) discard;\n#include <map_fragment>`);
    };
    bored.customProgramCacheKey = () => 'bored';
    const first = new Mesh(shape, bored);
    first.position.copy(low);
    first.scale.setScalar(R);
    first.name = 'SproutTunnel';
    this.parts.push(many, first);

    const b = new Batter();
    const porthole = (m: Matrix4, r: number): void => {
      b.add(new TorusGeometry(r, r * 0.2, 5, 14), RIM, PIPE, m);
      b.glass(new CylinderGeometry(r, r, 0.05, 18).rotateX(Math.PI / 2).applyMatrix4(m));
      for (const turn of [0, Math.PI / 2]) b.add(new CylinderGeometry(r * 0.07, r * 0.07, r * 2, 5).rotateZ(turn).translate(0, 0, 0.06), 0x3b3a36, SKIN.iron, m);
    };
    const facing = (at: Vector3, way: Vector3): Matrix4 => new Matrix4().compose(at, new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), way), new Vector3(1, 1, 1));
    // Windows all round every sprout.
    [...high, low].forEach((p, k) => {
      for (let c = 0; c < 7; c++) {
        const a = c * 2.4 + k;
        const y = -0.45 + 0.17 * ((c * 3 + k) % 7);
        const way = new Vector3(Math.cos(a) * Math.sqrt(1 - y * y), y, Math.sin(a) * Math.sqrt(1 - y * y));
        if (p === low && Math.abs(way.z) < 0.82) continue;
        porthole(facing(p.clone().addScaledVector(way, R * 1.075), way), c % 3 === 0 ? 0.95 : 0.7);
      }
    });
    // Tubes along the twelve edges, and from every corner to the heart.
    const tube = (from: Vector3, to: Vector3, r: number): void => {
      const way = to.clone().sub(from).normalize();
      const long = from.distanceTo(to) - R * 1.82;
      const foot = from.clone().addScaledVector(way, R * 0.91);
      const lie = new Matrix4().compose(foot, new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), way), new Vector3(1, 1, 1));
      b.add(new CylinderGeometry(r, r, long, 20, 1, true).translate(0, long / 2, 0), STEEL, PIPE, lie);
      for (const [y, thick, wide] of [[0.5, 0.7, 0.28], [1.1, 0.25, 0.14], [long / 3, 0.2, 0.06], [(long * 2) / 3, 0.2, 0.06], [long - 1.1, 0.25, 0.14], [long - 0.5, 0.7, 0.28]] as const) {
        b.add(new CylinderGeometry(r + wide, r + wide, thick, 20).translate(0, y, 0), RIM, PIPE, lie);
        if (wide > 0.1) for (let c = 0; c < 10; c++) b.add(new SphereGeometry(0.075, 5, 4).translate(Math.cos((c / 10) * Math.PI * 2) * (r + wide), y, Math.sin((c / 10) * Math.PI * 2) * (r + wide)), 0x6b6a66, PIPE, lie);
      }
      for (let c = 0; c < 4; c++) for (const side of [0, 2.1, 4.2]) porthole(then(lie, place(0, 1.9 + ((long - 3.8) * c) / 3, 0, side + c * 0.5), place(0, 0, r + 0.02)), 0.34);
    };
    under.forEach((p, k) => {
      tube(low, p, 1.5);
      // Every corner of this ring is an edge away from two of the next.
      for (const q of over) if (Math.abs(p.distanceTo(q) - EDGE) < 0.1) tube(p, q, 1.5);
      tube(heart, p, 1.25);
      tube(heart, over[k]!, 1.25);
      tube(over[k]!, top, 1.5);
    });
    tube(low, heart, 1.6);
    tube(heart, top, 1.6);
    // Two legs under each of the lowest three.
    for (const p of under) {
      const out = p.clone().sub(low).setY(0).normalize();
      const side = new Vector3(-out.z, 0, out.x);
      for (const way of [-1, 1]) {
        const foot = new Vector3(p.x, 0, p.z).addScaledVector(side, way * 9.5).addScaledVector(out, 1);
        const head = p.clone().addScaledVector(side, way * 3.5).setY(p.y - R * 0.85);
        const lie = new Matrix4().compose(foot, new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), head.clone().sub(foot).normalize()), new Vector3(1, 1, 1));
        const long = foot.distanceTo(head);
        b.add(new CylinderGeometry(0.55, 0.75, long, 14).translate(0, long / 2, 0), STEEL, PIPE, lie);
        for (const t of [0.04, 0.5, 0.96]) b.add(new CylinderGeometry(0.85, 0.85, 0.4, 14).translate(0, long * t, 0), RIM, PIPE, lie);
        b.add(new CylinderGeometry(1.5, 1.8, 0.7, 14).translate(foot.x, 0.35, foot.z), 0x9d9484, [0.85, 0, 0]);
      }
    }
    // The tunnel: a pipe with a thick rim at both ends and hoops of light in it.
    const bore = then(place(low.x, SPROUTS.floor, low.z), new Matrix4().makeRotationZ(Math.PI / 2));
    const half = R + 1.4;
    b.add(new CylinderGeometry(SPROUTS.hole, SPROUTS.hole, half * 2, 44, 1, true), STEEL, PIPE, bore);
    b.add(new CylinderGeometry(SPROUTS.hole + 0.55, SPROUTS.hole + 0.55, half * 2 - 0.3, 44, 1, true), STEEL, PIPE, bore);
    for (const end of [-1, 1]) {
      const ring = then(bore, new Matrix4().makeTranslation(0, end * half, 0), new Matrix4().makeRotationX(Math.PI / 2));
      b.add(new TorusGeometry(SPROUTS.hole + 0.28, 0.42, 10, 48), RIM, PIPE, ring);
      for (let k = 0; k < 28; k++) {
        const a = (k / 28) * Math.PI * 2;
        if (Math.cos(a) * SPROUTS.hole + SPROUTS.floor < 0.2) continue;
        b.add(new SphereGeometry(0.13, 7, 5).translate(end * (half + 0.36), SPROUTS.floor + Math.cos(a) * (SPROUTS.hole + 0.28), Math.sin(a) * (SPROUTS.hole + 0.28)), 0x55544f, PIPE, place(low.x, 0, low.z));
      }
    }
    for (let k = 0; k < 5; k++) b.glass(new TorusGeometry(SPROUTS.hole - 0.05, 0.07, 5, 44).applyMatrix4(then(bore, new Matrix4().makeTranslation(0, (k - 2) * 4, 0), new Matrix4().makeRotationX(Math.PI / 2))));
    bowler(b, then(place(top.x, top.y + R * 0.93, top.z, Math.PI / 2), new Matrix4().makeRotationX(-0.08)), 6.4);
    for (const [i, mesh] of b.build(grain, time).entries()) {
      if (i === 0) continue;
      mesh.name = ['', 'SproutSteel', 'SproutLamps'][i]!;
      this.parts.push(mesh);
    }
    for (const p of [...high, low]) shade.cast(Array.from({ length: 12 }, (_, k): readonly [number, number] => [p.x + Math.cos((k / 6) * Math.PI) * R * 0.9, p.z + Math.sin((k / 6) * Math.PI) * R * 0.9]), Math.max(0, p.y - R * 0.6), p.y + R * 0.6);
  }
}
