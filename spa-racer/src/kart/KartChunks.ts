import { BufferAttribute, BufferGeometry, HalfFloatType, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, PerspectiveCamera, WebGLRenderTarget, type Light, type Material, type Object3D, type Scene, type WebGLRenderer } from 'three';

/** Fewer bytes for a list of numbers from -1 to 1 or 0 to 1, four to a corner because graphics chips read those best. */
function packed({ array, count }: BufferAttribute, corners: Uint32Array, kind: 'normal' | 'colour' | 'share'): BufferAttribute {
  const [out, most] = kind === 'normal' ? [new Int8Array(corners.length * 4), 127] as const : kind === 'colour' ? [new Uint16Array(corners.length * 4), 65535] as const : [new Uint8Array(corners.length * 4), 255] as const;
  const size = array.length / count;
  corners.forEach((v, i) => {
    for (let k = 0; k < 3; k++) out[i * 4 + k] = Math.round(Math.min(1, Math.max(kind === 'normal' ? -1 : 0, array[v * size + k]!)) * most);
    out[i * 4 + 3] = most;
  });
  return new BufferAttribute(out, 4, true);
}

const KINDS: Readonly<Record<string, 'normal' | 'colour' | 'share'>> = { normal: 'normal', aFrom: 'normal', color: 'colour', aSkin: 'share', aStuff: 'share' };

/** The same numbers for other corners. */
function picked({ array, itemSize, normalized }: BufferAttribute, corners: Uint32Array): BufferAttribute {
  const out = new (array.constructor as new (length: number) => typeof array)(corners.length * itemSize);
  corners.forEach((v, i) => {
    for (let k = 0; k < itemSize; k++) out[i * itemSize + k] = array[v * itemSize + k]!;
  });
  return new BufferAttribute(out, itemSize, normalized);
}

/** Cuts a large thing into pieces of `cell` metres, so that only the ones in view are drawn. */
export function chunks({ geometry, material, name }: Mesh, cell: number): Mesh[] {
  const at = geometry.attributes.position!;
  const { index } = geometry;
  const bins = new Map<string, number[]>();
  for (let i = 0; i < (index?.count ?? at.count); i += 3) {
    const [a, b, c] = index ? [index.getX(i), index.getX(i + 1), index.getX(i + 2)] : [i, i + 1, i + 2];
    const key = `${Math.floor((at.getX(a) + at.getX(b) + at.getX(c)) / 3 / cell)}:${Math.floor((at.getZ(a) + at.getZ(b) + at.getZ(c)) / 3 / cell)}`;
    let bin = bins.get(key);
    if (!bin) bins.set(key, (bin = []));
    bin.push(a, b, c);
  }
  // Where a corner went in the piece that is being made.
  const place = new Int32Array(index ? at.count : 0);
  return [...bins.values()].map((bin) => {
    const g = new BufferGeometry();
    let corners = Uint32Array.from(bin);
    if (index) {
      place.fill(-1);
      const own: number[] = [];
      const turn = corners.map((v) => {
        if (place[v]! < 0) place[v] = own.push(v) - 1;
        return place[v]!;
      });
      corners = Uint32Array.from(own);
      g.setIndex(new BufferAttribute(own.length < 65536 ? new Uint16Array(turn) : turn, 1));
    }
    for (const [key, attribute] of Object.entries(geometry.attributes) as [string, BufferAttribute][]) {
      const kind = KINDS[key];
      g.setAttribute(key, kind && !attribute.normalized ? packed(attribute, corners, kind) : picked(attribute, corners));
    }
    const mesh = new Mesh(g, material);
    mesh.name = name;
    mesh.receiveShadow = true;
    return mesh;
  });
}

/** The same for many copies of one thing: those within `cell` metres stay together, and the shape itself is shared. */
export function spread(mesh: InstancedMesh, cell: number): InstancedMesh[] {
  const m = new Matrix4();
  const bins = new Map<string, number[]>();
  for (let i = 0; i < mesh.count; i++) {
    mesh.getMatrixAt(i, m);
    const key = `${Math.floor(m.elements[12]! / cell)}:${Math.floor(m.elements[14]! / cell)}`;
    const bin = bins.get(key);
    if (bin) bin.push(i);
    else bins.set(key, [i]);
  }
  if (bins.size < 2) return [mesh];
  const shape = mesh.geometry as BufferGeometry;
  return [...bins.values()].map((bin) => {
    const g = new BufferGeometry().setIndex(shape.index);
    for (const [key, attribute] of Object.entries(shape.attributes) as [string, BufferAttribute][]) {
      g.setAttribute(key, attribute instanceof InstancedBufferAttribute ? new InstancedBufferAttribute(picked(attribute, Uint32Array.from(bin)).array, attribute.itemSize) : attribute);
    }
    const part = new InstancedMesh(g, mesh.material, bin.length);
    bin.forEach((i, k) => {
      mesh.getMatrixAt(i, m);
      part.setMatrixAt(k, m);
    });
    if (mesh.instanceColor) part.instanceColor = new InstancedBufferAttribute(picked(mesh.instanceColor, Uint32Array.from(bin)).array, 3);
    part.receiveShadow = mesh.receiveShadow;
    part.name = mesh.name;
    return part;
  });
}

/** A layer that only this camera sees. */
const LAYER = 30;
/** Bytes that may go to the graphics chip in one picture, and pictures between asking for a shader and using it. */
const LOAD = 2.5e6;
const REST = 24;

/**
 * Gets everything ready before it comes into view. Whatever is drawn for the first time has to be sent to the graphics
 * chip, and its shader has to be translated: all at once, at the moment one drives out of the mine, that is a stutter.
 */
export class KartWarmth {
  private readonly renderer: WebGLRenderer;
  private readonly scene: Scene;
  private readonly target: WebGLRenderTarget;
  private readonly camera = new PerspectiveCamera();
  private readonly shaders: Mesh[] = [];
  private readonly loads: Mesh[] = [];
  private met = new WeakSet<Mesh>();
  private known = new WeakSet<Material>();
  private rest = 0;

  constructor(renderer: WebGLRenderer, scene: Scene, samples: number) {
    this.renderer = renderer;
    this.scene = scene;
    // The same kind of picture as the game draws into, because the shaders depend on it.
    this.target = new WebGLRenderTarget(4, 4, { type: HalfFloatType, samples });
    this.camera.layers.set(LAYER);
  }

  /** The graphics chip has lost everything. */
  again(): void {
    this.met = new WeakSet();
    this.known = new WeakSet();
    this.shaders.length = this.loads.length = 0;
    this.look();
  }

  /** Looks for what is new in the scene. */
  look(): void {
    this.scene.traverse((o) => {
      if ((o as Light).isLight) o.layers.enable(LAYER);
      if (!(o instanceof Mesh) || this.met.has(o) || (o instanceof InstancedMesh && o.count === 0)) return;
      this.met.add(o);
      this.loads.push(o);
      const materials: Material[] = Array.isArray(o.material) ? o.material : [o.material as Material];
      if (materials.every((m) => this.known.has(m))) return;
      materials.forEach((m) => this.known.add(m));
      this.shaders.push(o);
    });
  }

  get done(): boolean {
    return this.shaders.length === 0 && this.loads.length === 0;
  }

  /** A little of the work, before a picture is drawn; `direct` when the game draws straight to the screen. */
  step(direct: boolean): void {
    if (this.done) return;
    const { renderer, scene, camera } = this;
    renderer.setRenderTarget(direct ? null : this.target);
    const mesh = this.shaders.shift();
    if (mesh) {
      renderer.compile(mesh, camera, scene);
      this.rest = REST;
    } else if (this.rest > 0) this.rest--;
    else this.send();
    renderer.setRenderTarget(null);
  }

  private send(): void {
    const { renderer, scene, camera } = this;
    const batch: Mesh[] = [];
    for (let bytes = 0; this.loads.length > 0 && batch.length < 24 && bytes < LOAD;) {
      const mesh = this.loads.shift()!;
      batch.push(mesh);
      const g = mesh.geometry as BufferGeometry;
      for (const attribute of Object.values(g.attributes)) bytes += attribute.array.byteLength;
      bytes += g.index?.array.byteLength ?? 0;
      // A picture of its own takes time too.
      if ((mesh.material as { map?: unknown }).map) bytes += LOAD / 3;
    }
    // Only these are drawn, wherever they are and whether they are shown now or not.
    const hidden = new Set<Object3D>();
    const culled = batch.map((o) => o.frustumCulled);
    for (const mesh of batch) {
      mesh.layers.enable(LAYER);
      mesh.frustumCulled = false;
      for (let o: Object3D | null = mesh; o; o = o.parent) if (!o.visible) {
        hidden.add(o);
        o.visible = true;
      }
    }
    const shadows = renderer.shadowMap.autoUpdate;
    renderer.shadowMap.autoUpdate = false;
    renderer.render(scene, camera);
    renderer.shadowMap.autoUpdate = shadows;
    batch.forEach((mesh, i) => {
      mesh.layers.disable(LAYER);
      mesh.frustumCulled = culled[i]!;
    });
    for (const o of hidden) o.visible = false;
  }
}
