import { BoxGeometry, CircleGeometry, CylinderGeometry, DynamicDrawUsage, ExtrudeGeometry, Group, InstancedMesh, Matrix4, MeshBasicMaterial, Quaternion, Shape, SRGBColorSpace, Vector3, type BufferGeometry } from 'three';
import { Picture } from '../core/Picture.ts';
import { fuse } from './KartFair.ts';
import { GAG, type KartSlapstick } from './KartSlapstick.ts';
import { paint } from './Roadside.ts';

/** The face of a box that wants to be hit, and that of a weight of a ton. */
function face(text: string, back: string, ink: string, size: number): Picture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const g = canvas.getContext('2d', { willReadFrequently: true })!;
  g.fillStyle = back;
  g.fillRect(0, 0, 256, 256);
  // Dots of the press in one corner, and a line round it that is not quite straight.
  g.fillStyle = 'rgb(0 0 0 / 0.22)';
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const much = Math.max(0, (x + y - 15) / 16);
    g.beginPath();
    g.arc(x * 17 + (y % 2) * 8, y * 17, 8 * much, 0, 7);
    g.fill();
  }
  g.strokeStyle = '#08080a';
  g.lineWidth = 22;
  g.lineJoin = 'round';
  g.strokeRect(9, 11, 238, 234);
  g.font = `900 ${size}px "Arial Black", Impact, sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineWidth = 20;
  text.split('\n').forEach((line, i, all) => {
    const y = 134 + (i - (all.length - 1) / 2) * size * 0.95;
    g.strokeText(line, 128, y);
    g.fillStyle = ink;
    g.fillText(line, 128, y);
  });
  const picture = new Picture(canvas, SRGBColorSpace, 4);
  canvas.width = canvas.height = 0;
  return picture;
}

/** An anvil as they fall in cartoons: flat on top, with a horn. */
function anvil(): BufferGeometry {
  const shape = new Shape();
  ([[-0.62, 0], [0.62, 0], [0.5, 0.26], [0.24, 0.4], [0.24, 0.72], [0.66, 0.82], [0.66, 1.3], [-0.72, 1.3], [-1.32, 1.16], [-0.72, 0.84], [-0.24, 0.72], [-0.24, 0.4], [-0.5, 0.26]] as const).forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
  return fuse([
    paint(new ExtrudeGeometry(shape, { depth: 0.76, bevelEnabled: false }).translate(0, 0, -0.38), 0x3c414c),
    // The light on its top and along its edge.
    paint(new BoxGeometry(1.36, 0.05, 0.72).translate(-0.03, 1.31, 0), 0xa9b2c2), paint(new BoxGeometry(1.2, 0.07, 0.03).translate(0, 1.14, -0.39), 0xdfe4ec), paint(new BoxGeometry(0.9, 0.05, 0.03).translate(0, 0.12, -0.39), 0x8b93a3),
  ]);
}

/** How the boxes and the weights of the comic book look: flat, and with a thick line round them. */
export class KartGags {
  readonly group = new Group();
  private readonly gags: KartSlapstick;
  private readonly boxes: InstancedMesh;
  private readonly heavy: readonly (readonly [InstancedMesh, 'anvil' | 'ton', number])[];
  private readonly shade: InstancedMesh;
  private readonly m = new Matrix4();
  private readonly p = new Vector3();
  private readonly q = new Quaternion();
  private readonly v = new Vector3();
  private readonly up = new Vector3(0, 1, 0);

  constructor(gags: KartSlapstick) {
    this.gags = gags;
    const many = gags.weights.length;
    this.boxes = new InstancedMesh(new BoxGeometry(1.25, 1.25, 1.25), new MeshBasicMaterial({ map: face('!', '#ffc21a', '#ffffff', 210) }), gags.boxes.length);
    const iron = new InstancedMesh(anvil(), new MeshBasicMaterial({ vertexColors: true }), many);
    const ton = new InstancedMesh(new CylinderGeometry(0.72, 1.16, 1.3, 4, 1).rotateY(Math.PI / 4).translate(0, 0.65, 0), new MeshBasicMaterial({ map: face('1000\nKG', '#3c414c', '#ffffff', 74) }), many);
    // The line round them: the same shape a little larger, seen from the inside.
    const line = (g: BufferGeometry): InstancedMesh => new InstancedMesh(g, new MeshBasicMaterial({ color: 0xffffff, side: 1 }), many);
    this.heavy = [[iron, 'anvil', 1], [line(iron.geometry), 'anvil', 1.08], [ton, 'ton', 1], [line(ton.geometry), 'ton', 1.08]];
    this.shade = new InstancedMesh(new CircleGeometry(1, 28).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: 0xc61a12, transparent: true, opacity: 0.8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), many);
    for (const mesh of [this.boxes, this.shade, ...this.heavy.map(([mesh]) => mesh)]) {
      mesh.instanceMatrix.setUsage(DynamicDrawUsage);
      mesh.frustumCulled = false;
      mesh.name = 'Gags';
      this.group.add(mesh);
    }
  }

  update(time: number): void {
    const { m, p, q, v, gags } = this;
    gags.boxes.forEach((box, i) => {
      // Hit, it swells up and is gone.
      const size = box.since < 0 ? 1 + 0.05 * Math.sin(time * 5 + i) : box.since < 0.12 ? 1 + box.since * 7 : 0;
      q.setFromAxisAngle(this.up, time * 1.3 + i * 0.5);
      this.boxes.setMatrixAt(i, m.compose(p.set(box.x, box.y + 0.14 * Math.sin(time * 3 + i), box.z), q, v.setScalar(size)));
    });
    this.boxes.instanceMatrix.needsUpdate = true;
    gags.weights.forEach((w, i) => {
      const away = Math.max(0, w.gone);
      const there = w.since >= 0 && away < 1;
      const hop = away * (7 - 9 * away);
      // It lands flat, and springs back to its own shape.
      const flat = w.landed >= 0 ? 1 - 0.35 * Math.exp(-w.landed * 9) * Math.cos(w.landed * 30) : 1.12;
      q.setFromAxisAngle(this.up, 0.5 + i * 1.3 + away * 11);
      for (const [mesh, kind, size] of this.heavy) mesh.setMatrixAt(i, m.compose(p.set(w.x, w.y + w.high + hop - (size - 1) * 0.6, w.z), q, v.set(size / flat, size * flat, size / flat).multiplyScalar(there && w.kind === kind ? 1.15 * (1 - away) : 0)));
      const wide = there && away === 0 ? GAG.r * (0.35 + 1.15 * Math.min(1, w.since / GAG.fall)) * (1 + 0.1 * Math.sin(time * 26) * (w.high > 0 ? 1 : 0)) : 0;
      this.shade.setMatrixAt(i, m.compose(p.set(w.x, w.y + 0.03, w.z), q, v.setScalar(wide)));
    });
    for (const [mesh] of this.heavy) mesh.instanceMatrix.needsUpdate = true;
    this.shade.instanceMatrix.needsUpdate = true;
  }
}
