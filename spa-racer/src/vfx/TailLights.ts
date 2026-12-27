import {
  AdditiveBlending, DynamicDrawUsage, Float32BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, ShaderMaterial, type Matrix4,
  type MeshBasicMaterial,
} from 'three';

/** Middle of the lamp on the car, metres: above the diffuser, behind the gearbox. */
export const TAIL_LIGHT = { y: 0.33, z: -2.325 } as const;
/** Flashes per second in the rain and while the car harvests energy. */
export const FLASH_RATE = 4;

/** Lamp level 0..1 for a phase 0..1 of the flash: LEDs switch at once and leave a short afterglow. */
export function flashLevel(phase: number): number {
  return phase < 0.5 ? 1 : 0.05 * Math.exp(-(phase - 0.5) * 30);
}

/** Red lens with a matrix of LEDs behind it. `level` is 0..1; an unlit lamp shows dark red plastic. */
export const LAMP_GLSL = /* glsl */ `
  vec3 lampColour(vec2 p, float level, float pixel) {
    // p runs from -1 to 1 over the lens; four columns and six rows of LEDs.
    vec2 cell = fract((p * 0.5 + 0.5) * vec2(4.0, 6.0)) - 0.5;
    float led = 1.0 - smoothstep(0.1, 0.42, length(cell));
    // Too far away to tell the LEDs apart: the same light, evenly spread.
    float shown = mix(led, 0.3, smoothstep(0.05, 0.3, pixel));
    float core = shown * shown;
    vec3 off = vec3(0.075, 0.003, 0.003) * (0.45 + 0.75 * shown);
    return off + level * (vec3(1.5, 0.018, 0.012) + vec3(7.0, 0.1, 0.05) * shown + vec3(4.0, 1.9, 1.3) * core * core);
  }`;

export function ledLamp(material: MeshBasicMaterial): { value: number } {
  const level = { value: 0 };
  material.name = 'MAT_RainLight';
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uLevel = level;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vLens;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvLens = vec2(position.x / 0.035, (position.y - ${TAIL_LIGHT.y.toFixed(3)}) / 0.055);`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform float uLevel;\nvarying vec2 vLens;\n${LAMP_GLSL}`)
      .replace('#include <color_fragment>', 'diffuseColor.rgb = lampColour(vLens, uLevel, fwidth(vLens.x) * 2.0);');
  };
  return level;
}

/** The light the lamps throw into the air and onto the road, for every car in one draw call. */
export class TailLights {
  readonly mesh: Mesh<InstancedBufferGeometry, ShaderMaterial>;
  private readonly place: InstancedBufferAttribute;
  private readonly aim: InstancedBufferAttribute;
  private readonly capacity: number;
  private count = 0;

  constructor(capacity: number) {
    this.capacity = capacity;
    const g = new InstancedBufferGeometry();
    // Two quads: z = 0 faces the camera, z = 1 lies on the road behind the car.
    g.setAttribute('position', new Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0, -1, -1, 1, 1, -1, 1, -1, 1, 1, 1, 1, 1], 3));
    g.setIndex([0, 1, 2, 1, 3, 2, 4, 5, 6, 5, 7, 6]);
    this.place = new InstancedBufferAttribute(new Float32Array(capacity * 4), 4).setUsage(DynamicDrawUsage);
    this.aim = new InstancedBufferAttribute(new Float32Array(capacity * 3), 3).setUsage(DynamicDrawUsage);
    g.setAttribute('iPlace', this.place);
    g.setAttribute('iAim', this.aim);
    g.instanceCount = 0;
    this.mesh = new Mesh(g, new ShaderMaterial({
      uniforms: { uHaze: { value: 0 }, uWet: { value: 0 } },
      transparent: true, depthWrite: false, blending: AdditiveBlending, side: 2, toneMapped: true,
      vertexShader: /* glsl */ `
        attribute vec4 iPlace;   // position of the lamp, w level
        attribute vec3 iAim;     // the way the car faces
        uniform float uHaze, uWet;
        varying vec3 vQuad;
        varying float vLevel;
        void main() {
          vQuad = position;
          vec3 toCam = cameraPosition - iPlace.xyz;
          float d = length(toCam);
          toCam /= d;
          // The lens throws its light backwards.
          float facing = smoothstep(0.02, 0.75, dot(toCam, -iAim));
          vec4 at;
          if (position.z < 0.5) {
            vLevel = iPlace.w * facing;
            float size = 0.2 + 0.24 * uHaze + d * 0.0045;
            vec4 view = viewMatrix * vec4(iPlace.xyz + toCam * 0.06, 1.0);
            view.xy += position.xy * size;
            at = view;
          } else {
            vLevel = iPlace.w * mix(0.03, 0.12, uWet);
            vec3 side = normalize(cross(vec3(0.0, 1.0, 0.0), iAim));
            vec3 p = iPlace.xyz - vec3(0.0, 0.3, 0.0) - iAim * mix(0.55 + position.y * 0.7, 1.7 + position.y * 2.2, uWet) + side * position.x * mix(0.65, 0.42, uWet);
            at = viewMatrix * vec4(p, 1.0);
          }
          gl_Position = projectionMatrix * at;
        }`,
      fragmentShader: /* glsl */ `
        uniform float uHaze;
        varying vec3 vQuad;
        varying float vLevel;
        void main() {
          float r = length(vQuad.xy);
          float fade = 1.0 - smoothstep(0.55, 1.0, r);
          vec3 c;
          if (vQuad.z < 0.5) {
            float halo = exp(-r * r * 18.0) * 0.9 + exp(-r * 4.2) * (0.3 + 0.35 * uHaze);
            c = vec3(1.0, 0.035, 0.02) * halo * 1.5 + vec3(0.9, 0.35, 0.22) * exp(-r * r * 90.0);
          } else {
            c = vec3(1.0, 0.03, 0.015) * exp(-r * r * 4.0);
          }
          gl_FragColor = vec4(c * vLevel * fade, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }));
    this.mesh.name = 'TailLights';
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 45;
  }

  begin(): void {
    this.count = 0;
  }

  /** `car` is the world matrix of a car: +Z forward, origin on the road. */
  add(car: Matrix4, level: number): void {
    if (level < 0.02 || this.count >= this.capacity) return;
    const e = car.elements;
    const { y, z } = TAIL_LIGHT;
    this.place.setXYZW(this.count, e[12]! + e[4]! * y + e[8]! * z, e[13]! + e[5]! * y + e[9]! * z, e[14]! + e[6]! * y + e[10]! * z, level);
    this.aim.setXYZ(this.count, e[8]!, e[9]!, e[10]!);
    this.count++;
  }

  /** `haze` is spray and rain in the air, `wet` the water on the road, both 0..1. */
  end(haze: number, wet: number): void {
    this.mesh.visible = this.count > 0;
    this.mesh.geometry.instanceCount = this.count;
    this.place.needsUpdate = this.aim.needsUpdate = true;
    this.mesh.material.uniforms.uHaze!.value = haze;
    this.mesh.material.uniforms.uWet!.value = wet;
  }
}
