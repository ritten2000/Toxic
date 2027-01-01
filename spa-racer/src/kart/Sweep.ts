import { BufferAttribute, BufferGeometry, DataTexture, Group, MathUtils, Matrix4, Mesh, RedFormat, RepeatWrapping, type Material, type Vector3 } from 'three';
import { Noise, WORLD_SEED } from '../core/Noise.ts';
import { ownMipmaps } from '../core/Picture.ts';
import type { KartTrack } from './KartTrack.ts';

/** Where a point of the cross-section of the track lies: metres beside the middle and above the road. */
export type Section = readonly (readonly [number, number])[];

/**
 * Sweeps a cross-section along the track, between two samples when they are given. `aWay` holds the first number of the
 * section, the way along the track and the line; `aBend` is positive where the road bends to the right. Where the track
 * jumps there is nothing.
 */
export function sweep(track: KartTrack, section: Section, from = 0, to = track.count): BufferGeometry {
  const across = section.length;
  const rows = to - from + 1;
  const position = new Float32Array(rows * across * 3);
  const way = new Float32Array(rows * across * 3);
  const bend = new Float32Array(rows * across);
  const index: number[] = [];
  const lie = new Matrix4();
  for (let r = 0; r < rows; r++) {
    const i = (from + r) % track.count;
    const round = track.looped(i);
    const j = (i + 6) % track.count;
    const k = (i + track.count - 6) % track.count;
    const turn = track.tx[k]! * track.tz[j]! - track.tz[k]! * track.tx[j]!;
    section.forEach(([lat, up], c) => {
      const o = (r * across + c) * 3;
      position[o] = track.px[i]! - track.tz[i]! * lat;
      position[o + 1] = track.py[i]! + up + track.bank[i]! * lat;
      position[o + 2] = track.pz[i]! + track.tx[i]! * lat;
      if (round) {
        const { elements } = track.frame(i * track.spacing, lat, up, lie);
        for (let k = 0; k < 3; k++) position[o + k] = elements[12 + k]!;
      }
      way[o] = lat;
      way[o + 1] = (from + r) * track.spacing;
      way[o + 2] = track.line[i]!;
      bend[r * across + c] = turn;
    });
    if (r === rows - 1 || track.within(track.gap, i * track.spacing)) continue;
    for (let c = 0; c < across - 1; c++) {
      const a = r * across + c;
      index.push(a, a + 1, a + across, a + 1, a + across + 1, a + across);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(position, 3));
  g.setAttribute('aWay', new BufferAttribute(way, 3));
  g.setAttribute('aBend', new BufferAttribute(bend, 1));
  g.setIndex(index);
  g.computeVertexNormals();
  // The same with one row in FAR, for when it is far away: nobody sees the difference, and there is a lot of track.
  const far: number[] = [];
  for (let r = 0; r < rows - 1;) {
    const next = Math.min(rows - 1, r + FAR);
    const whole = Array.from({ length: next - r }, (_, k) => ((from + r + k) % track.count) * track.spacing).every((s) => !track.within(track.gap, s));
    const end = whole ? next : r + 1;
    if (whole || !track.within(track.gap, ((from + r) % track.count) * track.spacing)) for (let c = 0; c < across - 1; c++) {
      const [a, b] = [r * across + c, end * across + c];
      far.push(a, a + 1, b, a + 1, b + 1, b);
    }
    r = end;
  }
  g.userData.far = far;
  return g;
}

/** The corners of a swept thing for when it is far away. */
export function farther(g: BufferGeometry): readonly number[] {
  return (g.userData as { far: number[] }).far;
}

/** Rows of a swept thing that become one when it is far away, and how far that is, metres. */
const FAR = 5;
const AWAY = 70;

/** Metres in one piece of the road and its barriers: the camera sees only a few of them at a time. */
const PIECE = 110;

/** Something along the whole track in pieces, so that what lies out of view costs nothing. */
export function pieces(track: KartTrack, material: Material, make: (from: number, to: number) => BufferGeometry): Group {
  const group = new Group();
  const n = Math.ceil(track.length / PIECE);
  for (let k = 0; k < n; k++) {
    const mesh = new Mesh(make(Math.round((k / n) * track.count), Math.round(((k + 1) / n) * track.count)), material);
    const g = mesh.geometry;
    const far = farther(g);
    g.userData = { near: g.index!, far: new BufferAttribute(g.attributes.position!.count < 65536 ? new Uint16Array(far) : new Uint32Array(far), 1) };
    g.computeBoundingSphere();
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  return group;
}

/** Gives every piece the corners that go with how far away it is. */
export function coarsen(group: Group, eye: Vector3): void {
  for (const o of group.children) {
    const g = (o as Mesh<BufferGeometry>).geometry;
    const { near, far } = g.userData as { near: BufferAttribute; far: BufferAttribute };
    const { center, radius } = g.boundingSphere!;
    const index = center.distanceTo(eye) > radius + AWAY ? far : near;
    if (g.index !== index) g.setIndex(index);
  }
}

/** Fine speckle for floors and rock: 0.5 on average, repeats without a seam. */
export function speckle(): DataTexture {
  const size = 256;
  const noise = new Noise(WORLD_SEED + 71);
  const data = new Uint8Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const n = 0.5 * noise.tile2(x / 32, y / 32, 8) + 0.3 * noise.tile2(x / 8, y / 8, 32) + 0.2 * noise.hash(y * size + x);
      data[y * size + x] = Math.round(MathUtils.clamp(n, 0, 1) * 255);
    }
  }
  const texture = new DataTexture(data, size, size, RedFormat);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.anisotropy = 4;
  ownMipmaps(texture, 1);
  return texture;
}

/** Relief: `relief` measures the height of a texture and its change per pixel, `embossed` tilts the normal by that change. */
export const BUMP_GLSL = /* glsl */ `
  vec3 relief(sampler2D map, vec2 at) {
    float h = texture2D(map, at).r;
    return vec3(texture2D(map, at + dFdx(at)).r - h, texture2D(map, at + dFdy(at)).r - h, h);
  }
  vec3 embossed(vec3 p, vec3 n, vec2 change) {
    vec3 sx = dFdx(p);
    vec3 sy = dFdy(p);
    vec3 r1 = cross(sy, n);
    vec3 r2 = cross(n, sx);
    float det = dot(sx, r1);
    vec3 slope = sign(det) * (change.x * r1 + change.y * r2);
    return normalize(abs(det) * n - slope + 1e-9);
  }`;
