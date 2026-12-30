import { HalfFloatType, LinearMipmapLinearFilter, Matrix4, PerspectiveCamera, Vector4, WebGLRenderTarget, type MeshStandardMaterial, type Object3D, type Scene, type WebGLRenderer } from 'three';

const BIAS = new Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);

/** The car and the hall in the polished floor: a soft picture from below, stronger where the floor is seen at a low angle. */
export class FloorMirror {
  private readonly target = new WebGLRenderTarget(16, 16, { type: HalfFloatType, generateMipmaps: true, minFilter: LinearMipmapLinearFilter });
  private readonly eye = new PerspectiveCamera();
  private readonly matrix = { value: new Matrix4() };
  private readonly picture = { value: this.target.texture as WebGLRenderTarget['texture'] | null };
  private readonly plane = new Vector4();
  private readonly q = new Vector4();
  private readonly hidden: readonly Object3D[];

  /** `hidden` are the floors themselves and whatever should not show in them. */
  constructor(hidden: readonly Object3D[]) {
    this.hidden = hidden;
    this.eye.matrixAutoUpdate = false;
  }

  /** Makes a material reflect; `most` is the share of the picture when seen straight on. */
  polish(material: MeshStandardMaterial, most: number): void {
    const before = material.onBeforeCompile;
    const key = `${before.toString()}|mirror${most}`;
    material.onBeforeCompile = (shader, renderer) => {
      before.call(material, shader, renderer);
      shader.uniforms.uMirrorAt = this.matrix;
      shader.uniforms.uMirror = this.picture;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nuniform mat4 uMirrorAt;\nvarying vec4 vMirror;')
        .replace('#include <project_vertex>', '#include <project_vertex>\nvMirror = uMirrorAt * modelMatrix * vec4(transformed, 1.0);');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform sampler2D uMirror;\nvarying vec4 vMirror;')
        .replace('#include <opaque_fragment>', /* glsl */ `
          {
            vec2 at = vMirror.xy / vMirror.w;
            // Two sharpnesses together: a clear core and a wide haze, like a coated floor.
            vec3 seen = 0.55 * textureLod(uMirror, at, 1.0).rgb + 0.45 * textureLod(uMirror, at, 3.5).rgb;
            float low = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 4.0);
            outgoingLight = mix(outgoingLight, seen, saturate(${most.toFixed(3)} + 0.4 * low));
          }
          #include <opaque_fragment>`);
    };
    material.customProgramCacheKey = () => key;
  }

  /** Draws the hall as seen from under the floor, which lies at height 0. */
  render(renderer: WebGLRenderer, scene: Scene, camera: PerspectiveCamera): void {
    const { target, eye } = this;
    const canvas = renderer.domElement;
    const share = Math.min(0.5, 640 / Math.max(canvas.width, canvas.height));
    target.setSize(Math.max(16, Math.round(canvas.width * share)), Math.max(16, Math.round(canvas.height * share)));

    // The camera upside down below the floor; a second flip, left to right, keeps the triangles facing the same way.
    camera.updateMatrixWorld();
    eye.matrix.makeScale(1, -1, 1).multiply(camera.matrixWorld).multiply(this.flip.makeScale(-1, 1, 1));
    eye.matrixWorld.copy(eye.matrix);
    eye.matrixWorldInverse.copy(eye.matrixWorld).invert();
    eye.projectionMatrix.copy(camera.projectionMatrix);
    const p = eye.projectionMatrix.elements;
    // The view of the camera is shifted sideways, so that shift is flipped as well.
    p[8] = -p[8]!;
    this.matrix.value.copy(BIAS).multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse);

    // Nothing below the floor may show: the near plane lies on it.
    const plane = this.plane.set(0, 1, 0, 0.004).applyMatrix4(this.flip.copy(eye.matrixWorld).transpose());
    this.q.set((Math.sign(plane.x) + p[8]) / p[0]!, (Math.sign(plane.y) + p[9]!) / p[5]!, -1, (1 + p[10]!) / p[14]!);
    plane.multiplyScalar(2 / plane.dot(this.q));
    p[2] = plane.x;
    p[6] = plane.y;
    p[10] = plane.z + 1;
    p[14] = plane.w;
    eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert();

    for (const o of this.hidden) o.visible = false;
    const shadows = renderer.shadowMap.autoUpdate;
    const before = renderer.getRenderTarget();
    renderer.shadowMap.autoUpdate = false;
    this.picture.value = null;
    renderer.setRenderTarget(target);
    renderer.clear();
    renderer.render(scene, eye);
    renderer.setRenderTarget(before);
    this.picture.value = target.texture;
    renderer.shadowMap.autoUpdate = shadows;
    for (const o of this.hidden) o.visible = true;
  }

  private readonly flip = new Matrix4();
}
