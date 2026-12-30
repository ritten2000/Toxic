import { occlude, openAir } from '../cars/Occlusion.ts';
import { shade } from '../shaders/Shade.ts';
import { weather } from '../shaders/Weather.ts';
import {
  BoxGeometry, BufferAttribute, BufferGeometry, Color, CylinderGeometry, DoubleSide, Float32BufferAttribute, Frustum, Group, InstancedMesh,
  LatheGeometry, MathUtils, Matrix4, Mesh, MeshStandardMaterial, PlaneGeometry, Quaternion, Vector2, Vector3,
  type Material, type PerspectiveCamera, type Texture,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mulberry, type SurfaceTextures } from '../core/AssetManager.ts';
import { BROADLEAF_CELLS, PINE_CELLS } from '../core/TreeCards.ts';
import { worldNoise } from '../core/Noise.ts';
import type { QualityPreset } from '../core/QualityPresets.ts';
import { STACK_MIN_GRAVEL, type TrackSurface } from '../physics/TrackSurface.ts';
import { breakTiling } from '../shaders/Meadow.ts';
import { PARALLAX } from '../shaders/Parallax.ts';
import { TREE_WIND, createTreeMaterial } from '../shaders/TreeMaterial.ts';
import { besidePosters, buildBillboards } from './Billboards.ts';
import { ConeField } from './ConeField.ts';
import { FLAG_FOOT, Grandstands, ROWS, ROW_DEPTH, ROW_FLOOR, ROW_RISE, SEATS, SEAT_FROM, SEAT_PITCH } from './Grandstands.ts';
import {
  GARAGE, PIT_LAMPS, createPitGlow, createPitMaterial, garageGeometry, pitStandGeometry, teamColour, pitFenceGeometry, pitShaftGeometry, TERRACE, wallCrewGeometry,
} from './PitComplex.ts';
import { PIT_LANE, SpaSpline, GARAGES_FROM } from './SpaSpline.ts';
import { RaidillonStand } from './RaidillonStand.ts';
import { BRAND, boardTint, createSignMaterial, withBoards, withTyreLabels, type Brand } from './SponsorBoards.ts';
import { SKIRT_DROP, SKIRT_WIDTH } from './TrackBuilder.ts';

/** Height of the advertising above the rail; every 4 m panel carries one board of 4:1. */
const BOARDING = 0.96;
/** Rail panels in one run of the same brand; the last one stays empty. */
const BOARD_RUN = 9;
const CELL = 12;
const MARGIN = 620;

/** Distances in metres at view distance 1, measured to the edge of a sector. */
interface Range {
  /** Sector edge length: small sectors cull tightly, large ones save draw calls. */
  readonly sector: number;
  /** Beyond this the sector is not drawn at all. */
  readonly hide: number;
  /** Beyond this the cheaper geometry is used, if there is one. */
  readonly lod: number;
}

const RANGE = {
  tree: { sector: 420, hide: Infinity, lod: 260 },
  bush: { sector: 280, hide: 380, lod: 90 },
  barrier: { sector: 420, hide: 1500, lod: 260 },
  fence: { sector: 280, hide: 520, lod: Infinity },
  tyre: { sector: 280, hide: 800, lod: 110 },
  crowd: { sector: 280, hide: 700, lod: 130 },
  dressing: { sector: 420, hide: 1400, lod: Infinity },
  building: { sector: 420, hide: Infinity, lod: Infinity },
  pit: { sector: 140, hide: Infinity, lod: 75 },
  pitStand: { sector: 420, hide: 900, lod: Infinity },
  mast: { sector: 560, hide: 1800, lod: Infinity },
} as const satisfies Record<string, Range>;

/** One instanced sector with its distance rules. */
interface Sector {
  readonly mesh: InstancedMesh;
  readonly range: Range;
  readonly near: BufferGeometry;
  readonly far: BufferGeometry | null;
  readonly full: number;
}

/** Gives each instance its own roughness offset, hashed from its position. No extra vertex data. */
function varyRoughness<T extends MeshStandardMaterial>(material: T, amount: number): T {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vRough;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vRough = 0.0;
        #ifdef USE_INSTANCING
          vRough = (fract(sin(dot(floor(instanceMatrix[3].xz * 4.0), vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * ${amount.toFixed(3)};
        #endif`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vRough;')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + vRough, 0.04, 1.0);');
  };
  material.customProgramCacheKey = () => `rough${amount}`;
  return material;
}

/** Joints every four metres in the concrete of the pits, and a grating over the drain beside the wall; uv is place across and along the lane. */
function withDrain(material: MeshStandardMaterial): MeshStandardMaterial {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vLane;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLane = uv;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vLane;')
      .replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
        vec2 fine = fwidth(vLane);
        diffuseColor.rgb *= 1.0 - 0.5 * (1.0 - smoothstep(0.012, 0.012 + fine.y, abs(fract(vLane.y / 4.0 + 0.5) - 0.5) * 4.0)) * min(1.0, 0.05 / fine.y);
        float grate = 1.0 - smoothstep(0.11, 0.11 + fine.x, abs(vLane.x - ${(PIT_LANE.wall + 0.8).toFixed(2)}));
        float slot = mix(step(0.45, fract(vLane.y / 0.12)), 0.55, smoothstep(0.03, 0.1, fine.y));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.34, 0.33, 0.31) * (0.25 + 0.75 * slot), grate);`);
  };
  material.customProgramCacheKey = () => 'drain';
  return material;
}

/** Marks which vertices belong to a board, see `withBoards`. */
function markBoard(geometry: BufferGeometry, mark: (vertex: number) => number): BufferGeometry {
  const count = geometry.attributes.position!.count;
  return geometry.setAttribute('aBoard', new BufferAttribute(Float32Array.from({ length: count }, (_, i) => mark(i)), 1));
}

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
        const hills = Math.sin(x * 0.0046 + 1.3) * Math.cos(z * 0.0039) * 17 + Math.sin(x * 0.011 + z * 0.008) * 5
          + worldNoise.fbm2(x * 0.0065, z * 0.0065, 3) * 7;
        const rim = MathUtils.smoothstep(gap, 160, 620) * 46;
        const natural = sum / weight + hills * MathUtils.smoothstep(gap, 25, 240) + rim;
        const sunk = spline.py[nearest]! - SKIRT_DROP - 0.6;
        const h = MathUtils.lerp(sunk, natural, MathUtils.smoothstep(gap, SKIRT_WIDTH + 4, SKIRT_WIDTH + 70));
        const o = r * this.cols + c;
        this.heights[o] = h;
        this.clearance[o] = gap;
        position.set([x, h, z], o * 3);
        uv.set([x / 5, z / 5], o * 2);
        // Meadows and dry patches instead of a regular wave.
        const tone = 0.72 + 0.24 * worldNoise.fbm2(x * 0.007, z * 0.007, 4);
        const dry = 0.5 + 0.5 * worldNoise.simplex2(x * 0.0031 + 90, z * 0.0031);
        colour.set([tone * (0.86 + 0.14 * dry), tone, tone * (0.92 - 0.14 * dry)], o * 3);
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
  private readonly range: Range;

  constructor(range: Range) {
    this.range = range;
  }

  add(matrix: Matrix4, colour?: Color): void {
    const e = matrix.elements;
    const key = `${Math.floor(e[12]! / this.range.sector)}:${Math.floor(e[14]! / this.range.sector)}`;
    let b = this.sectors.get(key);
    if (!b) {
      b = { matrices: [], colours: [] };
      this.sectors.set(key, b);
    }
    b.matrices.push(matrix);
    if (colour) b.colours.push(colour);
  }

  /** Puts the instances of every sector in random order, so that a lower count thins them evenly. */
  shuffle(random: () => number): void {
    for (const { matrices, colours } of this.sectors.values()) {
      for (let i = matrices.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [matrices[i], matrices[j]] = [matrices[j]!, matrices[i]!];
        if (colours.length) [colours[i], colours[j]] = [colours[j]!, colours[i]!];
      }
    }
  }

  /** `far` is an optional low-detail geometry; both share the instance buffers. */
  build(geometry: BufferGeometry, material: Material, parent: Group, shadows: boolean, registry: Sector[], far: BufferGeometry | null = null): Sector[] {
    const out: Sector[] = [];
    for (const b of this.sectors.values()) {
      const mesh = new InstancedMesh(geometry, material, b.matrices.length);
      b.matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
      b.colours.forEach((c, i) => mesh.setColorAt(i, c));
      mesh.computeBoundingSphere();
      mesh.matrixAutoUpdate = false;
      mesh.castShadow = shadows;
      mesh.receiveShadow = shadows;
      parent.add(mesh);
      out.push({ mesh, range: this.range, near: geometry, far, full: b.matrices.length });
    }
    registry.push(...out);
    return out;
  }
}

const UP = new Vector3(0, 1, 0);

/** Grandstands: lap position of the first bay, number of bays, side of the track (1 is right). */
const STANDS = [[-150, 9, -1], [120, 6, -1], [330, 4, -1], [860, 7, -1], [1190, 4, 1], [2290, 6, -1], [3900, 6, -1], [6700, 5, -1]] as const;
/** Length of one grandstand bay. */
const BAY = 12.4;

/** Every repeated trackside object, drawn through sectorised GPU instancing. */
export class EnvironmentInstancer {
  readonly group = new Group();
  /** Total instances per category, shown in the debug panel. */
  readonly counts: Record<string, number> = {};
  private readonly spline: SpaSpline;
  private readonly surface: TrackSurface;
  private readonly terrain: Terrain;
  readonly cones: ConeField;
  /** Where fans let off coloured smoke, in front of the grandstands. */
  readonly flares: { readonly at: Vector3; readonly colour: Color }[] = [];
  private readonly sectors: Sector[] = [];
  private readonly trees = new Set<Sector>();
  private readonly crowds = new Set<Sector>();
  private readonly stands = new Grandstands();
  private readonly raidillon: RaidillonStand;
  private pitGlow: Mesh | null = null;
  private readonly lampMaterial = new MeshStandardMaterial({ color: 0xd8dde0, roughness: 0.25, metalness: 0.1, emissive: 0xfff1d6, emissiveIntensity: 0 });
  private treeDensity = 1;
  private crowdDensity = 1;
  /** Scales every hide and LOD distance. */
  viewDistance = 1;
  private readonly eye = new Vector3();
  private readonly frustum = new Frustum();
  private readonly projection = new Matrix4();
  private readonly groundMaterial: MeshStandardMaterial;

  constructor(spline: SpaSpline, surface: TrackSurface, textures: SurfaceTextures) {
    this.spline = spline;
    this.surface = surface;
    this.group.name = 'Environment';
    this.groundMaterial = breakTiling(new MeshStandardMaterial({ map: textures.grassMap, normalMap: textures.grassNormal, roughness: 0.96, vertexColors: true }));
    this.terrain = new Terrain(spline, this.groundMaterial);
    this.group.add(this.terrain.mesh);
    this.raidillon = new RaidillonStand(spline);
    this.buildTrees(textures);
    this.buildBarriers(textures.fenceCard, textures.brushedNormal);
    this.buildMarshalPosts();
    this.buildGrandstands();
    this.buildSigns();
    this.buildPitComplex(textures.fenceCard);
    this.buildLightMasts();
    this.cones = new ConeField(spline, surface);
    this.counts.cones = this.cones.mesh.count;
    this.group.add(this.cones.mesh);
  }

  setWetness(wetness: number): void {
    this.groundMaterial.color.setScalar(1 - 0.35 * wetness);
    this.groundMaterial.roughness = MathUtils.lerp(0.96, 0.7, wetness);
    PIT_LAMPS.uDamp.value = wetness;
  }

  applyQuality(preset: QualityPreset): void {
    this.treeDensity = preset.treeDensity;
    this.crowdDensity = preset.crowdDensity;
    this.viewDistance = preset.viewDistance;
    PARALLAX.uParallaxSteps.value = preset.parallaxSteps;
    for (const t of this.trees) t.mesh.castShadow = preset.treeShadows;
  }

  /** Moves flags and spectators; they get excited when a car comes by at (x, z). */
  animate(dt: number, x: number, z: number, speed: number, gust: number): void {
    this.stands.animate(dt, x, z, speed, gust);
    TREE_WIND.uTreeTime.value = (TREE_WIND.uTreeTime.value + dt) % 3600;
    TREE_WIND.uTreeGust.value = gust;
  }

  /** Floodlights and the lamps under the grandstand roofs come on under dark clouds. */
  setGloom(storm: number): void {
    const gloom = MathUtils.smoothstep(storm, 0.3, 0.8);
    this.lampMaterial.emissiveIntensity = 7 * gloom;
    this.stands.setGloom(gloom);
    PIT_LAMPS.uDusk.value = gloom;
    // In daylight nothing of it can be seen.
    if (this.pitGlow) this.pitGlow.visible = gloom > 0.02;
  }

  /**
   * Distance culling and LOD, once per frame. Three.js then frustum-culls every remaining sector on its
   * bounding sphere, in the main view as well as in the shadow, mirror and probe passes.
   */
  update(camera: PerspectiveCamera): void {
    this.eye.setFromMatrixPosition(camera.matrixWorld);
    // A long lens magnifies, so it needs detail further out.
    const zoom = Math.max(1, 50 / camera.fov);
    const scale = this.viewDistance * zoom;
    for (const s of this.sectors) {
      const sphere = s.mesh.boundingSphere!;
      const d = Math.max(0, sphere.center.distanceTo(this.eye) - sphere.radius);
      s.mesh.visible = d < s.range.hide * scale;
      if (!s.mesh.visible) continue;
      if (s.far) {
        const geometry = d > s.range.lod * scale ? s.far : s.near;
        if (s.mesh.geometry !== geometry) s.mesh.geometry = geometry;
      }
      if (this.trees.has(s)) {
        // Instances are in random order, so a lower count thins the wood evenly.
        const thin = 1 - 0.5 * MathUtils.smoothstep(d, 350 * scale, 1500 * scale);
        s.mesh.count = Math.max(1, Math.round(s.full * this.treeDensity * thin));
      } else if (this.crowds.has(s)) {
        const thin = 1 - 0.55 * MathUtils.smoothstep(d, 160 * scale, 650 * scale);
        s.mesh.count = Math.max(1, Math.round(s.full * this.crowdDensity * thin));
      }
    }
  }

  /** Instances that survive both culling stages, for the debug panel. */
  visibleInstances(camera: PerspectiveCamera, others: readonly InstancedMesh[]): { drawn: number; total: number; batches: number } {
    this.frustum.setFromProjectionMatrix(this.projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    let drawn = this.cones.mesh.count;
    let total = drawn;
    let batches = 1;
    for (const mesh of others) {
      total += mesh.count;
      if (!this.frustum.intersectsObject(mesh)) continue;
      drawn += mesh.count;
      batches++;
    }
    for (const s of this.sectors) {
      total += s.full;
      if (!s.mesh.visible || !this.frustum.intersectsSphere(s.mesh.boundingSphere!)) continue;
      drawn += s.mesh.count;
      batches++;
    }
    return { drawn, total, batches };
  }

  private frameMatrix(s: number, lat: number, height: number, scale: Vector3, yaw = 0): Matrix4 {
    const f = this.spline.sample(s, SpaSpline.createFrame());
    const p = new Vector3(f.x - f.tz * lat, this.spline.heightAt(f, lat) + height, f.z + f.tx * lat);
    return new Matrix4().compose(p, new Quaternion().setFromAxisAngle(UP, f.heading + yaw), scale);
  }

  /** Crossed cards (three near, two far); normals lean outwards and up so the crown shades like a volume. */
  private static treeGeometry(width: number, height: number, cards: number): BufferGeometry {
    const pos: number[] = [];
    const nor: number[] = [];
    const uv: number[] = [];
    const idx: number[] = [];
    for (let k = 0; k < cards; k++) {
      const a = (k * Math.PI) / cards;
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

  /** True next to a grandstand, with some room at both ends for the crowns. */
  private besideStand(s: number, side: number): boolean {
    return STANDS.some(([start, bays, at]) => {
      const d = this.spline.delta(start, s);
      return at === side && d > -14 && d < bays * BAY + 8;
    });
  }

  private buildTrees(textures: SurfaceTextures): void {
    const random = mulberry(2024);
    const pine = new SectorBatcher(RANGE.tree);
    const beech = new SectorBatcher(RANGE.tree);
    const [x0, z0, x1, z1] = this.terrain.bounds;
    let pines = 0;
    let beeches = 0;
    const plant = (x: number, z: number): void => {
      if (this.raidillon.covers(x, z, 5)) return;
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
        beech.add(m, new Color(l * (0.98 + warm * 0.7), l, l * 0.9));
        beeches++;
      }
    };
    // Dense wall of trees lining the circuit.
    const f = SpaSpline.createFrame();
    for (let i = 0; i < 9000; i++) {
      const s = random() * this.spline.length;
      this.spline.sample(s, f);
      const side = random() < 0.5 ? -1 : 1;
      // Leave room for the garages behind the pit lane, and for the grandstands.
      const clear = side > 0 && this.spline.pitBlend(s) > 0 ? 26 : this.besideStand(s, side) ? 23 : 12;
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
    // Undergrowth at the foot of the wood. The card is sunk so only the crown shows.
    const bush = new SectorBatcher(RANGE.bush);
    let bushes = 0;
    for (let i = 0; i < 4200; i++) {
      const s = random() * this.spline.length;
      this.spline.sample(s, f);
      const side = random() < 0.5 ? -1 : 1;
      const clear = side > 0 && this.spline.pitBlend(s) > 0 ? 24 : this.besideStand(s, side) ? 18 : 5;
      const lat = side * ((side > 0 ? f.extentR : f.extentL) + clear + random() ** 2 * 16);
      const x = f.x - f.tz * lat;
      const z = f.z + f.tx * lat;
      if (this.terrain.gap(x, z) < 4.5) continue;
      const size = 0.6 + random() * 0.9;
      const l = 0.5 + random() * 0.5;
      if (this.raidillon.covers(x, z, 1)) continue;
      bush.add(new Matrix4().compose(
        new Vector3(x, this.terrain.height(x, z) - 1.25 * size, z),
        new Quaternion().setFromAxisAngle(UP, random() * Math.PI),
        new Vector3(size * (0.9 + random() * 0.5), size, size * (0.9 + random() * 0.5)),
      ), new Color(l * (0.85 + random() * 0.3), l, l * 0.75));
      bushes++;
    }
    const conifer = createTreeMaterial(textures.pineCard, PINE_CELLS);
    const broadleaf = createTreeMaterial(textures.beechCard, BROADLEAF_CELLS);
    const card = EnvironmentInstancer.treeGeometry;
    const undergrowth = bush.build(card(3.4, 3.3, 3), broadleaf.material, this.group, false, this.sectors, card(3.4, 3.3, 2));
    this.counts.bushes = bushes;
    const conifers = pine.build(card(8.6, 17.2, 3), conifer.material, this.group, false, this.sectors, card(8.6, 17.2, 2));
    const leafy = beech.build(card(13, 13, 3), broadleaf.material, this.group, false, this.sectors, card(13, 13, 2));
    for (const s of conifers) s.mesh.customDepthMaterial = conifer.depth;
    for (const s of [...leafy, ...undergrowth]) s.mesh.customDepthMaterial = broadleaf.depth;
    for (const sector of [...undergrowth, ...conifers, ...leafy]) this.trees.add(sector);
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
    // Flat until the shader lifts it, so that panels without a board cost nothing and cast no shadow.
    const boarding = markBoard(new PlaneGeometry(1, 0).rotateY(Math.PI / 2).translate(-0.02, BOARDING, 0), () => 2);
    const armcoGeometry = mergeGeometries([markBoard(beam, () => 0), markBoard(post, () => 0), boarding]);
    const armco = new SectorBatcher(RANGE.barrier);
    const mesh = new SectorBatcher(RANGE.fence);
    const tyres = new SectorBatcher(RANGE.tyre);
    const wall = new SectorBatcher(RANGE.barrier);
    const fa = SpaSpline.createFrame();
    const fb = SpaSpline.createFrame();
    const point = (f: ReturnType<typeof SpaSpline.createFrame>, lat: number): Vector3 =>
      new Vector3(f.x - f.tz * lat, this.spline.heightAt(f, lat), f.z + f.tx * lat);
    const random = mulberry(77);
    const brands = [
      BRAND.daddy, BRAND.seoul, BRAND.stanceRacing, BRAND.popcorn, BRAND.flavieWorks, BRAND.kimchi, BRAND.stance08, BRAND.carter, BRAND.flavieRacing, BRAND.hendrix,
      BRAND.stanceSpec, BRAND.millbrooks, BRAND.flavie, BRAND.stanceWorks, BRAND.flavieSpec,
    ] as const;
    const PIT_WALL = [BRAND.stance, BRAND.stanceRacing, BRAND.flavieRacing, BRAND.stanceSpec, BRAND.flavieSpec] as const;
    /** Runs of one brand with open rail in between; tyres advertise where the tyre stacks are. */
    const brandAt = (panel: number, side: number, stacks: boolean): Brand | null => {
      // Slow corners are sold out: no gaps, and another brand every third panel.
      if (besidePosters(this.spline, panel * unit, side, 45)) {
        const block = Math.floor(panel / 3);
        return block % 4 === 3 ? BRAND.stance : brands[(block * 4 + (side > 0 ? 7 : 0)) % brands.length]!;
      }
      const run = Math.floor(panel / BOARD_RUN) * 2 + (side > 0 ? 1 : 0);
      if (panel % BOARD_RUN === BOARD_RUN - 1) return null;
      const pick = worldNoise.hash(run + 907);
      if (stacks && pick < 0.6) return BRAND.stance;
      return pick > 0.45 ? brands[Math.floor(worldNoise.hash(run + 1511) * brands.length)]! : null;
    };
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
        const danger = side > 0 ? this.surface.gravelR[index]! : this.surface.gravelL[index]!;
        if (!pit) {
          const shade = 0.82 + random() * 0.25;
          armco.add(span(point(fa, la), point(fb, lb), side, 1), boardTint(shade, brandAt(i, side, danger > STACK_MIN_GRAVEL)));
          armcos++;
          mesh.add(span(point(fa, la + side * 0.5), point(fb, lb + side * 0.5), side, 1));
        }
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
        wall.add(span(point(fa, PIT_LANE.wall), point(fb, PIT_LANE.wall), 1, 1), boardTint(1, i % 2 === 0 ? PIT_WALL[(i / 2) % PIT_WALL.length]! : null));
      }
    }
    const steel = varyRoughness(new MeshStandardMaterial({ color: 0xa9afb4, metalness: 0.8, roughness: 0.5, normalMap: brushed, side: DoubleSide }), 0.3);
    // From afar the corrugation and the post are smaller than a pixel: one flat strip will do.
    const strip = new PlaneGeometry(1, 0.62).rotateY(Math.PI / 2).translate(0.04, 0.63, 0);
    armco.build(armcoGeometry, weather(withBoards(steel, 1), { splash: 0.5, dirt: 0.55, rubs: 0.7 }), this.group, true, this.sectors, mergeGeometries([markBoard(strip, () => 0), boarding]));
    const fenceGeometry = new PlaneGeometry(1, 2.7);
    fenceGeometry.rotateY(Math.PI / 2);
    fenceGeometry.translate(0, 2.3, 0);
    const fuv = fenceGeometry.attributes.uv!;
    for (let i = 0; i < fuv.count; i++) fuv.setXY(i, fuv.getX(i) * 4, fuv.getY(i) * 2.7);
    mesh.build(fenceGeometry, new MeshStandardMaterial({ map: fence, transparent: true, depthWrite: false, side: DoubleSide, roughness: 0.6, metalness: 0.4 }), this.group, false, this.sectors);
    // Four stacked tyres as one revolved silhouette: 144 triangles.
    const outline = [new Vector2(0.4, 0)];
    for (let k = 0; k < 4; k++) outline.push(new Vector2(0.44, k * 0.265 + 0.13), new Vector2(0.36, (k + 1) * 0.265));
    outline.push(new Vector2(0.16, 1.05));
    const drum = new CylinderGeometry(0.42, 0.42, 1.05, 6).translate(0, 0.525, 0);
    const rubber = weather(withTyreLabels(varyRoughness(new MeshStandardMaterial({ color: 0xffffff, roughness: 0.84 }), 0.28), 0.56, 0.77), { splash: 0.3, dirt: 0.6 });
    occlude(rubber);
    openAir(drum);
    tyres.build(shade(new LatheGeometry(outline, 10), 0.05, 0.5), rubber, this.group, true, this.sectors, drum);
    const block = new BoxGeometry(0.35, 1.05, 1.01).translate(0, 0.52, 0);
    markBoard(block, (v) => (Math.abs(block.attributes.normal!.getX(v)) > 0.5 ? 1 : 0));
    wall.build(block, weather(withBoards(varyRoughness(new MeshStandardMaterial({ color: 0xc9cbca, roughness: 0.8 }), 0.2)), { splash: 0.35, dirt: 0.6, rubs: 0.8 }), this.group, true, this.sectors);
    this.counts.armco = armcos;
    this.counts.fencePanels = armcos;
    this.counts.tyreStacks = stacks;
  }

  private buildMarshalPosts(): void {
    const hut = new SectorBatcher(RANGE.building);
    const panel = new SectorBatcher(RANGE.building);
    const colours = [new Color(0.95, 0.42, 0.06), new Color(0.9, 0.9, 0.9), new Color(0.98, 0.76, 0.1)];
    let count = 0;
    for (let s = 180; s < this.spline.length; s += 330) {
      if (this.spline.pitBlend(s) > 0) continue;
      const f = this.spline.sample(s, SpaSpline.createFrame());
      const lat = -(f.extentL + 2.6);
      const c = colours[count % 3]!;
      const m = this.frameMatrix(s, lat, 0, new Vector3(1, 1, 1));
      if (this.raidillon.covers(m.elements[12]!, m.elements[14]!, 3)) continue;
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
    hut.build(cabin, weather(varyRoughness(new MeshStandardMaterial({ roughness: 0.7 }), 0.2), { splash: 0.5 }), this.group, true, this.sectors);
    // Local +X points to the left, away from the track, so the light panel faces -X.
    const light = new BoxGeometry(0.08, 0.8, 1.1).translate(-1.15, 2.2, 0);
    panel.build(light, new MeshStandardMaterial({ color: 0x0a0f0a, emissive: 0x12a83a, emissiveIntensity: 0.8 }), this.group, false, this.sectors);
    this.counts.marshalPosts = count;
  }

  private buildGrandstands(): void {
    const stand = new SectorBatcher(RANGE.building);
    const crowd = new SectorBatcher(RANGE.crowd);
    const dressing = new SectorBatcher(RANGE.dressing);
    const random = mulberry(404);
    const palette = [0xd8342c, 0xf08a1c, 0xe9e6dc, 0x25548f, 0x1f7a4a, 0x2c2d33, 0xe9c22e, 0x7fb4d8].map((c) => new Color(c));
    let stands = 0;
    let people = 0;
    const [yellow, red] = [new Color(0.95, 0.62, 0.05), new Color(0.78, 0.04, 0.04)];
    for (const [s0, bays, side] of STANDS) {
      for (const [bay, colour] of [[0.4, yellow], [bays - 1.4, red]] as const) {
        const f = this.spline.sample(s0 + bay * BAY, SpaSpline.createFrame());
        const lat = side * ((side > 0 ? f.extentR : f.extentL) + 2.6);
        this.flares.push({ at: new Vector3().setFromMatrixPosition(this.frameMatrix(s0 + bay * BAY, lat, 0.4, new Vector3(1, 1, 1))), colour });
      }
      for (let b = 0; b < bays; b++) {
        const s = s0 + b * BAY;
        const f = this.spline.sample(s, SpaSpline.createFrame());
        const lat = side * ((side > 0 ? f.extentR : f.extentL) + 9.5);
        // Local +X is left of travel; seats must look back at the track.
        const base = this.frameMatrix(s, lat, -1.2, new Vector3(1, 1, 1), side < 0 ? 0 : Math.PI);
        stand.add(base);
        dressing.add(base, Grandstands.blockColour(stands));
        stands++;
        for (let r = 0; r < ROWS; r++) {
          for (let p = 0; p < SEATS; p++) {
            // The stairs run up at the end of every bay.
            if (random() < 0.16) continue;
            const m = new Matrix4().makeTranslation(-4.0 + r * ROW_DEPTH + (random() - 0.5) * 0.08, ROW_FLOOR + 0.44 + r * ROW_RISE, SEAT_FROM + p * SEAT_PITCH + (random() - 0.5) * 0.1);
            const h = 0.86 + random() * 0.26;
            m.scale(new Vector3(1, h, 1)).premultiply(base);
            // Groups of fans wear the colours of their block; the others come as they are.
            const fan = random() < 0.38;
            crowd.add(m, (fan ? Grandstands.blockColour(stands - 1) : palette[Math.floor(random() * palette.length)]!.clone()).multiplyScalar(0.7 + random() * 0.4));
            people++;
          }
        }
      }
    }
    stand.build(Grandstands.building(), this.stands.structure, this.group, true, this.sectors);
    dressing.build(Grandstands.dressing(), this.stands.dressing, this.group, false, this.sectors);
    crowd.shuffle(random);
    const people3d = crowd.build(Grandstands.spectator(true), this.stands.crowd, this.group, false, this.sectors, Grandstands.spectator(false));
    for (const s of people3d) this.crowds.add(s);
    this.counts.grandstandBays = stands;
    this.counts.spectators = people;
  }

  /** Posters at the slow corners and the grandstand of Raidillon. */
  private buildSigns(): void {
    const material = weather(createSignMaterial(), { dirt: 0.4 });
    const { group, count } = buildBillboards(this.spline, material);
    this.group.add(group);
    this.counts.posters = count;
    const building = new Mesh(this.raidillon.geometry(), material);
    building.name = 'RaidillonStand';
    building.castShadow = building.receiveShadow = true;
    building.matrixAutoUpdate = false;
    this.group.add(building);

    const random = mulberry(1922);
    const shirts = [0xe9c22e, 0xd8342c, 0x1c1d20, 0xe9e6dc, 0x25548f, 0xf08a1c, 0x7fb4d8].map((c) => new Color(c));
    const crowd = new SectorBatcher(RANGE.crowd);
    const fans = this.raidillon.crowd(random, () => shirts[Math.floor(random() ** 1.5 * shirts.length)]!.clone().multiplyScalar(0.7 + random() * 0.4));
    for (const { matrix, colour } of fans) crowd.add(matrix, colour);
    crowd.shuffle(random);
    for (const s of crowd.build(Grandstands.spectator(true), this.stands.crowd, this.group, false, this.sectors, Grandstands.spectator(false))) this.crowds.add(s);
    this.counts.spectators = (this.counts.spectators ?? 0) + fans.length;
    const flags = new SectorBatcher(RANGE.dressing);
    for (const m of this.raidillon.flags(FLAG_FOOT)) flags.add(m, new Color(1, 1, 1));
    flags.build(Grandstands.flags(), this.stands.dressing, this.group, false, this.sectors);
  }

  /** Garages along the pit lane, one instanced bay repeated, and the command posts on the pit wall. */
  private buildPitComplex(fence: Texture): void {
    const bays = new SectorBatcher(RANGE.pit);
    const posts = new SectorBatcher(RANGE.pitStand);
    const from = GARAGES_FROM;
    const total = this.spline.length - from + PIT_LANE.end - PIT_LANE.taper - 12;
    const lat = PIT_LANE.inner + PIT_LANE.width + 6.4;
    const shafts = new SectorBatcher(RANGE.pitStand);
    const fences = new SectorBatcher(RANGE.fence);
    const screens = new SectorBatcher(RANGE.fence);
    const gangs = new SectorBatcher(RANGE.crowd);
    const guests = new SectorBatcher(RANGE.crowd);
    const random = mulberry(1950);
    const one = new Vector3(1, 1, 1);
    const shirts = [0xe9e6dc, 0x25548f, 0x2c2d33, 0xd8342c, 0x7fb4d8].map((c) => new Color(c));
    let count = 0;
    // Local +X faces the track here (left of travel), because the pits are on the right.
    for (let d = 0; d < total; d += GARAGE) {
      const team = teamColour(Math.floor(count / 2));
      bays.add(this.frameMatrix(from + d, lat, 0, new Vector3(1, 1, 1)), team);
      if (count % 2 === 0) posts.add(this.frameMatrix(from + d + GARAGE / 2, PIT_LANE.wall + 0.95, 0, new Vector3(1, 1, 1)), team);
      // Between two teams, so that it never stands in front of a name.
      if (count % 4 === 1) shafts.add(this.frameMatrix(from + d + GARAGE / 2, lat, 0, one));
      // Beside a command post the wall is open, and that is where the team hangs over it.
      for (const [piece, into] of [[-2, count % 2 === 0], [2, count % 2 === 1]] as const) {
        if (into) {
          const m = this.frameMatrix(from + d + piece, PIT_LANE.wall, 0, one);
          fences.add(m);
          screens.add(m);
        }
      }
      if (count % 2 === 1 && random() < 0.6) gangs.add(this.frameMatrix(from + d + 4.6, PIT_LANE.wall + 0.42, 0, one), team);
      for (let k = 0; k < 12; k++) {
        if (random() < 0.18) continue;
        const at = new Matrix4().makeRotationY(Math.PI).setPosition(4.3 - 0.6 * (k % 2) - random() * 0.25, TERRACE + 0.86, -GARAGE / 2 + 0.4 + k * 0.63 + random() * 0.25);
        guests.add(at.premultiply(this.frameMatrix(from + d, lat, 0, one)), (random() < 0.45 ? team.clone() : shirts[Math.floor(random() * shirts.length)]!.clone()).multiplyScalar(0.7 + random() * 0.4));
      }
      count++;
    }
    const material = weather(createPitMaterial(), { splash: 0.5, dirt: 0.45 });
    bays.build(garageGeometry(true), material, this.group, true, this.sectors, garageGeometry(false));
    posts.build(pitStandGeometry(), material, this.group, true, this.sectors);
    shafts.build(pitShaftGeometry(), material, this.group, true, this.sectors);
    fences.build(pitFenceGeometry(), material, this.group, false, this.sectors);
    gangs.build(wallCrewGeometry(), material, this.group, true, this.sectors);
    guests.shuffle(random);
    for (const s of guests.build(Grandstands.spectator(true), this.stands.crowd, this.group, false, this.sectors, Grandstands.spectator(false))) this.crowds.add(s);
    const pane = new PlaneGeometry(3.86, 0.86).rotateY(Math.PI / 2).translate(0, 1.57, 0);
    screens.build(pane, new MeshStandardMaterial({ color: 0xb9ccd2, roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.2, depthWrite: false, side: DoubleSide }), this.group, false, this.sectors);
    const net = new PlaneGeometry(4, 1).rotateY(Math.PI / 2).translate(0, 2.52, 0);
    const mesh = net.attributes.uv!;
    for (let i = 0; i < mesh.count; i++) mesh.setXY(i, mesh.getX(i) * 16, mesh.getY(i) * 4);
    screens.build(net, new MeshStandardMaterial({ map: fence, color: 0x4f8a72, transparent: true, depthWrite: false, side: DoubleSide, roughness: 0.7 }), this.group, false, this.sectors);
    this.counts.pitGarages = count;
    // Concrete apron from the pit lane to the doors. It follows the slope of the road, which the garages step down.
    const apron: number[] = [];
    const cells: number[] = [];
    const ways: number[] = [];
    const f = SpaSpline.createFrame();
    const stations = Math.ceil((count * GARAGE) / 4);
    for (let i = 0; i <= stations; i++) {
      this.spline.sample(from - GARAGE / 2 + i * 4, f);
      // The second strip runs along the pit wall, up to the drain.
      for (const side of [PIT_LANE.inner + PIT_LANE.width - 0.3, lat - 3.9, PIT_LANE.wall + 0.1, PIT_LANE.wall + 1.0]) {
        apron.push(f.x - f.tz * side, this.spline.heightAt(f, side) + 0.03, f.z + f.tx * side);
        ways.push(side, i * 4);
      }
      const v = i * 4;
      if (i > 0) for (const k of [0, 2]) cells.push(v + k - 4, v + k - 3, v + k, v + k - 3, v + k + 1, v + k);
    }
    const ground = new BufferGeometry();
    ground.setAttribute('position', new Float32BufferAttribute(apron, 3));
    ground.setAttribute('uv', new Float32BufferAttribute(ways, 2));
    ground.setIndex(cells);
    ground.computeVertexNormals();
    const concrete = new Mesh(ground, weather(withDrain(new MeshStandardMaterial({ color: 0x8a8983, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 })), { dirt: 0.55 }));
    concrete.receiveShadow = true;
    concrete.matrixAutoUpdate = false;
    this.group.add(concrete);
    // What falls out of the lit garages in dark weather.
    const shine: number[] = [];
    const reach: number[] = [];
    const quads: number[] = [];
    for (let i = 0; i <= stations; i++) {
      this.spline.sample(from - GARAGE / 2 + i * 4, f);
      for (const [k, out] of [0, 3, 7.5].entries()) {
        const side = lat - 4.6 - out;
        shine.push(f.x - f.tz * side, this.spline.heightAt(f, side) + 0.045, f.z + f.tx * side);
        reach.push(out, i * 4);
        const v = i * 3 + k;
        if (i > 0 && k > 0) quads.push(v - 4, v - 3, v - 1, v - 3, v, v - 1);
      }
    }
    const spill = new BufferGeometry();
    spill.setAttribute('position', new Float32BufferAttribute(shine, 3));
    spill.setAttribute('uv', new Float32BufferAttribute(reach, 2));
    spill.setIndex(quads);
    const glow = createPitGlow();
    glow.side = DoubleSide;
    this.pitGlow = new Mesh(spill, glow);
    this.pitGlow.name = 'PitGlow';
    this.pitGlow.matrixAutoUpdate = false;
    this.group.add(this.pitGlow);
  }

  /** Floodlight masts: dense along the start straight, sparse around the rest of the lap. */
  private buildLightMasts(): void {
    const masts = new SectorBatcher(RANGE.mast);
    const lamps = new SectorBatcher(RANGE.mast);
    const random = mulberry(1212);
    const f = SpaSpline.createFrame();
    let count = 0;
    for (let s = 40; s < this.spline.length - 20; s += this.spline.pitBlend(s) > 0 || s < 700 ? 62 : 150) {
      this.spline.sample(s, f);
      // The garages occupy the right-hand side of the pit straight.
      const side = this.spline.pitBlend(s) > 0 ? -1 : count % 2 === 0 ? -1 : 1;
      const lat = side * ((side > 0 ? f.extentR : f.extentL) + 3.1);
      const tall = 0.92 + random() * 0.16;
      // Local +X is left of travel; the lamps lean out over the track.
      const m = this.frameMatrix(s, lat, -0.8, new Vector3(1, tall, 1), (side > 0 ? 0 : Math.PI) + (random() - 0.5) * 0.12);
      const shade = 0.85 + random() * 0.25;
      if (this.raidillon.covers(m.elements[12]!, m.elements[14]!, 2)) continue;
      masts.add(m, new Color(shade, shade, shade));
      lamps.add(m);
      count++;
    }
    const pole = mergeGeometries([
      new CylinderGeometry(0.09, 0.2, 14, 8).translate(0, 7, 0),
      new BoxGeometry(0.12, 0.12, 3).translate(0.1, 13.6, 0),
      new BoxGeometry(0.1, 0.1, 2.4).translate(0.1, 12.9, 0),
    ]);
    const heads = mergeGeometries([[13.6, -1.2], [13.6, 0], [13.6, 1.2], [12.9, -0.75], [12.9, 0.75]].map(([y, z]) =>
      new BoxGeometry(0.16, 0.42, 0.7).rotateZ(-0.6).translate(0.28, y!, z!)));
    masts.build(pole, varyRoughness(new MeshStandardMaterial({ color: 0x9da3a7, roughness: 0.5, metalness: 0.75 }), 0.25), this.group, true, this.sectors);
    lamps.build(heads, this.lampMaterial, this.group, false, this.sectors);
    this.counts.lightMasts = count;
  }
}
