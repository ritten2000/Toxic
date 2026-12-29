import type { Color} from 'three';
import {
  CatmullRomCurve3, CylinderGeometry, Group, MathUtils, Matrix4, Mesh, MeshStandardMaterial, SphereGeometry, SRGBColorSpace, TubeGeometry, Vector3, type BufferGeometry,
} from 'three';
import { Picture } from '../core/Picture.ts';
import { FACE, FEATURES, newFace } from './Face.ts';

/** Half the size of the helmet, metres: far too big, as it should be. */
const SHELL = new Vector3(0.212, 0.232, 0.232);
/** The opening in front, as an angle from straight ahead. */
const OPEN = 1.12;
/** The head compared with a real one. */
const BIG = 1.32;
const FACE_AT = new Vector3(0.2, 0.222, 0.2);
/** From the neck to the middle of the head. */
const NECK = 0.175;

/** Part of a ball seen from +Z: `from` and `to` are angles from straight ahead, `middle` and `wide` say which part of the way round. */
function cap(size: Vector3, from: number, to: number, round: number, rows: number, middle = 0, wide = Math.PI * 2): BufferGeometry {
  // After the turn phi = -π/2 is up, so `middle` counts from the top.
  return new SphereGeometry(1, round, rows, middle - wide / 2 - Math.PI / 2, wide, from, to - from).rotateX(Math.PI / 2).scale(size.x, size.y, size.z);
}

/** The big head of the player: a comic of their own face in an open helmet. */
export class KartHead {
  readonly group = new Group();
  /** Where the neck is and which way the head looks. Written by the stance of the driver. */
  readonly neck = new Matrix4();
  private readonly canvas = newFace();
  private readonly picture: Picture;
  private readonly wobble = new Matrix4();
  private readonly lean = new Matrix4();
  private bob = 0;
  private bobSpeed = 0;
  private tilt = 0;
  private turn = 0;
  private lastY = 0;

  constructor(helmet: Color, stripe: Color) {
    this.picture = new Picture(this.canvas, SRGBColorSpace, 4);
    const face = new Mesh(KartHead.face(), new MeshStandardMaterial({ map: this.picture, roughness: 0.62, metalness: 0, emissiveMap: this.picture, emissive: 0xffffff, emissiveIntensity: 0.3 }));
    const paint = new MeshStandardMaterial({ color: helmet, roughness: 0.2, metalness: 0.05 });
    paint.onBeforeCompile = (shader) => {
      shader.uniforms.uStripe = { value: stripe };
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRest;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest = position;');
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uStripe;\nvarying vec3 vRest;').replace('#include <color_fragment>', /* glsl */ `
        float beside = abs(abs(vRest.x) - 0.042);
        float w = fwidth(beside) + 1e-5;
        diffuseColor.rgb = mix(uStripe, diffuseColor.rgb, smoothstep(0.02 - w, 0.02 + w, beside));`);
    };
    const shell = new Mesh(cap(SHELL, OPEN, Math.PI, 36, 18), paint);
    const rim = Array.from({ length: 28 }, (_, i) => {
      const a = (i / 28) * Math.PI * 2;
      return new Vector3(Math.cos(a) * Math.sin(OPEN) * SHELL.x, Math.sin(a) * Math.sin(OPEN) * SHELL.y, Math.cos(OPEN) * SHELL.z);
    });
    const rubber = new MeshStandardMaterial({ color: 0x101113, roughness: 0.6 });
    const edge = new Mesh(new TubeGeometry(new CatmullRomCurve3(rim, true), 48, 0.009, 7, true), rubber);
    // The visor is up, so everybody can see who is driving.
    const visor = new Mesh(cap(SHELL.clone().multiplyScalar(1.07), 0.98, 1.42, 22, 6, 0, 2.5), new MeshStandardMaterial({ color: 0x0c1118, roughness: 0.06, metalness: 0.5, side: 2 }));
    const collar = new Mesh(new CylinderGeometry(0.07, 0.085, 0.13, 18, 1, true).translate(0, -NECK + 0.02, -0.01), rubber);
    for (const mesh of [face, shell, edge, visor, collar]) {
      mesh.castShadow = mesh === shell;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      mesh.matrixAutoUpdate = false;
      this.group.add(mesh);
    }
    this.group.name = 'KartHead';
    this.group.matrixAutoUpdate = false;
    this.group.visible = false;
  }

  /** A rounded face with a nose, painted with the picture from the front. */
  private static face(): BufferGeometry {
    const g = cap(FACE_AT, 0, 1.3, 36, 18);
    const p = g.attributes.position!;
    const uv = g.attributes.uv!;
    const hill = (u: number, v: number, x: number, y: number, wide: number, high: number): number => Math.exp(-(((u - x) / wide) ** 2) - ((v - y) / high) ** 2);
    for (let i = 0; i < p.count; i++) {
      const u = 0.5 + p.getX(i) / (FACE_AT.x * 1.88);
      const v = 0.5 - p.getY(i) / (FACE_AT.y * 1.88);
      uv.setXY(i, u, 1 - v);
      const nose = 0.034 * hill(u, v, 0.5, FEATURES.nose, 0.075, 0.07) + 0.014 * hill(u, v, 0.5, FEATURES.nose - 0.1, 0.06, 0.1);
      const sockets = [-1, 1].reduce((sum, s) => sum + hill(u, v, 0.5 + s * FEATURES.eye, FEATURES.eyes, 0.09, 0.055), 0);
      const lips = 0.008 * hill(u, v, 0.5, FEATURES.mouth, 0.14, 0.06) + 0.01 * hill(u, v, 0.5, 0.92, 0.12, 0.06);
      p.setZ(i, p.getZ(i) + nose - 0.009 * sockets + lips);
    }
    g.computeVertexNormals();
    return g;
  }

  /** Puts on a face, or takes it off. */
  wear(source: CanvasImageSource | null): void {
    this.group.visible = source !== null;
    if (!source) return;
    this.canvas.getContext('2d')!.drawImage(source, 0, 0, FACE.width, FACE.height);
    this.picture.refresh();
  }

  /** `pull` is the sideways acceleration; `look` turns the head to somebody who watches, in radians from where the driver faces. */
  update(dt: number, frame: Matrix4, height: number, pull: number, look: number): void {
    const { neck, wobble } = this;
    // A heavy head on a soft neck: it lags behind over bumps and in corners.
    const t = Math.min(dt, 1 / 20);
    const jolt = t > 0 ? MathUtils.clamp((height - this.lastY) / t, -4, 4) : 0;
    this.lastY = height;
    this.bobSpeed += (-jolt * 0.35 - this.bob * 190 - this.bobSpeed * 11) * t;
    this.bob = MathUtils.clamp(this.bob + this.bobSpeed * t, -0.05, 0.05);
    this.tilt += (MathUtils.clamp(pull * 0.016, -0.2, 0.2) - this.tilt) * (1 - Math.exp(-dt * 8));
    this.turn += (look - this.turn) * (1 - Math.exp(-dt * 5));
    const squash = 1 + this.bob * 2.2;
    wobble.makeRotationY(this.turn);
    const { lean } = this;
    lean.makeRotationZ(this.tilt);
    this.group.matrix.multiplyMatrices(frame, neck).multiply(wobble).multiply(lean);
    this.group.matrix.multiply(wobble.makeScale(BIG / Math.sqrt(squash), BIG * squash, BIG / Math.sqrt(squash)).setPosition(0, NECK * BIG + this.bob, 0.015));
    this.group.matrixWorldNeedsUpdate = true;
  }
}
