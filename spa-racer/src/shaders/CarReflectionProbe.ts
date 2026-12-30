import {
  CubeCamera, HalfFloatType, MeshStandardMaterial, WebGLCubeRenderTarget,
  type Object3D, type PerspectiveCamera, type Scene, type Vector3, type WebGLRenderTarget, type WebGLRenderer,
} from 'three';
import { SkyLight } from './SkyLight.ts';

/** Only fairly smooth surfaces show a recognisable reflection; the rest keeps the sky environment. */
const MAX_ROUGHNESS = 0.66;
/** Objects beyond this distance are too small to read in the bodywork. */
const FAR = 220;

/**
 * Reflection probe that travels with the car. One cube face is drawn per update, so the cost is spread out;
 * a full cube is then prefiltered (PMREM) and serves every glossy car material at its own roughness.
 */
export class CarReflectionProbe {
  /** Frames between two cube faces: 1 is smoothest, higher is cheaper. */
  interval = 1;
  private size = 0;
  private enabled = false;
  private cube: WebGLCubeRenderTarget | null = null;
  private camera: CubeCamera | null = null;
  private filtered: WebGLRenderTarget | null = null;
  private pmrem: SkyLight;
  private readonly materials: MeshStandardMaterial[] = [];
  private face = 0;
  private wait = 0;
  private ready = false;

  constructor(renderer: WebGLRenderer) {
    this.pmrem = new SkyLight(renderer);
  }

  /** Collects the glossy materials of the car. */
  attach(root: Object3D, always: readonly MeshStandardMaterial[]): void {
    const found = new Set<MeshStandardMaterial>(always);
    root.traverse((o) => {
      const m = (o as { material?: unknown }).material;
      if (m instanceof MeshStandardMaterial && m.roughness <= MAX_ROUGHNESS) found.add(m);
    });
    this.materials.push(...found);
  }

  /** Face size in pixels; 0 turns the probe off and falls back to the sky environment. */
  configure(size: number, interval: number): void {
    this.interval = interval;
    if (size !== this.size) {
      this.release();
      this.size = size;
    }
    this.setEnabled(size > 0);
  }

  setEnabled(on: boolean): void {
    this.enabled = on && this.size > 0;
    this.pmrem.drop();
    if (!this.enabled) {
      for (const m of this.materials) m.envMap = null;
      this.ready = false;
    }
  }

  /** After a lost graphics context: forgets the empty targets, so the next update draws a full cube. */
  rebuild(renderer: WebGLRenderer): void {
    for (const m of this.materials) m.envMap = null;
    this.pmrem = new SkyLight(renderer);
    this.cube = this.camera = this.filtered = null;
    this.ready = false;
    this.face = 0;
  }

  private release(): void {
    this.pmrem.drop();
    for (const m of this.materials) m.envMap = null;
    this.cube?.dispose();
    this.filtered?.dispose();
    this.cube = this.camera = this.filtered = null;
    this.ready = false;
    this.face = 0;
  }

  /** `hidden` must hold the car itself and anything glued to the camera. */
  update(renderer: WebGLRenderer, scene: Scene, centre: Vector3, intensity: number, hidden: readonly Object3D[]): void {
    if (!this.enabled || this.materials.length === 0) return;
    if (!this.cube || !this.camera) {
      this.cube = new WebGLCubeRenderTarget(this.size, { type: HalfFloatType, generateMipmaps: false });
      this.camera = new CubeCamera(0.4, FAR, this.cube);
      this.camera.coordinateSystem = renderer.coordinateSystem;
      this.camera.updateCoordinateSystem();
    }
    for (const m of this.materials) m.envMapIntensity = intensity;
    if (this.pmrem.busy) this.pmrem.step();
    if (this.ready && this.wait-- > 0) return;
    this.wait = this.interval - 1;

    const visible = hidden.map((o) => o.visible);
    for (const o of hidden) o.visible = false;
    const shadows = renderer.shadowMap.autoUpdate;
    const target = renderer.getRenderTarget();
    renderer.shadowMap.autoUpdate = false;
    // The first cube is drawn at once, so the car never starts without reflections.
    const faces = this.ready ? 1 : 6;
    for (let k = 0; k < faces; k++) {
      if (this.face === 0) {
        this.camera.position.set(centre.x, centre.y + 0.75, centre.z);
        this.camera.updateMatrixWorld(true);
      }
      renderer.setRenderTarget(this.cube, this.face);
      renderer.clear();
      renderer.render(scene, this.camera.children[this.face] as PerspectiveCamera);
      this.face = (this.face + 1) % 6;
    }
    renderer.setRenderTarget(target);
    renderer.shadowMap.autoUpdate = shadows;
    hidden.forEach((o, i) => (o.visible = visible[i]!));

    if (this.face !== 0) return;
    const { texture } = this.cube;
    const filter = (): WebGLRenderTarget => this.pmrem.fromCubemap(texture, this.filtered as WebGLCubeRenderTarget | null);
    if (this.ready) {
      // Still busy with the last cube: that only happens at an interval of one, and this cube is then left out.
      if (!this.pmrem.busy) this.pmrem.begin(filter);
      return;
    }
    this.filtered = filter();
    for (const m of this.materials) m.envMap = this.filtered.texture;
    this.ready = true;
  }
}
