import type { DataTexture, Mesh } from 'three';
import { BufferAttribute, BufferGeometry, Color, InstancedBufferAttribute, InstancedMesh, Matrix4, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, Vector3 } from 'three';
import { BUMP_GLSL } from './Sweep.ts';

/** Cold floodlights, lamps in the arches, sodium in the timber, violet from a side passage, and old bulbs. */
export const LAMP = {
  flood: [0.68, 0.9, 1], strip: [1, 0.96, 0.86], amber: [1, 0.52, 0.12], violet: [0.62, 0.2, 1], bulb: [1, 0.66, 0.34], warn: [1, 0.12, 0.05],
} as const satisfies Record<string, readonly [number, number, number]>;
export type LampKind = keyof typeof LAMP;

interface Lamp {
  readonly at: Vector3;
  readonly rgb: readonly [number, number, number];
  readonly power: number;
  readonly reach: number;
  /** Shut in by a tunnel: the rock outside does not see it. */
  readonly indoor: boolean;
}

/** The lamps of the mine. Their light is worked out once, for every corner of whatever they shine on: how much, and from where. */
export class MineLight {
  readonly lamps: Lamp[] = [];
  private readonly halos: { at: Vector3; size: number; colour: Color }[] = [];
  /** How soon the eye has had enough where many lamps come together; 0 adds up everything. */
  private readonly knee: number;
  readonly sum = new Vector3();
  readonly way = new Vector3();

  constructor(knee = 0) {
    this.knee = knee;
  }

  add(kind: LampKind, at: Vector3, power: number, reach: number, indoor = false, halo = 1, rgb: readonly [number, number, number] = LAMP[kind]): void {
    if (power > 0) this.lamps.push({ at, rgb, power, reach, indoor });
    if (halo > 0) this.halos.push({ at, size: halo, colour: new Color(...rgb) });
  }

  /** Light that arrives at a spot; `way` points to where most of it comes from and is shorter the more sides it comes from. */
  at(x: number, y: number, z: number, outdoors: boolean): { sum: Vector3; way: Vector3 } {
    const { sum, way } = this;
    sum.set(0, 0, 0);
    way.set(0, 0, 0);
    let all = 0;
    for (const { at, rgb, power, reach, indoor } of this.lamps) {
      if (indoor && outdoors) continue;
      const [dx, dy, dz] = [at.x - x, at.y - y, at.z - z];
      const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 > reach * reach) continue;
      const edge = 1 - (d2 / (reach * reach)) ** 2;
      const much = (power * edge * edge) / (1 + d2 * 0.1);
      sum.x += rgb[0] * much;
      sum.y += rgb[1] * much;
      sum.z += rgb[2] * much;
      const k = much / Math.sqrt(d2 + 0.05);
      way.x += dx * k;
      way.y += dy * k;
      way.z += dz * k;
      all += much;
    }
    if (all > 0) way.multiplyScalar(1 / all);
    if (this.knee > 0) sum.multiplyScalar(1 / (1 + this.knee * Math.max(sum.x, sum.y, sum.z)));
    return this;
  }

  /** Gives a shape in the world its light. */
  bake(g: BufferGeometry, outdoors: (vertex: number) => boolean = () => false): BufferGeometry {
    const at = g.attributes.position!;
    const glow = new Float32Array(at.count * 3);
    const from = new Float32Array(at.count * 3);
    for (let v = 0; v < at.count; v++) {
      const { sum, way } = this.at(at.getX(v), at.getY(v), at.getZ(v), outdoors(v));
      sum.toArray(glow, v * 3);
      way.toArray(from, v * 3);
    }
    g.setAttribute('aGlow', new BufferAttribute(glow, 3));
    g.setAttribute('aFrom', new BufferAttribute(from, 3));
    return g;
  }

  /** The haze round every lamp, always turned to the camera. */
  glare(dim: { value: number } = { value: 1 }): InstancedMesh {
    const material = new MeshBasicMaterial({ transparent: true, depthWrite: false, blending: 2, fog: false });
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uNight = dim;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vHalo;\nvarying float vFar;')
        .replace('#include <project_vertex>', /* glsl */ `
          vHalo = position.xy * 2.0;
          vec4 mvPosition = modelViewMatrix * vec4(instanceMatrix[3].xyz, 1.0);
          vFar = -mvPosition.z;
          mvPosition.xy += position.xy * instanceMatrix[0].x;
          // In front of its own lamp.
          mvPosition.z += 0.35;
          gl_Position = projectionMatrix * mvPosition;`);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uNight;\nvarying vec2 vHalo;\nvarying float vFar;')
        .replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
          float r = length(vHalo);
          if (r > 1.0) discard;
          float edge = (1.0 - r) * (1.0 - r);
          float core = exp(-r * r * 160.0);
          // Close by one looks through the haze.
          float much = (0.3 * edge * edge + 0.09 * edge) * smoothstep(1.5, 9.0, vFar) * exp(-vFar * 0.008);
          diffuseColor.rgb = diffuseColor.rgb * much + mix(diffuseColor.rgb, vec3(1.0), 0.7) * core * 1.6;
          diffuseColor.rgb *= uNight;`);
    };
    material.customProgramCacheKey = () => 'mine-glare';
    const mesh = new InstancedMesh(new PlaneGeometry(1, 1), material, this.halos.length);
    const m = new Matrix4();
    this.halos.forEach(({ at, size, colour }, i) => {
      mesh.setMatrixAt(i, m.makeScale(size * 5, size * 5, size * 5).setPosition(at));
      mesh.setColorAt(i, colour);
    });
    mesh.name = 'MineGlare';
    mesh.renderOrder = 3;
    return mesh;
  }
}

/** GLSL that every surface in the mine shares: the baked light falls on the relief of the surface itself. */
export const LIT = {
  vertexHead: 'attribute vec3 aGlow, aFrom;\nvarying vec3 vGlow, vFrom;',
  vertex: 'vGlow = aGlow;\nvFrom = (viewMatrix * vec4(aFrom, 0.0)).xyz;',
  head: /* glsl */ `varying vec3 vGlow, vFrom;
    vec3 lampLight(vec3 n, vec3 toEye, vec3 colour, float rough, float metal) {
      float aim = length(vFrom);
      vec3 l = vFrom / max(aim, 1e-3);
      float straight = max(dot(n, l), 0.0);
      float soft = 0.32 + 0.12 * dot(n, l);
      float shade = mix(0.75, soft * (1.0 - 0.75 * aim) + straight * 1.35, aim);
      float gloss = 1.0 - rough;
      float spark = pow(max(dot(n, normalize(l + toEye)), 0.0), 6.0 + 90.0 * gloss * gloss) * gloss * (0.35 + 2.2 * gloss) * aim;
      return vGlow * (colour * shade * (1.0 - 0.6 * metal) + spark * mix(vec3(0.35), colour * 2.5 + 0.1, metal));
    }`,
  fragment: 'totalEmissiveRadiance += lampLight(normal, normalize(vViewPosition), diffuseColor.rgb, roughnessFactor, metalnessFactor);',
} as const;

/** How a stuff takes the light: roughness, metalness, and how much light it gives itself. */
export type Stuff = readonly [rough: number, metal: number, own?: number];
export const STUFF = { steel: [0.42, 0.8], rust: [0.8, 0.35], wood: [0.85, 0], rock: [0.92, 0], coal: [0.4, 0], paint: [0.5, 0.1], rubber: [0.8, 0], lamp: [1, 0, 1] } as const satisfies Record<string, Stuff>;

/** Collects everything that stands in the mine into one mesh. */
export class MineKit {
  private readonly at: number[] = [];
  private readonly nrm: number[] = [];
  private readonly rgb: number[] = [];
  private readonly stuff: number[] = [];

  add(g: BufferGeometry, colour: number, stuff: Stuff, m?: Matrix4): void {
    if (m) g.applyMatrix4(m);
    const { position, normal } = g.attributes;
    const c = new Color(colour);
    for (let i = 0; i < (g.index?.count ?? position!.count); i++) {
      const v = g.index ? g.index.getX(i) : i;
      this.at.push(position!.getX(v), position!.getY(v), position!.getZ(v));
      this.nrm.push(normal!.getX(v), normal!.getY(v), normal!.getZ(v));
      this.rgb.push(c.r, c.g, c.b);
      this.stuff.push(stuff[0], stuff[1], stuff[2] ?? 0);
    }
  }

  build(light: MineLight): BufferGeometry {
    const g = new BufferGeometry();
    for (const [name, list] of [['position', this.at], ['normal', this.nrm], ['color', this.rgb], ['aStuff', this.stuff]] as const) {
      g.setAttribute(name, new BufferAttribute(new Float32Array(list), 3));
      list.length = 0;
    }
    return light.bake(g);
  }
}

/** For the things out of the kit. */
export function kitMaterial(grain: DataTexture, dim: { value: number } = { value: 1 }): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ vertexColors: true, side: 2 });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uGrain: { value: grain }, uNight: dim });
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\nuniform float uNight;\nattribute vec3 aStuff;\nvarying vec3 vStuff, vSpot;\n${LIT.vertexHead}`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvStuff = aStuff;\nvSpot = position;\n${LIT.vertex}\nvGlow *= uNight;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform sampler2D uGrain;\nvarying vec3 vStuff, vSpot;\n${LIT.head}\n${BUMP_GLSL}`)
      .replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
        vec3 facing = abs(cross(dFdx(vSpot), dFdy(vSpot)));
        vec2 across = facing.y > max(facing.x, facing.z) ? vSpot.xz : facing.x > facing.z ? vSpot.zy : vSpot.xy;
        vec3 pits = relief(uGrain, across * 0.8);
        float worn = texture2D(uGrain, across * 0.13).r;
        // Rust eats into the steel, dust settles on the rest.
        vec3 aged = mix(diffuseColor.rgb * (0.45 + 0.8 * pits.z), vec3(0.13, 0.055, 0.025) * (0.5 + pits.z), smoothstep(0.48, 0.66, worn + 0.3 * (pits.z - 0.5)) * step(0.1, vStuff.y) * 0.75);
        diffuseColor.rgb = mix(aged, diffuseColor.rgb, vStuff.z);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(vStuff.x * (0.75 + 0.5 * pits.z), 0.08, 1.0);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vStuff.y * (1.0 - 0.6 * smoothstep(0.5, 0.66, worn));')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = embossed(-vViewPosition, normal, pits.xy * 0.02 * vStuff.x);')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${LIT.fragment}\ntotalEmissiveRadiance += vStuff.z * vColor.rgb * 3.0;`);
  };
  material.customProgramCacheKey = () => 'mine-kit';
  return material;
}

/** Puts miners in the light where they stand; the upper half moves to and fro. */
export function crew(source: Mesh, places: readonly Matrix4[], light: MineLight, time: { value: number }, sway: number): InstancedMesh {
  const g = source.geometry.clone();
  const glow = new Float32Array(places.length * 3);
  const from = new Float32Array(places.length * 3);
  const p = new Vector3();
  places.forEach((m, i) => {
    p.setFromMatrixPosition(m);
    const { sum, way } = light.at(p.x, p.y + 1.1, p.z, false);
    sum.toArray(glow, i * 3);
    way.toArray(from, i * 3);
  });
  const mesh = new InstancedMesh(g, source.material, places.length);
  g.setAttribute('aGlow', new InstancedBufferAttribute(glow, 3));
  g.setAttribute('aFrom', new InstancedBufferAttribute(from, 3));
  const material = new MeshStandardMaterial({ vertexColors: true, roughness: 0.8 });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = time;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nuniform float uTime;\n${LIT.vertexHead}`)
      .replace('#include <begin_vertex>', /* glsl */ `
        // From the hips up, each at a pace of his own.
        float beat = uTime * 2.2 + float(gl_InstanceID) * 1.9;
        float bend = ${sway.toFixed(3)} * (sin(beat) + 0.3 * sin(beat * 2.0)) * smoothstep(0.86, 1.25, position.y);
        vec3 transformed = position;
        vec2 over = position.yz - vec2(0.93, -0.05);
        transformed.yz = vec2(0.93, -0.05) + vec2(over.x * cos(bend) - over.y * sin(bend), over.x * sin(bend) + over.y * cos(bend));
        ${LIT.vertex}`);
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\n${LIT.head}`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${LIT.fragment}`);
  };
  material.customProgramCacheKey = () => `miner-${sway}`;
  mesh.material = material;
  places.forEach((m, i) => mesh.setMatrixAt(i, m));
  mesh.name = 'Miners';
  return mesh;
}
