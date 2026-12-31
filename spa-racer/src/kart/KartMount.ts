import type { BufferGeometry, DataTexture, Object3D } from 'three';
import { BoxGeometry, ConeGeometry, CylinderGeometry, ExtrudeGeometry, Matrix4, Mesh, MeshStandardMaterial, Shape, SphereGeometry, TorusGeometry, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Batter, place, sheet, type Skin, SKIN, then } from './KartBatter.ts';
import type { KartBrussels } from './KartBrussels.ts';
import { bowler } from './KartFolly.ts';
import type { KartShade } from './KartShade.ts';
import { HALF_WIDTH, KartTrack } from './KartTrack.ts';
import { BUMP_GLSL } from './Sweep.ts';

const STONE: Skin = [0.86, 0, 0];
const GILT: Skin = [0.34, 0.55, 0];
const GRASS: Skin = [0.95, 0, 0];
const [PALE, WALL, LAWN, BOX, GOLD, IRON] = [0xe4d9c0, 0xc9bb9f, 0x5f7a2c, 0x2f4d20, 0xd9a53c, 0x24272b] as const;
/** Where the stairs beside the road begin and end, and how far the gardens go, metres from the middle of the road. */
const [INNER, STAIR, GARDEN] = [HALF_WIDTH + 0.75, 8.4, 19.5] as const;
const LEVEL = 15;

/** The hill of the arts: up behind the sprouts, under a clock that has lost its numbers, and down between gardens and fountains with the city below. */
export class KartMount {
  readonly parts: Object3D[] = [];

  constructor(track: KartTrack, { stone }: KartBrussels, grain: DataTexture, time: { value: number }, shade: KartShade) {
    const b = new Batter();
    const g = new Batter();
    const spot = KartTrack.createSpot();
    /** X to the right of the road, Z against the way one drives; the foot is at height 0. */
    const at = (s: number, lat = 0, y = 0): Matrix4 => {
      track.sample(s, spot);
      return place(spot.x - spot.tz * lat, y, spot.z + spot.tx * lat, Math.atan2(-spot.tx, -spot.tz));
    };
    const high = (s: number): number => track.sample(s, spot).y;
    const [from, to] = track.mount;
    const crest = track.summit + 7;

    // The way up: a rampart with a hedge on it.
    for (const side of [-1, 1]) {
      const strip = (lat0: number, y0: number | undefined, lat1: number, y1: number | undefined, colour: number, skin: Skin, into: Batter): void => {
        const steps = Math.round((crest - from) / 1.5);
        into.add(sheet(steps, 1, (u, v, out) => {
          track.sample(from + (crest - from) * u, spot);
          const [lat, up] = v < 0.5 ? [lat0, y0] : [lat1, y1];
          return out.set(spot.x - spot.tz * lat * side, up === undefined ? -0.1 : Math.max(-0.1, spot.y + up), spot.z + spot.tx * lat * side);
        }), colour, skin);
      };
      strip(HALF_WIDTH + 0.2, -0.05, 7.2, -0.05, PALE, STONE, b);
      strip(7.2, undefined, 7.2, 0.3, WALL, STONE, b);
      strip(7.2, 0.3, 6.9, 0.3, PALE, STONE, b);
      strip(6.75, 0.85, 5.7, 0.85, BOX, GRASS, g);
      strip(5.7, -0.05, 5.7, 0.85, BOX, GRASS, g);
      strip(6.75, -0.05, 6.75, 0.85, BOX, GRASS, g);
      for (let s = from + 14; s < crest - 6; s += 9) {
        const y = high(s);
        if (y < 0.6) continue;
        b.add(new BoxGeometry(0.6, y + 0.9, 0.9).translate(0, (y + 0.9) / 2 - 0.1, 0), PALE, STONE, at(s, side * 7.25));
        b.add(new SphereGeometry(0.4, 12, 9).translate(0, y + 1.15, 0), PALE, STONE, at(s, side * 7.25));
      }
    }

    // The way down: flights of steps along the road, gardens on terraces beside them.
    const lamps: Matrix4[] = [];
    const pools: BufferGeometry[] = [];
    const levels = Math.round((to - crest) / LEVEL);
    const long = (to - crest) / levels;
    for (const side of [-1, 1]) {
      const width = STAIR - INNER;
      for (let s = crest + 0.7; s < to; s += 1.4) {
        const y = high(s);
        if (y < 0.12) break;
        b.add(new BoxGeometry(width, y + 0.1, 1.42).translate(0, y / 2 - 0.05, 0), 0xd3c7ae, STONE, at(s, side * (INNER + width / 2)));
        b.add(new BoxGeometry(width, 0.05, 0.16).translate(0, y + 0.01, -0.64), 0xf0e8d5, STONE, at(s, side * (INNER + width / 2)));
      }
      for (let k = 0; k < levels; k++) {
        const s = crest + (k + 0.5) * long;
        const y = high(s) - 0.25;
        if (y < 0.5) continue;
        const wide = GARDEN - STAIR;
        const m = at(s, side * (STAIR + wide / 2));
        // Outwards is +X on either side.
        const e = side > 0 ? m : then(m, new Matrix4().makeScale(-1, 1, 1));
        const put = (into: Batter, shape: BufferGeometry, colour: number, skin: Skin): void => {
          if (side < 0) {
            // Mirrored: the corners go round the other way.
            shape.scale(-1, 1, 1);
            const index = shape.index;
            if (index) for (let t = 0; t < index.count; t += 3) {
              const [p, q] = [index.getX(t), index.getX(t + 1)];
              index.setX(t, q);
              index.setX(t + 1, p);
            }
          }
          into.add(shape, colour, skin, m);
        };
        put(b, new BoxGeometry(wide, y, long).translate(0, y / 2 - 0.02, 0), WALL, STONE);
        put(g, new BoxGeometry(wide - 0.9, 0.06, long - 0.9).translate(0, y + 0.02, 0), LAWN, GRASS);
        // A parapet round it, with an urn or a ball on every corner.
        put(b, new BoxGeometry(wide + 0.2, 0.9, 0.42).translate(0, y + 0.42, -long / 2 + 0.2), PALE, STONE);
        put(b, new BoxGeometry(0.42, 0.9, long).translate(wide / 2 - 0.2, y + 0.42, 0), PALE, STONE);
        put(b, new BoxGeometry(wide + 0.5, 0.14, 0.62).translate(0, y + 0.92, -long / 2 + 0.2), 0xf0e8d5, STONE);
        put(b, new BoxGeometry(0.62, 0.14, long).translate(wide / 2 - 0.2, y + 0.92, 0), 0xf0e8d5, STONE);
        for (let c = 0; c < 4 && y > 2; c++) put(b, new BoxGeometry(0.34, y, 0.7).translate(wide / 2 + 0.1, y / 2, (c - 1.5) * (long / 4)), PALE, STONE);
        for (const x of [-wide / 2 + 0.3, wide / 2 - 0.2]) {
          put(b, new CylinderGeometry(0.34, 0.2, 0.5, 12).translate(x, y + 1.24, -long / 2 + 0.2), PALE, STONE);
          put(g, new SphereGeometry(0.55, 12, 9).translate(x, y + 1.75, -long / 2 + 0.2), 0x3f6426, GRASS);
        }
        if (k % 2 === 0) {
          // A basin with three bowls, whose water runs over into the garden below.
          put(b, new CylinderGeometry(3.3, 3.4, 0.55, 28).translate(0, y + 0.27, 0), PALE, STONE);
          pools.push(new CylinderGeometry(3.05, 3.05, 0.04, 28).translate(0, y + 0.58, 0).applyMatrix4(e));
          for (const [r, up] of [[1.7, 1.55], [1.05, 2.6], [0.55, 3.45]] as const) {
            put(b, new CylinderGeometry(r, r * 0.35, 0.34, 20).translate(0, y + up, 0), PALE, STONE);
            pools.push(new CylinderGeometry(r * 0.9, r * 0.9, 0.03, 20).translate(0, y + up + 0.18, 0).applyMatrix4(e));
            // The sheet of water that falls off its edge.
            pools.push(new CylinderGeometry(r * 1.02, r * 1.14, up - (up > 3 ? 2.6 : up > 2 ? 1.55 : 0.55), 20, 1, true).translate(0, y + (up + (up > 3 ? 2.6 : up > 2 ? 1.55 : 0.55)) / 2, 0).applyMatrix4(e));
          }
          put(b, new CylinderGeometry(0.22, 0.4, 3.4, 12).translate(0, y + 1.7, 0), PALE, STONE);
          for (let c = 0; c < 8; c++) {
            const a = ((c + 0.5) / 8) * Math.PI * 2;
            put(g, new SphereGeometry(0.42, 10, 7).translate(Math.cos(a) * 4.3, y + 0.35, Math.sin(a) * 4.3), c % 2 ? 0xb8452f : 0xd9a13a, GRASS);
          }
        } else {
          // A parterre: hedges in a figure, flowers between them, and trees cut to a point.
          const hedge = (w: number, d: number, x: number, z: number, turn = 0): void => put(g, new BoxGeometry(w, 0.62, d).rotateY(turn).translate(x, y + 0.31, z), BOX, GRASS);
          const [hx, hz] = [wide / 2 - 1.5, long / 2 - 1.8];
          for (const way of [-1, 1]) {
            hedge(0.5, hz * 2, way * hx, 0);
            hedge(hx * 2, 0.5, 0, way * hz);
            hedge(0.45, Math.hypot(hx, hz) * 2 - 0.4, 0, 0, way * Math.atan2(hx, hz));
            for (const [x, z, c] of [[way * hx * 0.55, 0, 0xc9402f], [0, way * hz * 0.55, 0xe3b23c]] as const) put(g, new CylinderGeometry(1, 1.1, 0.3, 14).translate(x, y + 0.16, z), c, GRASS);
            for (const z of [-hz, hz]) {
              put(g, new ConeGeometry(0.75, 3, 12).translate(way * hx, y + 1.9, z), 0x36561f, GRASS);
              put(g, new CylinderGeometry(0.1, 0.12, 0.5, 6).translate(way * hx, y + 0.3, z), 0x4a3423, SKIN.wood);
            }
          }
          put(b, new CylinderGeometry(0.55, 0.7, 0.9, 12).translate(0, y + 0.45, 0), PALE, STONE);
          put(b, new SphereGeometry(0.75, 16, 12).translate(0, y + 1.6, 0), 0x6c93b8, [0.25, 0, 0]);
        }
        lamps.push(then(at(s - long / 2 + 0.6, side * (STAIR + 0.3)), place(0, y, 0)));
      }
    }
    for (const m of lamps) {
      b.rod(m, 0.07, 3.6, IRON, SKIN.iron);
      b.add(new CylinderGeometry(0.2, 0.3, 0.5, 8).translate(0, 0.25, 0), IRON, SKIN.iron, m);
      for (const x of [-0.42, 0, 0.42]) {
        b.lamp(then(m, place(x, x === 0 ? 4 : 3.55, 0)), 0.2);
        if (x !== 0) b.add(new TorusGeometry(0.21, 0.03, 5, 9, Math.PI).rotateZ(Math.PI).translate(x / 2, 3.4, 0), IRON, SKIN.iron, m);
      }
    }

    // The arch on the crest, with a clock as wide as the road; hats instead of hours.
    const gate = at(crest - 1, 0, high(crest - 1));
    const [w, t] = [7.6, 2.4];
    const shape = new Shape();
    shape.moveTo(-w - t, -16);
    shape.lineTo(-w - t, 10.5);
    shape.lineTo(w + t, 10.5);
    shape.lineTo(w + t, -16);
    shape.lineTo(w, -16);
    shape.lineTo(w, 3.5);
    for (let k = 0; k <= 24; k++) shape.lineTo(Math.cos((k / 24) * Math.PI) * w, 3.5 + Math.sin((k / 24) * Math.PI) * 4.9);
    shape.lineTo(-w, -16);
    b.add(new ExtrudeGeometry(shape, { depth: 2.2, bevelEnabled: false }).translate(0, 0, -1.1), 0xd6c9ae, STONE, gate);
    b.add(new BoxGeometry((w + t) * 2 + 0.9, 0.5, 3).translate(0, 10.7, 0), PALE, STONE, gate);
    b.add(new BoxGeometry((w + t) * 2 + 0.4, 0.14, 3.1).translate(0, 11, 0), GOLD, GILT, gate);
    for (const side of [-1, 1]) for (const z of [-1.15, 1.15]) {
      b.add(new CylinderGeometry(0.42, 0.5, 9.6, 14).translate(side * (w + t / 2), 5, z * 1.25), PALE, STONE, gate);
      b.add(new BoxGeometry(1.3, 0.5, 1.1).translate(side * (w + t / 2), 9.9, z * 1.2), GOLD, GILT, gate);
      b.add(new BoxGeometry(1.5, 1, 1.2).translate(side * (w + t / 2), 0.3, z * 1.2), PALE, STONE, gate);
    }
    for (const face of [gate, then(gate, place(0, 0, 0, Math.PI))]) {
      const dial = then(face, place(0, 14.2, 0.2));
      b.add(new CylinderGeometry(3.9, 3.9, 1.1, 48).rotateX(Math.PI / 2), GOLD, GILT, dial);
      b.add(new CylinderGeometry(3.5, 3.5, 1.2, 48).rotateX(Math.PI / 2), 0xf5efdf, [0.5, 0, 0], dial);
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * Math.PI * 2;
        const tick = then(dial, place(Math.sin(a) * 2.85, Math.cos(a) * 2.85 - 0.15, 0.66), new Matrix4().makeScale(1, 1, 0.3));
        if (k % 3 === 0) bowler(b, tick, 0.48);
        else b.add(new BoxGeometry(0.14, 0.5, 0.2), IRON, SKIN.iron, then(dial, new Matrix4().makeRotationZ(-a), place(0, 2.9, 0.62)));
      }
      for (const [reach, turn, thick] of [[2.6, 0.75, 0.2], [1.8, -2.2, 0.28]] as const) b.add(new BoxGeometry(thick, reach, 0.1).translate(0, reach / 2 - 0.3, 0.72).rotateZ(-turn), IRON, SKIN.iron, dial);
      b.add(new CylinderGeometry(0.25, 0.25, 0.3, 12).rotateX(Math.PI / 2).translate(0, 0, 0.72), GOLD, GILT, dial);
    }
    bowler(b, then(gate, place(0, 17.9, 0)), 2.6);

    const [, solid, shine] = b.build(grain, time) as [Mesh, Mesh<BufferGeometry, MeshStandardMaterial>, Mesh];
    solid.material = stone;
    solid.name = 'MountStone';
    shine.name = 'MountLamps';
    const green = g.build(grain, time)[1]!;
    green.name = 'MountGardens';
    const wet = new MeshStandardMaterial({ color: 0x9fc4d2, roughness: 0.08, transparent: true, side: 2, depthWrite: false });
    wet.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, { uGrain: { value: grain }, uTime: time });
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPool;\nvarying float vFlat;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPool = position;\nvFlat = abs(normal.y);');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>\nuniform sampler2D uGrain;\nuniform float uTime;\nvarying vec3 vPool;\nvarying float vFlat;\n${BUMP_GLSL}`)
        .replace('#include <map_fragment>', /* glsl */ `
          // Falling water breaks into threads; in the basins it spreads in rings.
          float falls = 1.0 - step(0.5, vFlat);
          float round_ = vPool.x * 0.9 + vPool.z * 1.1;
          float thread = texture2D(uGrain, vec2(round_ * 0.8, vPool.y * 0.13 + uTime * 0.42)).r * 0.6 + texture2D(uGrain, vec2(round_ * 2.3, vPool.y * 0.3 + uTime * 0.75)).r * 0.4;
          vec3 ripple = relief(uGrain, vPool.xz * 0.45 + uTime * vec2(0.05, 0.07));
          vec3 cross_ = relief(uGrain, vPool.xz * 0.61 - uTime * vec2(0.06, 0.03));
          float foam = mix(smoothstep(0.62, 0.8, ripple.z * 0.5 + cross_.z * 0.5), smoothstep(0.48, 0.66, thread), falls);
          diffuseColor.rgb = mix(vec3(0.1, 0.27, 0.3), vec3(0.93, 0.97, 1.0), foam);
          diffuseColor.a = mix(0.62 + 0.3 * foam, 0.12 + 0.78 * foam, falls);`)
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = embossed(-vViewPosition, normal, (ripple.xy + cross_.xy) * 0.03 * (1.0 - falls));');
    };
    const water = new Mesh(mergeGeometries(pools), wet);
    water.name = 'MountWater';
    this.parts.push(solid, shine, green, water);
    // The hill throws its shadow on the lawns beside it.
    for (let k = 0; k < levels; k++) {
      const s = crest + (k + 0.5) * long;
      const y = high(s);
      if (y < 1) continue;
      const m = at(s);
      shade.cast(([[-GARDEN, -long / 2], [GARDEN, -long / 2], [GARDEN, long / 2], [-GARDEN, long / 2]] as const).map(([x, z]): readonly [number, number] => {
        const q = new Vector3(x, 0, z).applyMatrix4(m);
        return [q.x, q.z];
      }), 0, y);
    }
  }
}
