import type { Matrix4} from 'three';
import { BoxGeometry, BufferAttribute, Color, PlaneGeometry, type BufferGeometry } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** Cell value of a surface that shows no board. */
const PAINTED = -1;
const GLASS = -2;

/** Collects boards, boxes and glazing into one geometry for `createSignMaterial`: one draw call for a whole site. */
export class SignKit {
  private readonly parts: BufferGeometry[] = [];

  private add(geometry: BufferGeometry, matrix: Matrix4, colour: number, cell: number): void {
    const count = geometry.attributes.position!.count;
    if (!geometry.index) geometry.setIndex(Array.from({ length: count }, (_, i) => i));
    const c = new Color(colour);
    const rgb = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) c.toArray(rgb, i * 3);
    geometry.setAttribute('color', new BufferAttribute(rgb, 3));
    geometry.setAttribute('aCell', new BufferAttribute(new Float32Array(count).fill(cell), 1));
    this.parts.push(geometry.applyMatrix4(matrix));
  }

  /** A box around (x, y, z) in the space of `matrix`, turned by `roll` about its z axis. */
  box(matrix: Matrix4, size: readonly [number, number, number], at: readonly [number, number, number], colour: number, roll = 0): void {
    this.add(new BoxGeometry(...size).rotateZ(roll).translate(...at), matrix, colour, PAINTED);
  }

  /** A board of the atlas that faces +Z of `matrix`, centred on its origin. */
  board(matrix: Matrix4, width: number, height: number, cell: number): void {
    this.add(new PlaneGeometry(width, height), matrix, 0xffffff, cell);
  }

  /** Glazing with a mullion every `pane` metres, facing +Z. */
  glass(matrix: Matrix4, width: number, height: number, pane: number): void {
    const g = new PlaneGeometry(width, height);
    const uv = g.attributes.uv!;
    for (let i = 0; i < uv.count; i++) uv.setX(i, (uv.getX(i) * width) / pane);
    this.add(g, matrix, 0xffffff, GLASS);
  }

  /** Any other geometry with position, normal and uv. */
  shape(geometry: BufferGeometry, matrix: Matrix4, colour: number): void {
    this.add(geometry, matrix, colour, PAINTED);
  }

  build(): BufferGeometry {
    return mergeGeometries(this.parts);
  }
}
