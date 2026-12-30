import {
  BufferAttribute, BufferGeometry, CylinderGeometry, Color, DataTexture, DynamicDrawUsage, FloatType, Group, InstancedBufferAttribute, InstancedMesh, MathUtils, Matrix4,
  Mesh, MeshPhysicalMaterial, NearestFilter, RGBAFormat, Vector3, type Object3D,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Rest, StyleId } from '../cars/CarStyle.ts';
import { DARK_TINT_LIFT, LIVERIES, LIVERY_IDS, type CoatName } from '../cars/Liveries.ts';
import { JOINT_GLSL, PANELS } from '../cars/LiverySystem.ts';
import { OCCLUSION_GLSL, openAir } from '../cars/Occlusion.ts';
import { RIVAL_DECALS_GLSL, RivalDecals } from '../cars/RivalDecals.ts';
import { COMPOUND_IDS, COMPOUNDS } from '../physics/Tyres.ts';
import { drawnSpin, spinBlur, TREAD_GLSL } from '../shaders/TyreTread.ts';
import { FLASH_RATE, flashLevel, LAMP_GLSL, TAIL_LIGHT, type TailLights } from '../vfx/TailLights.ts';
import type { ContactShadow } from '../vfx/ContactShadow.ts';
import type { Glow } from '../vfx/Glow.ts';
import { SpaSpline } from '../track/SpaSpline.ts';
import { PitTeam } from '../track/PitTeam.ts';
import { Field, type Opponent } from './Opponents.ts';

/** Vertices closer together than this are merged, metres. */
const NEAR_CELL = 0.036;
const FAR_CELL = 0.14;
/** Sides of the plain wheels on the far car. */
const FAR_WHEEL_SIDES = 14;
/** Beyond this a car is a pixel or two. */
const HIDE = 1600;
const WHEEL_RADIUS = 0.36;

/** Palette columns after the seven paint panels. */
const SLOT = { carbon: 7, dark: 8, tyre: 9, rim: 10, spokes: 11, helmet: 12, light: 13, band: 14, second: 15, accent: 16 } as const;
const COLUMNS = 17;
const MATERIAL_SLOT: Readonly<Record<string, number>> = {
  MAT_Carbon: SLOT.carbon, MAT_Plank: SLOT.carbon, MAT_Dark: SLOT.dark, MAT_Visor: SLOT.dark, MAT_Tyre: SLOT.tyre, MAT_TyreBand: SLOT.band,
  MAT_Rim: SLOT.rim, MAT_Metal: SLOT.spokes, MAT_Mirror: SLOT.spokes, MAT_Helmet: SLOT.helmet, MAT_HelmetArt: SLOT.helmet, MAT_HelmetTrim: SLOT.accent, MAT_Suit: SLOT.second, MAT_Glove: SLOT.dark, MAT_RainLight: SLOT.light,
};

/**
 * Every opponent in two draw calls: one instanced mesh for nearby cars and one with far fewer triangles for the rest.
 * Liveries live in a small palette texture, so a car's colours are one number per instance.
 */
export class OpponentCars {
  readonly group = new Group();
  /** Distance in metres up to which the detailed car is used. */
  detail = 28;
  /** Distance at which the clear coat of the detailed car has faded out, so that the change to the plain one does not show. */
  private readonly reach = { value: 28 };
  private readonly spline: SpaSpline;
  private readonly near: InstancedMesh;
  private readonly far: InstancedMesh;
  private readonly car: Object3D;
  private style: StyleId = 'master';
  /** Shapes that were made already, for the near and the far mesh. */
  private readonly shapes = new Map<StyleId, readonly [BufferGeometry, BufferGeometry]>();
  private time = 0;
  private readonly spin = new Float32Array(LIVERY_IDS.length);
  private readonly frame = SpaSpline.createFrame();
  private readonly position = new Vector3();
  private readonly forward = new Vector3();
  private readonly left = new Vector3();
  private readonly normal = new Vector3();
  private readonly matrix = new Matrix4();
  private readonly size = new Vector3();

  /** `car` must stand at the origin in its rest pose. */
  constructor(spline: SpaSpline, car: Object3D) {
    this.spline = spline;
    this.car = car;
    this.group.name = 'Opponents';
    this.group.visible = false;
    const whole = OpponentCars.collect(car);
    const marks = new RivalDecals();
    const make = (cell: number, plainWheels: boolean, material: MeshPhysicalMaterial): InstancedMesh => {
      const geometry = simplify(whole, cell, plainWheels);
      geometry.setAttribute('iCar', new InstancedBufferAttribute(new Float32Array(LIVERY_IDS.length * 4), 4).setUsage(DynamicDrawUsage));
      const mesh = new InstancedMesh(geometry, material, LIVERY_IDS.length);
      mesh.instanceMatrix.setUsage(DynamicDrawUsage);
      mesh.count = 0;
      mesh.castShadow = mesh.receiveShadow = true;
      // The instances are spread over the circuit, so one bounding sphere would never cull anything.
      mesh.frustumCulled = false;
      this.group.add(mesh);
      return mesh;
    };
    this.near = make(NEAR_CELL, false, this.createMaterial(marks, true));
    this.far = make(FAR_CELL, true, this.createMaterial(marks, false));
    this.near.name = 'OpponentsNear';
    this.far.name = 'OpponentsFar';
    whole.dispose();
    this.shapes.set('master', [this.near.geometry, this.far.geometry]);
  }

  /** Puts everyone in the car of a series. The player's car must have been changed first. */
  dress(style: StyleId): void {
    this.style = style;
    let shape = this.shapes.get(style);
    if (!shape) {
      const whole = OpponentCars.collect(this.car);
      shape = [simplify(whole, NEAR_CELL, false), simplify(whole, FAR_CELL, true)];
      shape.forEach((geometry, i) => geometry.setAttribute('iCar', (i === 0 ? this.near : this.far).geometry.attributes.iCar!));
      whole.dispose();
      this.shapes.set(style, shape);
    }
    [this.near.geometry, this.far.geometry] = shape;
  }

  /** Triangles of the near and the far car. */
  get triangles(): readonly [number, number] {
    return [this.near.geometry.index!.count / 3, this.far.geometry.index!.count / 3];
  }

  /** One geometry with a palette slot per vertex, and the axle of the wheel it turns with. */
  private static collect(car: Object3D): BufferGeometry {
    const parts: BufferGeometry[] = [];
    const hub = new Vector3();
    car.traverse((o) => {
      if (!(o instanceof Mesh)) return;
      const mesh = o as Mesh<BufferGeometry>;
      // The small parts are for the player's car: nobody sees them on a car ahead.
      if (mesh.userData.detail) return;
      const slot = String(mesh.userData.slot ?? '');
      if (slot === 'MAT_Number' || slot === 'MAT_Display' || slot === 'MAT_Disc') return;
      let wheel: Object3D | null = null;
      for (let p: Object3D | null = mesh; p; p = p.parent) {
        if (p.name.startsWith('BrakeDisc_') || p.name === 'SteeringWheel') return;
        if (/^Wheel_[FR][LR]$/.test(p.name)) wheel = p;
      }
      // The car may be out on the track, so its parts are taken as they were at rest.
      const rest = mesh.userData.rest as Rest | undefined;
      if (!rest) return;
      if (wheel && rest.hub) hub.copy(rest.hub);
      const source = mesh.geometry;
      const panel = source.attributes.aPanel;
      const shaded = source.attributes._ao;
      const n = rest.points.length / 3;
      // slot, axle height, axle position, 1 for a turning part
      const part = new Float32Array(n * 4);
      const open = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        open[i] = shaded ? shaded.getX(i) : 1;
        const painted = slot === 'MAT_Paint' || (panel && PANELS[panel.getX(i)] === 'halo');
        part.set([painted && panel ? panel.getX(i) : MATERIAL_SLOT[slot] ?? SLOT.carbon, wheel ? hub.y : 0, wheel ? hub.z : 0, wheel ? 1 : 0], i * 4);
      }
      const g = new BufferGeometry();
      g.setAttribute('position', new BufferAttribute(rest.points.slice(), 3));
      g.setAttribute('normal', new BufferAttribute(rest.normals.slice(), 3));
      g.setAttribute('aPart', new BufferAttribute(part, 4));
      g.setAttribute('_ao', new BufferAttribute(open, 1));
      const index = source.index;
      g.setIndex(Array.from({ length: index ? index.count : n }, (_, i) => (index ? index.getX(i) : i)));
      parts.push(g);
    });
    return mergeGeometries(parts);
  }

  /** One row per livery, one column per slot: linear colour and roughness. */
  private static palette(): DataTexture {
    const data = new Float32Array(COLUMNS * LIVERY_IDS.length * 4);
    const c = new Color();
    LIVERY_IDS.forEach((id, row) => {
      const livery = LIVERIES[id];
      const put = (slot: number, colour: string | number, roughness: number, lift = false): void => {
        c.set(colour);
        if (lift) c.multiplyScalar(DARK_TINT_LIFT / (1 + (DARK_TINT_LIFT - 1) * Math.max(c.r, c.g, c.b)));
        data.set([c.r, c.g, c.b, roughness], (row * COLUMNS + slot) * 4);
      };
      const lift = !('pattern' in livery) || livery.pattern === undefined;
      const coat = (slot: number, name: CoatName): void => put(slot, livery.coats[name].color, livery.coats[name].roughness, lift);
      PANELS.forEach((panel, i) => {
        const name = livery.panels[panel];
        if (name === 'carbon') put(i, livery.carbon.color, livery.carbon.roughness);
        else coat(i, name);
      });
      put(SLOT.carbon, livery.carbon.color, livery.carbon.roughness);
      put(SLOT.dark, 0x0b0b0d, 0.7);
      put(SLOT.tyre, 0x141416, 0.86);
      put(SLOT.rim, livery.rims.color, 0.4);
      put(SLOT.spokes, livery.rims.spokes, 0.35);
      put(SLOT.helmet, livery.helmet, 0.25);
      put(SLOT.light, 0x1a0202, 0.5);
      put(SLOT.band, 0xffffff, 0.8);
      coat(SLOT.second, 'secondary');
      coat(SLOT.accent, 'accent');
    });
    const texture = new DataTexture(data, COLUMNS, LIVERY_IDS.length, RGBAFormat, FloatType);
    texture.minFilter = texture.magFilter = NearestFilter;
    texture.needsUpdate = true;
    return texture;
  }

  /** Nearby cars wear a clear coat and show the joints of their panels. */
  private createMaterial(marks: RivalDecals, close: boolean): MeshPhysicalMaterial {
    const material = new MeshPhysicalMaterial({ roughness: 0.5, metalness: close ? 0.1 : 0.25, clearcoat: close ? 1 : 0, clearcoatRoughness: 0.06 });
    const uniforms = {
      uPalette: { value: OpponentCars.palette() }, uMarks: { value: marks.texture }, uBrands: { value: marks.accents }, uReach: this.reach,
      uBands: { value: COMPOUND_IDS.map((id) => new Color(COMPOUNDS[id].band)) },
    };
    material.name = close ? 'Opponents' : 'OpponentsAfar';
    material.customProgramCacheKey = () => material.name;
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', /* glsl */ `#include <common>
          ${OCCLUSION_GLSL.vertexHead}
          attribute vec4 aPart;
          // livery row, wheel angle, compound plus half the tread blur, level of the rear light
          attribute vec4 iCar;
          uniform sampler2D uPalette;
          uniform vec3 uBands[${COMPOUND_IDS.length}];
          varying vec4 vPaint;
          varying vec3 vSecond, vAccent, vCar;
          flat varying float vSlot, vLivery;
          varying float vGlow, vUp, vBlur;
          varying vec3 vWheel;
          vec2 turnWheel(vec2 p) { float c = cos(iCar.y), s = sin(iCar.y); return vec2(c * p.x - s * p.y, s * p.x + c * p.y); }`)
        .replace('#include <beginnormal_vertex>', /* glsl */ `#include <beginnormal_vertex>
          if (aPart.w > 0.5) objectNormal.yz = turnWheel(objectNormal.yz);`)
        .replace('#include <begin_vertex>', /* glsl */ `#include <begin_vertex>
          if (aPart.w > 0.5) transformed.yz = aPart.yz + turnWheel(transformed.yz - aPart.yz);
          // Two more on the light means that the wheels are off.
          if (iCar.w > 1.5 && aPart.w > 0.5) transformed = vec3(0.0, 0.5, 0.0);
          int row = int(iCar.x + 0.5);
          int slot = int(aPart.x + 0.5);
          vPaint = texelFetch(uPalette, ivec2(slot, row), 0);
          if (slot == ${SLOT.band}) vPaint.rgb = uBands[int(iCar.z)];
          vSecond = texelFetch(uPalette, ivec2(${SLOT.second}, row), 0).rgb;
          vAccent = texelFetch(uPalette, ivec2(${SLOT.accent}, row), 0).rgb;
          vCar = position;
          vUp = normal.y;
          // The simplified car merges the wheels, so only the axle is known, not the side.
          vWheel = vec3(abs(position.x) - 0.785, position.yz - aPart.yz);
          vBlur = fract(iCar.z) * 2.0;
          vSlot = aPart.x;
          vLivery = iCar.x;
          ${OCCLUSION_GLSL.vertexBody}
          vGlow = iCar.w > 1.5 ? iCar.w - 2.0 : iCar.w;`);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', /* glsl */ `#include <common>
          varying vec4 vPaint;
          varying vec3 vSecond, vAccent, vCar;
          flat varying float vSlot, vLivery;
          varying float vGlow, vUp, vBlur;
          varying vec3 vWheel;
          uniform float uReach;
          ${OCCLUSION_GLSL.fragmentHead}
          ${TREAD_GLSL}
          ${JOINT_GLSL}
          ${RIVAL_DECALS_GLSL}
          ${LAMP_GLSL}`)
        .replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
          vec3 paint = vPaint.rgb;
          float matt = 0.0;
          float across = abs(vCar.x);
          if (vSlot < 1.5) {
            // Spine stripe over the nose and the engine cover.
            float edge = fwidth(across) + 1e-4;
            paint = mix(paint, vSecond, (1.0 - smoothstep(0.07 - edge, 0.07 + edge, across)) * step(0.3, vUp));
          } else if (vSlot < 2.5) {
            // Lower part of the sidepods, with a fine line above it.
            float d = vCar.y - 0.3 - 0.06 * vCar.z;
            float edge = fwidth(d) + 1e-4;
            paint = mix(paint, vSecond, 1.0 - smoothstep(-edge, edge, d));
            paint = mix(paint, vAccent, 1.0 - smoothstep(0.012, 0.012 + edge, abs(d)));
          }
          if (abs(vSlot - ${SLOT.tyre.toFixed(1)}) < 0.5) paint = treadColour(paint, treadWear(vWheel, vBlur).x);
          if (vSlot < 4.5) {
            vec4 mark = rivalMark(vSlot, floor(vLivery + 0.5), paint);
            paint = mix(paint, mark.rgb, mark.a);
            ${close ? /* glsl */ `
            vec4 built = joints(floor(vSlot + 0.5), max(length(fwidth(vCar)) * 0.5, 0.0002));
            paint = mix(paint, min(paint * 1.5 + 0.03, vec3(1.0)), built.y * 0.6);
            paint = mix(paint, vec3(0.32, 0.33, 0.34), built.z);
            matt = max(built.x, built.w);
            paint = mix(paint, vec3(0.006), matt);` : ''}
          }
          diffuseColor.rgb = paint;`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vPaint.a;')
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          if (abs(vSlot - ${SLOT.light.toFixed(1)}) < 0.5) {
            vec2 lens = vec2(vCar.x / 0.035, (vCar.y - ${TAIL_LIGHT.y.toFixed(3)}) / 0.055);
            totalEmissiveRadiance += lampColour(lens, vGlow, fwidth(lens.x) * 2.0);
          }`)
        .replace('#include <lights_physical_fragment>', /* glsl */ `#include <lights_physical_fragment>
          #ifdef USE_CLEARCOAT
            // Lacquer on paint, helmet and carbon; none on rubber and metal.
            float lacquer = vSlot < 6.5 || abs(vSlot - ${SLOT.helmet.toFixed(1)}) < 0.5 ? 1.0 : abs(vSlot - ${SLOT.carbon.toFixed(1)}) < 0.5 ? 0.5 : 0.0;
            material.clearcoat *= lacquer * (1.0 - matt) * (1.0 - smoothstep(0.6, 1.0, length(vViewPosition) / uReach));
          #endif`)
        .replace('#include <aomap_fragment>', OCCLUSION_GLSL.apply)
        // Normals that cancel between two vertices must not poison the bloom.
        .replace('#include <opaque_fragment>', 'if (!(dot(outgoingLight, vec3(1.0)) < 1.0e4)) outgoingLight = diffuseColor.rgb * 0.2;\n#include <opaque_fragment>');
    };
    return material;
  }

  /** World position of an opponent between its last two physics states. */
  locate(car: Opponent, alpha: number, out: Vector3): Vector3 {
    const f = this.spline.sample(car.prevS + this.spline.delta(car.prevS, car.s) * alpha, this.frame);
    const lat = MathUtils.lerp(car.prevLat, car.lat, alpha);
    return out.set(f.x - f.tz * lat, this.spline.heightAt(f, lat), f.z + f.tx * lat);
  }

  update(dt: number, alpha: number, field: Field, eye: Vector3, wet: boolean, lights: TailLights, glow: Glow, contact: ContactShadow): void {
    this.group.visible = field.cars.length > 0;
    if (!this.group.visible) return;
    this.time = (this.time + dt) % 1000;
    this.reach.value = this.detail;
    let near = 0;
    let far = 0;
    for (const car of field.cars) {
      const spin = (this.spin[car.index]! + drawnSpin(car.v / WHEEL_RADIUS) * dt) % (Math.PI * 2);
      this.spin[car.index] = spin;
      this.locate(car, alpha, this.position);
      const d = this.position.distanceTo(eye);
      if (d > HIDE) continue;
      const f = this.frame;
      this.normal.set(-(f.slope * f.tx - f.bank * f.tz), 1, -(f.slope * f.tz + f.bank * f.tx)).normalize();
      const yaw = f.heading + MathUtils.lerp(car.prevYaw, car.yaw, alpha);
      this.forward.set(Math.sin(yaw), 0, Math.cos(yaw));
      this.left.crossVectors(this.normal, this.forward).normalize();
      this.forward.crossVectors(this.left, this.normal);
      const stop = Field.stopProgress(car);
      this.position.y += PitTeam.lift(stop);
      this.matrix.makeBasis(this.left, this.normal, this.forward).scale(this.size.setScalar(field.size)).setPosition(this.position);
      const level = car.pitting ? 1 : wet || (car.braking && car.v > 25) ? flashLevel((this.time * FLASH_RATE + car.index * 0.37) % 1) : 0;
      const close = d < this.detail;
      const mesh = close ? this.near : this.far;
      const i = close ? near++ : far++;
      mesh.setMatrixAt(i, this.matrix);
      (mesh.geometry.attributes.iCar as InstancedBufferAttribute).setXYZW(
        i, LIVERY_IDS.indexOf(car.livery), spin, COMPOUND_IDS.indexOf(car.compound) + spinBlur(car.v / WHEEL_RADIUS) * 0.49, PitTeam.bare(stop) ? level + 2 : level);
      lights.add(this.matrix, level);
      contact.add(this.matrix);
      if (car.drs) glow.drs(this.matrix, this.style);
    }
    this.near.count = near;
    this.far.count = far;
    for (const mesh of [this.near, this.far]) {
      mesh.visible = mesh.count > 0;
      mesh.instanceMatrix.needsUpdate = true;
      mesh.geometry.attributes.iCar!.needsUpdate = true;
    }
  }
}

/** Tyre and two rim faces for every wheel, sized after the real ones. */
function plainWheel(minX: number, maxX: number, y: number, z: number): BufferGeometry[] {
  const width = maxX - minX;
  const at = (g: BufferGeometry, slot: number): BufferGeometry => {
    g.deleteAttribute('uv');
    openAir(g);
    g.translate((minX + maxX) / 2, y, z);
    const n = g.attributes.position!.count;
    const part = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) part.set([slot, y, z, 1], i * 4);
    g.setAttribute('aPart', new BufferAttribute(part, 4));
    return g;
  };
  return [
    at(new CylinderGeometry(WHEEL_RADIUS, WHEEL_RADIUS, width, FAR_WHEEL_SIDES, 1).rotateZ(Math.PI / 2), SLOT.tyre),
    at(new CylinderGeometry(0.29, 0.29, width + 0.012, FAR_WHEEL_SIDES, 1).rotateZ(Math.PI / 2), SLOT.band),
    at(new CylinderGeometry(0.24, 0.24, width + 0.024, FAR_WHEEL_SIDES, 1).rotateZ(Math.PI / 2), SLOT.rim),
  ];
}

/** Vertex clustering: merges everything within one cell that has the same slot and faces the same way. */
function simplify(source: BufferGeometry, cell: number, plainWheels: boolean): BufferGeometry {
  const position = source.attributes.position!;
  const normal = source.attributes.normal!;
  const part = source.attributes.aPart!;
  const open = source.attributes._ao!;
  const index = source.index!;
  const clusters = new Map<string, number>();
  const remap = new Uint32Array(position.count);
  /** Extent across the car per wheel, for the plain version. */
  const wheels = new Map<string, [number, number, number, number]>();
  const sums: number[][] = [];
  for (let i = 0; i < position.count; i++) {
    const wheel = part.getW(i) > 0.5;
    if (wheel && plainWheels) {
      const x = position.getX(i);
      const id = `${x > 0}|${part.getZ(i) > 0}`;
      const w = wheels.get(id) ?? [x, x, part.getY(i), part.getZ(i)];
      wheels.set(id, [Math.min(w[0], x), Math.max(w[1], x), w[2], w[3]]);
      continue;
    }
    // Finer on the wheels, whose round shape shows every missing corner.
    const c = wheel ? cell * 0.75 : cell;
    const facing = (normal.getX(i) > 0.5 ? 1 : normal.getX(i) < -0.5 ? 2 : 0) + (normal.getY(i) > 0.5 ? 3 : normal.getY(i) < -0.5 ? 6 : 0);
    const key = `${part.getX(i)}|${facing}|${Math.round(position.getX(i) / c)}|${Math.round(position.getY(i) / c)}|${Math.round(position.getZ(i) / c)}`;
    let k = clusters.get(key);
    if (k === undefined) {
      k = sums.length;
      clusters.set(key, k);
      sums.push([0, 0, 0, 0, 0, 0, 0, part.getX(i), part.getY(i), part.getZ(i), part.getW(i), 0]);
    }
    const s = sums[k]!;
    s[0]! += position.getX(i);
    s[1]! += position.getY(i);
    s[2]! += position.getZ(i);
    s[3]! += normal.getX(i);
    s[4]! += normal.getY(i);
    s[5]! += normal.getZ(i);
    s[6]!++;
    s[11]! += open.getX(i);
    remap[i] = k;
  }
  const n = sums.length;
  const p = new Float32Array(n * 3);
  const q = new Float32Array(n * 3);
  const parts = new Float32Array(n * 4);
  const shades = new Float32Array(n);
  const v = new Vector3();
  sums.forEach((s, i) => {
    p.set([s[0]! / s[6]!, s[1]! / s[6]!, s[2]! / s[6]!], i * 3);
    v.set(s[3]!, s[4]!, s[5]!);
    // Opposite faces of a thin part can cancel out; a zero normal would shade as not-a-number.
    if (v.length() < 0.05 * s[6]!) v.set(0, 1, 0);
    v.normalize().toArray(q, i * 3);
    parts.set(s.slice(7, 11), i * 4);
    shades[i] = s[11]! / s[6]!;
  });
  const triangles: number[] = [];
  const seen = new Set<string>();
  for (let i = 0; i < index.count; i += 3) {
    if (plainWheels && part.getW(index.getX(i)) > 0.5) continue;
    const a = remap[index.getX(i)]!;
    const b = remap[index.getX(i + 1)]!;
    const c = remap[index.getX(i + 2)]!;
    if (a === b || b === c || a === c) continue;
    const key = [a, b, c].sort((x, y) => x - y).join();
    if (seen.has(key)) continue;
    seen.add(key);
    triangles.push(a, b, c);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(p, 3));
  g.setAttribute('normal', new BufferAttribute(q, 3));
  g.setAttribute('aPart', new BufferAttribute(parts, 4));
  g.setAttribute('_ao', new BufferAttribute(shades, 1));
  g.setIndex(triangles);
  return wheels.size ? mergeGeometries([g, ...[...wheels.values()].flatMap((w) => plainWheel(...w))]) : g;
}
