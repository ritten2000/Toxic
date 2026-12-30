import { BufferAttribute, MathUtils, Vector3, type BufferGeometry } from 'three';

/** Rays per vertex. */
const RAYS = 24;
/** Light that still comes back from the ground, as a share of the sky. */
const GROUND = 0.35;

/**
 * Works out for every vertex how much open sky it sees and stores that for `occlude`. The shape becomes a grid of filled
 * cells of `cell` metres, through which rays run up to `reach` metres; y = 0 is the ground.
 */
export function shade(geometry: BufferGeometry, cell: number, reach: number): BufferGeometry {
  const position = geometry.attributes.position!;
  const normal = geometry.attributes.normal!;
  const index = geometry.index;
  geometry.computeBoundingBox();
  const { min, max } = geometry.boundingBox!;
  const [nx, ny, nz] = [min.x, min.y, min.z].map((low, i) => Math.ceil((max.getComponent(i) - low) / cell) + 1) as [number, number, number];
  const full = new Uint8Array(nx * ny * nz);
  const at = (x: number, y: number, z: number): number => {
    const [i, j, k] = [Math.floor((x - min.x) / cell), Math.floor((y - min.y) / cell), Math.floor((z - min.z) / cell)];
    return i < 0 || j < 0 || k < 0 || i >= nx || j >= ny || k >= nz ? -1 : i + nx * (j + ny * k);
  };
  const [a, b, c] = [new Vector3(), new Vector3(), new Vector3()];
  const corners = index ? index.count : position.count;
  for (let t = 0; t < corners; t += 3) {
    [a, b, c].forEach((v, i) => v.fromBufferAttribute(position, index ? index.getX(t + i) : t + i));
    const steps = Math.max(1, Math.ceil(Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) / (cell * 0.7)));
    for (let i = 0; i <= steps; i++) {
      for (let j = 0; j <= steps - i; j++) {
        const [u, v] = [i / steps, j / steps];
        const w = 1 - u - v;
        full[at(a.x * w + b.x * u + c.x * v, a.y * w + b.y * u + c.y * v, a.z * w + b.z * u + c.z * v)] = 1;
      }
    }
  }
  // Even spread over a sphere; the half on the wrong side of the surface is mirrored.
  const rays = Array.from({ length: RAYS }, (_, i) => {
    const y = 1 - (2 * i + 1) / RAYS;
    const r = Math.sqrt(1 - y * y);
    return new Vector3(Math.cos(i * 2.39996) * r, y, Math.sin(i * 2.39996) * r);
  });
  const out = new Float32Array(position.count);
  for (let i = 0; i < position.count; i++) {
    a.fromBufferAttribute(position, i);
    b.fromBufferAttribute(normal, i);
    let light = 0;
    let sum = 0;
    for (const ray of rays) {
      const facing = ray.dot(b);
      const side = facing < 0 ? -1 : 1;
      const weight = Math.abs(facing);
      sum += weight;
      let seen = 1;
      for (let d = cell * 1.8; d < reach; d += cell) {
        const y = a.y + ray.y * side * d;
        if (y < 0) {
          seen = GROUND;
          break;
        }
        const k = at(a.x + ray.x * side * d, y, a.z + ray.z * side * d);
        if (k >= 0 && full[k]) {
          // What is further away also lets more light past.
          seen = 0.6 * (d / reach);
          break;
        }
      }
      light += seen * weight;
    }
    // `occlude` counts 0.7 as fully open.
    out[i] = MathUtils.clamp((light / sum) * 0.82, 0, 1);
  }
  geometry.setAttribute('_ao', new BufferAttribute(out, 1));
  return geometry;
}
