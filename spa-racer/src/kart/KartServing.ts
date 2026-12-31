import { BufferAttribute, BufferGeometry, type Group, LatheGeometry, type Material, Matrix4, Mesh, Vector2, Vector3 } from 'three';
import { type Batter, place, SKIN, then } from './KartBatter.ts';

/**
 * Quartered waffles under red syrup, with a knob of butter: "Belgian waffles draft" by Rixael, CC BY 4.0,
 * packed by blender/pack_waffles.py. It stands on the ground with a radius of 1.
 */
export const SERVING_CREDIT = { title: 'Belgian waffles draft', author: 'Rixael', url: 'https://sketchfab.com/3d-models/belgian-waffles-draft-a8d00d5e6f6f4703ae41fd146025cd2c', licence: 'https://creativecommons.org/licenses/by/4.0/' } as const;
/** Baked a little longer, as brown as the rest of the town. */
const GOLDEN = [0.98, 0.8, 0.6] as const;
const PLAIN = [1, 1, 1] as const;
const CHINA = 0xece7dc;

/** A plate that leans towards +Z of `m`, `high` metres up on a foot; answers where the food lies, for a pile of radius `r`. */
export function cakeStand(b: Batter, m: Matrix4, r: number, high: number, lean: number): Matrix4 {
  const top = then(m, place(0, high, 0), new Matrix4().makeRotationX(lean));
  // Wide enough for the puddles.
  const wide = r * 1.42;
  const turned = (line: readonly (readonly [number, number])[], steps: number): LatheGeometry => new LatheGeometry(line.map(([x, y]) => new Vector2(x, y)), steps);
  b.add(turned([[0.01, -r * 0.09], [wide * 0.5, -r * 0.08], [wide * 0.92, r * 0.03], [wide, r * 0.085], [wide * 0.985, r * 0.11], [wide * 0.88, r * 0.05], [wide * 0.8, 0], [0.01, 0]], 44), CHINA, SKIN.china, top);
  // A golden line round the rim.
  b.add(turned([[wide * 0.93, r * 0.083], [wide * 0.955, r * 0.1]], 44), 0xc9973c, SKIN.brass, top);
  if (high > r * 0.6) {
    b.add(turned([[r * 0.62, 0], [r * 0.6, high * 0.05], [r * 0.26, high * 0.14], [r * 0.14, high * 0.3], [r * 0.22, high * 0.46], [r * 0.12, high * 0.6], [r * 0.13, high * 0.84], [r * 0.34, high]], 26), CHINA, SKIN.china, m);
  }
  return then(top, new Matrix4().makeScale(r, r, r));
}

/** Puts the pile on every plate, baked in place because its crumbs are drawn by the metre. `cake` and `sauce` are the stuff of the town. */
export function serve(model: Group, places: readonly Matrix4[], cake: Material, sauce: Material): Mesh[] {
  const p = new Vector3();
  return places.flatMap((m) => (['Baked', 'Poured'] as const).map((name) => {
    const part = model.getObjectByName(name) as Mesh;
    part.updateMatrix();
    const all = m.clone().multiply(part.matrix);
    const { position, normal, color } = part.geometry.attributes;
    const n = position!.count;
    const [at, nrm, rgb, skin] = [new Float32Array(n * 3), new Float32Array(n * 3), new Float32Array(n * 3), new Float32Array(n * 3)];
    for (let i = 0; i < n; i++) {
      p.fromBufferAttribute(position!, i).applyMatrix4(all).toArray(at, i * 3);
      p.fromBufferAttribute(normal!, i).transformDirection(all).toArray(nrm, i * 3);
      const [r, g, b] = name === 'Baked' ? GOLDEN : PLAIN;
      rgb.set([color!.getX(i) * r, color!.getY(i) * g, color!.getZ(i) * b], i * 3);
      // The file marks the butter with a transparent colour.
      skin.set(color!.getW(i) < 0.5 ? SKIN.butter : SKIN.syrup, i * 3);
    }
    const g = new BufferGeometry();
    for (const [key, list] of [['position', at], ['normal', nrm], ['color', rgb], ['aSkin', skin]] as const) g.setAttribute(key, new BufferAttribute(list, 3));
    g.setIndex(part.geometry.index);
    const mesh = new Mesh(g, name === 'Baked' ? cake : sauce);
    mesh.name = 'Serving';
    mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    return mesh;
  }));
}
