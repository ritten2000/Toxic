import { Color, type Group, InstancedMesh, type Matrix4, type BufferGeometry, Mesh, type MeshStandardMaterial, SphereGeometry } from 'three';
import { fuse, lit } from './KartFair.ts';
import { paint } from './Roadside.ts';

/** Lets a model give back some of its own colour: under a thousand lamps nothing is ever quite dark. */
export function aglow(material: MeshStandardMaterial, share: number): MeshStandardMaterial {
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * ${share.toFixed(2)};`);
  };
  material.customProgramCacheKey = () => `aglow-${share}`;
  return material;
}

/** The meshes of a model many times over; `tints` dye it, white leaves it as it is. */
export function many(model: Group, at: readonly Matrix4[], tints: readonly number[], share: number): InstancedMesh[] {
  const made: InstancedMesh[] = [];
  model.updateMatrixWorld(true);
  model.traverse((o) => {
    if (!(o instanceof Mesh)) return;
    const { geometry, material } = o as Mesh<BufferGeometry, MeshStandardMaterial>;
    const mesh = new InstancedMesh(geometry.applyMatrix4(o.matrixWorld), aglow(material, share), at.length);
    at.forEach((m, i) => {
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, new Color(tints[i % tints.length]));
    });
    mesh.name = o.name;
    made.push(mesh);
  });
  return made;
}

const ball = (x: number, y: number, z: number, w: number, h: number, d: number, colour: number, fine = 9): BufferGeometry =>
  paint(new SphereGeometry(1, fine, Math.ceil(fine * 0.7)).scale(w, h, d).translate(x, y, z), colour);
const pair = (make: (side: number) => BufferGeometry): BufferGeometry[] => [make(-1), make(1)];
const [BODY, PALE, DARK] = [0xffffff, 0xfff4e6, 0x120e0d];

/** Other animals for the shelves, sitting and looking along +Z, two metres high; their fur is white, so that it can be dyed. */
export const PLUSH: readonly (() => BufferGeometry)[] = [
  // A rabbit with long ears.
  () => fuse([
    ball(0, 0.62, 0, 0.5, 0.6, 0.44, BODY), ball(0, 0.58, 0.16, 0.34, 0.42, 0.34, PALE), ball(0, 1.42, 0.06, 0.42, 0.38, 0.38, BODY, 11), ball(0, 1.33, 0.36, 0.2, 0.15, 0.14, PALE),
    ...pair((s) => ball(s * 0.19, 2, -0.02, 0.1, 0.42, 0.07, BODY)), ...pair((s) => ball(s * 0.19, 2, 0.035, 0.055, 0.32, 0.05, 0xf2a7b4)), ...pair((s) => ball(s * 0.34, 0.2, 0.52, 0.19, 0.19, 0.36, BODY)),
    ...pair((s) => ball(s * 0.53, 0.78, 0.16, 0.15, 0.34, 0.17, BODY)), ...pair((s) => ball(s * 0.16, 1.5, 0.37, 0.05, 0.06, 0.04, DARK, 6)), ball(0, 1.38, 0.5, 0.055, 0.04, 0.04, 0xd9677a, 6),
  ]),
  // An elephant with its trunk up.
  () => fuse([
    ball(0, 0.64, 0, 0.58, 0.62, 0.5, BODY), ball(0, 1.42, 0.08, 0.44, 0.42, 0.4, BODY, 11), ...pair((s) => ball(s * 0.58, 1.5, -0.02, 0.34, 0.4, 0.07, BODY)), ...pair((s) => ball(s * 0.58, 1.5, 0.045, 0.25, 0.3, 0.05, 0xf4b6c2)),
    ball(0, 1.28, 0.5, 0.13, 0.16, 0.2, BODY), ball(0, 1.2, 0.72, 0.11, 0.13, 0.16, BODY), ball(0, 1.32, 0.88, 0.09, 0.17, 0.09, BODY), ...pair((s) => ball(s * 0.36, 0.2, 0.5, 0.22, 0.2, 0.36, BODY)),
    ...pair((s) => ball(s * 0.58, 0.8, 0.18, 0.16, 0.34, 0.18, BODY)), ...pair((s) => ball(s * 0.18, 1.52, 0.42, 0.045, 0.055, 0.04, DARK, 6)),
  ]),
  // A chick, as round as it gets.
  () => fuse([
    ball(0, 0.78, 0, 0.66, 0.74, 0.6, BODY, 12), ball(0, 1.55, 0.06, 0.44, 0.42, 0.42, BODY, 11), ball(0, 1.48, 0.5, 0.13, 0.08, 0.15, 0xf08a1c, 7), ...pair((s) => ball(s * 0.62, 0.86, 0, 0.13, 0.4, 0.3, BODY)),
    ...pair((s) => ball(s * 0.27, 0.07, 0.5, 0.2, 0.07, 0.28, 0xf08a1c, 7)), ...pair((s) => ball(s * 0.17, 1.62, 0.41, 0.05, 0.065, 0.04, DARK, 6)), ball(0, 2, 0, 0.06, 0.14, 0.06, BODY, 6),
  ]),
];

/** A shelf full of one of them. */
export function shelf(make: () => BufferGeometry, at: readonly Matrix4[], tints: readonly number[]): InstancedMesh {
  const mesh = new InstancedMesh(make(), lit(0.3, 0.95), at.length);
  at.forEach((m, i) => {
    mesh.setMatrixAt(i, m);
    mesh.setColorAt(i, new Color(tints[i % tints.length]));
  });
  mesh.name = 'Plush';
  return mesh;
}
