import type { BufferGeometry, DataTexture, Light, MeshStandardMaterial, Object3D, PerspectiveCamera, Scene, WebGLRenderer } from 'three';
import { BoxGeometry, Color, CylinderGeometry, FogExp2, Group, HalfFloatType, LinearFilter, Matrix4, Mesh, PerspectiveCamera as Eye, Plane, PlaneGeometry, ShaderMaterial, SphereGeometry, TorusGeometry, Vector3, Vector4, WebGLRenderTarget } from 'three';
import { Batter, place, type Skin, then } from './KartBatter.ts';
import { endGate, plate } from './KartFacades.ts';
import { FAIR_AIR } from './KartLight.ts';
import { HALF_WIDTH, KartTrack } from './KartTrack.ts';

const GILT: Skin = [0.32, 0.6, 0];
const GOLD = 0xe0aa3e;
const DEEP_GOLD = 0xa87420;
/** The opening: half its width and its height. */
const [HALF, HIGH] = [HALF_WIDTH + 0.45, 6.3];
/** How far before the frame the painting comes alive, metres. */
const SEEN = 62;

/** From the picture that the lens made to 0..1. */
const BIAS = new Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);

/**
 * A painting in a gilded frame at the end of the avenue. What is painted on it is the next world, as it is at this very
 * moment, seen from closer by; the nearer one gets, the less closer by it is, so that whoever drives through it does not
 * notice where the painting ends.
 */
export class KartPortal {
  readonly group = new Group();
  private readonly track: KartTrack;
  private readonly picture = new WebGLRenderTarget(4, 4, { type: HalfFloatType, minFilter: LinearFilter, magFilter: LinearFilter });
  private readonly eye = new Eye();
  private readonly canvas: Mesh<PlaneGeometry, ShaderMaterial>;
  private readonly fog = new FogExp2(FAIR_AIR.colour, FAIR_AIR.haze);
  private readonly ahead = new Vector3();
  private readonly middle = new Vector3();
  private readonly plane = new Plane();
  private readonly clip = new Vector4();
  private readonly corner = new Vector4();
  private readonly back = new Color();
  private turn = 0;
  private painted = false;

  constructor(track: KartTrack, grain: DataTexture, time: { value: number }, stone: MeshStandardMaterial) {
    this.track = track;
    const spot = track.sample(track.portal, KartTrack.createSpot());
    this.ahead.set(spot.tx, 0, spot.tz);
    this.middle.set(spot.x, spot.y, spot.z);
    // +Z looks at whoever is coming.
    const m = place(spot.x, spot.y, spot.z, Math.atan2(-spot.tx, -spot.tz));

    const b = new Batter();
    const bar = (w: number, h: number, d: number, x: number, y: number, z: number, colour = GOLD): void => b.add(new BoxGeometry(w, h, d).translate(x, y, z), colour, GILT, m);
    // Mouldings one inside the other.
    for (const [out, thick, deep, z, colour] of [[0.09, 0.18, 0.5, 0.05, GOLD], [0.36, 0.38, 0.36, 0, DEEP_GOLD], [0.72, 0.36, 0.7, 0.05, GOLD], [1.05, 0.34, 0.44, 0, DEEP_GOLD], [1.3, 0.2, 0.62, 0, GOLD]] as const) {
      for (const side of [-1, 1]) bar(thick, HIGH + out * 2, deep, side * (HALF + out), HIGH / 2, z, colour);
      bar((HALF + out) * 2 + thick, thick, deep, 0, HIGH + out, z, colour);
    }
    // Pearls along the inner edge, and leaves along the outer one.
    for (let y = 0.2; y < HIGH; y += 0.3) for (const side of [-1, 1]) b.add(new SphereGeometry(0.075, 7, 5).translate(side * (HALF + 0.36), y, 0.22), GOLD, GILT, m);
    for (let x = -HALF; x <= HALF; x += 0.3) b.add(new SphereGeometry(0.075, 7, 5).translate(x, HIGH + 0.36, 0.22), GOLD, GILT, m);
    const curl = (x: number, y: number, r: number, turn: number, flip: number): void => {
      b.add(new TorusGeometry(r, r * 0.24, 7, 18, 4.9).rotateZ(turn).scale(flip, 1, 1).translate(x, y, 0.32), GOLD, GILT, m);
      b.add(new SphereGeometry(r * 0.42, 9, 7).translate(x, y, 0.36), GOLD, GILT, m);
    };
    for (const side of [-1, 1]) {
      // Shells in the corners.
      for (const y of [0.75, HIGH + 0.72]) {
        const shell = then(m, place(side * (HALF + 0.72), y, 0.36));
        for (let k = 0; k < 9; k++) b.add(new SphereGeometry(0.16, 7, 5).scale(0.75, 2.5, 0.8).translate(0, 0.42, 0).rotateZ((k / 8 - 0.5) * 2.7), k % 2 === 0 ? GOLD : DEEP_GOLD, GILT, shell);
        b.ball(shell, 0.26, GOLD, GILT);
        curl(side * (HALF + 0.72) - side * 0.95, y, 0.3, 0.6, side);
      }
      for (const y of [2.1, 3.6, 5.1]) curl(side * (HALF + 1.05), y, 0.34, y, side);
      for (const x of [1.5, 2.9]) curl(side * x, HIGH + 1.15, 0.36, x, side);
      // Feet of stone, since it stands on the road.
      b.add(new BoxGeometry(2, 0.55, 1.1).translate(side * (HALF + 0.85), 0.2, 0.1), 0xcfc4ab, [0.85, 0, 0], m);
    }
    // Above the middle a crest: a bowler hat between two branches.
    const crest = then(m, place(0, HIGH + 1.55, 0.2));
    b.add(new CylinderGeometry(0.95, 0.75, 0.36, 24).scale(1, 1, 0.5), GOLD, GILT, crest);
    b.add(new SphereGeometry(0.52, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.15, 0.9).translate(0, 0.28, 0), GOLD, GILT, crest);
    b.add(new CylinderGeometry(0.86, 0.86, 0.07, 26).scale(1, 1, 0.8).translate(0, 0.26, 0), GOLD, GILT, crest);
    for (const side of [-1, 1]) for (let k = 0; k < 8; k++) {
      const a = k * 0.2;
      b.add(new SphereGeometry(0.13, 7, 5).scale(0.6, 2, 0.6).rotateZ(-side * (0.4 + a)).translate(side * (0.95 + k * 0.25), 0.1 + 0.55 * Math.sin(a * 1.6), 0), k % 2 === 0 ? GOLD : DEEP_GOLD, GILT, crest);
    }
    const frame = b.build(grain, time)[1]!;
    frame.name = 'GiltFrame';
    // The gate of stone that it hangs on.
    const gate = endGate().b.build(grain, time)[1]!;
    gate.material = stone;
    gate.name = 'EndGate';
    gate.applyMatrix4(m);
    const brass = plate();
    brass.applyMatrix4(m);

    this.canvas = new Mesh(new PlaneGeometry(HALF * 2 + 0.1, HIGH + 0.1), new ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { uMap: { value: this.picture.texture }, uSeen: { value: new Matrix4() }, uMuch: { value: 0 }, uGrain: { value: grain }, uTime: time },
      vertexShader: 'uniform mat4 uSeen;\nvarying vec4 vSeen;\nvarying vec2 vAt;\nvoid main() { vec4 p = modelMatrix * vec4(position, 1.0); vSeen = uSeen * p; vAt = position.xy; gl_Position = projectionMatrix * viewMatrix * p; }',
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap, uGrain;
        uniform float uMuch, uTime;
        varying vec4 vSeen;
        varying vec2 vAt;
        void main() {
          vec2 at = vSeen.xy / vSeen.w;
          // Strokes of a brush that dissolve when one comes close.
          float turn = 6.28 * texture2D(uGrain, vAt * 0.031).r;
          vec2 along = vec2(cos(turn), sin(turn));
          float stroke = texture2D(uGrain, vec2(dot(vAt, along) * 0.1, dot(vAt, vec2(-along.y, along.x)) * 0.62)).r - 0.5;
          float oil = smoothstep(0.35, 1.0, uMuch);
          at += along * stroke * 0.012 * oil;
          // The whole of it ripples a little, as if it was water.
          at += 0.0025 * uMuch * vec2(sin(vAt.y * 3.0 + uTime * 2.1), sin(vAt.x * 2.3 - uTime * 1.7));
          vec3 c = texture2D(uMap, clamp(at, 0.002, 0.998)).rgb * (1.0 + 0.55 * stroke * oil);
          c *= mix(vec3(1.0), vec3(1.12, 1.02, 0.96), uMuch);
          gl_FragColor = vec4(c, smoothstep(0.0, 0.3, uMuch));
        }`,
    }));
    this.canvas.applyMatrix4(then(m, place(0, HIGH / 2, 0.02)));
    this.canvas.renderOrder = 2;
    this.canvas.name = 'NextWorld';
    this.canvas.visible = false;
    this.group.add(frame, gate, brass, this.canvas);
    this.group.name = 'Portal';
  }

  /** What stands too far behind the frame to be painted. */
  beyond: readonly Object3D[] = [];
  /** Road, barriers and hall: of these only what is near gets into the picture. */
  road: readonly Mesh[] = [];
  /** The lights of this side; behind the canvas it is evening, and `dim` is how bright they are there. */
  lights: readonly { readonly light: Light; readonly dim: number }[] = [];
  private readonly bright: number[] = [];
  private readonly hidden: Object3D[] = [];

  /** Paints what is behind the frame. `s` is where the player is; every other picture is enough, since it is pinned to the canvas. */
  paint(renderer: WebGLRenderer, scene: Scene, camera: PerspectiveCamera, s: number, on: boolean): void {
    const { eye, canvas, ahead, middle, plane, picture, corner, clip } = this;
    const left = this.corner3.copy(middle).sub(camera.position).dot(ahead);
    const show = on && this.track.within([this.track.portal - SEEN, this.track.portal + 12], s) && left > 1.2;
    canvas.visible = show && this.painted;
    if (!show) {
      this.painted = false;
      return;
    }
    // Gone just before one goes through: by then it shows exactly what is behind it.
    canvas.material.uniforms.uMuch!.value = Math.min(1, Math.max(0, (left - 2) / 12));
    // From afar it hardly changes, and the world behind it is a heavy one to draw twice.
    if (this.painted && this.turn++ % (left > 26 ? 4 : 2) !== 1) return;
    const wide = Math.min(720, Math.round(renderer.domElement.width / 2));
    const high = Math.round(wide / camera.aspect);
    if (picture.width !== wide || picture.height !== high) picture.setSize(wide, high);
    camera.updateMatrixWorld();
    eye.copy(camera);
    eye.position.addScaledVector(ahead, 0.7 * Math.max(0, left - 8));
    eye.updateMatrixWorld();
    // Nothing on this side of the frame gets into the picture: the near plane lies in the canvas.
    plane.setFromNormalAndCoplanarPoint(ahead, middle).applyMatrix4(eye.matrixWorldInverse);
    clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
    const e = eye.projectionMatrix.elements;
    corner.set((Math.sign(clip.x) + e[8]!) / e[0]!, (Math.sign(clip.y) + e[9]!) / e[5]!, -1, (1 + e[10]!) / e[14]!);
    clip.multiplyScalar(2 / clip.dot(corner));
    [e[2], e[6], e[10], e[14]] = [clip.x, clip.y, clip.z + 1, clip.w];

    const { shadowMap } = renderer;
    const [{ fog, background }, shadows, target] = [scene, shadowMap.autoUpdate, renderer.getRenderTarget()];
    this.back.copy(this.fog.color).multiplyScalar(0.6);
    this.group.visible = false;
    for (const o of this.beyond) {
      if (!o.visible) continue;
      o.visible = false;
      this.hidden.push(o);
    }
    for (const o of this.road) {
      if (!o.visible) continue;
      const shape = o.geometry as BufferGeometry;
      if (!shape.boundingSphere) shape.computeBoundingSphere();
      const { center, radius } = shape.boundingSphere!;
      if (center.distanceTo(eye.position) < radius + 130) continue;
      o.visible = false;
      this.hidden.push(o);
    }
    shadowMap.autoUpdate = false;
    scene.fog = this.fog;
    scene.background = this.back;
    renderer.setRenderTarget(picture);
    renderer.clear();
    const shine = scene.environmentIntensity;
    scene.environmentIntensity = 0.07;
    this.lights.forEach(({ light, dim }, i) => {
      this.bright[i] = light.intensity;
      light.intensity = dim;
    });
    renderer.render(scene, eye);
    this.lights.forEach(({ light }, i) => (light.intensity = this.bright[i]!));
    scene.environmentIntensity = shine;
    renderer.setRenderTarget(target);
    scene.fog = fog;
    scene.background = background;
    shadowMap.autoUpdate = shadows;
    this.group.visible = true;
    for (const o of this.hidden) o.visible = true;
    this.hidden.length = 0;
    (canvas.material.uniforms.uSeen!.value as Matrix4).copy(BIAS).multiply(camera.projectionMatrix).multiply(camera.matrixWorldInverse);
    this.painted = canvas.visible = true;
  }

  private readonly corner3 = new Vector3();
}
