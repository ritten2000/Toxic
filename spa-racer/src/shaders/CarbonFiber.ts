import { MeshPhysicalMaterial } from 'three';

/**
 * 2x2 twill carbon with a procedural normal and roughness weave under clearcoat.
 * Triplanar in object space, so it needs no UVs and works on any imported mesh.
 */
export function createCarbonMaterial(options: { gloss?: number; weave?: number } = {}): MeshPhysicalMaterial {
  const { gloss = 0.75, weave = 190 } = options;
  const material = new MeshPhysicalMaterial({
    color: 0x15161a, roughness: 0.58, metalness: 0, clearcoat: gloss, clearcoatRoughness: 0.12,
  });
  material.name = 'Carbon';
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', /* glsl */ `#include <common>
        varying vec3 vCarbonP;
        varying vec3 vCarbonN;`)
      .replace('#include <begin_vertex>', /* glsl */ `#include <begin_vertex>
        vCarbonP = position;
        vCarbonN = normal;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', /* glsl */ `#include <common>
        varying vec3 vCarbonP;
        varying vec3 vCarbonN;
        // xy = tow slope, z = tow tone, w = visibility (fades before it can alias).
        vec4 carbonWeave(vec2 p) {
          vec2 q = p * ${weave.toFixed(1)};
          float px = max(fwidth(q.x), fwidth(q.y));
          vec2 cell = floor(q);
          vec2 f = fract(q) - 0.5;
          float warp = step(mod(cell.x + cell.y, 4.0), 1.5);
          vec2 s = warp > 0.5 ? vec2(f.x * 1.5, 0.0) : vec2(0.0, f.y * 1.5);
          return vec4(s, warp, 1.0 - smoothstep(0.45, 1.3, px));
        }`)
      .replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
        vec3 carbonAxis = abs(normalize(vCarbonN));
        vec4 weaveTow = carbonAxis.y > max(carbonAxis.x, carbonAxis.z) ? carbonWeave(vCarbonP.xz)
          : carbonAxis.x > carbonAxis.z ? carbonWeave(vCarbonP.zy) : carbonWeave(vCarbonP.xy);
        diffuseColor.rgb *= mix(1.0, 0.45 + 0.85 * weaveTow.z, weaveTow.w);`)
      .replace('#include <roughnessmap_fragment>', /* glsl */ `
        float roughnessFactor = roughness + (weaveTow.z - 0.5) * 0.22 * weaveTow.w;`)
      .replace('#include <normal_fragment_maps>', /* glsl */ `
        vec3 towView = carbonAxis.y > max(carbonAxis.x, carbonAxis.z) ? vec3(weaveTow.x, 0.0, weaveTow.y)
          : carbonAxis.x > carbonAxis.z ? vec3(0.0, weaveTow.y, weaveTow.x) : vec3(weaveTow.x, weaveTow.y, 0.0);
        normal = normalize(normal + (viewMatrix * vec4(towView, 0.0)).xyz * 0.45 * weaveTow.w);`);
  };
  return material;
}
