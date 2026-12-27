import {
  BoxGeometry, BufferAttribute, BufferGeometry, Color, CylinderGeometry, DoubleSide, Float32BufferAttribute, Group, InstancedMesh,
  LatheGeometry, MathUtils, Matrix4, Mesh, MeshStandardMaterial, PlaneGeometry, Quaternion, Vector2, Vector3, type Material, type Texture,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mulberry, type SurfaceTextures } from '../core/AssetManager.ts';
import type { QualityPreset } from '../core/QualityPresets.ts';
import { STACK_MIN_GRAVEL, type TrackSurface } from '../physics/TrackSurface.ts';
import { PIT_LANE, SpaSpline } from './SpaSpline.ts';
import { SKIRT_DROP, SKIRT_WIDTH } from './TrackBuilder.ts';

const CELL = 12;
const MARGIN = 620;
const SECTOR = 420;

/** Valley heightfield interpolated from the track elevation, sunk beneath the ribbon. */
class Terrain {
  readonly mesh: Mesh;
  readonly cols: number;
  readonly rows: number;
  private readonly minX: number;
  private readonly minZ: number;
  private readonly heights: Float32Array;
  /** Distance to the barrier line; negative inside the circuit ribbon. */
  private readonly clearance: Float32Array;

  constructor(spline: SpaSpline, material: Material) {
    let minX = Infinity;
    let maxX = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;
    for (let i = 0; i < spline.count; i++) {
      minX = Math.min(minX, spline.px[i]!);
      maxX = Math.max(maxX, spline.px[i]!);
      minZ = Math.min(minZ, spline.pz[i]!);
      maxZ = Math.max(maxZ, spline.pz[i]!);
    }
    this.minX = minX - MARGIN;
    this.minZ = minZ - MARGIN;
    this.cols = Math.ceil((maxX - minX + 2 * MARGIN) / CELL) + 1;
    this.rows = Math.ceil((maxZ - minZ + 2 * MARGIN) / CELL) + 1;
    const n = this.cols * this.rows;
    this.heights = new Float32Array(n);
    this.clearance = new Float32Array(n);
    const stride = 8;
    const position = new Float32Array(n * 3);
    const uv = new Float32Array(n * 2);
    const colour = new Float32Array(n * 3);
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const x = this.minX + c * CELL;
        const z = this.minZ + r * CELL;
        let best = Infinity;
        let nearest = 0;
        let sum = 0;
        let weight = 0;
        for (let i = 0; i < spline.count; i += stride) {
          const d2 = (spline.px[i]! - x) ** 2 + (spline.pz[i]! - z) ** 2;
          const w = 1 / (d2 * d2 + 2e5);
          sum += w * spline.py[i]!;
          weight += w;
          if (d2 < best) {
            best = d2;
            nearest = i;
          }
        }
        const d = Math.sqrt(best);
        const side = (x - spline.px[nearest]!) * -spline.tz[nearest]! + (z - spline.pz[nearest]!) * spline.tx[nearest]!;
        const extent = side > 0 ? spline.extentR[nearest]! : spline.extentL[nearest]!;
        const gap = d - extent;
        const hills = Math.sin(x * 0.0046 + 1.3) * Math.cos(z * 0.0039) * 17 + Math.sin(x * 0.011 + z * 0.008) * 5;
        const rim = MathUtils.smoothstep(gap, 160, 620) * 46;
        const natural = sum / weight + hills * MathUtils.smoothstep(gap, 25, 240) + rim;
        const sunk = spline.py[nearest]! - SKIRT_DROP - 0.6;
        const h = MathUtils.lerp(sunk, natural, MathUtils.smoothstep(gap, SKIRT_WIDTH + 4, SKIRT_WIDTH + 70));
        const o = r * this.cols + c;
        this.heights[o] = h;
        this.clearance[o] = gap;
        position.set([x, h, z], o * 3);
        uv.set([x / 9, z / 9], o * 2);
        const tone = 0.72 + 0.2 * Math.sin(x * 0.013 + z * 0.005) * Math.sin(z * 0.017);
        colour.set([tone * 0.92, tone, tone * 0.86], o * 3);
      }
    }
    const index = new Uint32Array((this.cols - 1) * (this.rows - 1) * 6);
    let k = 0;
    for (let r = 0; r < this.rows - 1; r++) {
      for (let c = 0; c < this.cols - 1; c++) {
        const a = r * this.cols + c;
        index.set([a, a + this.cols, a + 1, a + 1, a + this.cols, a + this.cols + 1], k);
        k += 6;
      }
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(position, 3));
    g.setAttribute('uv', new BufferAttribute(uv, 2));
    g.setAttribute('color', new BufferAttribute(colour, 3));
    g.setIndex(new BufferAttribute(index, 1));
    g.computeVertexNormals();
    this.mesh = new Mesh(g, material);
    this.mesh.matrixAutoUpdate = false;
    this.mesh.name = 'Terrain';
  }

  private lookup(field: Float32Array, x: number, z: number): number {
    const fx = MathUtils.clamp((x - this.minX) / CELL, 0, this.cols - 1.001);
    const fz = MathUtils.clamp((z - this.minZ) / CELL, 0, this.rows - 1.001);
    const c = Math.floor(fx);
    const r = Math.floor(fz);
    const at = (a: number, b: number): number => field[b * this.cols + a]!;
    const u = fx - c;
    const v = fz - r;
    return MathUtils.lerp(MathUtils.lerp(at(c, r), at(c + 1, r), u), MathUtils.lerp(at(c, r + 1), at(c + 1, r + 1), u), v);
  }

  height(x: number, z: number): number {
    return this.lookup(this.heights, x, z);
  }

  gap(x: number, z: number): number {
    return this.lookup(this.clearance, x, z);
  }

  get bounds(): [number, number, number, number] {
    return [this.minX, this.minZ, this.minX + (this.cols - 1) * CELL, this.minZ + (this.rows - 1) * CELL];
  }
}

interface Batch {
  matrices: Matrix4[];
  colours: Color[];
}

/** Collects instances into spatial sectors, so each InstancedMesh is frustum-culled on its own. */
class SectorBatcher {
  private readonly sectors = new Map<string, Batch>();

  add(matrix: Matrix4, colour?: Color): void {
    const e = matrix.elements;
    const key = `${Math.floor(e[12]! / SECTOR)}:${Math.floor(e[14]! / SECTOR)}`;
    let b = this.sectors.get(key);
    if (!b) {
      b = { matrices: [], colours: [] };
      this.sectors.set(key, b);
    }
    b.matrices.push(matrix);
    if (colour) b.colours.push(colour);
  }

  build(geometry: BufferGeometry, material: Material, parent: Group, shadows: boolean): InstancedMesh[] {
    const out: InstancedMesh[] = [];
    for (const b of this.sectors.values()) {
      const mesh = new InstancedMesh(geometry, material, b.matrices.length);
      b.matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
      b.colours.forEach((c, i) => mesh.setColorAt(i, c));
      mesh.computeBoundingSphere();
      mesh.matrixAutoUpdate = false;
      mesh.castShadow = shadows;
      mesh.receiveShadow = shadows;
      parent.add(mesh);
      out.push(mesh);
    }
    return out;
  }
}

const UP = new Vector3(0, 1, 0);

/** Every repeated trackside object, drawn through sectorised GPU instancing. */
export class EnvironmentInstancer {
  readonly group = new Group();
  /** Total instances per category, shown in the debug panel. */
  readonly counts: Record<string, number> = {};
  private readonly spline: SpaSpline;
  private readonly surface: TrackSurface;
  private readonly terrain: Terrain;
  private readonly trees: { mesh: InstancedMesh; full: number }[] = [];
  private readonly groundMaterial: MeshStandardMaterial;

  constructor(spline: SpaSpline, surface: TrackSurface, textures: SurfaceTextures) {
    this.spline = spline;
    this.surface = surface;
    this.group.name = 'Environment';
    this.groundMaterial = new MeshStandardMaterial({ map: textures.grassMap, normalMap: textures.grassNormal, roughness: 0.96, vertexColors: true });
    this.terrain = new Terrain(spline, this.groundMaterial);
    this.group.add(this.terrain.mesh);
    this.buildTrees(textures);
    this.buildBarriers(textures.fenceCard, textures.brushedNormal);
    this.buildMarshalPosts();
    this.buildGrandstands();
    this.buildPitComplex();
  }

  setWetness(wetness: number): void {
    this.groundMaterial.color.setScalar(1 - 0.35 * wetness);
    this.groundMaterial.roughness = MathUtils.lerp(0.96, 0.7, wetness);
  }

  applyQuality(preset: QualityPreset): void {
    for (const t of this.trees) {
      t.mesh.count = Math.max(1, Math.round(t.full * preset.treeDensity));
      t.mesh.castShadow = preset.treeShadows;
    }
  }

  private frameMatrix(s: number, lat: number, height: number, scale: Vector3, yaw = 0): Matrix4 {
    const f = this.spline.sample(s, SpaSpline.createFrame());
    const p = new Vector3(f.x - f.tz * lat, this.spline.heightAt(f, lat) + height, f.z + f.tx * lat);
    return new Matrix4().compose(p, new Quaternion().setFromAxisAngle(UP, f.heading + yaw), scale);
  }

  /** Three crossed cards; normals lean outwards and up so the crown shades like a volume. */
  private static treeGeometry(width: number, height: number): BufferGeometry {
    const pos: number[] = [];
    const nor: number[] = [];
    const uv: number[] = [];
    const idx: number[] = [];
    for (let k = 0; k < 3; k++) {
      const a = (k * Math.PI) / 3;
      const c = Math.cos(a) * width * 0.5;
      const s = Math.sin(a) * width * 0.5;
      const base = pos.length / 3;
      for (const [x, y] of [[-1, 0], [1, 0], [-1, 1], [1, 1]] as const) {
        pos.push(c * x, y * height - 0.4, s * x);
        const n = new Vector3(Math.cos(a) * x * 0.7, 0.55 + y * 0.6, Math.sin(a) * x * 0.7).normalize();
        nor.push(n.x, n.y, n.z);
        uv.push((x + 1) / 2, y);
      }
      idx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    return g;
  }

  private static treeMaterial(map: Texture): MeshStandardMaterial {
    const m = new MeshStandardMaterial({ map, alphaTest: 0.42, side: DoubleSide, roughness: 0.95 });
    // Both faces of a card use the authored crown normal instead of flipping it.
    m.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <normal_fragment_begin>',
        'float faceDirection = 1.0;\nvec3 normal = normalize(vNormal);\nvec3 nonPerturbedNormal = normal;',
      );
    };
    return m;
  }

  private buildTrees(textures: SurfaceTextures): void {
    const random = mulberry(2024);
    const pine = new SectorBatcher();
    const beech = new SectorBatcher();
    const [x0, z0, x1, z1] = this.terrain.bounds;
    let pines = 0;
    let beeches = 0;
    const plant = (x: number, z: number): void => {
      const isPine = Math.sin(x * 0.006) * Math.cos(z * 0.007) + random() * 1.3 > 0.42;
      const size = 0.72 + random() * 0.62;
      const m = new Matrix4().compose(
        new Vector3(x, this.terrain.height(x, z) - 0.3, z),
        new Quaternion().setFromAxisAngle(UP, random() * Math.PI),
        new Vector3(size * (0.88 + random() * 0.24), size * (0.86 + random() * 0.34), size * (0.88 + random() * 0.24)),
      );
      const l = 0.6 + random() * 0.5;
      const warm = random() * 0.22;
      if (isPine) {
        pine.add(m, new Color(l * (0.95 + warm), l, l * 0.92));
        pines++;
      } else {
        beech.add(m, new Color(l * (1 + warm * 1.4), l, l * 0.8));
        beeches++;
      }
    };
    // Dense wall of trees lining the circuit.
    const f = SpaSpline.createFrame();
    for (let i = 0; i < 9000; i++) {
      const s = random() * this.spline.length;
      this.spline.sample(s, f);
      const side = random() < 0.5 ? -1 : 1;
      // Leave room for the garages behind the pit lane.
      const clear = side > 0 && this.spline.pitBlend(s) > 0 ? 26 : 12;
      const lat = side * ((side > 0 ? f.extentR : f.extentL) + clear + random() ** 1.5 * 74);
      const x = f.x - f.tz * lat;
      const z = f.z + f.tx * lat;
      if (this.terrain.gap(x, z) > 11) plant(x, z);
    }
    // Sparser fill for the hills beyond.
    for (let i = 0; i < 9000; i++) {
      const x = MathUtils.lerp(x0, x1, random());
      const z = MathUtils.lerp(z0, z1, random());
      if (this.terrain.gap(x, z) > 60 && Math.sin(x * 0.009 + 2) + Math.sin(z * 0.008) > -1.1) plant(x, z);
    }
    const all = [
      ...pine.build(EnvironmentInstancer.treeGeometry(8.4, 17), EnvironmentInstancer.treeMaterial(textures.pineCard), this.group, false),
      ...beech.build(EnvironmentInstancer.treeGeometry(12.5, 13), EnvironmentInstancer.treeMaterial(textures.beechCard), this.group, false),
    ];
    for (const mesh of all) this.trees.push({ mesh, full: mesh.count });
    this.counts.pines = pines;
    this.counts.beeches = beeches;
  }

  private buildBarriers(fence: Texture, brushed: Texture): void {
    const L = this.spline.length;
    const step = 4;
    const n = Math.floor(L / step);
    const unit = L / n;
    // Double-corrugated W-beam: a folded sheet plus one post, x facing the track.
    const profile = [[0, 0.32], [0.07, 0.38], [0.07, 0.46], [0, 0.53], [0.07, 0.6], [0.07, 0.68], [0, 0.74], [0.07, 0.8], [0.07, 0.88], [0, 0.94]] as const;
    const pos: number[] = [];
    const uv: number[] = [];
    const idx: number[] = [];
    profile.forEach(([x, y], i) => {
      pos.push(x, y, -0.5, x, y, 0.5);
      uv.push(0, y * 3, 1, y * 3);
      if (i > 0) idx.push(i * 2 - 2, i * 2, i * 2 - 1, i * 2 - 1, i * 2, i * 2 + 1);
    });
    const beam = new BufferGeometry();
    beam.setAttribute('position', new Float32BufferAttribute(pos, 3));
    beam.setAttribute('uv', new Float32BufferAttribute(uv, 2));
    beam.setIndex(idx);
    beam.computeVertexNormals();
    const post = new BoxGeometry(0.12, 1.0, 0.028).translate(-0.09, 0.5, 0);
    const armcoGeometry = mergeGeometries([beam, post]);
    const armco = new SectorBatcher();
    const mesh = new SectorBatcher();
    const tyres = new SectorBatcher();
    const wall = new SectorBatcher();
    const fa = SpaSpline.createFrame();
    const fb = SpaSpline.createFrame();
    const point = (f: ReturnType<typeof SpaSpline.createFrame>, lat: number): Vector3 =>
      new Vector3(f.x - f.tz * lat, this.spline.heightAt(f, lat), f.z + f.tx * lat);
    const random = mulberry(77);
    let armcos = 0;
    let stacks = 0;
    /** Places a unit segment spanning two points; local +X faces the track. */
    const span = (a: Vector3, b: Vector3, side: number, height: number): Matrix4 => {
      const z = b.clone().sub(a);
      const length = z.length();
      z.normalize();
      // The rail profile bulges along +X, which must point back at the track on both sides.
      const forward = side > 0 ? z : z.clone().negate();
      const x = new Vector3().crossVectors(UP, forward).normalize();
      const y = new Vector3().crossVectors(forward, x);
      return new Matrix4()
        .makeBasis(x, y.multiplyScalar(height), forward.clone().multiplyScalar(length))
        .setPosition(a.clone().add(b).multiplyScalar(0.5));
    };
    for (let i = 0; i < n; i++) {
      const s = i * unit;
      this.spline.sample(s, fa);
      this.spline.sample(s + unit, fb);
      const index = Math.floor(s / this.spline.spacing) % this.spline.count;
      for (const side of [-1, 1]) {
        const la = side * (side > 0 ? fa.extentR : fa.extentL);
        const lb = side * (side > 0 ? fb.extentR : fb.extentL);
        const pit = side > 0 && this.spline.pitBlend(s) > 0.2;
        if (!pit) {
          const shade = 0.82 + random() * 0.25;
          armco.add(span(point(fa, la), point(fb, lb), side, 1), new Color(shade, shade, shade));
          armcos++;
          mesh.add(span(point(fa, la + side * 0.5), point(fb, lb + side * 0.5), side, 1));
        }
        const danger = side > 0 ? this.surface.gravelR[index]! : this.surface.gravelL[index]!;
        if (danger > STACK_MIN_GRAVEL && !pit) {
          for (let k = 0; k < 4; k++) {
            const t = (k + 0.5) / 4;
            const p = point(fa, la - side * 0.55).lerp(point(fb, lb - side * 0.55), t);
            const q = new Quaternion().setFromAxisAngle(UP, random() * 6);
            const c = random() < 0.16 ? new Color(0.62, 0.05, 0.04) : random() < 0.12 ? new Color(0.72, 0.72, 0.7) : new Color(0.06, 0.06, 0.065);
            tyres.add(new Matrix4().compose(p, q, new Vector3(1, 0.94 + random() * 0.1, 1)), c);
            stacks++;
          }
        }
      }
      if (this.spline.pitBlend(s) >= 1 && this.spline.pitBlend(s + unit) >= 1) {
        wall.add(span(point(fa, PIT_LANE.wall), point(fb, PIT_LANE.wall), 1, 1));
      }
    }
    const steel = new MeshStandardMaterial({ color: 0xa9afb4, metalness: 0.8, roughness: 0.5, normalMap: brushed, side: DoubleSide });
    armco.build(armcoGeometry, steel, this.group, true);
    const fenceGeometry = new PlaneGeometry(1, 2.7);
    fenceGeometry.rotateY(Math.PI / 2);
    fenceGeometry.translate(0, 2.3, 0);
    const fuv = fenceGeometry.attributes.uv!;
    for (let i = 0; i < fuv.count; i++) fuv.setXY(i, fuv.getX(i) * 4, fuv.getY(i) * 2.7);
    mesh.build(fenceGeometry, new MeshStandardMaterial({ map: fence, transparent: true, depthWrite: false, side: DoubleSide, roughness: 0.6, metalness: 0.4 }), this.group, false);
    // Four stacked tyres as one revolved silhouette: 144 triangles.
    const outline = [new Vector2(0.4, 0)];
    for (let k = 0; k < 4; k++) outline.push(new Vector2(0.44, k * 0.265 + 0.13), new Vector2(0.36, (k + 1) * 0.265));
    outline.push(new Vector2(0.16, 1.05));
    tyres.build(new LatheGeometry(outline, 8), new MeshStandardMaterial({ color: 0xffffff, roughness: 0.88 }), this.group, true);
    wall.build(new BoxGeometry(0.35, 1.05, 1.01).translate(0, 0.52, 0), new MeshStandardMaterial({ color: 0xc9cbca, roughness: 0.8 }), this.group, true);
    this.counts.armco = armcos;
    this.counts.fencePanels = armcos;
    this.counts.tyreStacks = stacks;
  }

  private buildMarshalPosts(): void {
    const hut = new SectorBatcher();
    const panel = new SectorBatcher();
    const colours = [new Color(0.95, 0.42, 0.06), new Color(0.9, 0.9, 0.9), new Color(0.98, 0.76, 0.1)];
    let count = 0;
    for (let s = 180; s < this.spline.length; s += 330) {
      if (this.spline.pitBlend(s) > 0) continue;
      const f = this.spline.sample(s, SpaSpline.createFrame());
      const lat = -(f.extentL + 2.6);
      const c = colours[count % 3]!;
      const m = this.frameMatrix(s, lat, 0, new Vector3(1, 1, 1));
      hut.add(m, c);
      panel.add(m, new Color(0.1, 1, 0.25));
      count++;
    }
    const cabin = mergeGeometries([
      new BoxGeometry(2.2, 2.1, 2.6).translate(0, 2.0, 0),
      new BoxGeometry(2.6, 0.14, 3).translate(0, 3.12, 0),
      new CylinderGeometry(0.06, 0.06, 1.6, 6).translate(0.9, 0.4, 1.1),
      new CylinderGeometry(0.06, 0.06, 1.6, 6).translate(0.9, 0.4, -1.1),
    ]);
    hut.build(cabin, new MeshStandardMaterial({ roughness: 0.7 }), this.group, true);
    // Local +X points to the left, away from the track, so the light panel faces -X.
    const light = new BoxGeometry(0.08, 0.8, 1.1).translate(-1.15, 2.2, 0);
    panel.build(light, new MeshStandardMaterial({ color: 0x0a0f0a, emissive: 0x12a83a, emissiveIntensity: 0.8 }), this.group, false);
    this.counts.marshalPosts = count;
  }

  private buildGrandstands(): void {
    const stand = new SectorBatcher();
    const crowd = new SectorBatcher();
    const random = mulberry(404);
    const palette = [0xd8342c, 0xf08a1c, 0xe9e6dc, 0x25548f, 0x1f7a4a, 0x2c2d33, 0xe9c22e, 0x7fb4d8].map((c) => new Color(c));
    const rows = 9;
    let stands = 0;
    let people = 0;
    // [start s, bays, side]
    for (const [s0, bays, side] of [[-150, 9, -1], [120, 6, -1], [330, 4, -1], [860, 7, -1], [1190, 4, 1], [2290, 6, -1], [3900, 6, -1], [6700, 5, -1]] as const) {
      for (let b = 0; b < bays; b++) {
        const s = s0 + b * 12.4;
        const f = this.spline.sample(s, SpaSpline.createFrame());
        const lat = side * ((side > 0 ? f.extentR : f.extentL) + 9.5);
        // Local +X is left of travel; seats must look back at the track.
        const base = this.frameMatrix(s, lat, -1.2, new Vector3(1, 1, 1), side < 0 ? 0 : Math.PI);
        stand.add(base);
        stands++;
        for (let r = 0; r < rows; r++) {
          for (let p = 0; p < 17; p++) {
            if (random() < 0.2) continue;
            const m = new Matrix4().makeTranslation(-4.1 + r * 0.95 + (random() - 0.5) * 0.12, 2.35 + r * 0.55, -5.6 + p * 0.7 + (random() - 0.5) * 0.2);
            const h = 0.86 + random() * 0.26;
            m.scale(new Vector3(1, h, 1)).premultiply(base);
            crowd.add(m, palette[Math.floor(random() * palette.length)]!.clone().multiplyScalar(0.7 + random() * 0.4));
            people++;
          }
        }
      }
    }
    const steps = Array.from({ length: rows }, (_, r) => new BoxGeometry(0.98, 0.5 + r * 0.55 + 1.4, 12.2).translate(-4.1 + r * 0.95, (0.5 + r * 0.55 + 1.4) / 2, 0));
    const roof = new BoxGeometry(9.6, 0.16, 12.4).rotateZ(-0.07).translate(0.4, 10.4, 0);
    const back = new BoxGeometry(0.2, 9.6, 12.4).translate(4.9, 5.2, 0);
    stand.build(mergeGeometries([...steps, roof, back]), new MeshStandardMaterial({ color: 0x8d959b, roughness: 0.75, metalness: 0.15 }), this.group, true);
    // A seated figure in 20 triangles: torso and head.
    const torso = new CylinderGeometry(0.17, 0.22, 0.62, 5, 1, true).translate(0, 0.32, 0);
    const head = new CylinderGeometry(0.1, 0.11, 0.24, 5).translate(0, 0.76, 0);
    crowd.build(mergeGeometries([torso, head]), new MeshStandardMaterial({ roughness: 0.9 }), this.group, false);
    this.counts.grandstandBays = stands;
    this.counts.spectators = people;
  }

  /** Garages along the pit lane, one instanced bay repeated. */
  private buildPitComplex(): void {
    const bays = new SectorBatcher();
    const doors = new SectorBatcher();
    const from = PIT_LANE.start + PIT_LANE.taper + 6;
    const total = this.spline.length - from + PIT_LANE.end - PIT_LANE.taper - 12;
    const lat = PIT_LANE.inner + PIT_LANE.width + 6.4;
    let count = 0;
    for (let d = 0; d < total; d += 8) {
      const m = this.frameMatrix(from + d, lat, 0, new Vector3(1, 1, 1));
      bays.add(m);
      doors.add(m, new Color().setHSL((count * 0.137) % 1, 0.35, 0.035));
      count++;
    }
    // Local +X faces the track here (left of travel), because the pits are on the right.
    const shell = mergeGeometries([
      new BoxGeometry(9, 0.4, 8.02).translate(-0.4, 4.1, 0),
      new BoxGeometry(8, 3.4, 8.02).translate(-1, 6, 0),
      new BoxGeometry(9.4, 0.25, 8.02).translate(-0.3, 7.85, 0),
      new BoxGeometry(10, 4.2, 0.35).translate(-0.4, 2, 4),
      new BoxGeometry(0.3, 4.2, 8.02).translate(-5, 2, 0),
    ]);
    bays.build(shell, new MeshStandardMaterial({ color: 0xd9dcdc, roughness: 0.55, metalness: 0.1 }), this.group, true);
    const glass = mergeGeometries([
      new BoxGeometry(0.1, 1.8, 7.4).translate(3.05, 6.1, 0),
      new BoxGeometry(0.1, 3.6, 7.5).translate(-2, 1.9, 0),
    ]);
    doors.build(glass, new MeshStandardMaterial({ roughness: 0.18, metalness: 0.4 }), this.group, false);
    this.counts.pitGarages = count;
  }
}
